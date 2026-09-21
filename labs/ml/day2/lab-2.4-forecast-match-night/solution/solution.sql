-- ML 2.4 — Forecast match night — finished SQL
-- Prerequisite: Step 0's bq load has run (bhooklagi_$ME.orders has 78764 rows).
-- Run from Cloud Shell:
--   sed 's/\$ME/'"$ME"'/g' solution.sql | bq query --use_legacy_sql=false
-- A script shows only the last statement's result; run the SELECTs one by one to see each.

-- Step 1: zero-filled hourly series in IST
CREATE OR REPLACE TABLE bhooklagi_$ME.hourly_orders AS
WITH all_hours AS (
  SELECT DATETIME(t) AS hour_ist
  FROM UNNEST(GENERATE_TIMESTAMP_ARRAY(TIMESTAMP '2026-05-01 00:00:00', TIMESTAMP '2026-05-31 23:00:00', INTERVAL 1 HOUR)) AS t
),
counts AS (
  SELECT DATETIME_TRUNC(DATETIME(order_ts, 'Asia/Kolkata'), HOUR) AS hour_ist, COUNT(*) AS orders
  FROM bhooklagi_$ME.orders
  GROUP BY hour_ist
)
SELECT a.hour_ist, COALESCE(c.orders, 0) AS orders
FROM all_hours AS a
LEFT JOIN counts AS c ON c.hour_ist = a.hour_ist;

SELECT COUNT(*) AS hours, SUM(orders) AS orders, COUNTIF(orders = 0) AS empty_hours, MAX(orders) AS peak
FROM bhooklagi_$ME.hourly_orders;

-- Step 2: daily view
SELECT DATE(h.hour_ist) AS day, FORMAT_DATE('%a', DATE(h.hour_ist)) AS dow,
       SUM(h.orders) AS orders, MAX(h.orders) AS busiest_hour,
       IF(m.match_date IS NULL, '', 'match') AS match
FROM bhooklagi_$ME.hourly_orders AS h
LEFT JOIN shared.matches AS m ON m.match_date = DATE(h.hour_ist)
GROUP BY day, dow, match
ORDER BY day;

-- Step 3: ARIMA_PLUS on 1–30 May
CREATE OR REPLACE MODEL bhooklagi_$ME.match_forecast
OPTIONS (model_type = 'ARIMA_PLUS', time_series_timestamp_col = 'hour_ist', time_series_data_col = 'orders',
         data_frequency = 'HOURLY', horizon = 24, auto_arima = TRUE, decompose_time_series = TRUE) AS
SELECT hour_ist, orders
FROM bhooklagi_$ME.hourly_orders
WHERE hour_ist < DATETIME '2026-05-31 00:00:00';

-- Step 4
SELECT non_seasonal_p, non_seasonal_d, non_seasonal_q, has_drift, seasonal_periods, ROUND(AIC, 1) AS aic
FROM ML.ARIMA_EVALUATE(MODEL bhooklagi_$ME.match_forecast);

-- Step 5: forecast vs actual (join on forecast_timestamp: VERIFY-ON-GCP)
SELECT EXTRACT(HOUR FROM DATETIME(f.forecast_timestamp)) AS hour,
       ROUND(f.forecast_value) AS forecast,
       ROUND(f.prediction_interval_lower_bound) AS low,
       ROUND(f.prediction_interval_upper_bound) AS high,
       h.orders AS actual,
       CASE WHEN h.orders > f.prediction_interval_upper_bound THEN 'above band'
            WHEN h.orders < f.prediction_interval_lower_bound THEN 'below band'
            ELSE 'inside' END AS verdict
FROM ML.FORECAST(MODEL bhooklagi_$ME.match_forecast, STRUCT(24 AS horizon, 0.9 AS confidence_level)) AS f
JOIN bhooklagi_$ME.hourly_orders AS h ON h.hour_ist = DATETIME(f.forecast_timestamp)
ORDER BY hour;

-- Step 6: decomposition of the 24 May match evening
SELECT EXTRACT(HOUR FROM DATETIME(time_series_timestamp)) AS hour, time_series_data AS actual,
       ROUND(trend) AS trend, ROUND(seasonal_period_daily) AS daily, ROUND(seasonal_period_weekly) AS weekly,
       ROUND(spikes_and_dips) AS spikes_and_dips
FROM ML.EXPLAIN_FORECAST(MODEL bhooklagi_$ME.match_forecast, STRUCT(24 AS horizon, 0.9 AS confidence_level))
WHERE time_series_type = 'history'
  AND DATETIME(time_series_timestamp) BETWEEN DATETIME '2026-05-24 17:00:00' AND DATETIME '2026-05-24 23:00:00'
ORDER BY hour;

-- Boss level: tell the model about matches (ARIMA_PLUS_XREG; argument order of ML.FORECAST: VERIFY-ON-GCP)
CREATE OR REPLACE MODEL bhooklagi_$ME.match_forecast_xreg
OPTIONS (model_type = 'ARIMA_PLUS_XREG', time_series_timestamp_col = 'hour_ist', time_series_data_col = 'orders',
         data_frequency = 'HOURLY', horizon = 24, auto_arima = TRUE) AS
SELECT h.hour_ist, h.orders,
       IF(m.match_date IS NOT NULL AND EXTRACT(HOUR FROM h.hour_ist) BETWEEN 19 AND 23, 1, 0) AS is_match_hour
FROM bhooklagi_$ME.hourly_orders AS h
LEFT JOIN shared.matches AS m ON m.match_date = DATE(h.hour_ist)
WHERE h.hour_ist < DATETIME '2026-05-31 00:00:00';

SELECT EXTRACT(HOUR FROM DATETIME(f.forecast_timestamp)) AS hour,
       ROUND(f.forecast_value) AS forecast,
       ROUND(f.prediction_interval_upper_bound) AS high,
       h.orders AS actual,
       h.orders > f.prediction_interval_upper_bound AS above_band
FROM ML.FORECAST(
       MODEL bhooklagi_$ME.match_forecast_xreg,
       STRUCT(24 AS horizon, 0.9 AS confidence_level),
       (SELECT h2.hour_ist,
               IF(m2.match_date IS NOT NULL AND EXTRACT(HOUR FROM h2.hour_ist) BETWEEN 19 AND 23, 1, 0) AS is_match_hour
        FROM bhooklagi_$ME.hourly_orders AS h2
        LEFT JOIN shared.matches AS m2 ON m2.match_date = DATE(h2.hour_ist)
        WHERE DATE(h2.hour_ist) = '2026-05-31')) AS f
JOIN bhooklagi_$ME.hourly_orders AS h ON h.hour_ist = DATETIME(f.forecast_timestamp)
ORDER BY hour;

-- Clean up (keep match_forecast and hourly_orders)
DROP MODEL IF EXISTS bhooklagi_$ME.match_forecast_xreg;
