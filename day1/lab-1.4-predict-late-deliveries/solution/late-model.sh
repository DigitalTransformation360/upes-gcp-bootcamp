#!/usr/bin/env bash
# Lab 1.4 — Predict late deliveries with SQL: the finished commands, in order.
# Needs $ME and $PROJECT_ID from Lab 1.1 and day1_orders_may from Lab 1.2.
# Model metrics are NOT fixed numbers (random eval split); only the baselines are.

# 1. baseline -> late_pct 19.2, lazy_model_accuracy 80.8 (final night lazy = 70.8)
bq query --use_legacy_sql=false \
  "SELECT ROUND(100 * COUNTIF(is_late) / COUNT(*), 1) AS late_pct,
          ROUND(100 * COUNTIF(NOT is_late) / COUNT(*), 1) AS lazy_model_accuracy
   FROM bhooklagi_$ME.day1_orders_may"

# 2. dry run of the training read
bq query --use_legacy_sql=false --dry_run \
  "SELECT is_late, order_ts, area, restaurant_id, item_count, amount, payment_method, channel, promised_min
   FROM bhooklagi_$ME.day1_orders_may WHERE DATE(order_ts, 'Asia/Kolkata') < '2026-05-31'"

# 3. train on 1-30 May (no delivered_min, no rating: leakage)
bq query --use_legacy_sql=false \
  "CREATE OR REPLACE MODEL bhooklagi_$ME.late_model_day1
   OPTIONS (model_type = 'LOGISTIC_REG', input_label_cols = ['is_late']) AS
   SELECT
     is_late,
     CAST(EXTRACT(HOUR FROM order_ts AT TIME ZONE 'Asia/Kolkata') AS STRING) AS hour_ist,
     FORMAT_TIMESTAMP('%a', order_ts, 'Asia/Kolkata') AS weekday,
     area, restaurant_id, item_count, amount, payment_method, channel, promised_min
   FROM bhooklagi_$ME.day1_orders_may
   WHERE DATE(order_ts, 'Asia/Kolkata') < '2026-05-31'"
bq ls --models $PROJECT_ID:bhooklagi_$ME

# 4. training curve
bq query --use_legacy_sql=false \
  "SELECT iteration, ROUND(loss, 4) AS train_loss, ROUND(eval_loss, 4) AS eval_loss
   FROM ML.TRAINING_INFO(MODEL bhooklagi_$ME.late_model_day1) ORDER BY iteration"

# 5. auto-split evaluation
bq query --use_legacy_sql=false \
  "SELECT ROUND(precision, 3) AS precision, ROUND(recall, 3) AS recall,
          ROUND(accuracy, 3) AS accuracy, ROUND(roc_auc, 3) AS roc_auc
   FROM ML.EVALUATE(MODEL bhooklagi_$ME.late_model_day1)"

# The held-out day (31 May), reused below
HELDOUT="SELECT order_id, is_late,
     CAST(EXTRACT(HOUR FROM order_ts AT TIME ZONE 'Asia/Kolkata') AS STRING) AS hour_ist,
     FORMAT_TIMESTAMP('%a', order_ts, 'Asia/Kolkata') AS weekday,
     area, restaurant_id, item_count, amount, payment_method, channel, promised_min
   FROM bhooklagi_$ME.day1_orders_may
   WHERE DATE(order_ts, 'Asia/Kolkata') = '2026-05-31'"

# 6. evaluate on the final (compare accuracy with 0.708)
bq query --use_legacy_sql=false \
  "SELECT ROUND(precision, 3) AS precision, ROUND(recall, 3) AS recall,
          ROUND(accuracy, 3) AS accuracy, ROUND(roc_auc, 3) AS roc_auc
   FROM ML.EVALUATE(MODEL bhooklagi_$ME.late_model_day1, ($HELDOUT))"

# 7. top-10 riskiest orders
bq query --use_legacy_sql=false \
  "SELECT order_id, area, hour_ist, is_late AS actually_late, predicted_is_late,
          ROUND((SELECT p.prob FROM UNNEST(predicted_is_late_probs) AS p WHERE p.label = TRUE), 3) AS p_late
   FROM ML.PREDICT(MODEL bhooklagi_$ME.late_model_day1, ($HELDOUT))
   ORDER BY p_late DESC LIMIT 10"

# 8. confusion matrix -> cells sum to 5200; the true row = 29.2% of 5200
bq query --use_legacy_sql=false \
  "SELECT * FROM ML.CONFUSION_MATRIX(MODEL bhooklagi_$ME.late_model_day1, ($HELDOUT))"

# 9. threshold 0.3 -> recall up, precision down vs step 6
bq query --use_legacy_sql=false \
  "SELECT 0.3 AS threshold, ROUND(precision, 3) AS precision, ROUND(recall, 3) AS recall, ROUND(accuracy, 3) AS accuracy
   FROM ML.EVALUATE(MODEL bhooklagi_$ME.late_model_day1, ($HELDOUT), STRUCT(0.3 AS threshold))"

# Boss level: match-day feature
bq query --use_legacy_sql=false \
  "CREATE OR REPLACE MODEL bhooklagi_$ME.late_model_day1_v2
   OPTIONS (model_type = 'LOGISTIC_REG', input_label_cols = ['is_late']) AS
   SELECT
     o.is_late,
     CAST(EXTRACT(HOUR FROM o.order_ts AT TIME ZONE 'Asia/Kolkata') AS STRING) AS hour_ist,
     FORMAT_TIMESTAMP('%a', o.order_ts, 'Asia/Kolkata') AS weekday,
     o.area, o.restaurant_id, o.item_count, o.amount, o.payment_method, o.channel, o.promised_min,
     m.match_date IS NOT NULL AS is_match_day
   FROM bhooklagi_$ME.day1_orders_may AS o
   LEFT JOIN shared.matches AS m ON DATE(o.order_ts, 'Asia/Kolkata') = m.match_date
   WHERE DATE(o.order_ts, 'Asia/Kolkata') < '2026-05-31'"
bq query --use_legacy_sql=false \
  "SELECT ROUND(roc_auc, 3) AS roc_auc_v2
   FROM ML.EVALUATE(MODEL bhooklagi_$ME.late_model_day1_v2, (
     SELECT
       o.is_late,
       CAST(EXTRACT(HOUR FROM o.order_ts AT TIME ZONE 'Asia/Kolkata') AS STRING) AS hour_ist,
       FORMAT_TIMESTAMP('%a', o.order_ts, 'Asia/Kolkata') AS weekday,
       o.area, o.restaurant_id, o.item_count, o.amount, o.payment_method, o.channel, o.promised_min,
       m.match_date IS NOT NULL AS is_match_day
     FROM bhooklagi_$ME.day1_orders_may AS o
     LEFT JOIN shared.matches AS m ON DATE(o.order_ts, 'Asia/Kolkata') = m.match_date
     WHERE DATE(o.order_ts, 'Asia/Kolkata') = '2026-05-31'))"

# Clean up (end of Day 1 build; keep the dataset)
bq rm -f -m $PROJECT_ID:bhooklagi_$ME.late_model_day1
bq rm -f -m $PROJECT_ID:bhooklagi_$ME.late_model_day1_v2
bq rm -f -t $PROJECT_ID:bhooklagi_$ME.day1_final_night
bq rm -f -t $PROJECT_ID:bhooklagi_$ME.day1_orders_may
bq rm -f -t $PROJECT_ID:bhooklagi_$ME.day1_dashboard
bq ls $PROJECT_ID:bhooklagi_$ME
