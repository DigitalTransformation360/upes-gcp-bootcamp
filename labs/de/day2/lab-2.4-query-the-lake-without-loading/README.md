# DE 2.4 — Query the lake without loading it

> ⏱ **40 min** · 👤 Solo · 💸 near zero (each query reads at most ~8 MB) · 📶 Beginner → Medium · DE Day 2 · Session 4

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real.

## The story

Sameer has a fair question: "Why copy the files into BigQuery at all? They are already in the lake.
Can't SQL just read them where they are?" It can. Today you build an **external table** over your
CSVs, race it against the native `orders` table from DE 2.2, and come back with numbers — speed,
bytes read, and freshness — so the team can pick the right one for each job. 🏁

**By the end you will have** `bhooklagi_$ME.orders_ext`, a side-by-side comparison you measured
yourself, and a one-picture view of where Lakehouse, Iceberg, Datastream and the Data Transfer
Service fit.

## You will build

```mermaid
flowchart LR
  G[gs://upes-de-$ME-raw<br/>bhooklagi/orders/*.csv] -->|read at query time| X[(orders_ext<br/>EXTERNAL table<br/>no data inside)]
  G -->|loaded once in DE 2.2| N[(orders<br/>native table<br/>columnar storage)]
  X --> Q{same query<br/>race}
  N --> Q
  Q --> M[bytes + milliseconds<br/>from job stats]
```

## Before you start

- [ ] DE 2.2 is done: `bq ls bhooklagi_$ME` lists `orders`
- [ ] `gcloud storage ls gs://upes-de-$ME-raw/bhooklagi/orders/*.csv | wc -l` prints 31
- [ ] `echo "$ME | $PROJECT_ID | $REGION"` prints three values

## Steps

### 1. Create the external table 🔗

An external table is only **a definition**: a schema plus a list of file paths. No data is copied.

```bash
SQL="CREATE OR REPLACE EXTERNAL TABLE bhooklagi_$ME.orders_ext (
  order_id STRING, order_ts TIMESTAMP, customer_id STRING, restaurant_id STRING,
  area STRING, item_count INT64, amount NUMERIC, payment_method STRING,
  promo_code STRING, rider_id STRING, promised_min INT64, delivered_min INT64,
  is_late BOOL, rating INT64, channel STRING
)
OPTIONS (
  format = 'CSV',
  uris = ['gs://upes-de-$ME-raw/bhooklagi/orders/*.csv'],
  skip_leading_rows = 1
)"
bq query --use_legacy_sql=false "$SQL"
```

✅ **Check:** `bq ls bhooklagi_$ME` lists `orders_ext` with type **EXTERNAL**, next to `orders`
with type **TABLE**.

### 2. Same answer? ✔️

```bash
bq query --use_legacy_sql=false "SELECT COUNT(*) AS orders FROM bhooklagi_$ME.orders_ext"
```

✅ **Check:** **78764** — the same as the native table. BigQuery just opened 31 files, parsed every
line and counted. Nothing was stored.

### 3. Ask the dry run 🔮

```bash
SQL_N="SELECT area, COUNT(*) AS orders FROM bhooklagi_$ME.orders GROUP BY area ORDER BY orders DESC LIMIT 4"
SQL_X="SELECT area, COUNT(*) AS orders FROM bhooklagi_$ME.orders_ext GROUP BY area ORDER BY orders DESC LIMIT 4"
bq query --use_legacy_sql=false --dry_run "$SQL_N"
bq query --use_legacy_sql=false --dry_run "$SQL_X"
```

✅ **Check:** the native query gives a real estimate (small — it only reads the `area` column). The
external one says it will process **0 bytes**. That is not a free lunch 🍱 — the dry run simply
cannot see inside CSV files, so it cannot estimate. ⚠️ VERIFY-ON-GCP (dry-run output for external CSV tables)

### 4. The race 🏎️

We give each query our own job ID so we can look it up afterwards, and turn the cache off so both
runs do real work.

```bash
JOB_N=race_native_${ME}_$(date +%s)
JOB_X=race_ext_${ME}_$(date +%s)
bq query --use_legacy_sql=false --nouse_cache --job_id=$JOB_N "$SQL_N"
bq query --use_legacy_sql=false --nouse_cache --job_id=$JOB_X "$SQL_X"
```

✅ **Check:** both print the same four rows: **Rajpur Road 13235**, **Bidholi 10786**, **Clock Tower
9279**, **Prem Nagar 7313**. Same answer, two very different routes.

### 5. Read the stopwatch ⏱️

```bash
for J in $JOB_N $JOB_X; do
  bq --location=$REGION show --format=json -j $J | jq '{job: .jobReference.jobId, bytes_processed: .statistics.totalBytesProcessed, elapsed_ms: ((.statistics.endTime|tonumber) - (.statistics.startTime|tonumber)), slot_ms: .statistics.query.totalSlotMs}'
done
gcloud storage du --summarize --readable-sizes gs://upes-de-$ME-raw/bhooklagi/orders/
```

✅ **Check:** two small JSON blocks. The **native** job read far fewer bytes — one column out of 15.
The **external** job read roughly the whole size of the CSV files (compare with the `du` line):
CSV is a row format, so to get `area` it must read every character of every line. The external run
is usually slower and uses more slot time too. Write your four numbers down — you will use them in
the wrap-up quiz. ⚠️ VERIFY-ON-GCP (`bq show -j` needs `--location` for asia-south1 jobs; field paths)

Honest note: at 7 MB both finish in about a second, so the time difference is small and a bit noisy.
The **bytes** difference is the real lesson — at 7 TB it is the whole budget.

### 6. Freshness: where external wins 🌱

A new file lands in the lake. Who notices?

```bash
gcloud storage cp gs://upes-de-$ME-raw/bhooklagi/orders/orders_2026-05-31.csv gs://upes-de-$ME-raw/bhooklagi/orders/orders_2026-05-31-resent.csv
bq query --use_legacy_sql=false "SELECT (SELECT COUNT(*) FROM bhooklagi_$ME.orders_ext) AS external_rows, (SELECT COUNT(*) FROM bhooklagi_$ME.orders) AS native_rows"
```

✅ **Check:** `external_rows` = **83964**, `native_rows` = **78764**. The external table saw the new
file **instantly** (78,764 + 5,200 final-night rows) with no load job. The native table did not change
until someone loads it. Also notice the dark side: a partner re-sent a file and the external table
now **double-counts final night**. Instant, but unguarded. 😬

Remove the duplicate:

```bash
gcloud storage rm gs://upes-de-$ME-raw/bhooklagi/orders/orders_2026-05-31-resent.csv
bq query --use_legacy_sql=false "SELECT COUNT(*) AS orders FROM bhooklagi_$ME.orders_ext"
```

✅ **Check:** back to **78764**.

### 7. The bigger picture: Lakehouse, Iceberg and no-code ingestion 🗺️

Plain external tables are the simplest way to query the lake. The grown-up versions:

| Option | What it is | Reach for it when |
|---|---|---|
| **External table** (today) | Schema over files; your own credentials read them | Quick look at files, one-off loads, freshness matters more than speed |
| **Lakehouse table** (formerly BigLake) | External table read through a *connection* (a service account), with metadata caching and row/column-level security | Many users query the lake and you need governance without copying data |
| **Apache Iceberg tables** | An open table format: files + metadata that add transactions, schema evolution and time travel; Spark, Trino and BigQuery can all read the same table | Several engines share one copy of the data |
| **Native table** (DE 2.2) | Data inside BigQuery's own columnar storage | Dashboards and heavy, repeated queries — fastest and fewest bytes |
| **Datastream** | Serverless change data capture (CDC): streams inserts/updates from operational databases such as MySQL, PostgreSQL or Oracle into BigQuery | "Keep BigQuery in sync with the app's database" |
| **BigQuery Data Transfer Service** | Managed, scheduled loads from Cloud Storage, other clouds and Google SaaS sources | "Load this bucket every night at 2 am" with no code |

⚠️ VERIFY-ON-GCP (2026 names: "Lakehouse table", Iceberg table naming, Datastream source list)

✅ **Check:** answer these three with your neighbour (answers in `solution/quiz-answers.md`):
(a) BhookLagi's app database must appear in BigQuery within minutes of every order. (b) A partner
drops a CSV in a bucket each night and wants it loaded, no code. (c) Sameer needs the lake queryable
by 30 analysts, but phone numbers hidden from most of them.

## 🧠 Why this matters

"Load it or leave it in the lake?" is one of the most common design questions a data engineer faces,
and it is on the exam. Native storage is columnar, compressed and cached: fast and cheap per query.
External tables skip the load and are always fresh, but every query re-reads and re-parses raw files,
the dry run cannot warn you about cost, and duplicates slip straight through. Lakehouse and Iceberg
exist to get closer to "best of both": one open copy of the data, with warehouse-grade governance on
top. Knowing the trade-off beats knowing the syntax.

## 🔥 Boss level

External CSV tables have a hidden pseudo-column, `_FILE_NAME`. Write one query on `orders_ext` that
lists the three files with the most rows. Which file wins, and does its count match what you saw in
DE 2.1? Answer in `solution/boss-file-name.sql`.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `Cannot read and write in different locations` / location mismatch | Dataset and bucket are in different locations | Both must be `asia-south1`; re-check step 1 of DE 2.2 |
| `Error while reading table: ...orders_ext ... CSV table encountered too many errors` | Header read as data (`skip_leading_rows` missing) or columns in the wrong order | Re-run step 1 exactly — columns in header order |
| `Not found: Files gs://upes-de-.../bhooklagi/orders/*.csv` | Wrong prefix or the files were never copied | `gcloud storage ls gs://upes-de-$ME-raw/bhooklagi/orders/` then fix the `uris` |
| `Already Exists: Job ...race_native_...` | You re-ran step 4 without re-creating the job IDs | Re-run the two `JOB_...=` lines, then the queries |
| `jq: error ... Cannot iterate over null` / empty output | `$JOB_N` is empty (new Cloud Shell tab) | Re-run steps 3 and 4 in the same tab |
| `Not found: Job ...` in step 5 | Job lookup without the region | Keep `--location=$REGION` before `show` |

## 🧹 Clean up

```bash
bq rm -f -t bhooklagi_$ME.orders_ext
gcloud storage ls gs://upes-de-$ME-raw/bhooklagi/orders/*.csv | wc -l
```

✅ **Check:** the count says **31** (the resent copy is gone), and `bq ls bhooklagi_$ME` no longer
lists `orders_ext`. Dropping an external table never deletes the files — they belong to the lake.

## 📌 You can now say

"I compared external and native BigQuery tables over a Cloud Storage data lake and can explain the
cost, speed and freshness trade-offs, and where Lakehouse, Iceberg, Datastream and the Data Transfer
Service fit."
Maps to: *Professional Data Engineer — Section 3: Storing the data → Using a data lake / Planning
the use of a data warehouse* and *Section 2: Ingesting and processing the data → Planning the data
pipelines*. ⚠️ VERIFY-ON-GCP (section wording)

## Docs

- External tables: https://cloud.google.com/bigquery/docs/external-tables
- Cloud Storage external tables: https://cloud.google.com/bigquery/docs/external-data-cloud-storage
- `CREATE EXTERNAL TABLE`: https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language#create_external_table_statement
- `_FILE_NAME` pseudo-column: https://cloud.google.com/bigquery/docs/query-cloud-storage-data#query_the_file_name_pseudo-column
- Lakehouse (BigLake) tables: https://cloud.google.com/bigquery/docs/biglake-intro
- Apache Iceberg in BigQuery: https://cloud.google.com/bigquery/docs/iceberg-tables
- Datastream: https://cloud.google.com/datastream/docs/overview
- Data Transfer Service: https://cloud.google.com/bigquery/docs/dts-introduction
- Job statistics (`bq show -j`): https://cloud.google.com/bigquery/docs/managing-jobs
- Query cache: https://cloud.google.com/bigquery/docs/cached-results
