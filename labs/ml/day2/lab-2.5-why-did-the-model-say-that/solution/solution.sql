-- ML 2.5 — Bonus: Why did the model say that? — finished SQL
-- Prerequisite: order_features view exists and eta_model was trained in ML 2.1.
-- Run from Cloud Shell:
--   sed 's/\$ME/'"$ME"'/g' solution.sql | bq query --use_legacy_sql=false
-- A script stops at the first error: Step 2 is EXPECTED to fail, so it is commented out here.

-- Step 1: local explanations
SELECT order_id, area, hour, is_match_day, item_count, avg_prep_min,
       ROUND(baseline_prediction_value, 1) AS baseline,
       ROUND(predicted_delivered_min, 1) AS predicted,
       ARRAY(SELECT AS STRUCT feature, ROUND(attribution, 2) AS minutes FROM UNNEST(top_feature_attributions)) AS why
FROM ML.EXPLAIN_PREDICT(MODEL bhooklagi_$ME.eta_model,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date = '2026-05-30' AND area = 'Bidholi' ORDER BY order_id LIMIT 5),
  STRUCT(3 AS top_k_features))
ORDER BY order_id;

-- Step 2 (expected to fail: eta_model was trained without enable_global_explain)
-- SELECT * FROM ML.GLOBAL_EXPLAIN(MODEL bhooklagi_$ME.eta_model);

-- Step 3: TRANSFORM + global explain
CREATE OR REPLACE MODEL bhooklagi_$ME.eta_model_v2
TRANSFORM (
  CAST(hour AS STRING)                                AS hour_of_day,
  day_of_week,
  area,
  CONCAT(area, IF(is_match_day, '-match', '-normal')) AS area_x_match,
  item_count,
  ML.QUANTILE_BUCKETIZE(avg_prep_min, 4) OVER ()      AS prep_bucket,
  delivered_min
)
OPTIONS (model_type = 'LINEAR_REG', input_label_cols = ['delivered_min'], data_split_method = 'NO_SPLIT',
         enable_global_explain = TRUE) AS
SELECT hour, day_of_week, area, is_match_day, item_count, avg_prep_min, delivered_min
FROM bhooklagi_$ME.order_features
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24';

-- Step 4: global explanation
SELECT feature, ROUND(attribution, 3) AS attribution
FROM ML.GLOBAL_EXPLAIN(MODEL bhooklagi_$ME.eta_model_v2)
ORDER BY attribution DESC;

-- Step 5: one raw order, same feature logic
SELECT ROUND(predicted_delivered_min, 1) AS predicted_min
FROM ML.PREDICT(MODEL bhooklagi_$ME.eta_model_v2,
  (SELECT 21 AS hour, 'Sun' AS day_of_week, 'Bidholi' AS area, TRUE AS is_match_day, 3 AS item_count, 25 AS avg_prep_min));

SELECT ROUND(predicted_delivered_min, 1) AS predicted_min_no_match
FROM ML.PREDICT(MODEL bhooklagi_$ME.eta_model_v2,
  (SELECT 21 AS hour, 'Sun' AS day_of_week, 'Bidholi' AS area, FALSE AS is_match_day, 3 AS item_count, 25 AS avg_prep_min));

-- Step 6: compare
SELECT 'eta_model (boosted tree)' AS model, ROUND(mean_absolute_error, 2) AS mae
FROM ML.EVALUATE(MODEL bhooklagi_$ME.eta_model,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'))
UNION ALL
SELECT 'eta_model_v2 (linear + TRANSFORM)', ROUND(mean_absolute_error, 2)
FROM ML.EVALUATE(MODEL bhooklagi_$ME.eta_model_v2,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'));

-- Boss level
SELECT feature, ROUND(importance_gain, 2) AS importance_gain
FROM ML.FEATURE_IMPORTANCE(MODEL bhooklagi_$ME.eta_model)
ORDER BY importance_gain DESC;

-- ML.TRANSFORM: VERIFY-ON-GCP
SELECT *
FROM ML.TRANSFORM(MODEL bhooklagi_$ME.eta_model_v2, TABLE bhooklagi_$ME.order_features)
LIMIT 5;
