-- DE 2.3 - finished queries.
-- In the BigQuery console, replace $ME with your roll number first.
-- To print this file with your handle filled in:  sed "s/[$]ME/$ME/g" queries.sql

-- Step 3 check: 27379 orders, 2026-05-22 .. 2026-05-31
SELECT COUNT(*) AS orders,
       MIN(DATE(order_ts, 'Asia/Kolkata')) AS first_day,
       MAX(DATE(order_ts, 'Asia/Kolkata')) AS last_day
FROM bhooklagi_$ME.orders_nested;

-- Step 4: touch the array without unpacking it
SELECT order_id, area, item_count,
       ARRAY_LENGTH(items) AS lines,
       items[OFFSET(0)].item_name AS first_dish
FROM bhooklagi_$ME.orders_nested
ORDER BY order_id
LIMIT 5;

-- Step 4 check: 0 mismatches
SELECT COUNTIF(item_count != ARRAY_LENGTH(items)) AS mismatches
FROM bhooklagi_$ME.orders_nested;

-- Step 5: one row per dish line
SELECT o.order_id, o.area, item.item_name, item.qty, item.price
FROM bhooklagi_$ME.orders_nested AS o, UNNEST(o.items) AS item
ORDER BY o.order_id
LIMIT 6;

-- Step 6: the trap - rows after UNNEST vs real orders (27379)
SELECT COUNT(*) AS rows_after_unnest, COUNT(DISTINCT o.order_id) AS real_orders
FROM bhooklagi_$ME.orders_nested AS o, UNNEST(o.items) AS item;

-- Step 7: top 3 dishes per area (3 rows per area)
SELECT o.area, item.item_name, SUM(item.qty) AS qty_sold
FROM bhooklagi_$ME.orders_nested AS o, UNNEST(o.items) AS item
GROUP BY o.area, item.item_name
QUALIFY ROW_NUMBER() OVER (PARTITION BY o.area ORDER BY SUM(item.qty) DESC) <= 3
ORDER BY o.area, qty_sold DESC;

-- Step 8: Bidholi share on final night (19.9)
SELECT ROUND(100 * COUNTIF(area = 'Bidholi') / COUNT(*), 1) AS bidholi_share_pct
FROM bhooklagi_$ME.orders_nested
WHERE DATE(order_ts, 'Asia/Kolkata') = '2026-05-31';
