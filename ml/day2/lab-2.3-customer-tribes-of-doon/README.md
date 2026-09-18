# ML 2.3 — The customer tribes of Doon

> ⏱ **40 min** · 👤 Solo · 💸 a few rupees · 📶 Easy–medium · ML Day 2 · Session 3

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real.

## The story

Sameer from marketing has one budget and 6,000 customers. *"I can't send one promo to everyone. Who are
these people? Just… group them?"* There is no label here — nobody has tagged customers as "match-night
crew" or "midnight maggi gang". The model has to find the groups on its own.

**By the end you will have** `customer_tribes`, a k-means model that splits BhookLagi's customers into
tribes, a profile of each tribe, a name you gave it, and one promo idea per tribe.

## You will build

```mermaid
flowchart LR
  A[(order_features)] --> B[customer_features<br/>one row per customer]
  B --> C[customer_tribes<br/>KMEANS k = 3, 4, 5]
  C --> D{ML.EVALUATE<br/>Davies–Bouldin}
  D --> E[ML.PREDICT<br/>tribe per customer]
  E --> F[tribe profiles → names → promos]
```

## Before you start

- [ ] Cloud Shell is open and `echo $ME $REGION` prints your roll number and `asia-south1`
- [ ] From the session: **unsupervised** = no label; **k-means** = put each point near one of *k* centres

## Steps

### 0. Catch up: orders + features view

Safe to run again — it skips the load if your `orders` table exists.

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

### 1. Turn orders into customers

k-means needs **one row per thing you want to group**. Orders are events; customers are the things. So:
one row per customer, with numbers that describe their habits.

```bash
bq query --use_legacy_sql=false <<EOF
CREATE OR REPLACE TABLE bhooklagi_$ME.customer_features AS
WITH area_rank AS (
  SELECT customer_id, area,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY COUNT(*) DESC, area) AS rk
  FROM bhooklagi_$ME.order_features
  GROUP BY customer_id, area
)
SELECT
  f.customer_id,
  COUNT(*)                                                         AS orders,
  ROUND(AVG(f.amount), 0)                                          AS avg_amount,
  ROUND(AVG(f.item_count), 2)                                      AS avg_items,
  ROUND(COUNTIF(f.is_match_day AND f.hour >= 19) / COUNT(*), 3)    AS match_night_share,
  ROUND(COUNTIF(f.hour >= 22 OR f.hour < 4) / COUNT(*), 3)         AS late_night_share,
  ROUND(COUNTIF(f.used_promo) / COUNT(*), 3)                       AS promo_share,
  ROUND(COUNTIF(f.is_veg_only) / COUNT(*), 3)                      AS veg_share,
  ANY_VALUE(a.area)                                                AS favourite_area
FROM bhooklagi_$ME.order_features AS f
JOIN area_rank AS a ON a.customer_id = f.customer_id AND a.rk = 1
GROUP BY f.customer_id;
EOF
```

✅ **Check:** `bq query --use_legacy_sql=false "SELECT COUNT(*) AS customers, MIN(orders) AS min_orders, MAX(orders) AS max_orders FROM bhooklagi_$ME.customer_features"` shows **6000** customers.

> 🔒 Notice what is **not** here: name, phone, email, UPI ID. You do not need personal data to find
> behaviour patterns, so it never enters the model. That is PII handling done right (PMLE §2.1).

### 2. Train with k = 4

```bash
bq query --use_legacy_sql=false <<EOF
CREATE OR REPLACE MODEL bhooklagi_$ME.customer_tribes
OPTIONS (
  model_type = 'KMEANS',
  num_clusters = 4,
  kmeans_init_method = 'KMEANS++',
  standardize_features = TRUE
) AS
SELECT * EXCEPT (customer_id)
FROM bhooklagi_$ME.customer_features;
EOF
```

✅ **Check:** `bq ls --models bhooklagi_$ME` lists `customer_tribes`.

> 🧐 Why `EXCEPT (customer_id)`? An ID is a random label, not a habit. Clustering on it is like grouping
> your friends by the last digit of their roll number.
> Why `standardize_features`? `avg_amount` is in the hundreds, the shares are between 0 and 1. Without
> scaling, rupees would shout over everything else.

### 3. Pick k: try 3 and 5 as well

```bash
for K in 3 5; do
bq query --use_legacy_sql=false <<EOF
CREATE OR REPLACE MODEL bhooklagi_$ME.customer_tribes_k$K
OPTIONS (model_type = 'KMEANS', num_clusters = $K, kmeans_init_method = 'KMEANS++', standardize_features = TRUE) AS
SELECT * EXCEPT (customer_id) FROM bhooklagi_$ME.customer_features;
EOF
done
```

Then compare all three:

```bash
bq query --use_legacy_sql=false <<EOF
SELECT 3 AS k, ROUND(davies_bouldin_index, 3) AS davies_bouldin, ROUND(mean_squared_distance, 3) AS msd FROM ML.EVALUATE(MODEL bhooklagi_$ME.customer_tribes_k3)
UNION ALL
SELECT 4, ROUND(davies_bouldin_index, 3), ROUND(mean_squared_distance, 3) FROM ML.EVALUATE(MODEL bhooklagi_$ME.customer_tribes)
UNION ALL
SELECT 5, ROUND(davies_bouldin_index, 3), ROUND(mean_squared_distance, 3) FROM ML.EVALUATE(MODEL bhooklagi_$ME.customer_tribes_k5)
ORDER BY k;
EOF
```

✅ **Check:** three rows. **Lower Davies–Bouldin = tighter, better-separated tribes.** Mean squared distance
always drops as k grows (more centres, shorter walks), so do not pick k on that alone. Also ask: *can
marketing actually run k different campaigns?* Five tribes nobody can tell apart is worse than three clear ones.

If k = 3 or 5 is clearly better, rerun Step 2 with that number in `num_clusters`. Otherwise keep 4.

> 🎲 k-means starts from random centres, so your tribe numbers (1, 2, 3…) and exact scores will differ
> from your neighbour's. That is normal — compare *profiles*, not tribe numbers.

### 4. Profile the tribes

```bash
bq query --use_legacy_sql=false <<EOF
SELECT
  centroid_id AS tribe,
  COUNT(*)                         AS customers,
  ROUND(AVG(orders), 1)            AS avg_orders,
  ROUND(AVG(avg_amount), 0)        AS avg_amount,
  ROUND(AVG(match_night_share), 3) AS match_night_share,
  ROUND(AVG(late_night_share), 3)  AS late_night_share,
  ROUND(AVG(promo_share), 3)       AS promo_share,
  ROUND(AVG(veg_share), 3)         AS veg_share,
  APPROX_TOP_COUNT(favourite_area, 1)[OFFSET(0)].value AS top_area
FROM ML.PREDICT(MODEL bhooklagi_$ME.customer_tribes, TABLE bhooklagi_$ME.customer_features)
GROUP BY tribe
ORDER BY tribe;
EOF
```

✅ **Check:** one row per tribe, and the `customers` column adds up to 6000. Look for the column where one
tribe is very different from the rest — that difference *is* the tribe's personality.

Want the raw centres the model learned? (Numbers here are standardized, so read them as "above or below
average", not rupees.)

```bash
bq query --use_legacy_sql=false "SELECT centroid_id, feature, ROUND(numerical_value, 2) AS value FROM ML.CENTROIDS(MODEL bhooklagi_$ME.customer_tribes, STRUCT(TRUE AS standardize)) WHERE numerical_value IS NOT NULL ORDER BY centroid_id, feature"
```

✅ **Check:** one row per tribe per numeric feature. Big positive = "much more than average".

### 5. Name them and give each a promo

This is the human part. Edit the names and promo text in quotes to match **your** Step 4 table (only
the text between quotes — keep the tribe numbers).

```bash
bq query --use_legacy_sql=false <<EOF
CREATE OR REPLACE TABLE bhooklagi_$ME.tribe_names AS
SELECT * FROM UNNEST([
  STRUCT(1 AS tribe, 'Match-Night Crew' AS name, 'MATCHDAY combo push at 7 PM on match days' AS promo),
  STRUCT(2, 'Rename me', 'Promo idea here'),
  STRUCT(3, 'Rename me', 'Promo idea here'),
  STRUCT(4, 'Rename me', 'Promo idea here')
]);
EOF
```

✅ **Check:** `bq head -n 5 bhooklagi_$ME.tribe_names` shows your names. Post your best tribe name in the
class chat — Bipeen is judging. 🏆

### 6. Tag every customer

```bash
bq query --use_legacy_sql=false <<EOF
CREATE OR REPLACE TABLE bhooklagi_$ME.customer_tribe_labels AS
SELECT p.customer_id, p.centroid_id AS tribe, n.name AS tribe_name, n.promo
FROM ML.PREDICT(MODEL bhooklagi_$ME.customer_tribes, TABLE bhooklagi_$ME.customer_features) AS p
LEFT JOIN bhooklagi_$ME.tribe_names AS n ON n.tribe = p.centroid_id;
EOF
bq query --use_legacy_sql=false "SELECT tribe_name, COUNT(*) AS customers FROM bhooklagi_$ME.customer_tribe_labels GROUP BY tribe_name ORDER BY customers DESC"
```

✅ **Check:** every customer has a `tribe_name`, and the counts add up to 6000. Sameer can now send the
right promo to the right people. 

## 🧠 Why this matters

Clustering is how you find structure *before* you know what to predict. The model gives you groups; a
human gives them meaning — and the meaning is only as good as your features. On the exam, "no labels,
group similar customers" means k-means; "predict a number" or "predict a category" does not. Picking k is
a mix of a metric (Davies–Bouldin) and a business constraint (how many campaigns can we run?).

## 🔥 Boss level

Retrain without `favourite_area` (`SELECT * EXCEPT (customer_id, favourite_area)`). Do the tribes
become about **behaviour** instead of **geography**? Which version would you give Sameer, and why?
*Hint:* one categorical column with twelve values becomes twelve one-hot columns inside the model.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `customers` is not 6000 in Step 1 | `orders` has fewer days than it should | Check `SELECT COUNT(*) FROM bhooklagi_$ME.orders` is 78764; if not, `bq rm -f -t bhooklagi_$ME.orders` and rerun Step 0 |
| `Unrecognized name: centroid_id` | Column name differs in your BigQuery version | Run `SELECT * FROM ML.PREDICT(...) LIMIT 1` and use the name it shows |
| `num_clusters must be ... less than the number of rows` | You trained on a tiny filtered table | Train on the full `customer_features` table |
| Step 3 loop prints `EOF: command not found` | The `EOF` line got indented when pasting | `EOF` must start at the very beginning of its line |
| One tribe has almost all customers | Weak features or an outlier dominating | Try a different k, or drop the loudest feature (Boss level) |
| `Invalid value: ... ML.CENTROIDS ... standardize` | The `standardize` argument is not accepted | Remove `, STRUCT(TRUE AS standardize)` |

## 🧹 Clean up

Keep `customer_tribes`, `customer_features`, `tribe_names` and `customer_tribe_labels`. Drop the test models:

```bash
bq rm -f -m bhooklagi_$ME.customer_tribes_k3; bq rm -f -m bhooklagi_$ME.customer_tribes_k5
```

✅ **Check:** `bq ls --models bhooklagi_$ME` shows `customer_tribes` but no `_k3` / `_k5`.

## 📌 You can now say

"I segmented 6,000 customers with k-means in BigQuery ML, chose k using the Davies–Bouldin index, and
turned the clusters into named segments with targeted promos — without using any personal data."
Maps to: *PMLE §1.1 Developing ML models using BigQuery ML* (clustering) and *§2.1 Exploring and
preprocessing data for ML* (feature engineering, PII).

## Docs

- CREATE MODEL for k-means: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-create-kmeans
- ML.EVALUATE (k-means metrics): https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-evaluate
- ML.CENTROIDS: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-centroids
- ML.PREDICT: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-predict
- Customer segmentation tutorial: https://cloud.google.com/bigquery/docs/kmeans-tutorial
