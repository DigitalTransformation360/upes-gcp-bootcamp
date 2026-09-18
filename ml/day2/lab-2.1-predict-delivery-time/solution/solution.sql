-- ML 2.1 — Predict delivery time — finished SQL
-- Prerequisite: Step 0's bq load has run (bhooklagi_$ME.orders has 78764 rows).
-- Run the whole file from Cloud Shell (replaces $ME with your roll number, runs as one script):
--   sed 's/\$ME/'"$ME"'/g' solution.sql | bq query --use_legacy_sql=false
-- A script shows only the last statement's result; run the SELECTs one by one to see each.

-- Step 0: features view
CREATE OR REPLACE VIEW bhooklagi_$ME.order_features AS
SELECT
  o.order_id,
  o.customer_id,
  o.restaurant_id,
  DATE(o.order_ts, 'Asia/Kolkata')                          AS order_date,
  EXTRACT(HOUR FROM o.order_ts AT TIME ZONE 'Asia/Kolkata') AS hour,
  FORMAT_DATE('%a', DATE(o.order_ts, 'Asia/Kolkata'))       AS day_of_week,
  o.area,
  m.match_date IS NOT NULL                                  AS is_match_day,
  o.item_count,
  r.avg_prep_min,
  r.is_veg_only,
  o.amount,
  COALESCE(o.promo_code, '') != ''                          AS used_promo,
  o.promised_min,
  o.delivered_min,
  o.is_late
FROM bhooklagi_$ME.orders AS o
JOIN shared.restaurants AS r ON r.restaurant_id = o.restaurant_id
LEFT JOIN shared.matches AS m ON m.match_date = DATE(o.order_ts, 'Asia/Kolkata');

-- Step 1: the label
SELECT MIN(delivered_min) AS fastest, APPROX_QUANTILES(delivered_min, 4) AS quartiles,
       MAX(delivered_min) AS slowest, ROUND(AVG(delivered_min), 1) AS avg_min
FROM bhooklagi_$ME.order_features
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24';

-- Step 2: lazy baseline
WITH train_avg AS (
  SELECT AVG(delivered_min) AS guess
  FROM bhooklagi_$ME.order_features
  WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24'
)
SELECT ROUND(AVG(ABS(delivered_min - guess)), 2) AS lazy_mae
FROM bhooklagi_$ME.order_features, train_avg
WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30';

-- Step 3: linear regression
CREATE OR REPLACE MODEL bhooklagi_$ME.eta_model_linear
OPTIONS (model_type = 'LINEAR_REG', input_label_cols = ['delivered_min'], data_split_method = 'NO_SPLIT') AS
SELECT hour, day_of_week, area, is_match_day, item_count, avg_prep_min, delivered_min
FROM bhooklagi_$ME.order_features
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24';

-- Step 4: boosted tree regressor
CREATE OR REPLACE MODEL bhooklagi_$ME.eta_model
OPTIONS (model_type = 'BOOSTED_TREE_REGRESSOR', input_label_cols = ['delivered_min'],
         data_split_method = 'NO_SPLIT', max_iterations = 50) AS
SELECT hour, day_of_week, area, is_match_day, item_count, avg_prep_min, delivered_min
FROM bhooklagi_$ME.order_features
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24';

-- Step 5: evaluate both on 25–30 May
SELECT 'linear' AS model, ROUND(mean_absolute_error, 2) AS mae, ROUND(SQRT(mean_squared_error), 2) AS rmse, ROUND(r2_score, 3) AS r2
FROM ML.EVALUATE(MODEL bhooklagi_$ME.eta_model_linear,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'))
UNION ALL
SELECT 'boosted_tree', ROUND(mean_absolute_error, 2), ROUND(SQRT(mean_squared_error), 2), ROUND(r2_score, 3)
FROM ML.EVALUATE(MODEL bhooklagi_$ME.eta_model,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'));

-- Step 6: predict
SELECT order_id, area, hour, is_match_day, item_count,
       ROUND(predicted_delivered_min, 1) AS predicted_min, delivered_min AS actual_min, promised_min AS app_promised_min
FROM ML.PREDICT(MODEL bhooklagi_$ME.eta_model,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date = '2026-05-30'))
ORDER BY order_id
LIMIT 10;

-- Boss level: the app's own promise as a "model"
SELECT 'app_promised_min' AS model, ROUND(AVG(ABS(delivered_min - promised_min)), 2) AS mae
FROM bhooklagi_$ME.order_features
WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30';

-- Boss level: hour as a category in the linear model
CREATE OR REPLACE MODEL bhooklagi_$ME.eta_model_linear_hourcat
OPTIONS (model_type = 'LINEAR_REG', input_label_cols = ['delivered_min'], data_split_method = 'NO_SPLIT') AS
SELECT CAST(hour AS STRING) AS hour, day_of_week, area, is_match_day, item_count, avg_prep_min, delivered_min
FROM bhooklagi_$ME.order_features
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24';

SELECT ROUND(mean_absolute_error, 2) AS mae
FROM ML.EVALUATE(MODEL bhooklagi_$ME.eta_model_linear_hourcat,
  (SELECT * EXCEPT (hour), CAST(hour AS STRING) AS hour
   FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'));

-- Clean up
DROP MODEL IF EXISTS bhooklagi_$ME.eta_model_linear;
DROP MODEL IF EXISTS bhooklagi_$ME.eta_model_linear_hourcat;
