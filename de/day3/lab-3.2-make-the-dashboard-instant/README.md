# DE 3.2 — Make the dashboard instant

> ⏱ **35 min** · 👤 Solo · 💸 a few MB scanned · 📶 Easy → Medium-easy · DE Day 3 · Session 2

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real.

## The story

Tanya runs city ops from a dashboard on a phone, and every time she changes a filter it thinks for
a while. "Is it loading or is it broken?" she asks, every single time. Riya's fix: stop making the
dashboard recompute a month of orders on every click.

**By the end you will have** a materialised view that keeps daily orders per area pre-counted, a
Data Studio chart that reads from it, and your own proof of the query cache and of
`APPROX_COUNT_DISTINCT`.

## You will build

```mermaid
flowchart LR
  A[(orders_dash<br/>copy of orders)] -->|incremental refresh| B[[mv_area_daily<br/>materialised view]]
  B --> C[📈 Data Studio<br/>Tanya's chart]
  A -. new order .-> B
  D{{query cache}} -. repeat query = 0 bytes .-> C
```

## Before you start

- [ ] Cloud Shell is open and `echo $ME $PROJECT_ID $REGION` prints three values
- [ ] You can open https://lookerstudio.google.com with the same Google account (Data Studio lives
      there; ⚠️ VERIFY-ON-GCP the 2026 URL, it may redirect to a Data Studio address)
- [ ] You finished DE 3.1, or at least Step 1 below

## Steps

### 1. Catch-up load (skip if DE 2.2 went fine)

```bash
bq show bhooklagi_$ME >/dev/null 2>&1 || bq --location=$REGION mk --dataset bhooklagi_$ME; \
bq show bhooklagi_$ME.orders >/dev/null 2>&1 || bq --location=$REGION load --source_format=CSV --skip_leading_rows=1 \
  bhooklagi_$ME.orders "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv" \
  order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INTEGER,amount:INTEGER,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:INTEGER,delivered_min:INTEGER,is_late:BOOLEAN,rating:INTEGER,channel:STRING
bq query --use_legacy_sql=false "SELECT COUNT(*) AS orders FROM bhooklagi_$ME.orders"
```

✅ **Check:** **78,764** orders.

### 2. Meet the query cache

This is the query Tanya's dashboard runs on every click. Run the **exact same text** twice.

```bash
for i in 1 2; do
  bq query --use_legacy_sql=false --label=lab:de32 "
  SELECT DATE(order_ts, 'Asia/Kolkata') AS order_date, area, COUNT(*) AS orders
  FROM bhooklagi_$ME.orders
  GROUP BY order_date, area
  ORDER BY order_date DESC, orders DESC
  LIMIT 5"
done
```

Now read the receipts:

```bash
bq query --use_legacy_sql=false '
SELECT creation_time, cache_hit, total_bytes_processed
FROM `region-asia-south1`.INFORMATION_SCHEMA.JOBS_BY_USER
WHERE creation_time > TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 10 MINUTE)
  AND EXISTS (SELECT 1 FROM UNNEST(labels) l WHERE l.key = "lab" AND l.value = "de32")
ORDER BY creation_time DESC
LIMIT 2'
```

✅ **Check:** the newest run says `cache_hit = true` and `total_bytes_processed = 0`, the older one
says `false` and some bytes. Same answer, zero bytes. The cache is free, per user, and lasts about
a day, as long as the table does not change. Change one space in the query and the cache misses.

### 3. Exact vs approximate counting

"How many different customers ordered in each area?" `COUNT(DISTINCT)` is exact but memory-hungry
on huge tables. `APPROX_COUNT_DISTINCT` uses a sketch (HyperLogLog++) and is much cheaper at scale.

```bash
bq query --use_legacy_sql=false "
SELECT area,
       COUNT(DISTINCT customer_id)        AS exact_customers,
       APPROX_COUNT_DISTINCT(customer_id) AS approx_customers,
       APPROX_COUNT_DISTINCT(customer_id) - COUNT(DISTINCT customer_id) AS diff
FROM bhooklagi_$ME.orders
GROUP BY area
ORDER BY exact_customers DESC"
```

✅ **Check:** one row per area and `diff` is 0 or very close to it. At our size the sketch is
basically exact. At billions of rows it trades a tiny error for a big speed-up, and (next step) it
is allowed inside a materialised view where exact distinct counts are not.

### 4. Make a dashboard copy of the orders

We will poke a test order into this table in Step 7, so we never touch your real `orders`.

```bash
bq cp -f bhooklagi_$ME.orders bhooklagi_$ME.orders_dash
```

✅ **Check:** `bq show bhooklagi_$ME.orders_dash` shows **78764** Total Rows.

### 5. Build the materialised view

A materialised view (MV) stores the result of an aggregation and keeps it up to date by itself.

```bash
bq query --use_legacy_sql=false "
CREATE MATERIALIZED VIEW bhooklagi_$ME.mv_area_daily
OPTIONS (enable_refresh = TRUE, refresh_interval_minutes = 30)
AS
SELECT DATE(order_ts, 'Asia/Kolkata') AS order_date,
       area,
       COUNT(*)                           AS orders,
       SUM(amount)                        AS revenue,
       COUNTIF(is_late)                   AS late_orders,
       APPROX_COUNT_DISTINCT(customer_id) AS customers
FROM bhooklagi_$ME.orders_dash
GROUP BY order_date, area"
```

✅ **Check:** `bq ls bhooklagi_$ME` lists `mv_area_daily` with type `MATERIALIZED_VIEW`, and this
returns **5,200** (final night):

```bash
bq query --use_legacy_sql=false "
SELECT SUM(orders) AS final_night FROM bhooklagi_$ME.mv_area_daily
WHERE order_date = '2026-05-31'"
```

### 6. Compare the bytes: base table vs MV

```bash
bq query --use_legacy_sql=false --dry_run "
SELECT DATE(order_ts, 'Asia/Kolkata') AS order_date, area, COUNT(*) AS orders
FROM bhooklagi_$ME.orders_dash GROUP BY order_date, area"
bq query --use_legacy_sql=false --dry_run "
SELECT order_date, area, orders FROM bhooklagi_$ME.mv_area_daily"
```

✅ **Check:** the MV query reads far fewer bytes. The MV holds one row per day per area, not one row
per order. (BigQuery can sometimes rewrite a query on the base table to use the MV by itself. If the
first number is already small, that is smart tuning at work ⚠️ VERIFY-ON-GCP whether dry runs show it.)

### 7. Prove it is always fresh

Note Bidholi's final-night count, add one test order, and look again:

```bash
bq query --use_legacy_sql=false "SELECT orders FROM bhooklagi_$ME.mv_area_daily WHERE order_date = '2026-05-31' AND area = 'Bidholi'"
bq query --use_legacy_sql=false "
INSERT INTO bhooklagi_$ME.orders_dash
  (order_id, order_ts, customer_id, restaurant_id, area, item_count, amount, payment_method, is_late, channel)
VALUES ('TEST-$ME', TIMESTAMP '2026-05-31 21:00:00+05:30', 'C00001', 'R0002', 'Bidholi', 1, 199, 'UPI', FALSE, 'app')"
bq query --use_legacy_sql=false "SELECT orders FROM bhooklagi_$ME.mv_area_daily WHERE order_date = '2026-05-31' AND area = 'Bidholi'"
```

✅ **Check:** the second number is exactly **one more** than the first, straight away, even though
the scheduled refresh has not run. BigQuery combines the stored result with the new rows on the fly.

### 8. Put Tanya's chart on it (Data Studio)

1. Open Data Studio → **Create** → **Report** → pick the **BigQuery** connector → authorise if asked.
2. **My projects** → your project → `bhooklagi_$ME` (run `echo bhooklagi_$ME` to see yours) →
   `mv_area_daily` → **Add** → **Add to report**.
3. Change the default table to a **Time series** chart. Dimension `order_date`, Metric `orders`
   (Sum), Breakdown dimension `area`.
4. **Add a control** → **Drop-down list** → Control field `area`.
5. Rename the report `Tanya ops – $ME` (type your roll number) and click **View**.

✅ **Check:** there is a clear spike on **31 May**. Pick Bidholi in the drop-down and the chart
redraws almost instantly. Every click is now a small query on the MV, often answered from cache.

## 🧠 Why this matters

Dashboards ask the same questions again and again, so do the heavy work once. The **query cache**
makes an identical repeat free. A **materialised view** keeps an aggregation precomputed and
fresh, and BigQuery can even route matching queries to it. **Approximate functions** make big
distinct counts cheap and are MV-friendly. BI Engine (in-memory acceleration) is the next step up,
shown by your trainer, not needed today.

## 🔥 Boss level

Build a second MV on DE 3.1's `orders_fast`, partitioned by `order_date`, so it lines up with the
base table's partitions. Find out what DE 3.1's `require_partition_filter` seat belt does to it
(⚠️ VERIFY-ON-GCP). Then find Data Studio's own queries in `JOBS_BY_USER` and check whether they
hit the cache.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `Materialized view … COUNT(DISTINCT) is not supported` | Exact distinct counts cannot be refreshed incrementally | Use `APPROX_COUNT_DISTINCT`, as in Step 5 |
| `Already Exists: Table …mv_area_daily` | You ran Step 5 twice | `bq rm -f -t bhooklagi_$ME.mv_area_daily`, then run Step 5 again |
| `cache_hit` is `false` both times | The two query texts were not identical, or you ran with `--nouse_cache` | Use the loop in Step 2 exactly as it is |
| Data Studio says it cannot find your dataset | Wrong project picked, or wrong Google account signed in | Check the account icon top right, then **My projects** → the lab project |
| The Data Studio chart still shows the old number after Step 7 | Data Studio keeps its own cache | **View** mode → ⋮ menu → **Refresh data** |
| `-bash: !…: event not found` | `!` inside double quotes | Use `<>` instead of `!=` |

## 🧹 Clean up

Keep the MV until the end of today if you want to show off the chart. Then:

```bash
bq rm -f -t bhooklagi_$ME.mv_area_daily
bq rm -f -t bhooklagi_$ME.orders_dash
```

✅ **Check:** `bq ls bhooklagi_$ME` lists neither. The Data Studio report now shows an error, which
is expected. Delete it from the Data Studio home page too.

## 📌 You can now say

"I made a BI dashboard fast and cheap with a BigQuery materialised view, the query cache and
approximate aggregation, and measured the difference."
Maps to: *Professional Data Engineer — Section 4: Preparing and using data for analysis (preparing
data for visualisation, materialised views) and Section 5: Maintaining and automating data
workloads (optimising resources)*.

## Docs

- Materialised views intro: https://cloud.google.com/bigquery/docs/materialized-views-intro
- Create materialised views (supported aggregates, refresh options): https://cloud.google.com/bigquery/docs/materialized-views-create
- Smart tuning: https://cloud.google.com/bigquery/docs/materialized-views-use
- Cached query results: https://cloud.google.com/bigquery/docs/cached-results
- Approximate aggregate functions: https://cloud.google.com/bigquery/docs/reference/standard-sql/approximate_aggregate_functions
- Data Studio BigQuery connector: https://support.google.com/looker-studio/answer/6370296
