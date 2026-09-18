# Lab 1.2 — First queries in BigQuery

> ⏱ **40 min** · 👤 Solo · 💸 near zero (loading is free; every query here reads a few MB at most) · 📶 Easy · Day 1 · Session 2

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

## The story

31 May 2026 was the DPL final, and half of Dehradun ordered food between overs. The founders keep asking
the same five questions in the WhatsApp group, and everyone replies with a different guess. Today the
guessing stops.

**By the end you will have** your own BigQuery dataset `bhooklagi_$ME`, the final night's orders loaded
into it, the whole month loaded next to it, and five numbers you can defend in front of the CTO.

## You will build

```mermaid
flowchart LR
  P[(bigquery-public-data<br/>warm-up)] --> Q{{your SQL}}
  A[gs://upes-de-shared/bhooklagi/orders/<br/>orders_2026-05-31.csv] -- bq load --> B[(bhooklagi_$ME<br/>.day1_final_night)]
  C[orders_2026-05-*.csv<br/>31 files] -- bq load --> D[(bhooklagi_$ME<br/>.day1_orders_may)]
  B --> Q
  D --> Q
  Q --> E[5 answers]
```

## Before you start

- [ ] You finished Lab 1.1, and `echo "$ME $PROJECT_ID $REGION"` prints all three values
- [ ] `bq ls $PROJECT_ID:shared` works (it lists five tables)

## Steps

### 1. Warm up on a public dataset

Google hosts free public datasets in a project called `bigquery-public-data`. You pay only for the bytes
your query reads, so always ask first with `--dry_run`. Our warm-up: Shakespeare's complete works, one row
per word per play.

```bash
bq query --use_legacy_sql=false --dry_run \
  'SELECT word, SUM(word_count) AS times FROM `bigquery-public-data.samples.shakespeare` GROUP BY word ORDER BY times DESC LIMIT 10'
```

✅ **Check:** the output says the query "will process" some bytes, in the low MB range, and no table of
results appears. A dry run reads nothing and costs nothing.

Now run it for real, then ask the important question: did Shakespeare care about food?

```bash
bq query --use_legacy_sql=false \
  'SELECT word, SUM(word_count) AS times FROM `bigquery-public-data.samples.shakespeare` GROUP BY word ORDER BY times DESC LIMIT 10'
bq query --use_legacy_sql=false \
  'SELECT LOWER(word) AS word, SUM(word_count) AS times FROM `bigquery-public-data.samples.shakespeare` WHERE LOWER(word) IN ("love", "hate", "bread", "hungry", "feast") GROUP BY 1 ORDER BY times DESC'
```

✅ **Check:** the first table is full of tiny words (`the`, `I`, `and`…). The second shows `love` far ahead
of `bread`. Priorities.

> The single quotes around the SQL matter: they stop Cloud Shell from treating the backticks as a
> command. Later we use double quotes so that `$ME` gets filled in, and we drop the backticks.

### 2. Make your own dataset in Mumbai

A **dataset** is a folder for tables. It has a location, fixed forever at creation.

```bash
bq --location=$REGION mk --dataset \
  --description="BhookLagi intern $ME" \
  $PROJECT_ID:bhooklagi_$ME
bq show --format=prettyjson $PROJECT_ID:bhooklagi_$ME | grep -E '"location"|"datasetId"'
```

✅ **Check:** you see `"datasetId": "bhooklagi_<your roll number>"` and `"location": "asia-south1"`.

### 3. Load the final night

We give BigQuery an explicit schema instead of letting it guess, so everyone ends up with the same types.

```bash
bq load --source_format=CSV --skip_leading_rows=1 \
  $PROJECT_ID:bhooklagi_$ME.day1_final_night \
  gs://upes-de-shared/bhooklagi/orders/orders_2026-05-31.csv \
  order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INTEGER,amount:INTEGER,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:INTEGER,delivered_min:INTEGER,is_late:BOOLEAN,rating:INTEGER,channel:STRING
bq show $PROJECT_ID:bhooklagi_$ME.day1_final_night
```

✅ **Check:** the load finishes with `DONE`. `bq show` prints a schema tree and **Total Rows: 5200**.

> ⚠️ VERIFY-ON-GCP: the CSV loader must read `2026-05-31 00:24:49+05:30` (UTC offset included) as a TIMESTAMP.

### 4. Look at it in the Console (free)

In the Console, open the left menu → **BigQuery** (it opens BigQuery Studio). In the **Explorer** panel on
the left, expand `upes-de-lab-2026` → `bhooklagi_<your roll number>` → `day1_final_night`. A tab opens with
**Schema**, **Details** and **Preview**. Preview shows real rows and does not run a query, so it is free.

✅ **Check:** the Details tab shows 5,200 rows and a location of asia-south1. In Preview, `order_ts` shows
times in UTC (5 h 30 min behind Dehradun). Remember that; it matters in question 3.

### 5. Question 1 — How many orders did we get on final night?

```bash
bq query --use_legacy_sql=false \
  "SELECT COUNT(*) AS orders FROM bhooklagi_$ME.day1_final_night"
```

✅ **Check:** `5200`. An ordinary weekday in May had about 2,000, so the final was more than double.

### 6. Question 2 — What share of orders arrived late?

```bash
bq query --use_legacy_sql=false \
  "SELECT ROUND(100 * COUNTIF(is_late) / COUNT(*), 1) AS late_pct FROM bhooklagi_$ME.day1_final_night"
```

✅ **Check:** `29.2`. Nearly three in ten orders were late. The riders were not having a fun evening.

### 7. Question 3 — When was the rush?

BigQuery stores timestamps in UTC. We convert to Indian time before taking the hour.

```bash
bq query --use_legacy_sql=false \
  "SELECT EXTRACT(HOUR FROM order_ts AT TIME ZONE 'Asia/Kolkata') AS hour_ist, COUNT(*) AS orders
   FROM bhooklagi_$ME.day1_final_night
   GROUP BY hour_ist ORDER BY orders DESC LIMIT 3"
```

✅ **Check:** the top row is `hour_ist = 20` with **1212** orders. That is 8 to 9 pm, the middle of the
chase. A normal evening peaks at around 254 orders an hour.

### 8. Question 4 — Where did the orders come from?

```bash
bq query --use_legacy_sql=false \
  "SELECT area, COUNT(*) AS orders, ROUND(100 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS pct
   FROM bhooklagi_$ME.day1_final_night
   GROUP BY area ORDER BY orders DESC LIMIT 5"
```

✅ **Check:** **Bidholi** is at the top with **19.9%**. On a normal day it is about 13.3%. Bidholi is where
UPES is. Yes, that means you.

### 9. Question 5 — Was final night really different from the rest of May?

One file is a snapshot. To compare, load all 31 days with a wildcard. Loading is free.

```bash
bq load --source_format=CSV --skip_leading_rows=1 \
  $PROJECT_ID:bhooklagi_$ME.day1_orders_may \
  "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*" \
  order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INTEGER,amount:INTEGER,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:INTEGER,delivered_min:INTEGER,is_late:BOOLEAN,rating:INTEGER,channel:STRING
```

✅ **Check:** `DONE`, and `bq show $PROJECT_ID:bhooklagi_$ME.day1_orders_may` says **Total Rows: 78764**.

Now the price check, then the comparison:

```bash
bq query --use_legacy_sql=false --dry_run \
  "SELECT 'whole month' AS slice, COUNT(*) AS orders, ROUND(100 * COUNTIF(is_late) / COUNT(*), 1) AS late_pct
   FROM bhooklagi_$ME.day1_orders_may
   UNION ALL
   SELECT 'final night', COUNT(*), ROUND(100 * COUNTIF(is_late) / COUNT(*), 1)
   FROM bhooklagi_$ME.day1_orders_may
   WHERE DATE(order_ts, 'Asia/Kolkata') = '2026-05-31'"
```

✅ **Check:** "will process" a few MB at most. Now run the same command **without** `--dry_run`.

✅ **Check:** `whole month | 78764 | 19.2` and `final night | 5200 | 29.2`. Final night was about ten
points worse. Hold that thought; in Lab 1.4 you try to predict it.

### 10. See what the dry run saved you (and what it cost)

```bash
bq ls -j -n 5 $PROJECT_ID
```

✅ **Check:** you see your last five jobs: `load` jobs and `query` jobs, all `SUCCESS`. In the Console,
BigQuery Studio → **Job history** (bottom panel) → **Personal history** shows the bytes billed for each. ⚠️ VERIFY-ON-GCP (panel names)

## 🧠 Why this matters

BigQuery is a **warehouse**: storage and compute are separate, and you pay for the bytes a query **reads**,
not for how long it runs. It stores each column separately, so `SELECT COUNT(*)` or three columns reads far
less than `SELECT *`. Loading from Cloud Storage is free, a dataset's location is fixed forever, and
timestamps live in UTC until you convert them. `--dry_run` turns "I hope this is cheap" into a number.

## 🔥 Boss level

Using `day1_orders_may` only, answer the founders' two bonus questions in one query each:
(a) the payment mix for the month, as whole-number percentages (hint: UPI should come out at 62);
(b) total order value for the month in crore (hint: divide by 1e7; you should get 3.96).
Dry-run both first.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `Already Exists: Dataset upes-de-lab-2026:bhooklagi_...` | You ran step 2 twice | Nothing to fix. Carry on |
| `Not found: Dataset upes-de-lab-2026:bhooklagi_` (name ends in `_`) | `$ME` is empty in this Cloud Shell tab | `source ~/.bashrc`, then `echo $ME` |
| `Error while reading data ... Could not parse 'true' as ...` or a type error | A typo in the long schema line | Copy the schema line again in one piece |
| `Error in query string: ... Unrecognized name: is_late` | You queried a table loaded with the wrong schema | `bq rm -f $PROJECT_ID:bhooklagi_$ME.day1_final_night` and redo step 3 |
| `Syntax error: Unexpected "["` or legacy SQL errors | `--use_legacy_sql=false` is missing | Add it |
| `Not found: Dataset upes-de-lab-2026:bhooklagi_... was not found in location US` | You mixed a public (US) table and your Mumbai table in one query | Query them separately; a single query stays in one location |
| Totals are 5,200 but hours look 5 hours off | You took `EXTRACT(HOUR FROM order_ts)` without the time zone | Use `AT TIME ZONE 'Asia/Kolkata'` as in step 7 |

## 🧹 Clean up

Keep both tables: Lab 1.3 and Lab 1.4 use them, and Lab 1.4 ends with the Day 1 clean-up.
Nothing is running, nothing to stop.

✅ **Check:** `bq ls $PROJECT_ID:bhooklagi_$ME` lists `day1_final_night` and `day1_orders_may`.

## 📌 You can now say

"I loaded CSV data from Cloud Storage into BigQuery with an explicit schema and answered business
questions in SQL, checking query cost with dry runs."
Maps to: *Professional Data Engineer — Storing the data (BigQuery) and Preparing and using data for analysis*.

## Docs

- Public datasets: https://cloud.google.com/bigquery/public-data
- Create datasets: https://cloud.google.com/bigquery/docs/datasets
- Load CSV from Cloud Storage: https://cloud.google.com/bigquery/docs/loading-data-cloud-storage-csv
- Wildcards in load URIs: https://cloud.google.com/bigquery/docs/batch-loading-data#load-wildcards
- Dry runs and cost: https://cloud.google.com/bigquery/docs/running-queries#dry-run
- Timestamp functions: https://cloud.google.com/bigquery/docs/reference/standard-sql/timestamp_functions
- bq reference: https://cloud.google.com/bigquery/docs/reference/bq-cli-reference
