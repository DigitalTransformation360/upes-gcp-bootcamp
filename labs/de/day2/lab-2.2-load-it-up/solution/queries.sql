-- DE 2.2 - finished queries.
-- In Cloud Shell the guide runs these through  bq query --use_legacy_sql=false "$SQL"  so $ME is filled in.
-- In the BigQuery console, replace $ME with your roll number first.
-- To print this file with your handle filled in:  sed "s/[$]ME/$ME/g" queries.sql

-- Step 2 check: 78764
SELECT COUNT(*) AS orders FROM bhooklagi_$ME.orders_autodetect;

-- Step 5 check: 78764 orders, 39616354 rupees
SELECT COUNT(*) AS orders, SUM(amount) AS total_rupees FROM bhooklagi_$ME.orders;

-- Step 6: busiest days (top row 2026-05-31, 5200). Dry-run it first.
SELECT DATE(order_ts, 'Asia/Kolkata') AS order_day, COUNT(*) AS orders
FROM bhooklagi_$ME.orders
GROUP BY order_day
ORDER BY orders DESC
LIMIT 3;

-- Step 6 aside: timestamps are stored and shown in UTC (first value is on 2026-04-30 UTC)
SELECT MIN(order_ts) AS first_order_utc,
       DATETIME(MIN(order_ts), 'Asia/Kolkata') AS first_order_ist
FROM bhooklagi_$ME.orders;

-- Step 8: the time-bomb row loads fine with NUMERIC
SELECT order_id, amount FROM bhooklagi_$ME.orders_june_test;

-- Step 9: schemas side by side (8 rows)
SELECT column_name, table_name, data_type, is_nullable
FROM bhooklagi_$ME.INFORMATION_SCHEMA.COLUMNS
WHERE table_name IN ('orders', 'orders_autodetect')
  AND column_name IN ('order_id', 'order_ts', 'amount', 'rating')
ORDER BY column_name, table_name;

-- Extra: payment mix. Expect UPI 61.95, CARD 18.15, WALLET 11.89, COD 8.01
SELECT payment_method,
       COUNT(*) AS orders,
       ROUND(100 * COUNT(*) / SUM(COUNT(*)) OVER (), 2) AS pct
FROM bhooklagi_$ME.orders
GROUP BY payment_method
ORDER BY orders DESC;
