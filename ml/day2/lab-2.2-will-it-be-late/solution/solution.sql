-- ML 2.2 — Will it be late? — finished SQL
-- Prerequisite: Step 0's bq load has run and the order_features view exists (see ML 2.1 solution for the view).
-- Run from Cloud Shell:
--   sed 's/\$ME/'"$ME"'/g' solution.sql | bq query --use_legacy_sql=false
-- A script shows only the last statement's result; run the SELECTs one by one to see each.

-- Step 1: class balance + lazy accuracy
SELECT is_late, COUNT(*) AS orders, ROUND(COUNT(*) / SUM(COUNT(*)) OVER (), 3) AS share
FROM bhooklagi_$ME.order_features
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24'
GROUP BY is_late;

SELECT ROUND(AVG(IF(is_late, 0, 1)), 3) AS lazy_accuracy
FROM bhooklagi_$ME.order_features
WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30';

-- Step 2: logistic regression
CREATE OR REPLACE MODEL bhooklagi_$ME.late_model_logreg
OPTIONS (model_type = 'LOGISTIC_REG', input_label_cols = ['is_late'], data_split_method = 'NO_SPLIT') AS
SELECT hour, day_of_week, area, is_match_day, item_count, avg_prep_min, promised_min, is_late
FROM bhooklagi_$ME.order_features
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24';

-- Step 3: evaluate at the default threshold
SELECT ROUND(precision, 3) AS precision, ROUND(recall, 3) AS recall, ROUND(accuracy, 3) AS accuracy,
       ROUND(f1_score, 3) AS f1, ROUND(roc_auc, 3) AS roc_auc
FROM ML.EVALUATE(MODEL bhooklagi_$ME.late_model_logreg,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'));

-- Step 4: confusion matrix at three thresholds
SELECT 0.5 AS threshold, * FROM ML.CONFUSION_MATRIX(MODEL bhooklagi_$ME.late_model_logreg,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'), STRUCT(0.5 AS threshold))
UNION ALL
SELECT 0.3, * FROM ML.CONFUSION_MATRIX(MODEL bhooklagi_$ME.late_model_logreg,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'), STRUCT(0.3 AS threshold))
UNION ALL
SELECT 0.2, * FROM ML.CONFUSION_MATRIX(MODEL bhooklagi_$ME.late_model_logreg,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'), STRUCT(0.2 AS threshold))
ORDER BY threshold DESC, expected_label;

-- Step 5: precision/recall by threshold
SELECT ROUND(threshold, 2) AS threshold, ROUND(recall, 3) AS recall,
       ROUND(SAFE_DIVIDE(true_positives, true_positives + false_positives), 3) AS precision,
       false_positives AS false_alarms, false_negatives AS missed_late
FROM ML.ROC_CURVE(MODEL bhooklagi_$ME.late_model_logreg,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'),
  GENERATE_ARRAY(0.1, 0.9, 0.1))
ORDER BY threshold;

-- Step 6: boosted tree classifier = late_model  (auto_class_weights: VERIFY-ON-GCP)
CREATE OR REPLACE MODEL bhooklagi_$ME.late_model
OPTIONS (model_type = 'BOOSTED_TREE_CLASSIFIER', input_label_cols = ['is_late'], data_split_method = 'NO_SPLIT',
         auto_class_weights = TRUE, max_iterations = 50) AS
SELECT hour, day_of_week, area, is_match_day, item_count, avg_prep_min, promised_min, is_late
FROM bhooklagi_$ME.order_features
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24';

SELECT ROUND(precision, 3) AS precision, ROUND(recall, 3) AS recall, ROUND(accuracy, 3) AS accuracy,
       ROUND(f1_score, 3) AS f1, ROUND(roc_auc, 3) AS roc_auc
FROM ML.EVALUATE(MODEL bhooklagi_$ME.late_model,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'));

SELECT ROUND(threshold, 2) AS threshold, ROUND(recall, 3) AS recall,
       ROUND(SAFE_DIVIDE(true_positives, true_positives + false_positives), 3) AS precision,
       false_positives AS false_alarms, false_negatives AS missed_late
FROM ML.ROC_CURVE(MODEL bhooklagi_$ME.late_model,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'),
  GENERATE_ARRAY(0.1, 0.9, 0.1))
ORDER BY threshold;

-- Step 7: predict with a chosen threshold
SELECT predicted_is_late, COUNT(*) AS orders
FROM ML.PREDICT(MODEL bhooklagi_$ME.late_model,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date = '2026-05-30'),
  STRUCT(0.4 AS threshold))
GROUP BY predicted_is_late;

-- Boss level: class-weighted logistic regression
CREATE OR REPLACE MODEL bhooklagi_$ME.late_model_logreg_weighted
OPTIONS (model_type = 'LOGISTIC_REG', input_label_cols = ['is_late'], data_split_method = 'NO_SPLIT',
         auto_class_weights = TRUE) AS
SELECT hour, day_of_week, area, is_match_day, item_count, avg_prep_min, promised_min, is_late
FROM bhooklagi_$ME.order_features
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24';

SELECT ROUND(recall, 3) AS recall, ROUND(precision, 3) AS precision
FROM ML.EVALUATE(MODEL bhooklagi_$ME.late_model_logreg_weighted,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'));

-- Clean up
DROP MODEL IF EXISTS bhooklagi_$ME.late_model_logreg;
DROP MODEL IF EXISTS bhooklagi_$ME.late_model_logreg_weighted;
