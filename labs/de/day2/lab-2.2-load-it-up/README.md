# DE 2.2 — Load it up

> ⏱ **40 min** · 👤 Solo · 💸 near zero (load jobs are free; queries scan a few MB) · 📶 Beginner · DE Day 2 · Session 2

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real.

## The story

The lake is full. Now Sameer the analyst wants SQL, not CSV files. You could let BigQuery guess
what every column is — or you could tell it. Tonight you try both, then plant a tiny time bomb in
"tomorrow's" file and watch which table survives. 💣

**By the end you will have** `bhooklagi_$ME.orders` — all **78,764** May orders with a schema you
wrote yourself — and a clear answer to "autodetect or explicit?" that you can defend in an interview.

## You will build

```mermaid
flowchart LR
  R[gs://upes-de-$ME-raw<br/>bhooklagi/orders/*.csv] -->|bq load --autodetect| A[(orders_autodetect<br/>BigQuery guessed)]
  R -->|bq load + orders_schema.json| O[(orders<br/>you decided)]
  T[incoming/orders_2026-06-01.csv<br/>the time bomb] -.->|append| A
  T -.->|load| J[(orders_june_test)]
```

## Before you start

- [ ] DE 2.1 is done: `gcloud storage ls gs://upes-de-$ME-raw/bhooklagi/orders/*.csv | wc -l` prints 31
- [ ] `echo "$ME | $PROJECT_ID | $REGION"` prints three values
- [ ] You are in Cloud Shell

## Steps

### 1. Make sure your dataset exists 🗂️

```bash
bq --location=$REGION mk --dataset --description="BhookLagi warehouse for $ME" $PROJECT_ID:bhooklagi_$ME
```

✅ **Check:** either `Dataset '...:bhooklagi_...' successfully created` or
`BigQuery error ... Already exists` — both are fine (the trainer may have made it for you). Then:

```bash
bq show --format=prettyjson bhooklagi_$ME | grep '"location"'
```

prints `"location": "asia-south1"`. Your data and your bucket now live in the same region, which
matters in DE 2.4.

### 2. Let BigQuery guess (autodetect) 🎲

```bash
bq --location=$REGION load \
  --source_format=CSV \
  --autodetect \
  --skip_leading_rows=1 \
  bhooklagi_$ME.orders_autodetect \
  "gs://upes-de-$ME-raw/bhooklagi/orders/*.csv"
```

The quotes around the `gs://` path matter: they stop Cloud Shell from trying to expand the `*` itself.

✅ **Check:** after a few seconds, `Waiting on bqjob_... DONE`. Then:

```bash
bq query --use_legacy_sql=false "SELECT COUNT(*) AS orders FROM bhooklagi_$ME.orders_autodetect"
```

shows **78764**. Zero config, correct row count. Autodetect looks great so far…

### 3. Read what it guessed 🔍

```bash
bq show --schema --format=prettyjson bhooklagi_$ME.orders_autodetect
```

✅ **Check:** 15 columns. Find these four and note their types:
`order_ts` → `TIMESTAMP`, `amount` → `INTEGER`, `is_late` → `BOOLEAN`, `rating` → `INTEGER`.
Every column is `NULLABLE` and none has a description. ⚠️ VERIFY-ON-GCP (exact autodetected types)

`amount` is `INTEGER` because every May amount happened to be a whole number of rupees. BigQuery
looked at a sample and guessed. Remember that.

### 4. Write the schema yourself ✍️

```bash
cat > orders_schema.json <<'EOF'
[
  {"name": "order_id",       "type": "STRING",    "mode": "REQUIRED", "description": "Unique order ID, e.g. O0000090"},
  {"name": "order_ts",       "type": "TIMESTAMP", "mode": "REQUIRED", "description": "When the order was placed (source is IST, +05:30)"},
  {"name": "customer_id",    "type": "STRING",    "mode": "NULLABLE", "description": "Customer ID, e.g. C02824"},
  {"name": "restaurant_id",  "type": "STRING",    "mode": "NULLABLE", "description": "Restaurant ID, e.g. R0047"},
  {"name": "area",           "type": "STRING",    "mode": "NULLABLE", "description": "Dehradun delivery area"},
  {"name": "item_count",     "type": "INT64",     "mode": "NULLABLE", "description": "Number of item lines in the order"},
  {"name": "amount",         "type": "NUMERIC",   "mode": "NULLABLE", "description": "Order value in rupees (exact decimal)"},
  {"name": "payment_method", "type": "STRING",    "mode": "NULLABLE", "description": "UPI, CARD, WALLET or COD"},
  {"name": "promo_code",     "type": "STRING",    "mode": "NULLABLE", "description": "Promo code, empty when none"},
  {"name": "rider_id",       "type": "STRING",    "mode": "NULLABLE", "description": "Delivery rider ID, e.g. D0321"},
  {"name": "promised_min",   "type": "INT64",     "mode": "NULLABLE", "description": "Delivery time promised in the app, minutes"},
  {"name": "delivered_min",  "type": "INT64",     "mode": "NULLABLE", "description": "Actual delivery time, minutes"},
  {"name": "is_late",        "type": "BOOL",      "mode": "NULLABLE", "description": "delivered_min > promised_min"},
  {"name": "rating",         "type": "INT64",     "mode": "NULLABLE", "description": "Customer rating 1-5, empty when not rated"},
  {"name": "channel",        "type": "STRING",    "mode": "NULLABLE", "description": "Where the order came from, e.g. app"}
]
EOF
python3 -m json.tool orders_schema.json > /dev/null && echo "schema OK"
```

✅ **Check:** `schema OK`. Three deliberate choices: `amount` is `NUMERIC` (exact money, never
`FLOAT`), `order_id` and `order_ts` are `REQUIRED` (a row without them is garbage and should fail
loudly), and every column has a description Sameer will see in the console.

### 5. Load with your schema 🏗️

```bash
bq --location=$REGION load \
  --source_format=CSV \
  --skip_leading_rows=1 \
  --replace \
  bhooklagi_$ME.orders \
  "gs://upes-de-$ME-raw/bhooklagi/orders/*.csv" \
  ./orders_schema.json
```

`--replace` makes the load re-runnable: run it twice, still one copy of the data.

✅ **Check:**

```bash
bq query --use_legacy_sql=false "SELECT COUNT(*) AS orders, SUM(amount) AS total_rupees FROM bhooklagi_$ME.orders"
```

shows **78764** orders and **39616354** rupees — about **₹3.96 crore** for the month.

### 6. Dry run first, then query 💸

Get into the habit now: ask BigQuery what a query will cost *before* running it.

```bash
SQL="SELECT DATE(order_ts, 'Asia/Kolkata') AS order_day, COUNT(*) AS orders
FROM bhooklagi_$ME.orders
GROUP BY order_day
ORDER BY orders DESC
LIMIT 3"
bq query --use_legacy_sql=false --dry_run "$SQL"
bq query --use_legacy_sql=false "$SQL"
```

✅ **Check:** the dry run says `Query successfully validated ... this query will process ... bytes`
(well under 1 MB — it only reads one column). The real run puts **2026-05-31** on top with **5200**
orders. 🏆 The final.

Why `DATE(order_ts, 'Asia/Kolkata')`? BigQuery stores every `TIMESTAMP` in UTC. Try
`bq query --use_legacy_sql=false "SELECT MIN(order_ts) FROM bhooklagi_$ME.orders"` — it shows a
time on **2026-04-30** in UTC, because midnight in Dehradun is 18:30 the day before in UTC. Always say
which time zone you mean.

### 7. Plant the time bomb 💣

It is 1 June. A new POS partner sends amounts with paise: `249.50`.

```bash
cat > orders_2026-06-01.csv <<'EOF'
order_id,order_ts,customer_id,restaurant_id,area,item_count,amount,payment_method,promo_code,rider_id,promised_min,delivered_min,is_late,rating,channel
O9000001,2026-06-01 20:15:00+05:30,C00001,R0001,Bidholi,2,249.50,UPI,,D0001,30,28,false,5,app
EOF
gcloud storage cp orders_2026-06-01.csv gs://upes-de-$ME-raw/bhooklagi/incoming/orders_2026-06-01.csv
```

Append it to the table BigQuery guessed:

```bash
bq --location=$REGION load --source_format=CSV --skip_leading_rows=1 \
  bhooklagi_$ME.orders_autodetect \
  gs://upes-de-$ME-raw/bhooklagi/incoming/orders_2026-06-01.csv
```

✅ **Check:** it **fails** with something like
`Could not parse '249.50' as INT64 for field amount`. ⚠️ VERIFY-ON-GCP (exact error text)
In production that is a 2 am page for whoever is on call. 📟

### 8. Same file, your schema 🛡️

```bash
bq --location=$REGION load --source_format=CSV --skip_leading_rows=1 --replace \
  bhooklagi_$ME.orders_june_test \
  gs://upes-de-$ME-raw/bhooklagi/incoming/orders_2026-06-01.csv \
  ./orders_schema.json
bq query --use_legacy_sql=false "SELECT order_id, amount FROM bhooklagi_$ME.orders_june_test"
```

✅ **Check:** one row, `O9000001`, amount `249.5`. `NUMERIC` took paise without blinking.

### 9. Compare the two schemas side by side 🆚

```bash
SQL="SELECT column_name, table_name, data_type, is_nullable
FROM bhooklagi_$ME.INFORMATION_SCHEMA.COLUMNS
WHERE table_name IN ('orders', 'orders_autodetect')
  AND column_name IN ('order_id', 'order_ts', 'amount', 'rating')
ORDER BY column_name, table_name"
bq query --use_legacy_sql=false "$SQL"
```

✅ **Check:** 8 rows. For `amount`: `NUMERIC` in `orders`, `INT64` in `orders_autodetect`. For
`order_id`: `is_nullable = NO` in yours, `YES` in the guessed one.

## 🧠 Why this matters

Autodetect **guesses from a sample** of the data. It is brilliant for exploring a file you have never
seen. But a pipeline runs every night on files nobody has looked at, and a guess made on May data
breaks on June data. An explicit schema is a **contract**: exact types (`NUMERIC` for money),
`REQUIRED` columns that reject garbage early, descriptions that document the table, and the same
result every run. Classic trap: autodetect turns a phone-number column into `INTEGER` — you do not do
maths on phone numbers, and `+91` or a leading zero breaks it. IDs and phones are `STRING`. Always.

## 🔥 Boss level

Load `orders_2026-05-31.csv` alone into `bhooklagi_$ME.final_night` **as Parquet** instead of CSV:
first export it from BigQuery with `EXPORT DATA` (format `PARQUET`) to
`gs://upes-de-$ME-clean/bhooklagi/final_night/`, then `bq load --source_format=PARQUET` with **no
schema at all**. Why does Parquet need no `--autodetect` and no schema file?
Hint: Parquet files carry their schema inside. Answer in `solution/boss-parquet.sql`.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `Not found: Dataset ...:bhooklagi_...` | Step 1 skipped or `$ME` blank | `echo $ME`, then run step 1 |
| `Cannot read and write in different locations: source: asia-south1, destination: US` | Dataset was created without `--location` | Delete the empty dataset, re-run step 1 exactly as written |
| `Error while reading data ... Too many errors encountered` | Header row was read as data (missing `--skip_leading_rows=1`) | Add the flag, re-run with `--replace` |
| `Could not parse '...' as TIMESTAMP` | A column is in the wrong position in your schema file | Your schema must list columns in the same order as the CSV header |
| `No matches found` / `Not found: Uris` | Path typo or the `*` was not quoted | Put the `gs://.../*.csv` path in double quotes |
| `Access Denied: ... bigquery.jobs.create` | Your BigQuery role has not propagated | Wait two minutes; still failing → mentor |

## 🧹 Clean up

```bash
bq rm -f -t bhooklagi_$ME.orders_autodetect
bq rm -f -t bhooklagi_$ME.orders_june_test
gcloud storage rm gs://upes-de-$ME-raw/bhooklagi/incoming/orders_2026-06-01.csv
rm -f orders_2026-06-01.csv
# KEEP bhooklagi_$ME.orders and orders_schema.json — DE 2.4 and Day 3 use them.
```

✅ **Check:** `bq ls bhooklagi_$ME` lists `orders` and nothing from this lab's experiments.

## 📌 You can now say

"I loaded 31 days of CSV files into BigQuery with an explicit, documented schema and can explain when
schema autodetection is safe and when it is not."
Maps to: *Professional Data Engineer — Section 2: Ingesting and processing the data → Building the
pipelines* and *Section 3: Storing the data → Planning the use of a data warehouse*.
⚠️ VERIFY-ON-GCP (section wording)

## Docs

- Loading CSV from Cloud Storage: https://cloud.google.com/bigquery/docs/loading-data-cloud-storage-csv
- Schema auto-detection: https://cloud.google.com/bigquery/docs/schema-detect
- Specifying a schema: https://cloud.google.com/bigquery/docs/schemas
- `bq load` reference: https://cloud.google.com/bigquery/docs/reference/bq-cli-reference#bq_load
- Dry runs: https://cloud.google.com/bigquery/docs/running-queries#dry-run
- NUMERIC and other types: https://cloud.google.com/bigquery/docs/reference/standard-sql/data-types
- Timestamps and time zones: https://cloud.google.com/bigquery/docs/reference/standard-sql/timestamp_functions
- INFORMATION_SCHEMA.COLUMNS: https://cloud.google.com/bigquery/docs/information-schema-columns
- EXPORT DATA: https://cloud.google.com/bigquery/docs/reference/standard-sql/export-statements
