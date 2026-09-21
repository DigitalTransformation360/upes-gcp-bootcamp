#!/usr/bin/env bash
# DE 4.2 — Live orders into BigQuery — every command in order.
# Needs: $ME, $PROJECT_ID, $REGION. Run in Cloud Shell from ~/day4 with ~/day4-env active.
set -u
source ~/day4-env/bin/activate && cd ~/day4

# 1. data
gcloud storage cp gs://upes-de-shared/bhooklagi/orders/orders_2026-05-31.csv ~/day4/

# 2. dry run -> note N on line 1
python3 stream_orders.py --project $PROJECT_ID --topic orders-live-$ME \
  --file orders_2026-05-31.csv --speed 6000 --dry-run > orders_dry.txt
head -2 orders_dry.txt

# 3. table (schema file is next to this script)
bq mk --table \
  --time_partitioning_field=order_ts --time_partitioning_type=DAY \
  --description="DPL final night, streamed from Pub/Sub" \
  $PROJECT_ID:bhooklagi_$ME.orders_live ./orders_live.schema.json

# 4. topic
gcloud pubsub topics create orders-live-$ME

# 5. Pub/Sub service agent -> BigQuery Data Editor on the dataset
PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format="value(projectNumber)")
bq query --location=$REGION --use_legacy_sql=false \
  "GRANT \`roles/bigquery.dataEditor\` ON SCHEMA bhooklagi_$ME TO 'serviceAccount:service-$PROJECT_NUMBER@gcp-sa-pubsub.iam.gserviceaccount.com'"
bq show --format=prettyjson bhooklagi_$ME | grep gcp-sa-pubsub

# 6. BigQuery subscription
gcloud pubsub subscriptions create orders-live-$ME-bq \
  --topic=orders-live-$ME \
  --bigquery-table=$PROJECT_ID:bhooklagi_$ME.orders_live \
  --use-table-schema \
  --message-retention-duration=1h \
  --expiration-period=1d
gcloud pubsub subscriptions describe orders-live-$ME-bq --format="value(bigqueryConfig.state)"   # ACTIVE

# 7. one test message
gcloud pubsub topics publish orders-live-$ME --message='{"order_id": "TEST-001", "order_ts": "2026-05-31T18:59:00+05:30", "customer_id": "C00000", "restaurant_id": "R0000", "area": "Bidholi", "item_count": 1, "amount": 99.0, "payment_method": "UPI", "channel": "app", "published_at": "2026-05-31T18:59:00+05:30"}'
sleep 15
bq query --use_legacy_sql=false "SELECT order_id, area, amount, order_ts FROM bhooklagi_$ME.orders_live"

# 8. (tab 2) live replay
# python3 stream_orders.py --project $PROJECT_ID --topic orders-live-$ME --file orders_2026-05-31.csv --speed 60

# 9-10. queries: see queries.sql (run through bq so $ME expands)
bq query --use_legacy_sql=false "SELECT COUNT(*) AS orders_so_far, FORMAT_TIMESTAMP('%H:%M', MAX(order_ts), 'Asia/Kolkata') AS match_clock_ist, TIMESTAMP_DIFF(CURRENT_TIMESTAMP(), MAX(published_at), SECOND) AS seconds_behind FROM bhooklagi_$ME.orders_live"
bq query --use_legacy_sql=false "SELECT FORMAT_TIMESTAMP('%H:%M', TIMESTAMP_TRUNC(order_ts, MINUTE), 'Asia/Kolkata') AS minute_ist, COUNT(*) AS orders FROM bhooklagi_$ME.orders_live WHERE order_id != 'TEST-001' GROUP BY minute_ist ORDER BY orders DESC LIMIT 5"

# 11. SQL for Data Studio, with your names filled in
echo "SELECT DATETIME_TRUNC(DATETIME(order_ts, 'Asia/Kolkata'), MINUTE) AS match_minute, COUNT(*) AS orders FROM $PROJECT_ID.bhooklagi_$ME.orders_live WHERE order_id != 'TEST-001' GROUP BY match_minute"

# Boss level (sketch): dead-letter topic on the BigQuery subscription
# gcloud pubsub topics create orders-live-$ME-dead
# gcloud pubsub subscriptions create orders-live-$ME-dead-sub --topic=orders-live-$ME-dead --expiration-period=1d
# gcloud pubsub subscriptions update orders-live-$ME-bq \
#   --dead-letter-topic=orders-live-$ME-dead --max-delivery-attempts=5
# gcloud pubsub topics add-iam-policy-binding orders-live-$ME-dead \
#   --member="serviceAccount:service-$PROJECT_NUMBER@gcp-sa-pubsub.iam.gserviceaccount.com" --role=roles/pubsub.publisher
# gcloud pubsub subscriptions add-iam-policy-binding orders-live-$ME-bq \
#   --member="serviceAccount:service-$PROJECT_NUMBER@gcp-sa-pubsub.iam.gserviceaccount.com" --role=roles/pubsub.subscriber
# gcloud pubsub topics publish orders-live-$ME --message='{"order_id": "BAD", "order_ts": "not a date"}'
# gcloud pubsub subscriptions pull orders-live-$ME-dead-sub --limit=5 --auto-ack

# Clean up
gcloud pubsub subscriptions delete orders-live-$ME-bq --quiet
# boss level extras, if you made them:
# gcloud pubsub subscriptions delete orders-live-$ME-dead-sub --quiet
# gcloud pubsub topics delete orders-live-$ME-dead --quiet
