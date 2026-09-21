# ML 2.1 — Predict delivery time

> ⏱ **40 min** · 👤 Solo · 💸 a few rupees · 📶 Easy · ML Day 2 · Session 1

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real.

## The story

Kabir is in the group chat again: *"Customers keep asking 'kitna time lagega?' and our app answers with
a guess. Can the computer guess better? Right now?"* Riya says yes, and nobody touches Python today.

**By the end you will have** two models that predict how many minutes an order takes to arrive, a
fair test on days the models never saw, and your own answer to "which one wins, and by how many minutes?"

## You will build

```mermaid
flowchart LR
  A[gs://upes-de-shared<br/>31 order files] --> B[(bhooklagi_$ME.orders)]
  B --> C[order_features view<br/>hour · day · area · match day · items · prep time]
  C -->|1–24 May| D[eta_model_linear<br/>LINEAR_REG]
  C -->|1–24 May| E[eta_model<br/>BOOSTED_TREE_REGRESSOR]
  C -->|25–30 May| F{ML.EVALUATE<br/>MAE compared}
  D --> F
  E --> F
```

## Before you start

- [ ] Cloud Shell is open and `echo $ME $PROJECT_ID $REGION` prints your roll number, the lab project and `asia-south1`
- [ ] You did Day 1 (if you missed it, Step 0 catches you up)
- [ ] You know the idea from the session: **supervised learning** = learn from examples where the answer is already known

## Steps

### 0. Catch up: load the orders and build the features view

This one command creates your dataset if needed and loads all 31 days of orders — **but only if the table
is not already there**, so it is safe to run twice.

```bash
bq --location=$REGION mk -f -d bhooklagi_$ME >/dev/null 2>&1; bq show bhooklagi_$ME.orders >/dev/null 2>&1 && echo "orders already loaded ✅" || bq --location=$REGION load --source_format=CSV --skip_leading_rows=1 bhooklagi_$ME.orders "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv" order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INT64,amount:INT64,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:INT64,delivered_min:INT64,is_late:BOOL,rating:INT64,channel:STRING
```

Now the features view. A **feature** is a clue the model gets. A view costs nothing to store and is
recomputed every time you query it.

```bash
bq query --use_legacy_sql=false <<EOF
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
EOF
bq query --use_legacy_sql=false "SELECT COUNT(*) AS orders, COUNTIF(is_match_day) AS match_day_orders FROM bhooklagi_$ME.order_features"
```

✅ **Check:** `orders` is **78764**. `match_day_orders` is a big chunk but well under half. If `orders` is
anything else, see *When it breaks*.

> 💡 Prefer the BigQuery Console editor? Every query in this guide works there too — replace `$ME` with
> your roll number first (`echo $ME` tells you what it is).

### 1. Meet the label

The **label** is the thing you want to predict: `delivered_min`. Look at it before you model it.

```bash
bq query --use_legacy_sql=false "SELECT MIN(delivered_min) AS fastest, APPROX_QUANTILES(delivered_min, 4) AS quartiles, MAX(delivered_min) AS slowest, ROUND(AVG(delivered_min), 1) AS avg_min FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24'"
```

✅ **Check:** one row. Write down `avg_min` — you need it in Step 2.

### 2. The "lazy model" baseline

Before any ML, how wrong would you be if you always guessed the average? That error is the bar every
model must clear. **MAE** (mean absolute error) = on average, how many minutes off you are.

```bash
bq query --use_legacy_sql=false <<EOF
WITH train_avg AS (
  SELECT AVG(delivered_min) AS guess
  FROM bhooklagi_$ME.order_features
  WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24'
)
SELECT ROUND(AVG(ABS(delivered_min - guess)), 2) AS lazy_mae
FROM bhooklagi_$ME.order_features, train_avg
WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30';
EOF
```

✅ **Check:** one number, `lazy_mae`. Note it. If a model cannot beat this, it is a very expensive average.

### 3. Model 1: linear regression

Train on **1–24 May**, and keep **25–30 May** hidden for the test. (31 May, the final, stays locked away
for Day 5 — trust us, it is dramatic.)

```bash
bq query --use_legacy_sql=false <<EOF
CREATE OR REPLACE MODEL bhooklagi_$ME.eta_model_linear
OPTIONS (
  model_type = 'LINEAR_REG',
  input_label_cols = ['delivered_min'],
  data_split_method = 'NO_SPLIT'
) AS
SELECT hour, day_of_week, area, is_match_day, item_count, avg_prep_min, delivered_min
FROM bhooklagi_$ME.order_features
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24';
EOF
```

✅ **Check:** after a minute or two the command finishes without an error, and
`bq ls --models bhooklagi_$ME` lists `eta_model_linear`.

> 🧐 Notice what is **not** in the SELECT: `is_late` and `promised_min`. `is_late` is computed *from*
> `delivered_min` — giving it to the model is like writing the answer on the exam paper. That is called
> **label leakage**, and it makes a model look brilliant in the lab and useless in real life.

### 4. Model 2: boosted trees

Linear regression draws one straight-ish line through everything. Boosted trees build hundreds of small
yes/no decision trees, each fixing the last one's mistakes. They can learn things like "Bidholi at 9 PM
on a match day is slow" without you spelling it out.

```bash
bq query --use_legacy_sql=false <<EOF
CREATE OR REPLACE MODEL bhooklagi_$ME.eta_model
OPTIONS (
  model_type = 'BOOSTED_TREE_REGRESSOR',
  input_label_cols = ['delivered_min'],
  data_split_method = 'NO_SPLIT',
  max_iterations = 50
) AS
SELECT hour, day_of_week, area, is_match_day, item_count, avg_prep_min, delivered_min
FROM bhooklagi_$ME.order_features
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24';
EOF
```

✅ **Check:** this one takes longer (often 3–8 minutes — go refill your chai). `bq ls --models bhooklagi_$ME`
now shows `eta_model` too.

### 5. The fair fight: evaluate both on 25–30 May

```bash
bq query --use_legacy_sql=false <<EOF
SELECT 'linear' AS model, ROUND(mean_absolute_error, 2) AS mae, ROUND(SQRT(mean_squared_error), 2) AS rmse, ROUND(r2_score, 3) AS r2
FROM ML.EVALUATE(MODEL bhooklagi_$ME.eta_model_linear,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'))
UNION ALL
SELECT 'boosted_tree', ROUND(mean_absolute_error, 2), ROUND(SQRT(mean_squared_error), 2), ROUND(r2_score, 3)
FROM ML.EVALUATE(MODEL bhooklagi_$ME.eta_model,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30'));
EOF
```

✅ **Check:** two rows with `mae`, `rmse` and `r2`. Compare both MAEs with your `lazy_mae` from Step 2. Which
model wins, and by how many minutes? **Your numbers are your numbers** — write them in the class sheet.

> 📏 **MAE vs RMSE:** MAE treats every minute of error equally. RMSE squares errors first, so a few
> *huge* misses hurt it a lot. If RMSE is much bigger than MAE, your model is sometimes very wrong.

### 6. Use it: predict some real orders

```bash
bq query --use_legacy_sql=false <<EOF
SELECT order_id, area, hour, is_match_day, item_count,
       ROUND(predicted_delivered_min, 1) AS predicted_min,
       delivered_min AS actual_min,
       promised_min AS app_promised_min
FROM ML.PREDICT(MODEL bhooklagi_$ME.eta_model,
  (SELECT * FROM bhooklagi_$ME.order_features WHERE order_date = '2026-05-30'))
ORDER BY order_id
LIMIT 10;
EOF
```

✅ **Check:** ten rows, each with a `predicted_min` next to the real `actual_min`. Find one where the model
was way off, and guess why.

## 🧠 Why this matters

Regression predicts a number; classification predicts a category. Picking the model type from the business
question is exactly what PMLE §1.1 tests. The **time-based split** matters as much as the algorithm: a
random split would let the model peek at days from the "future" and flatter it. And always start with a
dumb baseline — a fancy model that barely beats "guess the average" is not worth shipping.

## 🔥 Boss level

BhookLagi's app already makes a guess: `promised_min`. Compute its MAE on 25–30 May with plain SQL
(`AVG(ABS(delivered_min - promised_min))`) and put it in the same table as your two models. Did you beat
the app? Then try making `hour` a category (`CAST(hour AS STRING) AS hour`) in the linear model and see if
the gap closes. *Hint:* a straight line cannot learn "busy at 1 PM, quiet at 4 PM, busy at 9 PM".

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `orders` is not 78764 in Step 0 | An older `orders` table from Day 1 with only some days in it | `bq rm -f -t bhooklagi_$ME.orders` then run Step 0 again |
| `Not found: Dataset upes-de-lab-2026:shared` or `Table shared.matches` | The trainer's shared tables are not visible to you | Ask a mentor to check your `shared` dataset access |
| `Access Denied: ... bigquery.jobs.create` | Your account is missing BigQuery Job User on the project | Tell a mentor your roll number |
| `Could not parse 'order_ts'` during the load | You pointed the load at a different file, or the schema has a typo | Copy the Step 0 command again exactly, in one line |
| `Unrecognized name: delivered_min` in `ML.EVALUATE` | The query you passed does not include the label column | Pass `SELECT *` from the view, as in Step 5 |
| `-bash: syntax error near unexpected token` | The heredoc was pasted without its last `EOF` line | Paste the whole block, including `EOF` |

## 🧹 Clean up

Keep `eta_model` — Labs ML 2.5, 4.x and 5.3 use it. The linear model is only a sparring partner:

```bash
bq rm -f -m bhooklagi_$ME.eta_model_linear
```

✅ **Check:** `bq ls --models bhooklagi_$ME` lists `eta_model` but not `eta_model_linear`.

## 📌 You can now say

"I trained and compared linear and gradient-boosted regression models in BigQuery ML with a time-based
train/test split, and measured them against a baseline using MAE and RMSE."
Maps to: *PMLE §1.1 Developing ML models using BigQuery ML* and *§2.1 Exploring and preprocessing data for ML*.

## Docs

- CREATE MODEL for linear regression: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-create-glm
- CREATE MODEL for boosted trees: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-create-boosted-tree
- ML.EVALUATE: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-evaluate
- ML.PREDICT: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-predict
- Loading CSV from Cloud Storage: https://cloud.google.com/bigquery/docs/loading-data-cloud-storage-csv
- BigQuery ML pricing: https://cloud.google.com/bigquery/pricing#bqml
