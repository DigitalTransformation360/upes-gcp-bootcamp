#!/usr/bin/env bash
# DE 3.2 — Make the dashboard instant: full solution. Cloud Shell, with $ME, $PROJECT_ID, $REGION set.
set -u

# 1. catch-up
bq show bhooklagi_$ME >/dev/null 2>&1 || bq --location=$REGION mk --dataset bhooklagi_$ME
bq show bhooklagi_$ME.orders >/dev/null 2>&1 || bq --location=$REGION load --source_format=CSV --skip_leading_rows=1 \
  bhooklagi_$ME.orders "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv" \
  order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INTEGER,amount:INTEGER,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:INTEGER,delivered_min:INTEGER,is_late:BOOLEAN,rating:INTEGER,channel:STRING

# 2. query cache: same text twice, then receipts
for i in 1 2; do
  bq query --use_legacy_sql=false --label=lab:de32 "
  SELECT DATE(order_ts, 'Asia/Kolkata') AS order_date, area, COUNT(*) AS orders
  FROM bhooklagi_$ME.orders
  GROUP BY order_date, area
  ORDER BY order_date DESC, orders DESC
  LIMIT 5"
done
bq query --use_legacy_sql=false '
SELECT creation_time, cache_hit, total_bytes_processed
FROM `region-asia-south1`.INFORMATION_SCHEMA.JOBS_BY_USER
WHERE creation_time > TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 10 MINUTE)
  AND EXISTS (SELECT 1 FROM UNNEST(labels) l WHERE l.key = "lab" AND l.value = "de32")
ORDER BY creation_time DESC
LIMIT 2'

# 3. exact vs approximate
bq query --use_legacy_sql=false "
SELECT area,
       COUNT(DISTINCT customer_id)        AS exact_customers,
       APPROX_COUNT_DISTINCT(customer_id) AS approx_customers,
       APPROX_COUNT_DISTINCT(customer_id) - COUNT(DISTINCT customer_id) AS diff
FROM bhooklagi_$ME.orders
GROUP BY area
ORDER BY exact_customers DESC"

# 4. dashboard copy
bq cp -f bhooklagi_$ME.orders bhooklagi_$ME.orders_dash

# 5. materialised view
bq query --use_legacy_sql=false "
CREATE MATERIALIZED VIEW bhooklagi_$ME.mv_area_daily
OPTIONS (enable_refresh = TRUE, refresh_interval_minutes = 30)
AS
SELECT DATE(order_ts, 'Asia/Kolkata') AS order_date,
       area,
       COUNT(*)                           AS orders,
       SUM(amount)                        AS revenue,
       COUNTIF(is_late)                   AS late_orders,
       APPROX_COUNT_DISTINCT(customer_id) AS customers
FROM bhooklagi_$ME.orders_dash
GROUP BY order_date, area"
bq query --use_legacy_sql=false "SELECT SUM(orders) AS final_night FROM bhooklagi_$ME.mv_area_daily WHERE order_date = '2026-05-31'"   # 5200

# 6. bytes: base vs MV
bq query --use_legacy_sql=false --dry_run "
SELECT DATE(order_ts, 'Asia/Kolkata') AS order_date, area, COUNT(*) AS orders
FROM bhooklagi_$ME.orders_dash GROUP BY order_date, area"
bq query --use_legacy_sql=false --dry_run "SELECT order_date, area, orders FROM bhooklagi_$ME.mv_area_daily"

# 7. freshness
bq query --use_legacy_sql=false "SELECT orders FROM bhooklagi_$ME.mv_area_daily WHERE order_date = '2026-05-31' AND area = 'Bidholi'"
bq query --use_legacy_sql=false "
INSERT INTO bhooklagi_$ME.orders_dash
  (order_id, order_ts, customer_id, restaurant_id, area, item_count, amount, payment_method, is_late, channel)
VALUES ('TEST-$ME', TIMESTAMP '2026-05-31 21:00:00+05:30', 'C00001', 'R0002', 'Bidholi', 1, 199, 'UPI', FALSE, 'app')"
bq query --use_legacy_sql=false "SELECT orders FROM bhooklagi_$ME.mv_area_daily WHERE order_date = '2026-05-31' AND area = 'Bidholi'"   # +1

# 8. Data Studio: Console steps only (see README).

# Boss level sketch (orders_fast comes from DE 3.1)
# bq query --use_legacy_sql=false "
# CREATE MATERIALIZED VIEW bhooklagi_$ME.mv_area_daily_p
# PARTITION BY order_date
# OPTIONS (enable_refresh = TRUE)
# AS SELECT order_date, area, COUNT(*) AS orders, SUM(amount) AS revenue
# FROM bhooklagi_$ME.orders_fast GROUP BY order_date, area"

# Clean up (end of day)
bq rm -f -t bhooklagi_$ME.mv_area_daily
bq rm -f -t bhooklagi_$ME.mv_area_daily_p 2>/dev/null
bq rm -f -t bhooklagi_$ME.orders_dash
