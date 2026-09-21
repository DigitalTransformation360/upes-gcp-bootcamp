#!/usr/bin/env bash
# DE 5.4 reference build - the Chai tier, end to end, for a trainer dry run (or a stuck team).
# Needs: $PROJECT_ID, $REGION, $TEAM set; the DE 4.1 venv (~/day4-env) with stream_orders.py in ~/day4.
# Run section by section, not all at once - the replay (section 3) blocks the terminal.
set -euo pipefail
export TEAM_DS=bhooklagi_${TEAM//-/_}

# ---- 1. Batch history ---------------------------------------------------------------------------
bq load --location=$REGION --source_format=CSV --skip_leading_rows=1 --replace \
  $TEAM_DS.orders_history "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv" \
  order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INTEGER,amount:INTEGER,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:INTEGER,delivered_min:INTEGER,is_late:BOOLEAN,rating:INTEGER,channel:STRING
bq query --use_legacy_sql=false "SELECT COUNT(*) AS n FROM $TEAM_DS.orders_history"   # expect 78764

# ---- 2. Live pipe -------------------------------------------------------------------------------
bq mk --table --time_partitioning_field=order_ts --time_partitioning_type=DAY \
  $PROJECT_ID:$TEAM_DS.orders_live \
  order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INTEGER,amount:FLOAT,payment_method:STRING,channel:STRING,published_at:TIMESTAMP
gcloud pubsub topics create orders-live-$TEAM
gcloud pubsub subscriptions create orders-live-$TEAM-bq --topic=orders-live-$TEAM \
  --bigquery-table=$PROJECT_ID:$TEAM_DS.orders_live --use-table-schema \
  --message-retention-duration=1h --expiration-period=1d

# ---- 3. Replay 300 orders (blocks until done) ----------------------------------------------------
source ~/day4-env/bin/activate && cd ~/day4
ls orders_2026-05-31.csv || gcloud storage cp gs://upes-de-shared/bhooklagi/orders/orders_2026-05-31.csv .
python3 stream_orders.py --project $PROJECT_ID --topic orders-live-$TEAM \
  --file orders_2026-05-31.csv --speed 60 --limit 300
bq query --use_legacy_sql=false "SELECT COUNT(*) AS n FROM $TEAM_DS.orders_live"      # expect 300 (after a few seconds)

# ---- 4. Gold + automation: an hourly scheduled query that rebuilds area_demand -------------------
# ⚠️ VERIFY-ON-GCP: DDL scheduled query without --destination_table; students' permission to create transfers.
bq query --use_legacy_sql=false --location=$REGION \
  --display_name="area_demand refresh $TEAM" \
  --schedule="every 1 hours" \
  "CREATE OR REPLACE TABLE $TEAM_DS.area_demand AS
   SELECT area, COUNT(*) AS live_orders, ROUND(SUM(amount)) AS live_value_inr, MAX(order_ts) AS last_order_ts
   FROM $TEAM_DS.orders_live WHERE order_id != 'TEST-001' GROUP BY area"
# Run it once now, too, so the dashboard has data before the first scheduled run:
bq query --use_legacy_sql=false --location=$REGION \
  "CREATE OR REPLACE TABLE $TEAM_DS.area_demand AS
   SELECT area, COUNT(*) AS live_orders, ROUND(SUM(amount)) AS live_value_inr, MAX(order_ts) AS last_order_ts
   FROM $TEAM_DS.orders_live WHERE order_id != 'TEST-001' GROUP BY area"
bq query --use_legacy_sql=false --location=$REGION \
  "CREATE OR REPLACE TABLE $TEAM_DS.restaurant_leaderboard AS
   SELECT r.name AS restaurant, r.area, COUNT(*) AS orders_tonight
   FROM $TEAM_DS.orders_live o JOIN shared.restaurants r USING (restaurant_id)
   WHERE o.order_id != 'TEST-001' GROUP BY restaurant, r.area ORDER BY orders_tonight DESC LIMIT 20"

# ---- 5. Protect one thing --------------------------------------------------------------------------
bq query --use_legacy_sql=false --location=$REGION \
  "CREATE OR REPLACE VIEW $TEAM_DS.customers_masked AS
   SELECT customer_id, CONCAT('XXXXXX', RIGHT(CAST(phone AS STRING), 4)) AS phone_masked, area
   FROM shared.customers"
bq query --use_legacy_sql=false "SELECT * FROM $TEAM_DS.customers_masked LIMIT 3"      # phones end XXXXXX + 4 digits

# ---- 6. Dashboard: Data Studio (Console) -----------------------------------------------------------
# datastudio.google.com -> Blank report -> Add data -> BigQuery -> $PROJECT_ID -> $TEAM_DS -> area_demand
# Bar chart: dimension area, metric live_orders. Table: restaurant_leaderboard.

# ---- Tandoori extra: ball events for the six-then-spike ---------------------------------------------
bq load --location=$REGION --source_format=NEWLINE_DELIMITED_JSON --autodetect --replace \
  $TEAM_DS.ball_events gs://upes-de-shared/bhooklagi/ball_events.ndjson
bq query --use_legacy_sql=false "SELECT COUNTIF(is_six) AS sixes, COUNT(*) AS balls FROM $TEAM_DS.ball_events"  # expect 27, 240
