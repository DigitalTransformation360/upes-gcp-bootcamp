-- DE 5.3 solution. Replace r0000001 with your handle when running in the console.

-- 1. My 10 most expensive queries this week
SELECT
  FORMAT_TIMESTAMP("%a %H:%M", creation_time, "Asia/Kolkata") AS ran_at,
  ROUND(total_bytes_billed / POW(1024, 2), 1) AS mb_billed,
  ROUND(total_slot_ms / 1000, 1) AS slot_seconds,
  cache_hit,
  REGEXP_REPLACE(LEFT(query, 90), r"\s+", " ") AS query_start
FROM `region-asia-south1`.INFORMATION_SCHEMA.JOBS_BY_USER
WHERE creation_time > TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 7 DAY)
  AND job_type = "QUERY" AND statement_type != "SCRIPT"
ORDER BY total_bytes_billed DESC
LIMIT 10;

-- 3. Before (dry run only)
SELECT * FROM bhooklagi_r0000001.orders WHERE area = "Bidholi" ORDER BY order_ts DESC;

-- 4. After
CREATE OR REPLACE TABLE bhooklagi_r0000001.orders_by_day
PARTITION BY DATE(order_ts)
CLUSTER BY area
AS SELECT * FROM bhooklagi_r0000001.orders;

SELECT order_id, order_ts, amount, rider_id
FROM bhooklagi_r0000001.orders_by_day
WHERE order_ts >= TIMESTAMP("2026-05-31 00:00:00+05:30")
  AND order_ts <  TIMESTAMP("2026-06-01 00:00:00+05:30")
  AND area = "Bidholi";
-- Why "1-2 partitions": partitions are UTC days; an IST day spans two UTC dates.

-- ============================================================================================
-- TRAINER ONLY: class leaderboard (needs bigquery.jobs.listAll, e.g. roles/bigquery.resourceViewer
-- or BigQuery admin at project level). This is also the Boss-level answer.
SELECT
  REGEXP_EXTRACT(user_email, r"^[^@]+") AS who,
  COUNT(*) AS queries,
  ROUND(SUM(total_bytes_billed) / POW(1024, 3), 2) AS gib_billed,
  ROUND(100 * COUNTIF(cache_hit) / COUNT(*), 1) AS cache_hit_pct
FROM `region-asia-south1`.INFORMATION_SCHEMA.JOBS
WHERE creation_time > TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 7 DAY)
  AND job_type = "QUERY" AND statement_type != "SCRIPT"
GROUP BY who
ORDER BY gib_billed DESC
LIMIT 5;
-- Boss answer: students lack bigquery.jobs.listAll. Granting resourceViewer to 65 people would let
-- everyone read everyone's query text (which can contain data values) - least privilege says no.
-- Show the leaderboard on the projector instead, with handles, not full e-mails.
