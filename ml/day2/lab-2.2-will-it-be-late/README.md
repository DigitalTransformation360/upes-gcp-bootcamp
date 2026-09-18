# ML 2.2 — Will it be late? Pick your threshold

> ⏱ **45 min** · 👤 Solo · 💸 a few rupees · 📶 Easy–medium · ML Day 2 · Session 2

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real.

## The story

On Day 1 (Lab 1.4) you trained a first "will this order be late?" model and it looked great. Then Tanya
from city ops asked the rude question: *"If I call riders every time your model says 'late', how many
calls are for nothing? And how many late orders does it still miss?"* Accuracy cannot answer that. Today
you can.

**By the end you will have** `late_model`, a confusion matrix at three thresholds, a precision-vs-recall
table you built yourself, and a threshold you can defend to Tanya in one sentence.

## You will build

```mermaid
flowchart LR
  A[(order_features)] -->|1–24 May| B[late_model_logreg<br/>LOGISTIC_REG]
  A -->|1–24 May| C[late_model<br/>BOOSTED_TREE_CLASSIFIER]
  A -->|25–30 May| D{ML.CONFUSION_MATRIX<br/>ML.ROC_CURVE}
  B --> D
  C --> D
  D --> E[your threshold<br/>false alarms vs missed late orders]
```

## Before you start

- [ ] Cloud Shell is open and `echo $ME $REGION` prints your roll number and `asia-south1`
- [ ] You know the words from the session: **true/false positive**, **precision**, **recall**, **threshold**
- [ ] If you did ML 2.1 today, Step 0 finishes in seconds

## Steps

### 0. Catch up: orders + features view

Same as ML 2.1. Safe to run again — it skips the load if your `orders` table exists.

```bash
bq --location=$REGION mk -f -d bhooklagi_$ME >/dev/null 2>&1; bq show bhooklagi_$ME.orders >/dev/null 2>&1 && echo "orders already loaded ✅" || bq --location=$REGION load --source_format=CSV --skip_leading_rows=1 bhooklagi_$ME.orders "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv" order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INT64,amount:INT64,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:INT64,delivered_min:INT64,is_late:BOOL,rating:INT64,channel:STRING
```

```bash
bq query --use_legacy_sql=false <<EOF
CREATE OR REPLACE VIEW bhooklagi_$ME.order_features AS
SELECT
  o.order_id, o.customer_id, o.restaurant_id,
  DATE(o.order_ts, 'Asia/Kolkata')                          AS order_date,
  EXTRACT(HOUR FROM o.order_ts AT TIME ZONE 'Asia/Kolkata') AS hour,
  FORMAT_DATE('%a', DATE(o.order_ts, 'Asia/Kolkata'))       AS day_of_week,
  o.area,
  m.match_date IS NOT NULL                                  AS is_match_day,
  o.item_count, r.avg_prep_min, r.is_veg_only, o.amount,
  COALESCE(o.promo_code, '') != ''                          AS used_promo,
  o.promised_min, o.delivered_min, o.is_late
FROM bhooklagi_$ME.orders AS o
JOIN shared.restaurants AS r ON r.restaurant_id = o.restaurant_id
LEFT JOIN shared.matches AS m ON m.match_date = DATE(o.order_ts, 'Asia/Kolkata');
EOF
```

✅ **Check:** `bq query --use_legacy_sql=false "SELECT COUNT(*) FROM bhooklagi_$ME.order_features"` prints **78764**.

### 1. How rare is "late"?

```bash
bq query --use_legacy_sql=false <<EOF
SELECT is_late, COUNT(*) AS orders, ROUND(COUNT(*) / SUM(COUNT(*)) OVER (), 3) AS share
FROM bhooklagi_$ME.order_features
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24'
GROUP BY is_late;
EOF
```

✅ **Check:** two rows. `true` is the minority — this is **class imbalance**. Now the embarrassing part:
how accurate is a "model" that always says *on time*?

```bash
bq query --use_legacy_sql=false "SELECT ROUND(AVG(IF(is_late, 0, 1)), 3) AS lazy_accuracy FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'"
```

✅ **Check:** a surprisingly high number. Write it down. That lazy model catches **zero** late orders. So
accuracy alone can lie to your face.

### 2. Model 1: logistic regression

Logistic regression outputs a **probability** of late. Here `promised_min` is a fair clue — the app shows
it before the rider leaves. `delivered_min` is not: it is only known *after* delivery (leakage!).

```bash
bq query --use_legacy_sql=false <<EOF
CREATE OR REPLACE MODEL bhooklagi_$ME.late_model_logreg
OPTIONS (
  model_type = 'LOGISTIC_REG',
  input_label_cols = ['is_late'],
  data_split_method = 'NO_SPLIT'
) AS
SELECT hour, day_of_week, area, is_match_day, item_count, avg_prep_min, promised_min, is_late
FROM bhooklagi_$ME.order_features
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24';
EOF
```

✅ **Check:** `bq ls --models bhooklagi_$ME` lists `late_model_logreg`.

### 3. Evaluate it on the hidden days

```bash
bq query --use_legacy_sql=false <<EOF
SELECT ROUND(precision, 3) AS precision, ROUND(recall, 3) AS recall, ROUND(accuracy, 3) AS accuracy,
       ROUND(f1_score, 3) AS f1, ROUND(roc_auc, 3) AS roc_auc
FROM ML.EVALUATE(MODEL bhooklagi_$ME.late_model_logreg,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'));
EOF
```

✅ **Check:** one row. Compare `accuracy` with your `lazy_accuracy`. Then look at `recall`: of all the orders
that really were late, what fraction did the model catch?

### 4. The confusion matrix at three thresholds

The model says "late" when its probability is above the **threshold** (default 0.5). Move it and watch
the trade-off.

```bash
bq query --use_legacy_sql=false <<EOF
SELECT 0.5 AS threshold, * FROM ML.CONFUSION_MATRIX(MODEL bhooklagi_$ME.late_model_logreg,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'), STRUCT(0.5 AS threshold))
UNION ALL
SELECT 0.3, * FROM ML.CONFUSION_MATRIX(MODEL bhooklagi_$ME.late_model_logreg,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'), STRUCT(0.3 AS threshold))
UNION ALL
SELECT 0.2, * FROM ML.CONFUSION_MATRIX(MODEL bhooklagi_$ME.late_model_logreg,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'), STRUCT(0.2 AS threshold))
ORDER BY threshold DESC, expected_label;
EOF
```

✅ **Check:** six rows — two per threshold. Each row is an *actual* label; the columns are the *predicted*
labels. As the threshold drops, the "actual late, predicted late" cell grows… and so does "actual on time,
predicted late".

Translate for Tanya:

| Cell | Tech name | BhookLagi meaning |
|---|---|---|
| actual late, predicted late | true positive | 🎯 late order caught in time |
| actual on time, predicted late | false positive | 📢 **false alarm** — a rider got called for nothing |
| actual late, predicted on time | false negative | 😡 **missed late order** — angry customer, ₹29 credit, no warning |

**Precision** = of my alarms, how many were real? **Recall** = of the real late orders, how many did I catch?

### 5. Build the full trade-off table

`ML.ROC_CURVE` gives the counts at many thresholds; you compute precision yourself.

```bash
bq query --use_legacy_sql=false <<EOF
SELECT ROUND(threshold, 2) AS threshold,
       ROUND(recall, 3) AS recall,
       ROUND(SAFE_DIVIDE(true_positives, true_positives + false_positives), 3) AS precision,
       false_positives AS false_alarms,
       false_negatives AS missed_late
FROM ML.ROC_CURVE(MODEL bhooklagi_$ME.late_model_logreg,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'),
  GENERATE_ARRAY(0.1, 0.9, 0.1))
ORDER BY threshold;
EOF
```

✅ **Check:** nine rows. Going down the table, `false_alarms` falls and `missed_late` rises. There is no
free lunch.

### 6. Model 2: boosted tree classifier (this is `late_model`)

`auto_class_weights` tells the model to care more about the rare class, so "late" is not drowned out.
⚠️ VERIFY-ON-GCP

```bash
bq query --use_legacy_sql=false <<EOF
CREATE OR REPLACE MODEL bhooklagi_$ME.late_model
OPTIONS (
  model_type = 'BOOSTED_TREE_CLASSIFIER',
  input_label_cols = ['is_late'],
  data_split_method = 'NO_SPLIT',
  auto_class_weights = TRUE,
  max_iterations = 50
) AS
SELECT hour, day_of_week, area, is_match_day, item_count, avg_prep_min, promised_min, is_late
FROM bhooklagi_$ME.order_features
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24';
EOF
```

✅ **Check:** after a few minutes, `bq ls --models bhooklagi_$ME` shows `late_model`. Now run Steps 3 and 5
again with `late_model` in place of `late_model_logreg`. Which has the higher `roc_auc`? (ROC AUC does not
depend on any threshold — it is the fair way to compare the two.)

### 7. Pick your threshold and use it

Choose a threshold from your Step 5 table (redo it for `late_model` if that won). The command below uses
0.4 — change that one number to yours.

```bash
bq query --use_legacy_sql=false <<EOF
SELECT predicted_is_late, COUNT(*) AS orders
FROM ML.PREDICT(MODEL bhooklagi_$ME.late_model,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date = '2026-05-30'),
  STRUCT(0.4 AS threshold))
GROUP BY predicted_is_late;
EOF
```

✅ **Check:** two rows: how many orders on 30 May your model would flag. Finish this sentence in the class
sheet: *"I picked ___ because a false alarm costs us ___ and a missed late order costs us ___."*

## 🧠 Why this matters

With imbalanced classes, accuracy rewards doing nothing. The exam loves this trap: pick **recall** when
missing a positive is expensive (fraud, a late order on final night), **precision** when false alarms are
expensive (spam filters, calling a rider). The threshold is a **business decision**, not a model setting —
the same model can be cautious or chill depending on it.

## 🔥 Boss level

Retrain `late_model_logreg` with `auto_class_weights = TRUE` and compare its recall at 0.5 with the
unweighted version. Then find the threshold on the *unweighted* model that gives roughly the same recall.
*Hint:* class weights and a lower threshold push in the same direction — why?

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `auto_class_weights` is not a valid option for the boosted tree | The option name or support changed | Delete that line and rerun; imbalance is then handled by your threshold alone |
| `Unrecognized name: expected_label` | The confusion matrix column is named differently in your BigQuery version | Drop the `ORDER BY` line and read the columns it returns |
| `Column 2 in UNION ALL has incompatible types` | The three `SELECT 0.5 / 0.3 / 0.2` literals got mixed with text | Copy the Step 4 block again unchanged |
| `Invalid table-valued function ML.ROC_CURVE` | Used on a regression model (e.g. `eta_model`) | ROC curves are for classifiers — use `late_model` or `late_model_logreg` |
| `Label column is_late has only one unique value` | Your WHERE filter picked only on-time orders | Check the date range; you need both classes to train |
| Recall is 0 at threshold 0.5 | The model never gets confident about the rare class | Normal with imbalance — lower the threshold (Step 5) or add class weights (Step 6) |

## 🧹 Clean up

Keep `late_model` (Day 4 serves it). Drop the sparring partner:

```bash
bq rm -f -m bhooklagi_$ME.late_model_logreg
```

✅ **Check:** `bq ls --models bhooklagi_$ME` no longer lists `late_model_logreg`.

## 📌 You can now say

"I built a late-delivery classifier in BigQuery ML, handled class imbalance, and chose a decision
threshold from precision–recall trade-offs using the confusion matrix and ROC curve."
Maps to: *PMLE §1.1 Developing ML models using BigQuery ML* (classification) and *§2.1 Exploring and
preprocessing data for ML*.

## Docs

- Logistic regression: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-create-glm
- Boosted tree classifier: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-create-boosted-tree
- ML.CONFUSION_MATRIX: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-confusion
- ML.ROC_CURVE: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-roc
- ML.PREDICT (threshold): https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-predict
- Classification metrics explained: https://developers.google.com/machine-learning/crash-course/classification
