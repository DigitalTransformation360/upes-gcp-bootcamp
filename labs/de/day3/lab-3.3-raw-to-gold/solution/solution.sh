#!/usr/bin/env bash
# DE 3.3 — Raw to gold: full solution. Cloud Shell, with $ME, $PROJECT_ID, $REGION set.
set -u
Q="bq query --use_legacy_sql=false"

# 1. catch-up
bq show bhooklagi_$ME >/dev/null 2>&1 || bq --location=$REGION mk --dataset bhooklagi_$ME
bq show bhooklagi_$ME.orders >/dev/null 2>&1 || bq --location=$REGION load --source_format=CSV --skip_leading_rows=1 \
  bhooklagi_$ME.orders "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv" \
  order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INTEGER,amount:INTEGER,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:INTEGER,delivered_min:INTEGER,is_late:BOOLEAN,rating:INTEGER,channel:STRING

# 2. bronze
bq --location=$REGION load --replace --source_format=CSV --skip_leading_rows=1 \
  bhooklagi_$ME.orders_bronze gs://upes-de-shared/bhooklagi/orders_dirty.csv \
  order_id:STRING,order_ts:STRING,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:STRING,amount:STRING,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:STRING,delivered_min:STRING,is_late:STRING,rating:STRING,channel:STRING

# 3. detective
$Q "
SELECT
  COUNT(*)                                                 AS total_rows,
  COUNT(DISTINCT order_id)                                 AS distinct_orders,
  COUNTIF(area IS NULL OR TRIM(area) = '')                 AS blank_area,
  COUNTIF(SAFE_CAST(amount AS INT64) < 0)                  AS negative_amount,
  COUNTIF(rating = 'NA')                                   AS na_rating,
  COUNTIF(REGEXP_CONTAINS(order_ts, r'^[0-9]{2}/'))        AS ddmmyyyy_dates,
  COUNTIF(payment_method <> UPPER(payment_method))         AS lowercase_payment
FROM bhooklagi_$ME.orders_bronze"

# 4. silver
$Q "
CREATE OR REPLACE TABLE bhooklagi_$ME.orders_silver AS
WITH typed AS (
  SELECT
    TRIM(order_id) AS order_id,
    COALESCE(
      SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S%Ez', order_ts),
      SAFE.PARSE_TIMESTAMP('%d/%m/%Y %H:%M:%S', order_ts, 'Asia/Kolkata')) AS order_ts,
    customer_id,
    restaurant_id,
    NULLIF(TRIM(area), '') AS area,
    SAFE_CAST(item_count AS INT64) AS item_count,
    ABS(SAFE_CAST(amount AS INT64)) AS amount,
    UPPER(TRIM(payment_method)) AS payment_method,
    NULLIF(promo_code, '') AS promo_code,
    rider_id,
    SAFE_CAST(promised_min AS INT64) AS promised_min,
    SAFE_CAST(delivered_min AS INT64) AS delivered_min,
    SAFE_CAST(is_late AS BOOL) AS is_late,
    SAFE_CAST(NULLIF(rating, 'NA') AS INT64) AS rating,
    channel
  FROM bhooklagi_$ME.orders_bronze
),
deduped AS (
  SELECT * EXCEPT (rn) FROM (
    SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY order_ts) AS rn FROM typed)
  WHERE rn = 1
)
SELECT d.order_id, d.order_ts, d.customer_id, d.restaurant_id,
       COALESCE(d.area, r.area) AS area,
       d.item_count, d.amount, d.payment_method, d.promo_code, d.rider_id,
       d.promised_min, d.delivered_min, d.is_late, d.rating, d.channel
FROM deduped d
LEFT JOIN shared.restaurants r USING (restaurant_id)"

$Q "
SELECT COUNT(*) AS silver_rows, COUNT(DISTINCT order_id) AS distinct_orders,
       COUNTIF(area IS NULL) AS blank_area, COUNTIF(amount < 0) AS negative_amount,
       COUNTIF(order_ts IS NULL) AS bad_dates,
       COUNTIF(payment_method NOT IN ('UPI', 'CARD', 'WALLET', 'COD')) AS odd_payments
FROM bhooklagi_$ME.orders_silver"

# 5. orders_clean without 24 May
$Q "
CREATE OR REPLACE TABLE bhooklagi_$ME.orders_clean
CLUSTER BY order_id AS
SELECT * FROM bhooklagi_$ME.orders
WHERE DATE(order_ts, 'Asia/Kolkata') <> '2026-05-24'"

# 6 + 7. MERGE silver (run twice; second run affects 0 rows)
for i in 1 2; do
$Q "
MERGE bhooklagi_$ME.orders_clean T
USING bhooklagi_$ME.orders_silver S
ON T.order_id = S.order_id
WHEN MATCHED AND T.rating IS NULL AND S.rating IS NOT NULL THEN
  UPDATE SET rating = S.rating
WHEN NOT MATCHED THEN
  INSERT ROW"
done

# 8. late updates from Day 2 orders
$Q "
MERGE bhooklagi_$ME.orders_clean T
USING (SELECT * FROM bhooklagi_$ME.orders
       WHERE DATE(order_ts, 'Asia/Kolkata') = '2026-05-24') S
ON T.order_id = S.order_id
WHEN MATCHED AND T.rating IS NULL AND S.rating IS NOT NULL THEN
  UPDATE SET rating = S.rating
WHEN NOT MATCHED THEN
  INSERT ROW"
$Q "
SELECT COUNT(*) AS total, COUNTIF(DATE(order_ts, 'Asia/Kolkata') = '2026-05-24') AS may_24,
       SUM(amount) AS revenue
FROM bhooklagi_$ME.orders_clean"                               # 78764 / 3499 / 39616354
# extra proof (optional): the two tables are identical
$Q "SELECT COUNT(*) AS differences FROM (SELECT * FROM bhooklagi_$ME.orders EXCEPT DISTINCT SELECT * FROM bhooklagi_$ME.orders_clean)"   # 0

# 9. gold: restaurant_leaderboard
$Q "
CREATE OR REPLACE TABLE bhooklagi_$ME.restaurant_leaderboard AS
SELECT r.restaurant_id, r.name, r.area, r.cuisine,
       COUNT(o.order_id)                     AS orders,
       IFNULL(SUM(o.amount), 0)              AS revenue,
       ROUND(AVG(o.rating), 2)               AS avg_rating,
       ROUND(100 * COUNTIF(o.is_late) / NULLIF(COUNT(o.order_id), 0), 1) AS late_pct,
       RANK() OVER (ORDER BY IFNULL(SUM(o.amount), 0) DESC) AS revenue_rank
FROM shared.restaurants r
LEFT JOIN bhooklagi_$ME.orders_clean o USING (restaurant_id)
GROUP BY r.restaurant_id, r.name, r.area, r.cuisine"

# 10. gold: area_demand
$Q "
CREATE OR REPLACE TABLE bhooklagi_$ME.area_demand AS
WITH daily AS (
  SELECT DATE(order_ts, 'Asia/Kolkata') AS order_date, area,
         COUNT(*) AS orders, SUM(amount) AS revenue
  FROM bhooklagi_$ME.orders_clean
  GROUP BY order_date, area)
SELECT d.order_date, d.area, d.orders, d.revenue,
       ROUND(100 * d.orders / SUM(d.orders) OVER (PARTITION BY d.order_date), 1) AS share_of_day_pct,
       m.match_id IS NOT NULL AS is_match_day
FROM daily d
LEFT JOIN shared.matches m ON m.match_date = d.order_date"
$Q "SELECT area, orders, share_of_day_pct, is_match_day FROM bhooklagi_$ME.area_demand WHERE order_date = '2026-05-31' ORDER BY orders DESC LIMIT 3"

# Boss level
$Q "
CREATE OR REPLACE TABLE bhooklagi_$ME.payment_mix_by_area AS
SELECT area, payment_method, COUNT(*) AS orders,
       ROUND(100 * COUNT(*) / SUM(COUNT(*)) OVER (PARTITION BY area), 2) AS share_pct
FROM bhooklagi_$ME.orders_clean
GROUP BY area, payment_method"
$Q "SELECT payment_method, ROUND(100 * COUNT(*) / SUM(COUNT(*)) OVER (), 2) AS city_pct FROM bhooklagi_$ME.orders_clean GROUP BY payment_method ORDER BY city_pct DESC"

# Clean up
bq rm -f -t bhooklagi_$ME.orders_bronze
bq rm -f -t bhooklagi_$ME.orders_silver
