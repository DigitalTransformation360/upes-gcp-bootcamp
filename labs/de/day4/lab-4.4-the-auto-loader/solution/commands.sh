#!/usr/bin/env bash
# DE 4.4 — The auto-loader — every command in order.
# Function source is in ./function (main.py + requirements.txt).
set -u

# 0. prerequisite made by the trainer (see TESTING.md)
gcloud iam service-accounts describe upes-auto-loader@$PROJECT_ID.iam.gserviceaccount.com --format="value(email)"

# 1. clean table
bq query --use_legacy_sql=false "CREATE TABLE IF NOT EXISTS bhooklagi_$ME.menu_prices (item_id STRING NOT NULL, restaurant_id STRING, item_name STRING, price NUMERIC, effective_from DATE, source_file STRING, loaded_at TIMESTAMP)"

# 2-3. deploy (from the folder that holds main.py + requirements.txt)
cd "$(dirname "$0")/function"
gcloud functions deploy auto-loader-$ME \
  --gen2 \
  --runtime=python312 \
  --region=$REGION \
  --source=. \
  --entry-point=load_csv \
  --trigger-event-filters="type=google.cloud.storage.object.v1.finalized" \
  --trigger-event-filters="bucket=upes-de-$ME-raw" \
  --service-account=upes-auto-loader@$PROJECT_ID.iam.gserviceaccount.com \
  --trigger-service-account=upes-auto-loader@$PROJECT_ID.iam.gserviceaccount.com \
  --set-env-vars=DATASET=bhooklagi_$ME \
  --memory=256Mi \
  --max-instances=2
gcloud eventarc triggers list --location=$REGION --filter="name:auto-loader-$ME" --format="value(name)"

# 4. first file
gcloud storage cp gs://upes-de-shared/bhooklagi/menu_updates.csv gs://upes-de-$ME-raw/incoming/menu_updates.csv
sleep 45
bq query --use_legacy_sql=false "SELECT COUNT(*) AS prices, COUNT(DISTINCT item_id) AS items, MAX(loaded_at) AS last_load FROM bhooklagi_$ME.menu_prices"   # 60, 60

# 5. logs
gcloud functions logs read auto-loader-$ME --region=$REGION --limit=10

# 6. same file again -> still 60 rows, last_load moves
gcloud storage cp gs://upes-de-shared/bhooklagi/menu_updates.csv gs://upes-de-$ME-raw/incoming/menu_updates.csv
sleep 45
bq query --use_legacy_sql=false "SELECT COUNT(*) AS prices, COUNT(DISTINCT item_id) AS items, MAX(loaded_at) AS last_load FROM bhooklagi_$ME.menu_prices"

# 7. malformed file -> ERROR in logs, menu_prices untouched
printf 'item_id,restaurant_id,item_name,old_price,new_price,effective_from\nI00001,R0001,Broken Samosa,oops\n' > /tmp/menu_updates_broken.csv
gcloud storage cp /tmp/menu_updates_broken.csv gs://upes-de-$ME-raw/incoming/menu_updates_broken.csv
sleep 45
gcloud functions logs read auto-loader-$ME --region=$REGION --limit=10

# Boss level (sketch): let the robot account write quarantine/ in YOUR bucket only
# gcloud storage buckets add-iam-policy-binding gs://upes-de-$ME-raw \
#   --member="serviceAccount:upes-auto-loader@$PROJECT_ID.iam.gserviceaccount.com" \
#   --role=roles/storage.objectCreator
# then in main.py (add google-cloud-storage==2.* to requirements.txt):
#   from google.cloud import storage
#   src = storage.Client().bucket(bucket)
#   src.copy_blob(src.blob(name), src, "quarantine/" + os.path.basename(name))
#   log("WARNING", "quarantined", file=name); return

# Clean up
gcloud functions delete auto-loader-$ME --region=$REGION --quiet
gcloud storage rm -r gs://upes-de-$ME-raw/incoming/
bq rm -f -t bhooklagi_$ME.menu_updates_staging
bq rm -f -t bhooklagi_$ME.menu_updates_broken_staging
