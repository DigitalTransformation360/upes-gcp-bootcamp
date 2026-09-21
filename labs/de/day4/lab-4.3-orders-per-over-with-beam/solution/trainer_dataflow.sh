#!/usr/bin/env bash
# DE 4.3 — the trainer's ONE Dataflow job for the whole class.
# Run from a Cloud Shell with apache-beam[gcp] installed (see README step 1) and $PROJECT_ID, $REGION set.
# Budget: 1 worker, small machine, cancel as soon as the reveal is done.
set -u
cd ~/day4

# 0. Share the pipeline with captains (once)
gcloud storage cp orders_per_over.py gs://upes-de-shared/day4/orders_per_over.py

# 1. Topic + subscription for the class replay
gcloud pubsub topics create orders-live-trainer
gcloud pubsub subscriptions create orders-live-trainer-beam \
  --topic=orders-live-trainer --message-retention-duration=1h --expiration-period=1d

# 2. Start the streaming job (takes a few minutes to reach Running)
python3 orders_per_over.py \
  --input_subscription projects/$PROJECT_ID/subscriptions/orders-live-trainer-beam \
  --output_table $PROJECT_ID:shared.orders_per_minute_live \
  --runner DataflowRunner --project $PROJECT_ID --region $REGION \
  --temp_location gs://upes-de-shared/dataflow-tmp \
  --job_name orders-per-over-trainer \
  --num_workers 1 --max_num_workers 1 --machine_type e2-standard-2 \
  --enable_streaming_engine

gcloud dataflow jobs list --region=$REGION --status=active

# 3. When the job shows Running, replay the final into the trainer topic (second tab)
# python3 stream_orders.py --project $PROJECT_ID --topic orders-live-trainer --file orders_2026-05-31.csv --speed 60

# 4. Check the output
bq query --use_legacy_sql=false "SELECT COUNT(*) AS rows_written, SUM(orders) AS orders FROM shared.orders_per_minute_live"

# 5. Stop it (cancel = stop now; drain = finish in-flight data first, slower)
JOB_ID=$(gcloud dataflow jobs list --region=$REGION --status=active \
  --filter="name:orders-per-over-trainer" --format="value(id)")
gcloud dataflow jobs cancel $JOB_ID --region=$REGION
gcloud pubsub subscriptions delete orders-live-trainer-beam --quiet
gcloud storage rm -r gs://upes-de-shared/dataflow-tmp
