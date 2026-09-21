-- DE 5.4 reference gold tables. Replace bhooklagi_team_01 with your $TEAM_DS.
-- Filters out the hand-published TEST-001 message from Starter kit C.

-- 1. area_demand: tonight (live) vs a normal evening (history, 7 PM onwards, days before the final)
CREATE OR REPLACE TABLE bhooklagi_team_01.area_demand AS
WITH live AS (
  SELECT area, COUNT(*) AS live_orders, ROUND(SUM(amount)) AS live_value_inr, MAX(order_ts) AS last_order_ts
  FROM bhooklagi_team_01.orders_live
  WHERE order_id != "TEST-001"
  GROUP BY area
),
normal_evening AS (
  SELECT area,
         ROUND(COUNT(*) / COUNT(DISTINCT DATE(order_ts, "Asia/Kolkata")), 0) AS normal_evening_orders
  FROM bhooklagi_team_01.orders_history
  WHERE DATE(order_ts, "Asia/Kolkata") < "2026-05-31"
    AND EXTRACT(HOUR FROM DATETIME(order_ts, "Asia/Kolkata")) >= 19
  GROUP BY area
)
SELECT
  n.area,
  n.normal_evening_orders,
  IFNULL(l.live_orders, 0) AS live_orders,
  l.live_value_inr,
  l.last_order_ts,
  ROUND(100 * IFNULL(l.live_orders, 0) / NULLIF(SUM(IFNULL(l.live_orders, 0)) OVER (), 0), 1) AS share_of_live_pct,
  ROUND(IFNULL(l.live_orders, 0) / NULLIF(n.normal_evening_orders, 0), 2) AS melt_ratio  -- > 1 = busier than normal
FROM normal_evening AS n
LEFT JOIN live AS l USING (area)
ORDER BY melt_ratio DESC;

-- 2. restaurant_leaderboard: tonight's top kitchens, with names from the shared reference table
CREATE OR REPLACE TABLE bhooklagi_team_01.restaurant_leaderboard AS
SELECT r.name AS restaurant, r.area, r.cuisine,
       COUNT(*) AS orders_tonight,
       ROUND(SUM(o.amount)) AS value_inr
FROM bhooklagi_team_01.orders_live AS o
JOIN shared.restaurants AS r USING (restaurant_id)
WHERE o.order_id != "TEST-001"
GROUP BY restaurant, r.area, r.cuisine
ORDER BY orders_tonight DESC
LIMIT 20;

-- 3. Masala: Bidholi's share, normal day vs final night (expect about 13.3% -> 19.9%)
SELECT
  IF(DATE(order_ts, "Asia/Kolkata") = "2026-05-31", "final night", "normal days") AS period,
  ROUND(100 * COUNTIF(area = "Bidholi") / COUNT(*), 2) AS bidholi_share_pct
FROM bhooklagi_team_01.orders_history
GROUP BY period;
-- Note: DATA-FACTS "normal" share is 13.26 - if your "normal days" number differs slightly,
-- check whether match days are included in your definition of normal.

-- 4. Protect one thing (Chai): masked customers for the TV
CREATE OR REPLACE VIEW bhooklagi_team_01.customers_masked AS
SELECT customer_id,
       CONCAT("XXXXXX", RIGHT(CAST(phone AS STRING), 4)) AS phone_masked,
       CONCAT(LEFT(email, 1), "***@", SPLIT(email, "@")[OFFSET(1)]) AS email_masked,
       area
FROM shared.customers;

-- 5. Tandoori: the six-then-spike (load ball_events first - see reference-chai.sh, last section)
WITH sixes AS (
  SELECT event_ts, CONCAT(CAST(innings AS STRING), ".", CAST(`over` AS STRING), ".", CAST(ball AS STRING)) AS ball_id
  FROM bhooklagi_team_01.ball_events
  WHERE is_six
),
final_orders AS (
  SELECT order_ts FROM bhooklagi_team_01.orders_history
  WHERE DATE(order_ts, "Asia/Kolkata") = "2026-05-31"
)
SELECT s.ball_id, s.event_ts,
  COUNTIF(o.order_ts >= TIMESTAMP_SUB(s.event_ts, INTERVAL 2 MINUTE) AND o.order_ts < s.event_ts) AS orders_2min_before,
  COUNTIF(o.order_ts >= s.event_ts AND o.order_ts < TIMESTAMP_ADD(s.event_ts, INTERVAL 2 MINUTE)) AS orders_2min_after
FROM sixes AS s CROSS JOIN final_orders AS o
GROUP BY s.ball_id, s.event_ts
ORDER BY s.event_ts;
-- Expect 27 rows (27 sixes in the final), with "after" usually well above "before".
