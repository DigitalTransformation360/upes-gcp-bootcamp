-- DE 2.2 Boss level - final night as Parquet.
-- Run in Cloud Shell:
--   bq query --use_legacy_sql=false "$(sed "s/[$]ME/$ME/g" boss-parquet.sql)"
-- Then load it back with no schema at all:
--   bq --location=$REGION load --source_format=PARQUET --replace bhooklagi_$ME.final_night "gs://upes-de-$ME-clean/bhooklagi/final_night/*.parquet"
--   bq query --use_legacy_sql=false "SELECT COUNT(*) FROM bhooklagi_$ME.final_night"      -- 5200
-- Why no schema? Parquet is self-describing: column names and types travel inside the file,
-- so there is nothing to guess and nothing to declare.
-- Clean up afterwards:
--   bq rm -f -t bhooklagi_$ME.final_night
--   gcloud storage rm "gs://upes-de-$ME-clean/bhooklagi/final_night/*"

EXPORT DATA OPTIONS (
  uri = 'gs://upes-de-$ME-clean/bhooklagi/final_night/part-*.parquet',
  format = 'PARQUET',
  overwrite = true
) AS
SELECT *
FROM bhooklagi_$ME.orders
WHERE DATE(order_ts, 'Asia/Kolkata') = '2026-05-31';
