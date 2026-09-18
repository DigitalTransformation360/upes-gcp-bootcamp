# DE 3.3 — Raw to gold

> ⏱ **45 min** · 👤 Solo · 💸 a few MB scanned · 📶 Medium-easy · DE Day 3 · Session 3

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real.

## The story

24 May was a match night, and the restaurant POS partner re-sent their order export for it. Tanya
forwarded it with "pls use this, it's the official one 🙏". Riya opened it, went quiet, and then
typed "Intern, this one's yours." The file is a mess: repeats, blanks, minus signs, two date
formats. Classic.

**By the end you will have** a bronze → silver → gold pipeline in plain SQL: the raw file loaded
as-is, a cleaned silver batch, a `MERGE` that folds it into `orders_clean` without creating
duplicates, and two gold tables (`restaurant_leaderboard`, `area_demand`) that Kabir can read
without asking you anything.

## You will build

```mermaid
flowchart LR
  A[orders_dirty.csv<br/>gs://upes-de-shared] -->|bq load, all STRING| B[(🥉 orders_bronze)]
  B -->|clean + dedupe SQL| C[(🥈 orders_silver)]
  D[(orders<br/>DE Day 2)] -->|all days except 24 May| E[(orders_clean)]
  C -->|MERGE| E
  D -->|MERGE late updates for 24 May| E
  E --> F[(🥇 restaurant_leaderboard)]
  E --> G[(🥇 area_demand)]
```

## Before you start

- [ ] Cloud Shell is open and `echo $ME $PROJECT_ID $REGION` prints three values
- [ ] You know that `MERGE` means "update the rows that match, insert the ones that don't"
- [ ] Bingo card ready: duplicate IDs · blank areas · negative amounts · `NA` ratings · two date
      formats · lowercase payment methods. Six problems are hiding in the file. Find all six.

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

### 2. Bronze: load the raw file exactly as it is

Every column is `STRING`. Bronze never rejects a row because of bad data. It keeps the evidence.

```bash
bq --location=$REGION load --replace --source_format=CSV --skip_leading_rows=1 \
  bhooklagi_$ME.orders_bronze gs://upes-de-shared/bhooklagi/orders_dirty.csv \
  order_id:STRING,order_ts:STRING,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:STRING,amount:STRING,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:STRING,delivered_min:STRING,is_late:STRING,rating:STRING,channel:STRING
gcloud storage cat gs://upes-de-shared/bhooklagi/orders_dirty.csv | wc -l
bq query --use_legacy_sql=false "SELECT COUNT(*) AS bronze_rows FROM bhooklagi_$ME.orders_bronze"
```

✅ **Check:** `bronze_rows` is exactly the `wc -l` number minus 1 (the header). Nothing lost.

### 3. Play detective: count every problem

```bash
bq query --use_legacy_sql=false "
SELECT
  COUNT(*)                                                 AS total_rows,
  COUNT(DISTINCT order_id)                                 AS distinct_orders,
  COUNTIF(area IS NULL OR TRIM(area) = '')                 AS blank_area,
  COUNTIF(SAFE_CAST(amount AS INT64) < 0)                  AS negative_amount,
  COUNTIF(rating = 'NA')                                   AS na_rating,
  COUNTIF(REGEXP_CONTAINS(order_ts, r'^[0-9]{2}/'))        AS ddmmyyyy_dates,
  COUNTIF(payment_method <> UPPER(payment_method))         AS lowercase_payment
FROM bhooklagi_$ME.orders_bronze"
```

Then look at the two date formats side by side:

```bash
bq query --use_legacy_sql=false "
SELECT order_id, order_ts, area, amount, payment_method, rating
FROM bhooklagi_$ME.orders_bronze
WHERE order_ts LIKE '%/%' OR rating = 'NA'
LIMIT 5"
```

✅ **Check:** `distinct_orders` is **smaller** than `total_rows` (that gap is your duplicates) and
every other counter is **above zero**. Six out of six on your bingo card. 🎉 Write the numbers
down, you will compare them in Step 4.

### 4. Silver: clean, type and dedupe

One query fixes all six. Read the comments, they are the lesson.

```bash
bq query --use_legacy_sql=false "
CREATE OR REPLACE TABLE bhooklagi_$ME.orders_silver AS
WITH typed AS (
  SELECT
    TRIM(order_id) AS order_id,
    COALESCE(                                                        -- two date formats -> one TIMESTAMP
      SAFE.PARSE_TIMESTAMP('%Y-%m-%d %H:%M:%S%Ez', order_ts),
      SAFE.PARSE_TIMESTAMP('%d/%m/%Y %H:%M:%S', order_ts, 'Asia/Kolkata')) AS order_ts,
    customer_id,
    restaurant_id,
    NULLIF(TRIM(area), '') AS area,                                  -- blank -> NULL, filled below
    SAFE_CAST(item_count AS INT64) AS item_count,
    ABS(SAFE_CAST(amount AS INT64)) AS amount,                       -- minus sign was a sign bug
    UPPER(TRIM(payment_method)) AS payment_method,                   -- upi -> UPI
    NULLIF(promo_code, '') AS promo_code,
    rider_id,
    SAFE_CAST(promised_min AS INT64) AS promised_min,
    SAFE_CAST(delivered_min AS INT64) AS delivered_min,
    SAFE_CAST(is_late AS BOOL) AS is_late,
    SAFE_CAST(NULLIF(rating, 'NA') AS INT64) AS rating,              -- NA means unknown, so NULL
    channel
  FROM bhooklagi_$ME.orders_bronze
),
deduped AS (                                                         -- keep one row per order_id
  SELECT * EXCEPT (rn) FROM (
    SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY order_ts) AS rn FROM typed)
  WHERE rn = 1
)
SELECT d.order_id, d.order_ts, d.customer_id, d.restaurant_id,
       COALESCE(d.area, r.area) AS area,                             -- an order's area = its restaurant's area
       d.item_count, d.amount, d.payment_method, d.promo_code, d.rider_id,
       d.promised_min, d.delivered_min, d.is_late, d.rating, d.channel
FROM deduped d
LEFT JOIN shared.restaurants r USING (restaurant_id)"
```

Re-run the detective on silver:

```bash
bq query --use_legacy_sql=false "
SELECT COUNT(*) AS silver_rows, COUNT(DISTINCT order_id) AS distinct_orders,
       COUNTIF(area IS NULL) AS blank_area, COUNTIF(amount < 0) AS negative_amount,
       COUNTIF(order_ts IS NULL) AS bad_dates,
       COUNTIF(payment_method NOT IN ('UPI', 'CARD', 'WALLET', 'COD')) AS odd_payments
FROM bhooklagi_$ME.orders_silver"
```

✅ **Check:** `silver_rows` = `distinct_orders` = Step 3's `distinct_orders`, and the other four
columns are all **0**.

### 5. Start orders_clean from everything we already trust

Day 2's orders for every day **except** 24 May. We cluster by `order_id` because that is what
`MERGE` will look up.

```bash
bq query --use_legacy_sql=false "
CREATE OR REPLACE TABLE bhooklagi_$ME.orders_clean
CLUSTER BY order_id AS
SELECT * FROM bhooklagi_$ME.orders
WHERE DATE(order_ts, 'Asia/Kolkata') <> '2026-05-24'"
bq query --use_legacy_sql=false "SELECT COUNT(*) AS rows_so_far FROM bhooklagi_$ME.orders_clean"
```

✅ **Check:** 78,764 − 3,499 (24 May's orders) = **75,265** rows.

### 6. MERGE the silver batch in

```bash
bq query --use_legacy_sql=false "
MERGE bhooklagi_$ME.orders_clean T
USING bhooklagi_$ME.orders_silver S
ON T.order_id = S.order_id
WHEN MATCHED AND T.rating IS NULL AND S.rating IS NOT NULL THEN
  UPDATE SET rating = S.rating
WHEN NOT MATCHED THEN
  INSERT ROW"
```

✅ **Check:** the output says `Number of affected rows:` equal to your silver row count. All of them
were new, so all were inserted.

### 7. Run the exact same MERGE again

Pipelines get re-run (retries, backfills, someone pressing the button twice). Press the up arrow
twice and run Step 6 again.

✅ **Check:** `Number of affected rows: 0`. No duplicates, no damage. That property has a name:
**idempotent**. Put it in your interview answers.

### 8. Late updates from the app feed

The silver batch covered only part of 24 May, and some ratings arrived as `NA`. Day 2's `orders`
has the rest. MERGE it in: insert what is missing, fill ratings we did not know.

```bash
bq query --use_legacy_sql=false "
MERGE bhooklagi_$ME.orders_clean T
USING (SELECT * FROM bhooklagi_$ME.orders
       WHERE DATE(order_ts, 'Asia/Kolkata') = '2026-05-24') S
ON T.order_id = S.order_id
WHEN MATCHED AND T.rating IS NULL AND S.rating IS NOT NULL THEN
  UPDATE SET rating = S.rating
WHEN NOT MATCHED THEN
  INSERT ROW"
bq query --use_legacy_sql=false "
SELECT COUNT(*) AS total, COUNTIF(DATE(order_ts, 'Asia/Kolkata') = '2026-05-24') AS may_24,
       SUM(amount) AS revenue
FROM bhooklagi_$ME.orders_clean"
```

✅ **Check:** `total` = **78,764**, `may_24` = **3,499**, `revenue` = **39,616,354** (about
₹3.96 crore, the whole month). Your cleaned table now agrees with the trusted one to the rupee.

### 9. Gold: the restaurant leaderboard

```bash
bq query --use_legacy_sql=false "
CREATE OR REPLACE TABLE bhooklagi_$ME.restaurant_leaderboard AS
SELECT r.restaurant_id, r.name, r.area, r.cuisine,
       COUNT(o.order_id)                     AS orders,
       IFNULL(SUM(o.amount), 0)              AS revenue,
       ROUND(AVG(o.rating), 2)               AS avg_rating,
       ROUND(100 * COUNTIF(o.is_late) / NULLIF(COUNT(o.order_id), 0), 1) AS late_pct,
       RANK() OVER (ORDER BY IFNULL(SUM(o.amount), 0) DESC) AS revenue_rank
FROM shared.restaurants r
LEFT JOIN bhooklagi_$ME.orders_clean o USING (restaurant_id)
GROUP BY r.restaurant_id, r.name, r.area, r.cuisine"
bq query --use_legacy_sql=false "SELECT revenue_rank, name, area, orders, revenue, avg_rating, late_pct FROM bhooklagi_$ME.restaurant_leaderboard ORDER BY revenue_rank LIMIT 5"
```

✅ **Check:** the leaderboard has one row per restaurant (compare with
`bq query --use_legacy_sql=false "SELECT COUNT(*) FROM shared.restaurants"`), and the top 5 prints.

### 10. Gold: area demand, with match days marked

```bash
bq query --use_legacy_sql=false "
CREATE OR REPLACE TABLE bhooklagi_$ME.area_demand AS
WITH daily AS (
  SELECT DATE(order_ts, 'Asia/Kolkata') AS order_date, area,
         COUNT(*) AS orders, SUM(amount) AS revenue
  FROM bhooklagi_$ME.orders_clean
  GROUP BY order_date, area)
SELECT d.order_date, d.area, d.orders, d.revenue,
       ROUND(100 * d.orders / SUM(d.orders) OVER (PARTITION BY d.order_date), 1) AS share_of_day_pct,
       m.match_id IS NOT NULL AS is_match_day
FROM daily d
LEFT JOIN shared.matches m ON m.match_date = d.order_date"
bq query --use_legacy_sql=false "SELECT area, orders, share_of_day_pct, is_match_day FROM bhooklagi_$ME.area_demand WHERE order_date = '2026-05-31' ORDER BY orders DESC LIMIT 3"
```

✅ **Check:** on 31 May `is_match_day` is `true` and Bidholi's `share_of_day_pct` is **19.9**. The
campus crowd showed up for the final. 🏏

## 🧠 Why this matters

**Bronze** keeps the raw evidence, **silver** is typed and deduplicated, **gold** answers business
questions. This is ELT: load first, transform inside the warehouse with SQL. `MERGE` is how
warehouses absorb re-sent files and late updates without duplicates, and a MERGE you can run twice
safely is the difference between a pipeline and a liability.

## 🔥 Boss level

Kabir wants payment-method share per area in gold. Build `payment_mix_by_area` from `orders_clean`
and check your city-wide totals land on UPI 61.95%, card 18.15%, wallet 11.89%, COD 8.01%. Hint:
`SUM(COUNT(*)) OVER (PARTITION BY area)`.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `Error while reading data … Could not parse 'NA' as INT64` | You loaded bronze with a typed schema | Bronze is all `STRING`; re-run Step 2 exactly |
| `UPDATE/MERGE must match at most one source row for each target row` | Your source still has duplicate `order_id`s | MERGE from `orders_silver`, never from `orders_bronze` |
| `Inserted row has wrong column count` | `INSERT ROW` needs source and target columns in the same order | Use Step 4's final `SELECT` list as it is |
| `Not found: Dataset …:shared` | Your account cannot read the shared dataset yet | Tell a mentor your roll number |
| `-bash: !…: event not found` | `!` inside double quotes | We used `<>`; keep it that way |
| Step 8 revenue is off | Step 5 ran twice after Step 6, or Step 6 ran before Step 5 | Re-run Steps 5, 6 and 8 in order |

## 🧹 Clean up

`orders_clean` and both gold tables are used in DE 3.4 and 3.5. Keep them. Drop the scratch layers:

```bash
bq rm -f -t bhooklagi_$ME.orders_bronze
bq rm -f -t bhooklagi_$ME.orders_silver
```

✅ **Check:** `bq ls bhooklagi_$ME` shows `orders`, `orders_clean`, `restaurant_leaderboard`,
`area_demand`, and no bronze or silver.

## 📌 You can now say

"I built a bronze-silver-gold ELT pipeline in BigQuery SQL that cleans a dirty file, deduplicates it
and upserts it with an idempotent MERGE."
Maps to: *Professional Data Engineer — Section 2: Ingesting and processing the data (data
cleansing, transformation, handling duplicates and late data) and Section 4: Preparing and using data
for analysis*.

## Docs

- Loading CSV into BigQuery: https://cloud.google.com/bigquery/docs/loading-data-cloud-storage-csv
- `MERGE` statement: https://cloud.google.com/bigquery/docs/reference/standard-sql/dml-syntax#merge_statement
- `PARSE_TIMESTAMP` and format elements: https://cloud.google.com/bigquery/docs/reference/standard-sql/format-elements
- `SAFE.` prefix and `SAFE_CAST`: https://cloud.google.com/bigquery/docs/reference/standard-sql/functions-reference#safe_prefix
- Window functions: https://cloud.google.com/bigquery/docs/reference/standard-sql/window-function-calls
