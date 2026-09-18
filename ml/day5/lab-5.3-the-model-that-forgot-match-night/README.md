# ML 5.3 — The model that forgot match night

> ⏱ **35 min** · 👤 Solo · 💸 under ₹1 of BigQuery · 📶 Easy–medium · ML Day 5 · Session 3

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real.

## The story

1 June, 9 AM. Tanya is in the group chat: *"Last night every promised time was wrong. Bidholi was on
fire."* Kabir: *"Didn't we build an AI for delivery times??"* You did, on ML Day 2. It learned from
1–24 May and met DPL final night on 31 May, with about 4.5× a normal evening's peak (1,212 vs 254
orders an hour).

**By the end you will have** measured how much worse your `eta_model` gets on 31 May, found *what*
changed using SQL, named it correctly (data drift or concept drift), checked which areas were hit
hardest, and written three alerts that Model Monitoring should have fired.

## You will build

```mermaid
flowchart LR
  O[(bhooklagi_$ME.orders<br/>1-31 May)] --> V[view eta_features]
  V -->|1-24 May| M[eta_model<br/>trained on ML Day 2]
  V -->|25-30 May| E1[ML.EVALUATE<br/>normal days]
  V -->|31 May| E2[ML.EVALUATE<br/>final night]
  V --> D[Drift SQL<br/>orders/hour, Bidholi share, delivered_min]
  M --> B[Error by area<br/>bias check]
  D --> P[Monitoring alerts<br/>Agent Platform Model Monitoring]
```

## Before you start

- [ ] Cloud Shell is open and `echo $ME $PROJECT_ID $REGION` prints three values
- [ ] Your dataset `bhooklagi_$ME` exists (from ML Day 2). If not, step 2 makes it
- [ ] You remember what MAE means: the average number of minutes the prediction is off by

Run every query here in **Cloud Shell**, not the BigQuery console, so `$ME` fills itself in.

## Steps

### 1. Do you still have your Day 2 model?

```bash
bq query --use_legacy_sql=false "SELECT input FROM ML.FEATURE_INFO(MODEL bhooklagi_$ME.eta_model)"
```

✅ **Check:** you see exactly these six inputs, in any order: `hour_of_day`, `day_of_week`, `area`,
`item_count`, `avg_prep_min`, `is_match_day`. **Yes →** skip to step 3. **`Not found`, or different
names →** do step 2. It is normal, and it takes 3 minutes.

### 2. Catch-up: rebuild the features and the model (only if step 1 failed)

Make the dataset and load the month of orders (about 79 thousand rows, tiny):

```bash
bq --location=$REGION mk --dataset bhooklagi_$ME 2>/dev/null; \
bq show bhooklagi_$ME.orders >/dev/null 2>&1 || bq load --source_format=CSV --skip_leading_rows=1 \
  bhooklagi_$ME.orders "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv" \
  order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INT64,amount:FLOAT64,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:INT64,delivered_min:INT64,is_late:BOOL,rating:INT64,channel:STRING
bq query --use_legacy_sql=false "SELECT COUNT(*) AS orders FROM bhooklagi_$ME.orders"
```

Now the feature view (steps 3–6 use it too, so run it even if you had a model):

```bash
bq query --use_legacy_sql=false "
CREATE OR REPLACE VIEW bhooklagi_$ME.eta_features AS
SELECT
  o.order_id,
  DATE(o.order_ts, 'Asia/Kolkata') AS order_date,
  CAST(EXTRACT(HOUR FROM o.order_ts AT TIME ZONE 'Asia/Kolkata') AS STRING) AS hour_of_day,
  CAST(EXTRACT(DAYOFWEEK FROM DATETIME(o.order_ts, 'Asia/Kolkata')) AS STRING) AS day_of_week,
  o.area,
  o.item_count,
  r.avg_prep_min,
  DATE(o.order_ts, 'Asia/Kolkata') IN (SELECT match_date FROM shared.matches) AS is_match_day,
  o.delivered_min
FROM bhooklagi_$ME.orders AS o
JOIN shared.restaurants AS r USING (restaurant_id)"
```

Then, **only if step 1 failed**, train on 1–24 May (this replaces any old `eta_model`):

```bash
bq query --use_legacy_sql=false "
CREATE OR REPLACE MODEL bhooklagi_$ME.eta_model
OPTIONS (model_type = 'LINEAR_REG', input_label_cols = ['delivered_min']) AS
SELECT * EXCEPT (order_id, order_date)
FROM bhooklagi_$ME.eta_features
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24'"
```

✅ **Check:** the count prints **78764** orders (the whole month), the view is created, and
`bq ls --models bhooklagi_$ME` lists `eta_model`. Training takes a minute or two.

> If you had a Day 2 model with the six inputs, run only the `CREATE VIEW` block of this step.

### 3. Score it: normal days vs match day vs final night

Look before you leap: a dry run tells you how much the query will scan.

```bash
bq query --use_legacy_sql=false --dry_run "SELECT * FROM bhooklagi_$ME.eta_features WHERE order_date >= '2026-05-25'"
```

```bash
bq query --use_legacy_sql=false "
SELECT 'A normal days 25-30 May' AS eval_set, ROUND(mean_absolute_error, 2) AS mae, ROUND(r2_score, 3) AS r2
FROM ML.EVALUATE(MODEL bhooklagi_$ME.eta_model, (SELECT * EXCEPT (order_id, order_date) FROM bhooklagi_$ME.eta_features
     WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30' AND NOT is_match_day))
UNION ALL
SELECT 'B match day 27 May', ROUND(mean_absolute_error, 2), ROUND(r2_score, 3)
FROM ML.EVALUATE(MODEL bhooklagi_$ME.eta_model, (SELECT * EXCEPT (order_id, order_date) FROM bhooklagi_$ME.eta_features
     WHERE order_date = '2026-05-27'))
UNION ALL
SELECT 'C FINAL 31 May', ROUND(mean_absolute_error, 2), ROUND(r2_score, 3)
FROM ML.EVALUATE(MODEL bhooklagi_$ME.eta_model, (SELECT * EXCEPT (order_id, order_date) FROM bhooklagi_$ME.eta_features
     WHERE order_date = '2026-05-31'))
ORDER BY eval_set"
```

✅ **Check:** the dry run says it will process a few MB. The result has 3 rows, and **C's MAE is
higher than A's**. Write your three MAEs in your notes. That jump is the whole story; we never
quote it for you, because it is yours to measure.

### 4. Which way is it wrong?

MAE says "how far off". It does not say "too early or too late". Check the direction:

```bash
bq query --use_legacy_sql=false "
SELECT IF(order_date = '2026-05-31', 'final', 'normal 25-30') AS eval_set,
  ROUND(AVG(delivered_min - predicted_delivered_min), 2) AS avg_actual_minus_predicted
FROM ML.PREDICT(MODEL bhooklagi_$ME.eta_model,
  (SELECT * FROM bhooklagi_$ME.eta_features WHERE order_date >= '2026-05-25' AND (order_date = '2026-05-31' OR NOT is_match_day)))
GROUP BY eval_set"
```

✅ **Check:** on the final the number is **positive and bigger** than on normal days. Positive means
the food arrived later than the model said: it was **too optimistic** on the night that mattered.

### 5. Find what changed: compare the distributions

**Orders per hour**, training days vs the final:

```bash
bq query --use_legacy_sql=false "
SELECT CASE WHEN order_date = '2026-05-31' THEN '3 final 31 May'
            WHEN is_match_day THEN '2 training match days' ELSE '1 training normal days' END AS data_set,
  MAX(orders) AS peak_orders_in_one_hour, ROUND(AVG(orders)) AS avg_orders_per_hour
FROM (SELECT order_date, hour_of_day, is_match_day, COUNT(*) AS orders
      FROM bhooklagi_$ME.eta_features
      WHERE order_date <= '2026-05-24' OR order_date = '2026-05-31'
      GROUP BY 1, 2, 3)
GROUP BY data_set ORDER BY data_set"
```

**Where the orders came from, and how long they took:**

```bash
bq query --use_legacy_sql=false "
SELECT IF(order_date = '2026-05-31', 'final 31 May', 'training 1-24 May') AS data_set,
  COUNT(*) AS orders,
  ROUND(100 * COUNTIF(area = 'Bidholi') / COUNT(*), 1) AS bidholi_pct,
  ROUND(AVG(delivered_min), 1) AS avg_delivered_min,
  APPROX_QUANTILES(delivered_min, 100)[OFFSET(90)] AS p90_delivered_min
FROM bhooklagi_$ME.eta_features
WHERE order_date <= '2026-05-24' OR order_date = '2026-05-31'
GROUP BY data_set ORDER BY data_set"
```

✅ **Check:** the final row shows a peak of **1,212** orders in one hour and **19.9%** Bidholi, both
matching the facts sheet. Your training rows are far lower on both. (The facts sheet's 254-orders
"normal evening" and 13.3% Bidholi use a slightly different definition of "normal", so your training
rows will not match those exactly. That is fine.) `delivered_min` is higher on the final too.

### 6. Name it: data drift or concept drift?

Fill in this table in your notes, then compare with a neighbour.

| Term | Means | Our example |
|---|---|---|
| **Data drift** | The *inputs* look different from training | Bidholi's share jumps; far more orders per hour; every hour is a "match evening" |
| **Concept drift** | The *relationship* between inputs and the answer changes | Same hour, same area, same item count, but delivery takes longer, because riders are overloaded, and "load" is not a feature |
| **Training-serving skew** | Features are *computed differently* in serving than in training | If the live app sent `hour_of_day` in UTC instead of IST, every prediction would shift. Not our bug tonight |

The honest answer: **both**. The input mix drifted (data drift), and the model has no feature that
sees rider load, so for the same inputs the true delivery time moved (concept drift).

✅ **Check:** you can say, in one sentence, why adding a feature like "orders in the last 30 minutes"
would turn part of this concept drift into something the model can see.

### 7. Bias check: who paid for the error?

```bash
bq query --use_legacy_sql=false "
SELECT area,
  ROUND(AVG(IF(order_date = '2026-05-31', ABS(delivered_min - predicted_delivered_min), NULL)), 1) AS mae_final,
  ROUND(AVG(IF(order_date < '2026-05-31', ABS(delivered_min - predicted_delivered_min), NULL)), 1) AS mae_normal,
  COUNTIF(order_date = '2026-05-31') AS final_orders
FROM ML.PREDICT(MODEL bhooklagi_$ME.eta_model,
  (SELECT * FROM bhooklagi_$ME.eta_features WHERE order_date >= '2026-05-25' AND (order_date = '2026-05-31' OR NOT is_match_day)))
GROUP BY area ORDER BY mae_final DESC"
```

✅ **Check:** 12 rows, one per area. Note the top two areas by `mae_final` and how much bigger their
error got. If promised times come from this model, customers in those areas got the most broken
promises. That is a **fairness across groups** question, not only an accuracy one.

### 8. What Model Monitoring would have caught

If `eta_model` were deployed on Gemini Enterprise Agent Platform (formerly Vertex AI), **Model
Monitoring** compares live requests with the training data and emails you when a distance crosses
a threshold. Write three alerts for our case in your notes:

1. **Feature drift on `area`**: the share of Bidholi in the last hour vs training (categorical
   distance). This fires early in the evening, before the complaints arrive.
2. **Feature drift on `hour_of_day` / request volume**: far more requests per hour than any training
   day. (Volume itself is a Cloud Monitoring metric on the endpoint.)
3. **Prediction and label drift**: once real `delivered_min` values land, hourly MAE and the late-rate
   vs the training baseline. This is the only alert that measures **quality**, and it comes last,
   because the truth arrives after the food.

✅ **Check:** your three alerts each name a *feature or metric*, a *comparison* (vs training, or vs
last week), and *who gets the alert* (Tanya's ops team, not only you).

## 🧠 Why this matters

A model is a snapshot of the past. When the world changes, accuracy decays quietly: no error, no
crash, just wrong promises. That is why monitoring AI is its own exam section. Watch the **inputs**
(cheap, fast, no labels needed), the **outputs**, and when labels arrive, the **error**, sliced by
group, because an average can hide one area paying for everyone. The fix is rarely "retrain on the
same features". Usually it is a new feature (load), a retraining policy, or a separate rule for known
events like a final.

## 🔥 Boss level

BigQuery ML can test drift for you. Run `ML.VALIDATE_DATA_DRIFT` with the training days as the base
and 31 May as the study table (⚠️ VERIFY-ON-GCP: function name and options). Hint:
`FROM ML.VALIDATE_DATA_DRIFT((SELECT ... WHERE order_date <= '2026-05-24'), (SELECT ... WHERE
order_date = '2026-05-31'), STRUCT(0.03 AS categorical_default_threshold))`. Which features does it
flag?

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `Not found: Model upes-de-lab-2026:bhooklagi_r0000001.eta_model` | No Day 2 model, or a different name | Do step 2 |
| `Invalid table-valued function ML.EVALUATE ... Column hour_of_day not found` | Your Day 2 model used other feature names | Re-run step 2 in full, including the `CREATE MODEL` |
| `Not found: Table ...:shared.matches` | The trainer has not loaded `shared` yet, or you lack read access | Tell a mentor. Temporary fix: replace the `IN (SELECT ...)` line with `DATE(o.order_ts, 'Asia/Kolkata') IN ('2026-05-03','2026-05-08','2026-05-12','2026-05-16','2026-05-20','2026-05-24','2026-05-27','2026-05-31') AS is_match_day` |
| `Could not parse '2026-05-31 00:24:49+05:30' as TIMESTAMP` | The load guessed the column type wrong | Delete the table (`bq rm -f -t bhooklagi_$ME.orders`) and re-run the load with the schema exactly as written |
| `Syntax error: Unexpected keyword WINDOW` | You renamed `eval_set` to `window`, a reserved word | Keep `eval_set` |
| The count prints fewer than 78764 | The wildcard missed files, or the load stopped on a bad row | Run `bq show -j` on the last job, read the error, re-load |

## 🧹 Clean up

Keep `eta_model` and `eta_features`: the capstone (ML 5.4) uses them. They cost nothing while they
sit there except a few MB of storage. Nothing else was created.

## 📌 You can now say

"I diagnosed a production model's accuracy drop as data drift plus concept drift using SQL, checked
the error for bias across areas, and designed Model Monitoring alerts for it."
Maps to: *Professional Machine Learning Engineer — §6 Monitoring AI solutions (drift, skew, bias,
model monitoring)* ⚠️ VERIFY-ON-GCP wording against the June 2026 guide.

## Docs

- ML.EVALUATE: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-evaluate
- ML.PREDICT: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-predict
- ML.FEATURE_INFO: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-feature
- ML.VALIDATE_DATA_DRIFT: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-validate-data-drift
- Model Monitoring overview: https://cloud.google.com/vertex-ai/docs/model-monitoring/overview
- Loading CSV with wildcards: https://cloud.google.com/bigquery/docs/loading-data-cloud-storage-csv

> These links were written from memory, not re-fetched on the day of writing. See `../TESTING.md`.
