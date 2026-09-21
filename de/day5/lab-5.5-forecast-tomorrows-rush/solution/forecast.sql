-- DE 5.5 solution (replace r0000001 with your handle in the console)

CREATE OR REPLACE TABLE bhooklagi_r0000001.orders_hourly AS
WITH spine AS (
  SELECT hour_ts
  FROM UNNEST(GENERATE_TIMESTAMP_ARRAY(
    TIMESTAMP("2026-05-01 00:00:00+05:30"),
    TIMESTAMP("2026-05-31 23:00:00+05:30"),
    INTERVAL 1 HOUR)) AS hour_ts
),
counts AS (
  SELECT TIMESTAMP_TRUNC(order_ts, HOUR, "Asia/Kolkata") AS hour_ts, COUNT(*) AS orders
  FROM bhooklagi_r0000001.orders
  GROUP BY hour_ts
)
SELECT s.hour_ts, IFNULL(c.orders, 0) AS orders
FROM spine AS s LEFT JOIN counts AS c USING (hour_ts);
-- expect 744 rows, SUM 78764, MAX 1212

CREATE OR REPLACE MODEL bhooklagi_r0000001.rush_forecast
OPTIONS (model_type = "ARIMA_PLUS", time_series_timestamp_col = "hour_ts",
         time_series_data_col = "orders", data_frequency = "HOURLY",
         holiday_region = "IN", auto_arima = TRUE, horizon = 48) AS
SELECT hour_ts, orders FROM bhooklagi_r0000001.orders_hourly
WHERE hour_ts < TIMESTAMP("2026-05-31 00:00:00+05:30");

SELECT * FROM ML.ARIMA_EVALUATE(MODEL bhooklagi_r0000001.rush_forecast);

-- Optional: see trend / daily seasonality / spikes separately
SELECT * FROM ML.EXPLAIN_FORECAST(MODEL bhooklagi_r0000001.rush_forecast,
                                  STRUCT(24 AS horizon, 0.9 AS confidence_level));

WITH f AS (
  SELECT forecast_timestamp AS hour_ts, ROUND(forecast_value) AS forecast,
         ROUND(prediction_interval_upper_bound) AS high_90
  FROM ML.FORECAST(MODEL bhooklagi_r0000001.rush_forecast, STRUCT(24 AS horizon, 0.9 AS confidence_level))
)
SELECT FORMAT_TIMESTAMP("%H:%M", f.hour_ts, "Asia/Kolkata") AS hour_ist,
       f.forecast, f.high_90, a.orders AS actual,
       IF(a.orders > f.high_90, "OUTSIDE BAND", "") AS verdict
FROM f JOIN bhooklagi_r0000001.orders_hourly AS a USING (hour_ts)
ORDER BY f.hour_ts;
-- expect actual = 1212 at 20:00
