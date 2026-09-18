#!/usr/bin/env bash
# DE 3.1 — The bill saver: full solution. Run in Cloud Shell with $ME, $PROJECT_ID, $REGION set.
set -u

# 1. catch-up load (no-op if the Day 2 table exists)
bq show bhooklagi_$ME >/dev/null 2>&1 || bq --location=$REGION mk --dataset bhooklagi_$ME
bq show bhooklagi_$ME.orders >/dev/null 2>&1 || bq --location=$REGION load --source_format=CSV --skip_leading_rows=1 \
  bhooklagi_$ME.orders "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv" \
  order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INTEGER,amount:INTEGER,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:INTEGER,delivered_min:INTEGER,is_late:BOOLEAN,rating:INTEGER,channel:STRING
bq query --use_legacy_sql=false "SELECT COUNT(*) AS orders FROM bhooklagi_$ME.orders"   # 78764

# 2. flat copy
bq query --use_legacy_sql=false "
CREATE OR REPLACE TABLE bhooklagi_$ME.orders_flat AS
SELECT DATE(order_ts, 'Asia/Kolkata') AS order_date, *
FROM bhooklagi_$ME.orders"

# 3. partitioned + clustered copy
bq query --use_legacy_sql=false "
CREATE OR REPLACE TABLE bhooklagi_$ME.orders_fast
PARTITION BY order_date
CLUSTER BY area AS
SELECT DATE(order_ts, 'Asia/Kolkata') AS order_date, *
FROM bhooklagi_$ME.orders"

bq query --use_legacy_sql=false "
SELECT partition_id, total_rows
FROM bhooklagi_$ME.INFORMATION_SCHEMA.PARTITIONS
WHERE table_name = 'orders_fast'
ORDER BY partition_id DESC
LIMIT 3"                                                                                # 20260531 -> 5200

# 4-5. Kabir's question, dry run on both tables
for T in orders_flat orders_fast; do
  echo "== $T"
  bq query --use_legacy_sql=false --dry_run "
  SELECT area, COUNT(*) AS orders, SUM(amount) AS revenue
  FROM bhooklagi_$ME.$T
  WHERE order_date = '2026-05-31' AND area = 'Bidholi'
  GROUP BY area"
done

# 6. SELECT * trap
bq query --use_legacy_sql=false --dry_run "SELECT * FROM bhooklagi_$ME.orders_flat"
bq query --use_legacy_sql=false --dry_run "SELECT * FROM bhooklagi_$ME.orders_flat LIMIT 10"
bq query --use_legacy_sql=false --dry_run "SELECT order_id, amount FROM bhooklagi_$ME.orders_flat"

# 7. real runs + receipts
for T in orders_flat orders_fast; do
  bq query --use_legacy_sql=false --nouse_cache --label=lab:de31 "
  SELECT area, COUNT(*) AS orders, SUM(amount) AS revenue
  FROM bhooklagi_$ME.$T
  WHERE order_date = '2026-05-31' AND area = 'Bidholi'
  GROUP BY area"
done
bq query --use_legacy_sql=false '
SELECT creation_time, total_bytes_processed, total_bytes_billed,
       REGEXP_EXTRACT(query, r"orders_(flat|fast)") AS table_used
FROM `region-asia-south1`.INFORMATION_SCHEMA.JOBS_BY_USER
WHERE creation_time > TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 15 MINUTE)
  AND job_type = "QUERY" AND statement_type = "SELECT"
  AND EXISTS (SELECT 1 FROM UNNEST(labels) l WHERE l.key = "lab" AND l.value = "de31")
ORDER BY creation_time DESC'

# 8. seat belt
bq query --use_legacy_sql=false "
ALTER TABLE bhooklagi_$ME.orders_fast
SET OPTIONS (require_partition_filter = TRUE)"
bq query --use_legacy_sql=false --dry_run "SELECT COUNT(*) FROM bhooklagi_$ME.orders_fast"   # expected to FAIL
bq query --use_legacy_sql=false --dry_run "SELECT COUNT(*) FROM bhooklagi_$ME.orders_fast WHERE order_date = '2026-05-31'"

# Boss level (optional): 20x table so clustering shows up. Dry-run first!
bq query --use_legacy_sql=false --dry_run "
CREATE OR REPLACE TABLE bhooklagi_$ME.orders_x20
PARTITION BY order_date CLUSTER BY area AS
SELECT o.* REPLACE (CONCAT(o.order_id, '-', CAST(n AS STRING)) AS order_id)
FROM bhooklagi_$ME.orders_fast o CROSS JOIN UNNEST(GENERATE_ARRAY(1, 20)) AS n
WHERE o.order_date BETWEEN '2026-05-01' AND '2026-05-31'"
# remove --dry_run above to build it, then compare:
#   ... WHERE order_date = '2026-05-31'                       (partition only)
#   ... WHERE order_date = '2026-05-31' AND area = 'Bidholi'  (partition + cluster)

# Clean up
bq rm -f -t bhooklagi_$ME.orders_flat
bq rm -f -t bhooklagi_$ME.orders_x20 2>/dev/null; echo "cleaned"
