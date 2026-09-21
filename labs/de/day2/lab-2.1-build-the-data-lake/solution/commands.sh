#!/usr/bin/env bash
# DE 2.1 - finished commands, in order. Run in Cloud Shell with $ME, $PROJECT_ID, $REGION set.
set -euo pipefail

gcloud storage buckets list --filter="name~upes-de-$ME" --format="table(name,location,default_storage_class)"
gcloud storage buckets describe gs://upes-de-$ME-raw \
  --format="yaml(name,location,default_storage_class,uniform_bucket_level_access,public_access_prevention)"

gcloud storage cp gs://upes-de-shared/bhooklagi/orders/*.csv gs://upes-de-$ME-raw/bhooklagi/orders/
gcloud storage cp gs://upes-de-shared/bhooklagi/orders_nested.ndjson gs://upes-de-$ME-raw/bhooklagi/orders_nested/
gcloud storage ls gs://upes-de-$ME-raw/bhooklagi/orders/*.csv | wc -l   # 31

echo "RAW ZONE - files exactly as they arrived from the source. Never edit, never overwrite. Only add." > ZONE.txt
gcloud storage cp ZONE.txt gs://upes-de-$ME-raw/ZONE.txt
echo "CLEAN ZONE - validated, de-duplicated files written by pipelines. Humans read, pipelines write." > ZONE.txt
gcloud storage cp ZONE.txt gs://upes-de-$ME-clean/ZONE.txt
gcloud storage cp ZONE.txt gs://upes-de-$ME-clean/bhooklagi/orders/ZONE.txt

# lifecycle-raw.json is in this folder
gcloud storage buckets update gs://upes-de-$ME-raw --lifecycle-file=lifecycle-raw.json
gcloud storage buckets describe gs://upes-de-$ME-raw --format="yaml(lifecycle_config)"
gcloud storage du --summarize --readable-sizes gs://upes-de-$ME-raw
rm -f ZONE.txt
