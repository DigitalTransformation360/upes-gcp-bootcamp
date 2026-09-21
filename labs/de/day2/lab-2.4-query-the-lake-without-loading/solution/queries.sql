-- DE 2.4 - finished SQL.
-- In the BigQuery console, replace $ME with your roll number first.
-- To print this file with your handle filled in:  sed "s/[$]ME/$ME/g" queries.sql

-- Step 1: the external table (a definition only - no data copied)
CREATE OR REPLACE EXTERNAL TABLE bhooklagi_$ME.orders_ext (
  order_id STRING, order_ts TIMESTAMP, customer_id STRING, restaurant_id STRING,
  area STRING, item_count INT64, amount NUMERIC, payment_method STRING,
  promo_code STRING, rider_id STRING, promised_min INT64, delivered_min INT64,
  is_late BOOL, rating INT64, channel STRING
)
OPTIONS (
  format = 'CSV',
  uris = ['gs://upes-de-$ME-raw/bhooklagi/orders/*.csv'],
  skip_leading_rows = 1
);

-- Step 2: 78764
SELECT COUNT(*) AS orders FROM bhooklagi_$ME.orders_ext;

-- Steps 3-4: the race (run each with --nouse_cache and its own --job_id)
-- Expect: Rajpur Road 13235, Bidholi 10786, Clock Tower 9279, Prem Nagar 7313
SELECT area, COUNT(*) AS orders FROM bhooklagi_$ME.orders     GROUP BY area ORDER BY orders DESC LIMIT 4;
SELECT area, COUNT(*) AS orders FROM bhooklagi_$ME.orders_ext GROUP BY area ORDER BY orders DESC LIMIT 4;

-- Step 6: freshness (83964 vs 78764 while the resent copy exists)
SELECT (SELECT COUNT(*) FROM bhooklagi_$ME.orders_ext) AS external_rows,
       (SELECT COUNT(*) FROM bhooklagi_$ME.orders)     AS native_rows;

-- Step 5 alternative (console users): read the job stats with SQL instead of bq show.
-- Needs permission to list your own jobs.
-- SELECT job_id, total_bytes_processed, TIMESTAMP_DIFF(end_time, start_time, MILLISECOND) AS elapsed_ms, total_slot_ms
-- FROM `region-asia-south1`.INFORMATION_SCHEMA.JOBS_BY_USER
-- WHERE job_id LIKE 'race_%' AND creation_time > TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 1 HOUR)
-- ORDER BY creation_time;
