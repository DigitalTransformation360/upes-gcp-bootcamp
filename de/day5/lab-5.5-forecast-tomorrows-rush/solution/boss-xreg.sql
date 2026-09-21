-- DE 5.5 Boss level: tell the model when there is a match.
-- ⚠️ VERIFY-ON-GCP: ARIMA_PLUS_XREG option names and that data_frequency/holiday_region are accepted with XREG.
-- shared.matches was loaded with --autodetect; if match_date came in as STRING, wrap it in DATE(...).

CREATE OR REPLACE TABLE bhooklagi_r0000001.orders_hourly_x AS
SELECT h.hour_ts, h.orders,
       IF(DATE(h.hour_ts, "Asia/Kolkata") IN (SELECT DATE(match_date) FROM shared.matches), 1, 0) AS is_match
FROM bhooklagi_r0000001.orders_hourly AS h;

-- 8 match days in May including the final: check
SELECT COUNT(DISTINCT DATE(hour_ts, "Asia/Kolkata")) AS match_days
FROM bhooklagi_r0000001.orders_hourly_x WHERE is_match = 1;

CREATE OR REPLACE MODEL bhooklagi_r0000001.rush_forecast_x
OPTIONS (model_type = "ARIMA_PLUS_XREG", time_series_timestamp_col = "hour_ts",
         time_series_data_col = "orders", data_frequency = "HOURLY", auto_arima = TRUE) AS
SELECT hour_ts, orders, is_match
FROM bhooklagi_r0000001.orders_hourly_x
WHERE hour_ts < TIMESTAMP("2026-05-31 00:00:00+05:30");

-- The third argument: future values of the regressor (we KNOW 31 May is a match day - it is on the fixture list)
WITH f AS (
  SELECT forecast_timestamp AS hour_ts, ROUND(forecast_value) AS forecast,
         ROUND(prediction_interval_upper_bound) AS high_90
  FROM ML.FORECAST(
    MODEL bhooklagi_r0000001.rush_forecast_x,
    STRUCT(24 AS horizon, 0.9 AS confidence_level),
    (SELECT hour_ts, is_match FROM bhooklagi_r0000001.orders_hourly_x
     WHERE hour_ts >= TIMESTAMP("2026-05-31 00:00:00+05:30")))
)
SELECT FORMAT_TIMESTAMP("%H:%M", f.hour_ts, "Asia/Kolkata") AS hour_ist,
       f.forecast, f.high_90, a.orders AS actual
FROM f JOIN bhooklagi_r0000001.orders_hourly AS a USING (hour_ts)
WHERE EXTRACT(HOUR FROM f.hour_ts AT TIME ZONE "Asia/Kolkata") BETWEEN 17 AND 23
ORDER BY f.hour_ts;
-- Expected lesson: the gap at 20:00 shrinks (the model now expects a match-night bump), but the
-- FINAL is still bigger than any league match - "is_match" does not say "is_final".
-- Clean up: DROP MODEL bhooklagi_r0000001.rush_forecast_x; DROP TABLE bhooklagi_r0000001.orders_hourly_x;
