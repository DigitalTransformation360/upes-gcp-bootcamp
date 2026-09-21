#!/usr/bin/env bash
# Lab 1.1 — Hello Cloud: the finished commands, in order.
# Run in Cloud Shell AFTER step 3 of the guide has set $ME, $PROJECT_ID and $REGION.
# (Step 3 is interactive on purpose; it is not repeated here.)

echo "ME=$ME  PROJECT_ID=$PROJECT_ID  REGION=$REGION"

# 4. who am I
gcloud auth list
gcloud config get-value account

# 5. IAM: project policy (expected: PERMISSION_DENIED for students), then your own bucket (allowed)
gcloud projects get-iam-policy $PROJECT_ID --format="table(bindings.role)" | head -20
gcloud storage buckets get-iam-policy gs://upes-de-$ME-raw

# 6. your pre-created bucket
gcloud storage buckets describe gs://upes-de-$ME-raw --format="value(name,location)"
gcloud storage ls gs://upes-de-$ME-raw

# 7. the shared bucket
gcloud storage ls gs://upes-de-shared/bhooklagi/
gcloud storage ls gs://upes-de-shared/bhooklagi/orders/ | head -5

# 8. copy the menu
gcloud storage cp gs://upes-de-shared/bhooklagi/menu_items.csv ~/menu_items.csv
head -5 ~/menu_items.csv
grep -c "Momos" ~/menu_items.csv
gcloud storage cp ~/menu_items.csv gs://upes-de-$ME-raw/day1/menu_items.csv
gcloud storage ls -l gs://upes-de-$ME-raw/day1/

# 9. expected to FAIL with 403 (shared bucket is read-only)
gcloud storage cp ~/menu_items.csv gs://upes-de-shared/bhooklagi/prank.csv

# 10. first bq commands
bq ls --project_id=$PROJECT_ID
bq ls $PROJECT_ID:shared
bq show --schema --format=prettyjson $PROJECT_ID:shared.restaurants | head -20
bq head -n 5 $PROJECT_ID:shared.restaurants

# 11. dry run, then run
bq query --use_legacy_sql=false --dry_run \
  "SELECT area, COUNT(*) AS restaurants FROM shared.restaurants GROUP BY area ORDER BY restaurants DESC"
bq query --use_legacy_sql=false \
  "SELECT area, COUNT(*) AS restaurants FROM shared.restaurants GROUP BY area ORDER BY restaurants DESC"

# Boss level
cut -d, -f4 ~/menu_items.csv | tail -n +2 | sort | uniq -c | sort -nr | head
bq query --use_legacy_sql=false \
  "SELECT category, COUNT(*) AS items FROM shared.menu_items GROUP BY category ORDER BY items DESC"

# Clean up
gcloud storage rm gs://upes-de-$ME-raw/day1/menu_items.csv
rm ~/menu_items.csv
