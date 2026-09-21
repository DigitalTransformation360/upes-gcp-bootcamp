-- DE 4.2 queries. In the BigQuery console, replace bhooklagi_ME with your dataset (bhooklagi_<roll number>).
-- From Cloud Shell, use the bq commands in commands.sh instead: they fill in $ME for you.

-- Watch it grow
SELECT
  COUNT(*) AS orders_so_far,
  FORMAT_TIMESTAMP('%H:%M', MAX(order_ts), 'Asia/Kolkata') AS match_clock_ist,
  TIMESTAMP_DIFF(CURRENT_TIMESTAMP(), MAX(published_at), SECOND) AS seconds_behind
FROM bhooklagi_ME.orders_live;

-- Busiest five minutes of the night
SELECT
  FORMAT_TIMESTAMP('%H:%M', TIMESTAMP_TRUNC(order_ts, MINUTE), 'Asia/Kolkata') AS minute_ist,
  COUNT(*) AS orders
FROM bhooklagi_ME.orders_live
WHERE order_id != 'TEST-001'
GROUP BY minute_ist
ORDER BY orders DESC
LIMIT 5;

-- Data Studio custom query (orders per minute, IST)
SELECT
  DATETIME_TRUNC(DATETIME(order_ts, 'Asia/Kolkata'), MINUTE) AS match_minute,
  COUNT(*) AS orders
FROM bhooklagi_ME.orders_live
WHERE order_id != 'TEST-001'
GROUP BY match_minute;

-- De-duplicated count (BigQuery subscriptions are at-least-once)
SELECT COUNT(DISTINCT order_id) AS unique_orders, COUNT(*) AS rows_written
FROM bhooklagi_ME.orders_live;
