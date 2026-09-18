# ML Day 2 — Testing checklist (ML 2.1 – 2.5)

Run every statement below on the real project **with a test student account** (not an admin account)
before Day 2. Set `ME`, `PROJECT_ID`, `REGION=asia-south1` exactly as a student would. Tick each box, and
fix the guide if the result shape differs.

> These guides were written **without** live access to Google Cloud or the docs (no web browsing in the
> writing session). Every `## Docs` link was written from memory and must be opened once to confirm it
> still resolves. Items marked ⚠️ VERIFY-ON-GCP are listed at the bottom — test those first.

**Never publish a metric.** The guides deliberately give no MAE / accuracy / AUC / Davies–Bouldin values.
Record yours in the trainer notes only, so you know what "normal" looks like on the day.

Data facts the guides *do* state (from `labs/data/DATA-FACTS.json`, checked against the CSVs on
18 Sep 2026): 78,764 orders; 6,000 customers; 744 hours in May, 725 of them with orders (so 19 empty
hours); hourly peak 1,212 at 2026-05-31 20:00 IST; `is_late` is exactly `delivered_min > promised_min`;
`amount` is always a whole number; `promo_code` and `rating` have blanks.

---

## Step 0 (shared by all five labs)

| # | Statement | Expected result shape |
|---|---|---|
| 0.1 | `bq --location=$REGION mk -f -d bhooklagi_$ME …; bq show … && echo … \|\| bq load …` (one line) | First run: load job finishes `DONE`. Second run: prints `orders already loaded ✅`, no job |
| 0.2 | `CREATE OR REPLACE VIEW bhooklagi_$ME.order_features …` via `bq query <<EOF` | `Replaced/Created …order_features` — no rows |
| 0.3 | `SELECT COUNT(*), COUNTIF(is_match_day) FROM order_features` | 1 row: `78764`, match-day orders `29564` (sum of the 8 match days in DATA-FACTS `daily`) |
| 0.4 | `bq show --schema bhooklagi_$ME.orders` | 15 columns; `order_ts` TIMESTAMP, `is_late` BOOL, `promo_code` NULL where blank |
| 0.5 | `SELECT MIN(hour), MAX(hour) FROM order_features` | `0`, `23` (IST hours, not UTC) |

Also check `shared.matches.match_date` was autodetected as **DATE** (`bq show --schema $PROJECT_ID:shared.matches`).
If it is STRING, the view's join silently gives `is_match_day = false` everywhere — fix the trainer load.

## ML 2.1 — Predict delivery time

| Step | Statement | Expected result shape |
|---|---|---|
| 1 | label profile (MIN, APPROX_QUANTILES, MAX, AVG) on 1–24 May | 1 row; min around 10, max around 50, quartiles array of 5 |
| 2 | lazy baseline MAE on 25–30 May | 1 row, `lazy_mae` (record it) |
| 3 | `CREATE MODEL eta_model_linear` LINEAR_REG | completes in ~1–2 min; model listed |
| 4 | `CREATE MODEL eta_model` BOOSTED_TREE_REGRESSOR, `max_iterations = 50` | completes (record time; guide says 3–8 min) |
| 5 | `ML.EVALUATE` both, UNION ALL | 2 rows: `model, mae, rmse, r2`. Both MAEs should beat `lazy_mae`; if the boosted tree does not beat linear, re-read the guide's wording ("which wins") — it stays neutral |
| 6 | `ML.PREDICT` on 30 May, LIMIT 10 | 10 rows with `predicted_min`, `actual_min`, `app_promised_min` |
| Boss | app MAE (`promised_min`) + linear with `CAST(hour AS STRING)` | 1 row each |
| Clean | `bq rm -f -m …eta_model_linear` | model gone; `eta_model` stays |

## ML 2.2 — Will it be late?

| Step | Statement | Expected result shape |
|---|---|---|
| 0 | view + count | `78764` |
| 1a | class balance on 1–24 May | 2 rows (`false`, `true`), `true` share ≈ 0.18–0.20 |
| 1b | lazy accuracy on 25–30 May | 1 row, ≈ 0.8 |
| 2 | `CREATE MODEL late_model_logreg` LOGISTIC_REG, BOOL label | completes ~1–2 min |
| 3 | `ML.EVALUATE` | 1 row: precision, recall, accuracy, f1, roc_auc |
| 4 | `ML.CONFUSION_MATRIX` × 3 thresholds, UNION ALL | 6 rows; columns `threshold, expected_label, <two predicted-label columns>` — **record the real column names** |
| 5 | `ML.ROC_CURVE` with `GENERATE_ARRAY(0.1, 0.9, 0.1)` | 9 rows: threshold, recall, precision, false_alarms, missed_late (confirm ML.ROC_CURVE honours the custom threshold array and does not return extra rows) |
| 6 | `CREATE MODEL late_model` BOOSTED_TREE_CLASSIFIER + `auto_class_weights` | completes; then Steps 3 & 5 re-run with `late_model` |
| 7 | `ML.PREDICT(..., STRUCT(0.4 AS threshold))` grouped | 2 rows (`false`, `true`) with counts summing to the 30 May order count (2,360) |
| Boss | weighted logistic + evaluate | 1 row |
| Clean | `bq rm -f -m …late_model_logreg` | gone |

## ML 2.3 — The customer tribes of Doon

| Step | Statement | Expected result shape |
|---|---|---|
| 0 | view + count | `78764` |
| 1 | `CREATE TABLE customer_features` (window over aggregate) | table with **6000** rows; check `orders` min 2, max 28 |
| 2 | `CREATE MODEL customer_tribes` KMEANS k=4 | completes ~1 min |
| 3a | bash `for K in 3 5` loop with heredoc | two models `customer_tribes_k3`, `_k5` |
| 3b | `ML.EVALUATE` (no input table) × 3 | 3 rows: `k, davies_bouldin, msd` |
| 4a | profile via `ML.PREDICT(... TABLE customer_features)` GROUP BY `centroid_id` | 4 rows (or chosen k); `customers` sums to 6000; `top_area` filled |
| 4b | `ML.CENTROIDS(..., STRUCT(TRUE AS standardize))` | rows `centroid_id, feature, value` for the 7 numeric features |
| 5 | `CREATE TABLE tribe_names` from UNNEST of STRUCTs | 4 rows |
| 6 | `CREATE TABLE customer_tribe_labels` + count by name | rows sum to 6000 |
| Boss | k-means without `favourite_area` | model + 1-row evaluate |
| Clean | `bq rm -f -m` k3 / k5 | gone |

Watch: if one cluster swallows almost everyone, or the tribes are pure geography, note it for Bipeen — the
generated data has no built-in personas, so tribes may be weak. The guide already frames that as a lesson.

## ML 2.4 — Forecast match night

| Step | Statement | Expected result shape |
|---|---|---|
| 0 | view + count | `78764` |
| 1 | `CREATE TABLE hourly_orders` (generated hours LEFT JOIN counts) + summary | 1 row: `744, 78764, 19, 1212` |
| 2 | daily totals with match flag | 31 rows; 8 flagged; 31 May = 5,200 |
| 3 | `CREATE MODEL match_forecast` ARIMA_PLUS, DATETIME timestamp col, `HOURLY` | completes ~1–3 min |
| 4 | `ML.ARIMA_EVALUATE` | 1 row: p, d, q, has_drift, seasonal_periods (expect DAILY, maybe WEEKLY), aic |
| 5 | `ML.FORECAST` 24 h JOIN actuals | **24 rows**, hours 0–23 of 31 May; several evening hours "above band" |
| 6 | `ML.EXPLAIN_FORECAST` history rows 24 May 17:00–23:00 | 7 rows; `spikes_and_dips` non-zero in match hours (record whether it is) |
| Boss | ARIMA_PLUS_XREG + `ML.FORECAST` with future regressors | model; 24 rows |
| Clean | `bq rm -f -m …match_forecast_xreg` | gone |

## ML 2.5 — Why did the model say that?

| Step | Statement | Expected result shape |
|---|---|---|
| 0 | view + "only if missing" `eta_model` one-liner | prints `eta_model already there ✅` or trains it |
| 1 | `ML.EXPLAIN_PREDICT(..., STRUCT(3 AS top_k_features))` on 5 Bidholi orders | 5 rows; `why` = array of 3 `{feature, minutes}` |
| 2 | `ML.GLOBAL_EXPLAIN(MODEL eta_model)` | **an error** (record the exact text; paste it into the guide's Check) |
| 3 | `CREATE MODEL eta_model_v2` with TRANSFORM (CAST, CONCAT cross, `ML.QUANTILE_BUCKETIZE … OVER ()`) + `enable_global_explain` | completes ~1–2 min |
| 4 | `ML.GLOBAL_EXPLAIN(MODEL eta_model_v2)` | one row per feature: `feature, attribution` — **record whether names are TRANSFORM outputs** (`hour_of_day`) or raw inputs (`hour`) |
| 5 | `ML.PREDICT` on one hand-written raw row (and again with `FALSE`) | 1 row each |
| 6 | `ML.EVALUATE` eta_model vs eta_model_v2 | 2 rows |
| Boss | `ML.FEATURE_IMPORTANCE(eta_model)`; `ML.TRANSFORM(eta_model_v2, TABLE …) LIMIT 5` | feature rows with importance_weight/gain/cover; 5 transformed rows |

## Solutions

Each `solution/solution.sql` runs as one BigQuery script:
`sed 's/\$ME/'"$ME"'/g' solution.sql | bq query --use_legacy_sql=false` — run each once end to end. Only
the last statement's result is printed; a failure stops the script at that statement.

---

## ⚠️ VERIFY-ON-GCP list

1. **`bq query` reading SQL from a heredoc (stdin)** — every lab depends on it. Confirm
   `bq query --use_legacy_sql=false <<EOF … EOF` runs the SQL and that `$ME` expands. If not, switch the
   guides to `bq query --use_legacy_sql=false "$(cat <<EOF … EOF)"`.
2. **`bq mk -f -d`** is accepted and silent when the dataset exists.
3. **CSV load of `2026-05-01 00:04:32+05:30` into TIMESTAMP** with an explicit schema, and blank
   `promo_code` / `rating` loading as NULL (not empty string / error).
4. **`shared.matches.match_date` autodetected as DATE** and `shared.restaurants.avg_prep_min` as INT64
   (trainer-setup §3 loads them with `--autodetect`).
5. **ML 2.2 — `auto_class_weights = TRUE` on `BOOSTED_TREE_CLASSIFIER`.** The guide has a fallback row
   (delete the line). Logistic regression support is certain; boosted tree support should be confirmed.
6. **ML 2.2 — `ML.CONFUSION_MATRIX` column names for a BOOL label** (`expected_label` plus predicted
   columns, possibly `FALSE`/`TRUE` or `_false`/`_true`). The guide's ORDER BY uses `expected_label`.
7. **ML 2.2 — `ML.ROC_CURVE` with a custom `GENERATE_ARRAY` thresholds argument** returns exactly those
   thresholds.
8. **ML 2.3 — `ML.CENTROIDS(MODEL m, STRUCT(TRUE AS standardize))`** argument name and behaviour.
9. **ML 2.4 — ARIMA_PLUS with a DATETIME `time_series_timestamp_col`**, and the type of
   `forecast_timestamp` / `time_series_timestamp` in the output (the joins use
   `DATETIME(forecast_timestamp)`; if the output is TIMESTAMP-as-UTC the join works, if it is already
   DATETIME the `DATETIME()` wrapper is harmless — confirm 24 rows come back).
10. **ML 2.4 — column names of `ML.EXPLAIN_FORECAST`** (`seasonal_period_daily`, `seasonal_period_weekly`,
    `spikes_and_dips`, `time_series_type = 'history'`) and whether undetected seasonal columns are NULL or
    absent.
11. **ML 2.4 Boss — ARIMA_PLUS_XREG with `data_frequency = 'HOURLY'`** and the argument order of
    `ML.FORECAST(MODEL, STRUCT(...), (future regressor query))`.
12. **ML 2.5 — exact error text** of `ML.GLOBAL_EXPLAIN` on a model trained without
    `enable_global_explain`.
13. **ML 2.5 — `ML.GLOBAL_EXPLAIN` feature names with a TRANSFORM model** (transformed vs raw names).
14. **ML 2.5 Boss — `ML.TRANSFORM(MODEL, TABLE …)`** exists in the current release.
15. **Boosted-tree training time and billing** (ML 2.1 Step 4, ML 2.2 Step 6, ML 2.5 Step 0): time a run
    at `max_iterations = 50`, and confirm on the BigQuery ML pricing page how boosted-tree `CREATE MODEL`
    is billed on this project. The badges say "a few rupees" per lab — confirm with the job's billed bytes.
16. **All `## Docs` URLs** resolve (written from memory, not fetched).
