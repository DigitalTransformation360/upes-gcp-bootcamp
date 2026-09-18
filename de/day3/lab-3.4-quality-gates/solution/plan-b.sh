#!/usr/bin/env bash
# DE 3.4 — Plan B (no Dataform): quality gates as a BigQuery script with ASSERT, then scheduled.
# Cloud Shell, with $ME, $PROJECT_ID, $REGION set. Uses jq (preinstalled in Cloud Shell).
set -u

# 1. catch-up: orders + orders_clean
bq show bhooklagi_$ME >/dev/null 2>&1 || bq --location=$REGION mk --dataset bhooklagi_$ME
bq show bhooklagi_$ME.orders >/dev/null 2>&1 || bq --location=$REGION load --source_format=CSV --skip_leading_rows=1 \
  bhooklagi_$ME.orders "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv" \
  order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INTEGER,amount:INTEGER,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:INTEGER,delivered_min:INTEGER,is_late:BOOLEAN,rating:INTEGER,channel:STRING
bq show bhooklagi_$ME.orders_clean >/dev/null 2>&1 || bq query --use_legacy_sql=false \
  "CREATE TABLE bhooklagi_$ME.orders_clean CLUSTER BY order_id AS SELECT * FROM bhooklagi_$ME.orders"

# 2. the gate script (unquoted EOF so $ME is filled in)
cat > ~/gates_$ME.sql <<EOF
ASSERT (SELECT COUNT(*) - COUNT(DISTINCT order_id) FROM bhooklagi_$ME.orders_clean) = 0
  AS 'Gate 1 failed: duplicate order_id in orders_clean';
ASSERT (SELECT COUNTIF(area IS NULL OR order_ts IS NULL) FROM bhooklagi_$ME.orders_clean) = 0
  AS 'Gate 2 failed: missing area or order_ts';
ASSERT (SELECT COUNTIF(amount <= 0) FROM bhooklagi_$ME.orders_clean) = 0
  AS 'Gate 3 failed: zero or negative amount';
CREATE OR REPLACE TABLE bhooklagi_$ME.area_daily_sql AS
SELECT DATE(order_ts, 'Asia/Kolkata') AS order_date, area, COUNT(*) AS orders, SUM(amount) AS revenue
FROM bhooklagi_$ME.orders_clean
GROUP BY order_date, area;
EOF
bq query --use_legacy_sql=false "$(cat ~/gates_$ME.sql)"

# 3. a gate that fails on purpose
bq query --use_legacy_sql=false "ASSERT (SELECT COUNTIF(rating IS NULL) FROM bhooklagi_$ME.orders_clean) = 0 AS 'Every order must be rated'"

# 4. schedule it (00:30 UTC = 06:00 IST). DDL script => no --target_dataset.
bq --location=$REGION mk --transfer_config \
  --data_source=scheduled_query \
  --display_name="quality-gates-$ME" \
  --schedule="every day 00:30" \
  --params="$(jq -n --rawfile q ~/gates_$ME.sql '{query: $q}')"
bq ls --transfer_config --transfer_location=$REGION | grep quality-gates-$ME

# Clean up
bq ls --transfer_config --transfer_location=$REGION --format=json \
  | jq -r ".[] | select(.displayName==\"quality-gates-$ME\") | .name" \
  | xargs -r -n1 bq rm -f --transfer_config
bq ls bhooklagi_$ME | awk '/assertions|assert_orders_sane/ {print $1}' | xargs -r -I{} bq rm -f -t bhooklagi_$ME.{}
bq rm -f -t bhooklagi_$ME.area_daily_sql
