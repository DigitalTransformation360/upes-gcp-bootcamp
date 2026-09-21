-- DE 4.3 — the six-then-spike reveal.
-- In the BigQuery console, replace bhooklagi_ME with your dataset (bhooklagi_<roll number>).
-- From Cloud Shell use the README's bq commands: they fill in $ME and escape the backticks.

-- 1. Sanity checks
SELECT SUM(orders) AS total,                                             -- 5200
       ROUND(100 * SUM(IF(area = 'Bidholi', orders, 0)) / SUM(orders), 1) AS bidholi_pct   -- 19.9
FROM bhooklagi_ME.orders_per_minute;

SELECT COUNT(*) AS balls, COUNTIF(is_six) AS sixes                       -- 240, 27
FROM bhooklagi_ME.ball_events;

-- 2. Orders per minute in overs with and without a six
WITH overs AS (
  SELECT innings, `over` AS over_no, MIN(event_ts) AS over_start, COUNTIF(is_six) AS sixes
  FROM bhooklagi_ME.ball_events
  GROUP BY innings, over_no),
bounded AS (
  SELECT *, LEAD(over_start) OVER (ORDER BY over_start) AS next_start FROM overs),
per_over AS (
  SELECT b.innings, b.over_no, b.sixes, SUM(o.orders) AS orders,
         TIMESTAMP_DIFF(b.next_start, b.over_start, SECOND) / 60 AS minutes
  FROM bounded b
  JOIN bhooklagi_ME.orders_per_minute o
    ON o.window_start >= TIMESTAMP_TRUNC(b.over_start, MINUTE) AND o.window_start < b.next_start
  WHERE b.next_start IS NOT NULL
  GROUP BY b.innings, b.over_no, b.sixes, minutes)
SELECT IF(sixes > 0, 'over with a six', 'no six') AS over_type,
       COUNT(*) AS overs,
       ROUND(SUM(orders) / SUM(minutes), 1) AS orders_per_minute
FROM per_over
GROUP BY over_type;

-- 3. Three minutes before vs after each six
SELECT FORMAT_TIMESTAMP('%H:%M', s.event_ts, 'Asia/Kolkata') AS six_at_ist, s.batter,
  SUM(IF(o.window_start < TIMESTAMP_TRUNC(s.event_ts, MINUTE), o.orders, 0)) AS before_3_min,
  SUM(IF(o.window_start > TIMESTAMP_TRUNC(s.event_ts, MINUTE), o.orders, 0)) AS after_3_min
FROM bhooklagi_ME.ball_events s
JOIN bhooklagi_ME.orders_per_minute o
  ON o.window_start BETWEEN TIMESTAMP_SUB(TIMESTAMP_TRUNC(s.event_ts, MINUTE), INTERVAL 3 MINUTE)
                        AND TIMESTAMP_ADD(TIMESTAMP_TRUNC(s.event_ts, MINUTE), INTERVAL 3 MINUTE)
WHERE s.is_six
GROUP BY six_at_ist, s.batter, s.event_ts
ORDER BY s.event_ts;

-- 4. The same reveal on the trainer's LIVE table (streaming rows are partial counts: SUM first)
WITH live AS (
  SELECT window_start, SUM(orders) AS orders
  FROM shared.orders_per_minute_live
  GROUP BY window_start),
overs AS (
  SELECT innings, `over` AS over_no, MIN(event_ts) AS over_start, COUNTIF(is_six) AS sixes
  FROM bhooklagi_ME.ball_events
  GROUP BY innings, over_no),
bounded AS (
  SELECT *, LEAD(over_start) OVER (ORDER BY over_start) AS next_start FROM overs),
per_over AS (
  SELECT b.over_no, b.sixes, SUM(l.orders) AS orders,
         TIMESTAMP_DIFF(b.next_start, b.over_start, SECOND) / 60 AS minutes
  FROM bounded b
  JOIN live l
    ON l.window_start >= TIMESTAMP_TRUNC(b.over_start, MINUTE) AND l.window_start < b.next_start
  WHERE b.next_start IS NOT NULL
  GROUP BY b.innings, b.over_no, b.sixes, minutes)
SELECT IF(sixes > 0, 'over with a six', 'no six') AS over_type,
       COUNT(*) AS overs,
       ROUND(SUM(orders) / SUM(minutes), 1) AS orders_per_minute
FROM per_over
GROUP BY over_type;
