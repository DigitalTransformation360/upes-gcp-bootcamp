# DE 3.1 — The bill saver

> ⏱ **40 min** · 👤 Solo · 💸 a few MB scanned (dry runs are free) · 📶 Easy · DE Day 3 · Session 1

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real.

## The story

Kabir saw the BigQuery line on the cloud bill and posted "WHO IS SCANNING ALL THIS 😭" in the group
chat at 2 AM. Riya's reply was calm: "BigQuery bills by bytes read. Read fewer bytes."

**By the end you will have** two copies of the May orders (one plain, one partitioned by order date
and clustered by area), the same question asked of both, and a scoreboard of bytes that *you*
measured. No guessing, no vibes, only numbers from your own screen.

## You will build

```mermaid
flowchart LR
  A[(bhooklagi_$ME.orders<br/>from DE Day 2)] --> B[(orders_flat<br/>one big pile)]
  A --> C[(orders_fast<br/>PARTITION BY order_date<br/>CLUSTER BY area)]
  B --> D{{same query<br/>bq query --dry_run}}
  C --> D
  D --> E[📊 your bytes scoreboard]
```

## Before you start

- [ ] Cloud Shell is open and `echo $ME $PROJECT_ID $REGION` prints three values
- [ ] You did DE 2.2 (if not, Step 1 catches you up in one command)
- [ ] Copy this scoreboard into a notepad. You fill it in as you go.

| # | Query | Table | Bytes (dry run) |
|---|---|---|---|
| A | Kabir's question | orders_flat | |
| B | Kabir's question | orders_fast | |
| C | `SELECT *` | orders_flat | |
| D | `SELECT *` … `LIMIT 10` | orders_flat | |
| E | two named columns | orders_flat | |

## Steps

### 1. Catch-up load (skip if DE 2.2 went fine)

This makes your dataset and loads the 31 days of orders only if they are missing. Safe to run twice.

```bash
bq show bhooklagi_$ME >/dev/null 2>&1 || bq --location=$REGION mk --dataset bhooklagi_$ME; \
bq show bhooklagi_$ME.orders >/dev/null 2>&1 || bq --location=$REGION load --source_format=CSV --skip_leading_rows=1 \
  bhooklagi_$ME.orders "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv" \
  order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INTEGER,amount:INTEGER,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:INTEGER,delivered_min:INTEGER,is_late:BOOLEAN,rating:INTEGER,channel:STRING
bq query --use_legacy_sql=false "SELECT COUNT(*) AS orders FROM bhooklagi_$ME.orders"
```

✅ **Check:** the count is **78,764**. Anything else? Tell a mentor before going on.

### 2. Build the "before" table: one big pile

We add an `order_date` column in Indian time, so "31 May" means 31 May in Dehradun, not in London.

```bash
bq query --use_legacy_sql=false "
CREATE OR REPLACE TABLE bhooklagi_$ME.orders_flat AS
SELECT DATE(order_ts, 'Asia/Kolkata') AS order_date, *
FROM bhooklagi_$ME.orders"
```

✅ **Check:** `bq show bhooklagi_$ME.orders_flat` shows **78764** under Total Rows and no
"Time Partitioning" line.

### 3. Build the "after" table: partitioned and clustered

Same rows. The only difference is how BigQuery stores them: one drawer per day, and inside each
drawer the rows are sorted by area.

```bash
bq query --use_legacy_sql=false "
CREATE OR REPLACE TABLE bhooklagi_$ME.orders_fast
PARTITION BY order_date
CLUSTER BY area AS
SELECT DATE(order_ts, 'Asia/Kolkata') AS order_date, *
FROM bhooklagi_$ME.orders"
```

Peek inside the drawers:

```bash
bq query --use_legacy_sql=false "
SELECT partition_id, total_rows
FROM bhooklagi_$ME.INFORMATION_SCHEMA.PARTITIONS
WHERE table_name = 'orders_fast'
ORDER BY partition_id DESC
LIMIT 3"
```

✅ **Check:** the top row is `20260531` with **5,200** rows (final night!). `bq show
bhooklagi_$ME.orders_fast` now shows a Time Partitioning line (DAY, field `order_date`) and
Clustered Fields `area`.

### 4. Kabir's question, asked of the pile (dry run)

"How many final-night orders came from Bidholi, and how much money?" A dry run asks BigQuery to
plan the query and report the bytes **without running it**. It costs nothing.

```bash
bq query --use_legacy_sql=false --dry_run "
SELECT area, COUNT(*) AS orders, SUM(amount) AS revenue
FROM bhooklagi_$ME.orders_flat
WHERE order_date = '2026-05-31' AND area = 'Bidholi'
GROUP BY area"
```

✅ **Check:** you see `Query successfully validated. Assuming the tables are not modified, running
this query will process N bytes of data.` Write N in row **A** of your scoreboard.

### 5. Same question, asked of the drawers (dry run)

```bash
bq query --use_legacy_sql=false --dry_run "
SELECT area, COUNT(*) AS orders, SUM(amount) AS revenue
FROM bhooklagi_$ME.orders_fast
WHERE order_date = '2026-05-31' AND area = 'Bidholi'
GROUP BY area"
```

✅ **Check:** N is much smaller than row A. Write it in row **B**. Divide A by B on your phone
calculator. That ratio is the whole lesson: BigQuery opened one drawer out of 31.

### 6. The `SELECT *` trap

BigQuery stores each **column** separately. You pay for every column you touch, in every row it
scans. `LIMIT` stops the output, not the reading.

```bash
bq query --use_legacy_sql=false --dry_run "SELECT * FROM bhooklagi_$ME.orders_flat"
bq query --use_legacy_sql=false --dry_run "SELECT * FROM bhooklagi_$ME.orders_flat LIMIT 10"
bq query --use_legacy_sql=false --dry_run "SELECT order_id, amount FROM bhooklagi_$ME.orders_flat"
```

✅ **Check:** rows **C** and **D** are the *same* number (yes, `LIMIT 10` saved nothing 😬) and row
**E** is a fraction of C. Fill in C, D, E.

### 7. Run it for real and read the receipt

Dry runs are estimates. Now run both versions of Kabir's question for real, with the cache off so
nothing is cheated:

```bash
for T in orders_flat orders_fast; do
  bq query --use_legacy_sql=false --nouse_cache --label=lab:de31 "
  SELECT area, COUNT(*) AS orders, SUM(amount) AS revenue
  FROM bhooklagi_$ME.$T
  WHERE order_date = '2026-05-31' AND area = 'Bidholi'
  GROUP BY area"
done
```

Now ask BigQuery for its own receipts:

```bash
bq query --use_legacy_sql=false '
SELECT creation_time, total_bytes_processed, total_bytes_billed,
       REGEXP_EXTRACT(query, r"orders_(flat|fast)") AS table_used
FROM `region-asia-south1`.INFORMATION_SCHEMA.JOBS_BY_USER
WHERE creation_time > TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 15 MINUTE)
  AND job_type = "QUERY" AND statement_type = "SELECT"
  AND EXISTS (SELECT 1 FROM UNNEST(labels) l WHERE l.key = "lab" AND l.value = "de31")
ORDER BY creation_time DESC'
```

✅ **Check:** both runs return the **same** answer (about 19.9% of 5,200 orders is Bidholi on
final night, so expect roughly a thousand orders). The receipts show `fast` processed fewer bytes.
`total_bytes_billed` may be rounded up to a minimum per query ⚠️ VERIFY-ON-GCP, which is why tiny
tables look "the same price". On real tables that minimum is noise.

### 8. Add a seat belt: require a date filter

Stop anyone (Kabir at 2 AM) from scanning the whole table by accident:

```bash
bq query --use_legacy_sql=false "
ALTER TABLE bhooklagi_$ME.orders_fast
SET OPTIONS (require_partition_filter = TRUE)"
bq query --use_legacy_sql=false --dry_run "SELECT COUNT(*) FROM bhooklagi_$ME.orders_fast"
```

✅ **Check:** the dry run **fails** with an error like `Cannot query over table
'…orders_fast' without a filter over column(s) 'order_date' that can be used for partition
elimination`. That failure is the feature. Add `WHERE order_date = '2026-05-31'` and it passes.

## 🧠 Why this matters

On-demand BigQuery charges for bytes read, not for time or rows returned. Three habits cut the
bytes: **name your columns** (storage is columnar), **partition** so a date filter skips whole
days, and **cluster** so a filter on `area` skips blocks inside a day. Dry runs show the number
before you spend it. `require_partition_filter` turns a good habit into a rule.

One honest note: the dry run cannot see clustering savings in advance, it gives an upper bound.
Clustering pays off on big partitions. Ours are tiny, so partitioning does the heavy lifting today.

## 🔥 Boss level

Make clustering visible. Build `orders_x20` by stacking the orders 20 times
(`CROSS JOIN UNNEST(GENERATE_ARRAY(1, 20))`, and make `order_id` unique by appending the copy
number), partitioned by `order_date` and clustered by `area`. **Dry-run the CREATE first** and keep it
under 1 GB. Then run Kabir's question with and without `AND area = 'Bidholi'` and compare
`total_bytes_processed` in the receipts. Drop the table when you are done.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `Not found: Dataset upes-de-lab-2026:bhooklagi_` | `$ME` is empty in this Cloud Shell tab | Run the setup lines from `student-setup.md` again, then `echo $ME` |
| `Cannot query over table … without a filter over column(s) 'order_date'` | Step 8's seat belt is on | Add `WHERE order_date = …`, or you forgot you set it (that is the point) |
| Partitioned table scans as much as the flat one | You filtered on `DATE(order_ts, 'Asia/Kolkata')` instead of `order_date` | Filter on the partition column itself |
| `Syntax error: Unexpected keyword …` right after `SELECT` | A line got cut when pasting | Paste the whole block again, including the closing `"` |
| `-bash: !…: event not found` | Bash treats `!` in double quotes as history | Use `<>` instead of `!=` in SQL typed at the shell |
| `Syntax error` or `Not found` on the receipts query | The region qualifier lost its backticks, or you wrapped the query in double quotes (bash ate the backticks) | Keep `` `region-asia-south1` `` in backticks and the whole query in **single** quotes, exactly as shown |

## 🧹 Clean up

`orders_fast` comes back in DE 3.2's boss level, so keep it for today. Drop the pile:

```bash
bq rm -f -t bhooklagi_$ME.orders_flat
bq rm -f -t bhooklagi_$ME.orders_x20 2>/dev/null; echo "cleaned"
```

✅ **Check:** `bq ls bhooklagi_$ME` no longer lists `orders_flat`.

## 📌 You can now say

"I cut BigQuery scan cost by partitioning and clustering a table, and proved it with dry runs and
job metadata."
Maps to: *Professional Data Engineer — Section 3: Storing the data (planning the use of a data
warehouse: partitioning and clustering) and Section 5: Maintaining and automating data workloads
(optimising resources for cost)*.

## Docs

- Partitioned tables: https://cloud.google.com/bigquery/docs/partitioned-tables
- Clustered tables: https://cloud.google.com/bigquery/docs/clustered-tables
- Estimate and control costs (dry run, `SELECT *`, `LIMIT`): https://cloud.google.com/bigquery/docs/best-practices-costs
- Require a partition filter: https://cloud.google.com/bigquery/docs/managing-partitioned-tables
- `INFORMATION_SCHEMA.PARTITIONS`: https://cloud.google.com/bigquery/docs/information-schema-partitions
- `INFORMATION_SCHEMA.JOBS_BY_USER`: https://cloud.google.com/bigquery/docs/information-schema-jobs-by-user
