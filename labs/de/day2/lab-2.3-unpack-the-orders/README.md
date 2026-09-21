# DE 2.3 — Unpack the orders

> ⏱ **40 min** · 👤 Solo · 💸 near zero (one ~13 MB load, queries scan a few MB) · 📶 Beginner → Medium · DE Day 2 · Session 3

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real.

## The story

The CSV orders tell you *that* someone in Bidholi spent ₹767. They do not tell you *what* they ate.
The app's backend keeps the full order as JSON, with the dishes inside it as a list. Riya wants the
top dishes in every area before the marketing team plans next season's match-night combos. 🍜

**By the end you will have** `bhooklagi_$ME.orders_nested` — the last 10 days of May with each
order's `items[]` array intact — and a query that names the top 3 dishes in every Dehradun area.

## You will build

```mermaid
flowchart LR
  F[gs://upes-de-$ME-raw<br/>bhooklagi/orders_nested/<br/>orders_nested.ndjson] -->|bq load<br/>NEWLINE_DELIMITED_JSON| T[(orders_nested<br/>1 row per order<br/>items ARRAY of STRUCT)]
  T -->|UNNEST| U[1 row per dish line]
  U -->|GROUP BY area, dish<br/>QUALIFY top 3| R[Top dishes per area]
```

## Before you start

- [ ] DE 2.1 is done: `gcloud storage ls gs://upes-de-$ME-raw/bhooklagi/orders_nested/` shows the file
- [ ] DE 2.2 is done: `bq ls bhooklagi_$ME` lists `orders`
- [ ] `echo "$ME | $PROJECT_ID | $REGION"` prints three values

## Steps

### 1. Look at one order 👀

```bash
gcloud storage cat gs://upes-de-$ME-raw/bhooklagi/orders_nested/orders_nested.ndjson | head -1
```

✅ **Check:** one long line of JSON. Find `"items":[{...},{...}]` at the end — a list of dishes,
each with `item_id`, `item_name`, `qty` and `price`. One line = one order. That is what
**newline-delimited JSON** means.

Notice the first order lists `Chicken Momos (6)` **twice**, `qty` 1 each. Real apps do this all the
time. Your SQL must add up `qty`, not count lines.

### 2. Describe the shape in a schema 🧬

The new bits: `items` is a `RECORD` (a `STRUCT`) with mode `REPEATED` (an `ARRAY`).

```bash
cat > orders_nested_schema.json <<'EOF'
[
  {"name": "order_id",       "type": "STRING",    "mode": "REQUIRED"},
  {"name": "order_ts",       "type": "TIMESTAMP", "mode": "REQUIRED"},
  {"name": "customer_id",    "type": "STRING"},
  {"name": "restaurant_id",  "type": "STRING"},
  {"name": "area",           "type": "STRING"},
  {"name": "item_count",     "type": "INT64"},
  {"name": "amount",         "type": "NUMERIC"},
  {"name": "payment_method", "type": "STRING"},
  {"name": "promo_code",     "type": "STRING"},
  {"name": "rider_id",       "type": "STRING"},
  {"name": "promised_min",   "type": "INT64"},
  {"name": "delivered_min",  "type": "INT64"},
  {"name": "is_late",        "type": "BOOL"},
  {"name": "rating",         "type": "INT64"},
  {"name": "channel",        "type": "STRING"},
  {"name": "items", "type": "RECORD", "mode": "REPEATED", "fields": [
    {"name": "item_id",   "type": "STRING"},
    {"name": "item_name", "type": "STRING"},
    {"name": "qty",       "type": "INT64"},
    {"name": "price",     "type": "NUMERIC"}
  ]}
]
EOF
python3 -m json.tool orders_nested_schema.json > /dev/null && echo "schema OK"
```

✅ **Check:** `schema OK`. Columns with no `mode` are `NULLABLE` — handy, because `rating` is
`null` when a customer did not rate.

### 3. Load the JSON 📥

```bash
bq --location=$REGION load \
  --source_format=NEWLINE_DELIMITED_JSON \
  --replace \
  bhooklagi_$ME.orders_nested \
  gs://upes-de-$ME-raw/bhooklagi/orders_nested/orders_nested.ndjson \
  ./orders_nested_schema.json
```

✅ **Check:**

```bash
bq query --use_legacy_sql=false "SELECT COUNT(*) AS orders, MIN(DATE(order_ts, 'Asia/Kolkata')) AS first_day, MAX(DATE(order_ts, 'Asia/Kolkata')) AS last_day FROM bhooklagi_$ME.orders_nested"
```

shows **27379** orders from **2026-05-22** to **2026-05-31** — exactly the last 10 days of your
`orders` table. ⚠️ VERIFY-ON-GCP (JSON loader accepts `2026-05-22 18:30:58+05:30` as TIMESTAMP)

### 4. Touch the array without unpacking it 🎁

```bash
SQL="SELECT order_id, area, item_count,
  ARRAY_LENGTH(items) AS lines,
  items[OFFSET(0)].item_name AS first_dish
FROM bhooklagi_$ME.orders_nested
ORDER BY order_id
LIMIT 5"
bq query --use_legacy_sql=false "$SQL"
```

✅ **Check:** 5 rows. `lines` equals `item_count` on every row, and `first_dish` is a real dish
name. `items[OFFSET(0)]` means "the first element" — arrays in BigQuery start at 0 with `OFFSET`
and at 1 with `ORDINAL`.

Now prove it for all 27,379 orders, not just 5:

```bash
bq query --use_legacy_sql=false "SELECT COUNTIF(item_count != ARRAY_LENGTH(items)) AS mismatches FROM bhooklagi_$ME.orders_nested"
```

✅ **Check:** `mismatches` = **0**. A data engineer trusts, then checks. 😌

### 5. UNNEST: one row per dish 📤

`UNNEST(items)` turns each order's array into rows, one per dish line, joined back to its order.

```bash
SQL="SELECT o.order_id, o.area, item.item_name, item.qty, item.price
FROM bhooklagi_$ME.orders_nested AS o, UNNEST(o.items) AS item
ORDER BY o.order_id
LIMIT 6"
bq query --use_legacy_sql=false "$SQL"
```

✅ **Check:** the same `order_id` appears on several rows in a row — once per dish. The comma
before `UNNEST` is a `CROSS JOIN`, but only with *that order's own* items, so it is cheap.

### 6. The classic trap: counting after UNNEST 🪤

```bash
SQL="SELECT COUNT(*) AS rows_after_unnest, COUNT(DISTINCT o.order_id) AS real_orders
FROM bhooklagi_$ME.orders_nested AS o, UNNEST(o.items) AS item"
bq query --use_legacy_sql=false "$SQL"
```

✅ **Check:** `rows_after_unnest` is **bigger** than `real_orders`, and `real_orders` is **27379**.
After an `UNNEST`, `COUNT(*)` counts dish lines, not orders. Getting this wrong is how dashboards end
up saying "orders doubled!" when they did not.

### 7. Top 3 dishes per area 🏆

Dry run first, then the real thing.

```bash
SQL="SELECT o.area, item.item_name, SUM(item.qty) AS qty_sold
FROM bhooklagi_$ME.orders_nested AS o, UNNEST(o.items) AS item
GROUP BY o.area, item.item_name
QUALIFY ROW_NUMBER() OVER (PARTITION BY o.area ORDER BY SUM(item.qty) DESC) <= 3
ORDER BY o.area, qty_sold DESC"
bq query --use_legacy_sql=false --dry_run "$SQL"
bq query --use_legacy_sql=false --max_rows=100 "$SQL"
```

✅ **Check:** the dry run reports a few MB at most. The result has exactly **3 rows per area**,
areas in A–Z order. Look closely: in most areas the top three are **drinks** — Dehradun runs on chai
and coffee ☕. Then look at **Bidholi**, the campus area. Different menu entirely. Discuss with your
neighbour why. 🎓

`QUALIFY` filters on a window function, the way `HAVING` filters on an aggregate. Without it you
would need a subquery.

### 8. Final night, the campus crowd 🏏

```bash
SQL="SELECT ROUND(100 * COUNTIF(area = 'Bidholi') / COUNT(*), 1) AS bidholi_share_pct
FROM bhooklagi_$ME.orders_nested
WHERE DATE(order_ts, 'Asia/Kolkata') = '2026-05-31'"
bq query --use_legacy_sql=false "$SQL"
```

✅ **Check:** **19.9** — on final night, about one order in five came from Bidholi. On a normal day
it is about 13.3%. The hostels were watching.

## 🧠 Why this matters

In a classic database an order and its dishes live in two tables and every question needs a `JOIN`.
In BigQuery you can keep the dishes **inside** the order as an `ARRAY` of `STRUCT`s: the data is
stored together, read together, and there is no join to pay for on a table with billions of rows.
It also matches how apps already produce data — JSON with lists in it. The skill you practised is
knowing *when* to `UNNEST` (to aggregate by dish) and when not to (to count orders). Avro, Parquet
and JSON all carry nested data; CSV cannot, which is why the nested file is JSON.

## 🔥 Boss level

Build **one row per area** with a column `top3` that is an `ARRAY` of `STRUCT<item_name, qty_sold>`
— the leaderboard, nested back up. Hint: `ARRAY_AGG(STRUCT(item_name, qty_sold) ORDER BY qty_sold
DESC LIMIT 3)` over the result of a subquery that already sums per area and dish. Save it as
`bhooklagi_$ME.area_top_dishes` with `CREATE OR REPLACE TABLE`. Answer in `solution/boss-top3.sql`.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `Error while reading data ... JSON parsing error in row starting at position 0` | The file was loaded as CSV (default format) | Add `--source_format=NEWLINE_DELIMITED_JSON` |
| `JSON table encountered too many errors ... No such field: items` | Schema file is missing `items` or you pasted the old orders schema | Use the schema from step 2 |
| `Values referenced in UNNEST must be arrays. UNNEST contains expression of type STRUCT` | `items` was declared `RECORD` without `"mode": "REPEATED"` | Fix the schema, reload with `--replace` |
| `Cannot access field item_name on a value with type ARRAY<STRUCT<...>>` | You wrote `items.item_name` without unnesting | Use `UNNEST(o.items) AS item`, then `item.item_name` |
| `Array index 0 is out of bounds` | `items[OFFSET(0)]` on an empty array | Use `items[SAFE_OFFSET(0)]` — returns `NULL` instead |
| Numbers look twice as big as yesterday | `COUNT(*)` after `UNNEST` (step 6) | Use `COUNT(DISTINCT order_id)` |

## 🧹 Clean up

```bash
bq rm -f -t bhooklagi_$ME.area_top_dishes
rm -f orders_nested_schema.json
# KEEP bhooklagi_$ME.orders_nested — Day 3 uses it.
```

✅ **Check:** `bq ls bhooklagi_$ME` shows `orders` and `orders_nested`. (The first line may say the
boss table was not found — fine if you skipped the boss level.)

## 📌 You can now say

"I modelled orders with nested and repeated fields in BigQuery and queried them with UNNEST, STRUCT
and window functions."
Maps to: *Professional Data Engineer — Section 3: Storing the data → Planning the use of a data
warehouse (data modelling, normalisation vs denormalisation)* and *Section 4: Preparing and using
data for analysis*. ⚠️ VERIFY-ON-GCP (section wording)

## Docs

- Loading JSON: https://cloud.google.com/bigquery/docs/loading-data-cloud-storage-json
- Nested and repeated fields: https://cloud.google.com/bigquery/docs/nested-repeated
- Working with arrays (UNNEST, OFFSET): https://cloud.google.com/bigquery/docs/arrays
- QUALIFY clause: https://cloud.google.com/bigquery/docs/reference/standard-sql/query-syntax#qualify_clause
- Array functions: https://cloud.google.com/bigquery/docs/reference/standard-sql/array_functions
- Dry runs: https://cloud.google.com/bigquery/docs/running-queries#dry-run
