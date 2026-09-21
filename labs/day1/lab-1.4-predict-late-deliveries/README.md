# Lab 1.4 — Predict late deliveries with SQL

> ⏱ **45 min** · 👤 Solo · 💸 low (one small BigQuery ML model on ~74k rows; no endpoints, nothing left running) · 📶 Medium-easy · Day 1 · Session 4

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

## The story

Late orders cost BhookLagi money and ratings, and on final night 29.2% of them were late. The ops team asks
a simple thing: "When an order comes in, can you tell us if it is going to be late, so we can put a faster
rider on it?" You have no Python, no GPU and 45 minutes. You do have SQL.

**By the end you will have** a logistic regression model trained in BigQuery on 1–30 May, tested on a day
it has never seen (the final), and an honest one-paragraph verdict on whether ops should trust it.

## You will build

```mermaid
flowchart LR
  A[(day1_orders_may<br/>1–30 May)] -- CREATE MODEL --> M[[late_model_day1<br/>logistic regression]]
  M --> E[ML.EVALUATE<br/>auto eval split]
  H[(31 May only<br/>held-out final)] --> P[ML.PREDICT]
  M --> P
  H --> C[ML.CONFUSION_MATRIX]
  M --> C
  P --> V[Your verdict]
  C --> V
```

## Before you start

- [ ] You finished Lab 1.2, and `bq show $PROJECT_ID:bhooklagi_$ME.day1_orders_may` says 78764 rows
- [ ] You remember: whole month 19.2% late, final night 29.2% late

## Steps

### 1. Know your baseline before you train anything

A model is only good if it beats a lazy guess. The laziest guess is "nothing is ever late".

```bash
bq query --use_legacy_sql=false \
  "SELECT ROUND(100 * COUNTIF(is_late) / COUNT(*), 1) AS late_pct,
          ROUND(100 * COUNTIF(NOT is_late) / COUNT(*), 1) AS lazy_model_accuracy
   FROM bhooklagi_$ME.day1_orders_may"
```

✅ **Check:** `late_pct = 19.2` and `lazy_model_accuracy = 80.8`. Write 80.8 down. A model that never
predicts "late" is right 80.8% of the time and is useless to ops. On final night the same lazy guess scores
70.8%. **Accuracy alone will lie to you today.**

### 2. Pick features, and spot the cheat

Only use what you know **when the order is placed**. Look at the columns:

| Column | Use it? | Why |
|---|---|---|
| hour, weekday, area, restaurant, item_count, amount, payment, channel, promised_min | ✅ | known at order time |
| `delivered_min` | ❌ | `is_late` is literally "delivered later than promised". Using it is cheating (**label leakage**) |
| `rating` | ❌ | the customer rates **after** delivery |
| `order_id`, `customer_id` | ❌ | IDs, not signals |

Check the size of the training data first:

```bash
bq query --use_legacy_sql=false --dry_run \
  "SELECT is_late, order_ts, area, restaurant_id, item_count, amount, payment_method, channel, promised_min
   FROM bhooklagi_$ME.day1_orders_may
   WHERE DATE(order_ts, 'Asia/Kolkata') < '2026-05-31'"
```

✅ **Check:** "will process" a few MB. Training reads this data a few times over; it stays small.

### 3. Train the model (one SQL statement)

```bash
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
```

This takes one to three minutes. BigQuery holds back a slice of the rows for evaluation on its own.
The hour is cast to text on purpose: 8 pm is not "twice as late-ish" as 10 am, it is a different kind of
hour, so we treat it as a category. ⚠️ VERIFY-ON-GCP (a BOOL label column is accepted for LOGISTIC_REG)

✅ **Check:** the command ends with `Created ...late_model_day1` or `DONE`. Then:

```bash
bq ls --models $PROJECT_ID:bhooklagi_$ME
```

lists `late_model_day1` with type `LOGISTIC_REGRESSION`. ⚠️ VERIFY-ON-GCP (`--models` flag on `bq ls`)

### 4. Watch it learn

```bash
bq query --use_legacy_sql=false \
  "SELECT iteration, ROUND(loss, 4) AS train_loss, ROUND(eval_loss, 4) AS eval_loss
   FROM ML.TRAINING_INFO(MODEL bhooklagi_$ME.late_model_day1)
   ORDER BY iteration"
```

✅ **Check:** a handful of rows. `train_loss` goes down with each iteration and `eval_loss` roughly follows
it. If eval loss went **up** while train loss went down, that would be overfitting.

### 5. Evaluate on the automatic split (days it trained around)

```bash
bq query --use_legacy_sql=false \
  "SELECT ROUND(precision, 3) AS precision, ROUND(recall, 3) AS recall,
          ROUND(accuracy, 3) AS accuracy, ROUND(roc_auc, 3) AS roc_auc
   FROM ML.EVALUATE(MODEL bhooklagi_$ME.late_model_day1)"
```

✅ **Check:** four numbers between 0 and 1. Compare `accuracy` with the lazy 0.808 from step 1, and look at
`roc_auc`: 0.5 is a coin flip, 1.0 is magic. Write all four down. Your exact values are yours; they depend
on the random split.

### 6. The real test: a day the model has never seen

The final is a different beast: more orders, more pressure. Evaluate on 31 May only.

```bash
bq query --use_legacy_sql=false \
  "SELECT ROUND(precision, 3) AS precision, ROUND(recall, 3) AS recall,
          ROUND(accuracy, 3) AS accuracy, ROUND(roc_auc, 3) AS roc_auc
   FROM ML.EVALUATE(MODEL bhooklagi_$ME.late_model_day1, (
     SELECT
       is_late,
       CAST(EXTRACT(HOUR FROM order_ts AT TIME ZONE 'Asia/Kolkata') AS STRING) AS hour_ist,
       FORMAT_TIMESTAMP('%a', order_ts, 'Asia/Kolkata') AS weekday,
       area, restaurant_id, item_count, amount, payment_method, channel, promised_min
     FROM bhooklagi_$ME.day1_orders_may
     WHERE DATE(order_ts, 'Asia/Kolkata') = '2026-05-31'))"
```

✅ **Check:** the same four columns. Compare with step 5, and compare `accuracy` with **0.708** (the lazy
guess on final night). Did the model get worse on a day unlike its training data? That gap has a name,
**drift**, and the ML track spends a whole day on it.

### 7. Predict, order by order

```bash
bq query --use_legacy_sql=false \
  "SELECT order_id, area, hour_ist, is_late AS actually_late, predicted_is_late,
          ROUND((SELECT p.prob FROM UNNEST(predicted_is_late_probs) AS p WHERE p.label = TRUE), 3) AS p_late
   FROM ML.PREDICT(MODEL bhooklagi_$ME.late_model_day1, (
     SELECT
       order_id, is_late,
       CAST(EXTRACT(HOUR FROM order_ts AT TIME ZONE 'Asia/Kolkata') AS STRING) AS hour_ist,
       FORMAT_TIMESTAMP('%a', order_ts, 'Asia/Kolkata') AS weekday,
       area, restaurant_id, item_count, amount, payment_method, channel, promised_min
     FROM bhooklagi_$ME.day1_orders_may
     WHERE DATE(order_ts, 'Asia/Kolkata') = '2026-05-31'))
   ORDER BY p_late DESC
   LIMIT 10"
```

✅ **Check:** ten final-night orders with the highest chance of being late, each with `p_late` between
0 and 1. Look at the areas and hours of your top 10. Do they make sense to someone who lives in Dehradun?

### 8. The confusion matrix, read honestly

```bash
bq query --use_legacy_sql=false \
  "SELECT * FROM ML.CONFUSION_MATRIX(MODEL bhooklagi_$ME.late_model_day1, (
     SELECT
       is_late,
       CAST(EXTRACT(HOUR FROM order_ts AT TIME ZONE 'Asia/Kolkata') AS STRING) AS hour_ist,
       FORMAT_TIMESTAMP('%a', order_ts, 'Asia/Kolkata') AS weekday,
       area, restaurant_id, item_count, amount, payment_method, channel, promised_min
     FROM bhooklagi_$ME.day1_orders_may
     WHERE DATE(order_ts, 'Asia/Kolkata') = '2026-05-31'))"
```

✅ **Check:** a 2×2 table: rows are the truth (`expected_label` false/true), columns are the model's
guess. All four cells add up to **5,200**, and the `true` row adds up to the late orders (29.2% of them).

Now read it like ops would:

- **Bottom-right** (true, true): late orders you **caught**. Ops can act on these.
- **Bottom-left** (true, false): late orders you **missed**. Angry customers.
- **Top-right** (false, true): false alarms. A fast rider wasted on an order that was fine.
- **Recall** = caught ÷ all truly late. **Precision** = caught ÷ everything you flagged.

At the default threshold of 0.5, models trained on data where only about one order in five is late tend to
say "on time" a lot, so do not be shocked if recall is low. That is the honest result, and it is useful to
know.

### 9. Move the threshold and see the trade-off

Flag an order as "late" when the model is 30% sure instead of 50%:

```bash
bq query --use_legacy_sql=false \
  "SELECT 0.3 AS threshold, ROUND(precision, 3) AS precision, ROUND(recall, 3) AS recall, ROUND(accuracy, 3) AS accuracy
   FROM ML.EVALUATE(MODEL bhooklagi_$ME.late_model_day1, (
     SELECT
       is_late,
       CAST(EXTRACT(HOUR FROM order_ts AT TIME ZONE 'Asia/Kolkata') AS STRING) AS hour_ist,
       FORMAT_TIMESTAMP('%a', order_ts, 'Asia/Kolkata') AS weekday,
       area, restaurant_id, item_count, amount, payment_method, channel, promised_min
     FROM bhooklagi_$ME.day1_orders_may
     WHERE DATE(order_ts, 'Asia/Kolkata') = '2026-05-31'), STRUCT(0.3 AS threshold))"
```

✅ **Check:** compared with step 6, recall goes **up** and precision goes **down** (accuracy may drop too).
Now write your verdict in one paragraph: "On final night the model caught X% of late orders, with Y% of
its alarms being real. The lazy guess scores 70.8% accuracy; ours scores Z. I would / would not give this
to ops because…". Share it with your neighbour.

## 🧠 Why this matters

BigQuery ML trains models where the data already lives, in SQL, with no data copies and no servers. It is
the fastest path from "question" to "baseline model", and a baseline is what every fancier model on
**Gemini Enterprise Agent Platform** (formerly Vertex AI), AutoML or custom training has to beat. Today you
also did the three things that separate real ML from demos: you refused a leaky feature, you compared
against a lazy baseline, and you tested on a day that looks different from training.

## 🔥 Boss level

Add a feature: **is it a match day?** `shared.matches` has one row per DPL match with a `match_date`. LEFT
JOIN it on the order's Indian date, add `match_date IS NOT NULL AS is_match_day` to the features, train
`late_model_day1_v2`, and compare `roc_auc` on 31 May with step 6. Did knowing about cricket help?

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `Not found: Table ...day1_orders_may` | Lab 1.2 step 9 was skipped | Do Lab 1.2 step 9 (the wildcard load) |
| `Unrecognized name: hour_ist` in ML.PREDICT / ML.EVALUATE | The input query is missing a feature the model was trained on | Copy the full SELECT block; the column names must match training exactly |
| `Syntax error: Unclosed string literal` or `Unexpected end of script` | Quotes got mangled when pasting | Paste the whole command again; it uses double quotes outside, single quotes inside |
| Suspiciously perfect scores (accuracy 1.0) | You left `delivered_min` in the features | Remove it and retrain. That was label leakage |
| `Access Denied: ... bigquery.models.create` | You tried to create the model outside your own dataset | Model name must start with `bhooklagi_$ME.` |
| Training takes more than 5 minutes | Busy shared project | Wait. Do not rerun; a second run starts a second job |

## 🧹 Clean up

This is the end of the Day 1 build. Drop the model and the Day 1 tables; **keep the dataset**, Day 2 uses it.
Lab 1.5 only reads a public dataset, so it does not need any of these.

```bash
bq rm -f -m $PROJECT_ID:bhooklagi_$ME.late_model_day1
bq rm -f -m $PROJECT_ID:bhooklagi_$ME.late_model_day1_v2
bq rm -f -t $PROJECT_ID:bhooklagi_$ME.day1_final_night
bq rm -f -t $PROJECT_ID:bhooklagi_$ME.day1_orders_may
bq rm -f -t $PROJECT_ID:bhooklagi_$ME.day1_dashboard
bq ls $PROJECT_ID:bhooklagi_$ME
```

(The `_v2` line only matters if you did the boss level; otherwise it prints a harmless "not found".)

✅ **Check:** the last command prints nothing: an empty dataset. Your Data Studio report will now show an
error; remove it from the Data Studio home page.

## 📌 You can now say

"I trained and evaluated a logistic regression classifier in BigQuery ML, tested it on held-out data, and
explained its precision/recall trade-off against a naive baseline."
Maps to: *Professional Machine Learning Engineer — Architecting low-code AI solutions → Developing ML
models by using BigQuery ML*.

## Docs

- BigQuery ML intro: https://cloud.google.com/bigquery/docs/bqml-introduction
- CREATE MODEL for logistic regression: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-create-glm
- ML.EVALUATE: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-evaluate
- ML.PREDICT: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-predict
- ML.CONFUSION_MATRIX: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-confusion
- ML.TRAINING_INFO: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-train
