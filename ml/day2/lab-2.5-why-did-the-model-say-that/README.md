# ML 2.5 — Bonus: Why did the model say that?

> ⏱ **30 min** · 👤 Solo · 💸 a few rupees · 📶 Medium-easy · ML Day 2 · Wrap (bonus)

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real.

## The story

A Bidholi customer writes in: *"Your app said 38 minutes for one momo plate. Why??"* Tanya forwards it to
you with one word: *"Explain."* A model that cannot explain itself is hard to trust, hard to debug and, in
some industries, not allowed to ship. Also, Riya has a warning: *"Every time someone copies feature logic
into the app by hand, it drifts from the training code. Fix that too."*

**By the end you will have** per-order explanations from `eta_model`, a global ranking of which features
matter, and `eta_model_v2`, which carries its own feature logic inside a `TRANSFORM` clause so training
and serving can never disagree.

## You will build

```mermaid
flowchart LR
  A[(order_features)] --> B[eta_model<br/>from ML 2.1]
  B --> C[ML.EXPLAIN_PREDICT<br/>why THIS order?]
  A --> D[eta_model_v2<br/>TRANSFORM + enable_global_explain]
  D --> E[ML.GLOBAL_EXPLAIN<br/>what matters overall?]
  F[one raw new order] --> D
  D --> G[prediction with the SAME feature logic]
```

## Before you start

- [ ] Cloud Shell is open and `echo $ME $REGION` prints your roll number and `asia-south1`
- [ ] You finished ML 2.1 (`bq ls --models bhooklagi_$ME` shows `eta_model`) — if not, Step 0 rebuilds it

## Steps

### 0. Catch up: orders, features view, and `eta_model` if missing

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

Only if `eta_model` is missing (skip if you did ML 2.1 — this takes a few minutes):

```bash
bq show -m bhooklagi_$ME.eta_model >/dev/null 2>&1 && echo "eta_model already there ✅" || bq query --use_legacy_sql=false "CREATE OR REPLACE MODEL bhooklagi_$ME.eta_model OPTIONS (model_type = 'BOOSTED_TREE_REGRESSOR', input_label_cols = ['delivered_min'], data_split_method = 'NO_SPLIT', max_iterations = 50) AS SELECT hour, day_of_week, area, is_match_day, item_count, avg_prep_min, delivered_min FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24'"
```

✅ **Check:** `bq ls --models bhooklagi_$ME` lists `eta_model`, and
`bq query --use_legacy_sql=false "SELECT COUNT(*) FROM bhooklagi_$ME.order_features"` prints **78764**.

### 1. Explain single predictions

```bash
bq query --use_legacy_sql=false <<EOF
SELECT
  order_id, area, hour, is_match_day, item_count, avg_prep_min,
  ROUND(baseline_prediction_value, 1) AS baseline,
  ROUND(predicted_delivered_min, 1)   AS predicted,
  ARRAY(SELECT AS STRUCT feature, ROUND(attribution, 2) AS minutes FROM UNNEST(top_feature_attributions)) AS why
FROM ML.EXPLAIN_PREDICT(MODEL bhooklagi_$ME.eta_model,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date = '2026-05-30' AND area = 'Bidholi' ORDER BY order_id LIMIT 5),
  STRUCT(3 AS top_k_features))
ORDER BY order_id;
EOF
```

✅ **Check:** 5 rows. Each has a `baseline` (the model's "typical order" guess), a `predicted` value, and
`why`: the top 3 features with how many minutes each **added (+)** or **removed (−)**. Roughly,
baseline + all attributions ≈ predicted. Now answer the customer: which feature pushed their order up?

> 🧠 These are **Shapley values**: a fair way of splitting one prediction between the features, borrowed
> from game theory. The same idea powers Explainable AI on Gemini Enterprise Agent Platform (formerly
> Vertex AI), which you meet on Day 4.

### 2. Try a global explanation on `eta_model`… and watch it fail

```bash
bq query --use_legacy_sql=false "SELECT * FROM ML.GLOBAL_EXPLAIN(MODEL bhooklagi_$ME.eta_model)"
```

✅ **Check:** an **error** saying global explanations were not enabled when the model was trained
(⚠️ VERIFY-ON-GCP: exact wording). Global explain has to be switched on at `CREATE MODEL` time with
`enable_global_explain = TRUE`. Lesson: think about explainability *before* training, not after.

### 3. Train `eta_model_v2` with `TRANSFORM` and global explain on

The `TRANSFORM` clause is feature engineering that is **saved inside the model**. Whatever you do to
the raw columns here happens again, automatically, every time someone calls `ML.PREDICT`.

```bash
bq query --use_legacy_sql=false <<EOF
CREATE OR REPLACE MODEL bhooklagi_$ME.eta_model_v2
TRANSFORM (
  CAST(hour AS STRING)                              AS hour_of_day,
  day_of_week,
  area,
  CONCAT(area, IF(is_match_day, '-match', '-normal')) AS area_x_match,
  item_count,
  ML.QUANTILE_BUCKETIZE(avg_prep_min, 4) OVER ()    AS prep_bucket,
  delivered_min
)
OPTIONS (
  model_type = 'LINEAR_REG',
  input_label_cols = ['delivered_min'],
  data_split_method = 'NO_SPLIT',
  enable_global_explain = TRUE
) AS
SELECT hour, day_of_week, area, is_match_day, item_count, avg_prep_min, delivered_min
FROM bhooklagi_$ME.order_features
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24';
EOF
```

✅ **Check:** `bq ls --models bhooklagi_$ME` lists `eta_model_v2`.

What each line does:

| TRANSFORM line | Why |
|---|---|
| `CAST(hour AS STRING)` | Hour becomes a category, so a linear model can learn "1 PM busy, 4 PM quiet, 9 PM busy" |
| `area_x_match` | A **feature cross**: Bidholi-on-match-day can behave differently from Bidholi-on-Tuesday |
| `ML.QUANTILE_BUCKETIZE(...) OVER ()` | Splits prep time into 4 buckets. The bucket edges are computed from **training** data and stored — serving reuses them |

### 4. Global explanation: what matters overall?

```bash
bq query --use_legacy_sql=false "SELECT feature, ROUND(attribution, 3) AS attribution FROM ML.GLOBAL_EXPLAIN(MODEL bhooklagi_$ME.eta_model_v2) ORDER BY attribution DESC"
```

✅ **Check:** one row per feature, biggest first. Does the top feature match your gut? Is it the same one
that showed up most in Step 1's `why` column? (Feature names here may be the TRANSFORM output names, like
`hour_of_day` — ⚠️ VERIFY-ON-GCP.)

### 5. Training–serving consistency, proven

Send the model **one raw, made-up order**, exactly as the app would: no CAST, no buckets, no cross.

```bash
bq query --use_legacy_sql=false <<EOF
SELECT ROUND(predicted_delivered_min, 1) AS predicted_min
FROM ML.PREDICT(MODEL bhooklagi_$ME.eta_model_v2,
  (SELECT 21 AS hour, 'Sun' AS day_of_week, 'Bidholi' AS area, TRUE AS is_match_day,
          3 AS item_count, 25 AS avg_prep_min));
EOF
```

✅ **Check:** one number. The model applied all the TRANSFORM steps itself — including bucket edges it
learned from 24 days of data, even though you sent just one row. Change `is_match_day` to `FALSE` and run
again: how many minutes does a match add at 9 PM in Bidholi?

### 6. Did better features beat the linear model from ML 2.1?

```bash
bq query --use_legacy_sql=false <<EOF
SELECT 'eta_model (boosted tree)' AS model, ROUND(mean_absolute_error, 2) AS mae
FROM ML.EVALUATE(MODEL bhooklagi_$ME.eta_model,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'))
UNION ALL
SELECT 'eta_model_v2 (linear + TRANSFORM)', ROUND(mean_absolute_error, 2)
FROM ML.EVALUATE(MODEL bhooklagi_$ME.eta_model_v2,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'));
EOF
```

✅ **Check:** two rows. Compare them with your linear MAE from ML 2.1 (it is in the class sheet). Did smart
features close the gap between a simple model and boosted trees?

## 🧠 Why this matters

**Explainability** builds trust, catches bugs (if `order_id` were the top feature, something is very
wrong) and is often a legal requirement. Local explanations answer "why this one?"; global ones answer
"what drives the model?". **Training–serving skew** — features computed one way in training and another
in production — is one of the most common reasons real models quietly fail. `TRANSFORM` removes it by
shipping the feature logic *with* the model. Both are PMLE favourites.

## 🔥 Boss level

Run `SELECT * FROM ML.FEATURE_IMPORTANCE(MODEL bhooklagi_$ME.eta_model)` (boosted trees only). It ranks
features by how the trees used them (`importance_gain`). Does it agree with `ML.GLOBAL_EXPLAIN` on `v2`?
Then try `ML.TRANSFORM(MODEL bhooklagi_$ME.eta_model_v2, TABLE bhooklagi_$ME.order_features)` with a
`LIMIT 5` to see the features exactly as the model sees them. ⚠️ VERIFY-ON-GCP

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| Error about `enable_global_explain` in Step 2 | Expected! The model was trained without it | Continue to Step 3 |
| `Analytic function ML.QUANTILE_BUCKETIZE requires OVER clause` | `OVER ()` got lost when pasting | Keep `OVER ()` right after the function |
| `The label column delivered_min must be in the TRANSFORM output` | The label was left out of the TRANSFORM list | Keep `delivered_min` as the last TRANSFORM line |
| `Unrecognized name: hour` in Step 5 | The raw input needs the **original** column names, not the TRANSFORM names | Send `hour`, not `hour_of_day` |
| `Not found: Model ... eta_model` | You skipped ML 2.1 | Run the "only if missing" command in Step 0 |
| `approximation_error` is large in Step 1 | Tree SHAP is approximate for some rows | Normal; read attributions as direction and rough size |

## 🧹 Clean up

Keep `eta_model` and `eta_model_v2` (Day 4 registers one of them). Nothing else to delete.

```bash
bq ls --models bhooklagi_$ME
```

✅ **Check:** the list shows `eta_model`, `eta_model_v2`, `late_model`, `customer_tribes` and
`match_forecast` — your whole Day 2 zoo. 🦁

## 📌 You can now say

"I explained BigQuery ML predictions locally and globally with Shapley values, and used the TRANSFORM
clause to keep feature engineering identical in training and serving."
Maps to: *PMLE §1.1 Developing ML models using BigQuery ML* (feature engineering, predictions) and
*§2.1 Exploring and preprocessing data for ML*.

## Docs

- ML.EXPLAIN_PREDICT: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-explain-predict
- ML.GLOBAL_EXPLAIN: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-global-explain
- Explainable AI in BigQuery ML: https://cloud.google.com/bigquery/docs/xai-overview
- TRANSFORM clause: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-create#transform
- ML.QUANTILE_BUCKETIZE: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-quantile-bucketize
- ML.FEATURE_IMPORTANCE: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-importance
- ML.TRANSFORM: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-transform
