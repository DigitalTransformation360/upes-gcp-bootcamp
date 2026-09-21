# DE 5.3 — Who burned the budget?

> ⏱ **35 min** · 👤 Solo · 💸 about ₹0–1 (dry runs are free; one small table copy) · 📶 Easy–medium · DE Day 5 · Session 3

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

## The story

Kabir, 9:02 AM, all caps: "WHY IS THE CLOUD BILL SO HIGH. WHO DID THIS." 🔥 Riya (CTO) replies with
one line: "Every query leaves a receipt. Go and read yours." BigQuery remembers every job you ran on
Days 2, 3 and 4 — how many bytes it billed, how long it took, whether it hit the cache.

**By the end you will have** found your own most expensive queries, rewritten the worst one and
*proved* the saving with a dry run, built a small Cloud Monitoring dashboard, created an alerting
policy that shouts when someone scans too much, and you will know exactly what the class budget
alert does — and what it does not.

## You will build

```mermaid
flowchart LR
  J[(region-asia-south1<br/>INFORMATION_SCHEMA.JOBS_BY_USER)] --> T[Your top 10<br/>expensive queries]
  T --> W[Rewrite the worst<br/>+ --dry_run proof]
  M[Cloud Monitoring metrics<br/>bytes billed · queries · storage] --> D[Dashboard<br/>BhookLagi ops - $ME]
  M --> A[Alerting policy<br/>> 1 GiB billed in 5 min]
  B[Project budget<br/>trainer-owned] -. email / Pub/Sub .-> K[Kabir calms down]
```

## Before you start

- [ ] Cloud Shell is open and `echo $ME $PROJECT_ID $REGION` prints three values
- [ ] `bhooklagi_$ME.orders` exists with **78764** rows (from DE 2.2). Check with
  `bq query --use_legacy_sql=false 'SELECT COUNT(*) FROM bhooklagi_'$ME'.orders'`. If it is missing:

```bash
bq load --location=$REGION --source_format=CSV --skip_leading_rows=1 --replace \
  bhooklagi_$ME.orders "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv" \
  order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INTEGER,amount:INTEGER,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:INTEGER,delivered_min:INTEGER,is_late:BOOLEAN,rating:INTEGER,channel:STRING
```

## Steps

### 1. Read your receipts

```bash
bq query --use_legacy_sql=false --location=$REGION '
SELECT
  FORMAT_TIMESTAMP("%a %H:%M", creation_time, "Asia/Kolkata") AS ran_at,
  ROUND(total_bytes_billed / POW(1024, 2), 1)                 AS mb_billed,
  ROUND(total_slot_ms / 1000, 1)                              AS slot_seconds,
  cache_hit,
  REGEXP_REPLACE(LEFT(query, 90), r"\s+", " ")                AS query_start
FROM `region-asia-south1`.INFORMATION_SCHEMA.JOBS_BY_USER
WHERE creation_time > TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 7 DAY)
  AND job_type = "QUERY"
  AND statement_type != "SCRIPT"
ORDER BY total_bytes_billed DESC
LIMIT 10'
```

`JOBS_BY_USER` shows **your** jobs. The trainer queries `INFORMATION_SCHEMA.JOBS` (every job in the
project — it needs a bigger role) to see the whole class. Note the `region-asia-south1` prefix:
job history is stored per region, and all our work is in Mumbai.

⚠️ VERIFY-ON-GCP: that the student role (`roles/bigquery.user`) is enough for `JOBS_BY_USER`.

✅ **Check:** up to 10 rows, biggest first. Your top one is probably a `SELECT *` from Day 2 or 3. 👀
Screenshot-worthy? Keep a note of its `mb_billed`.

### 2. Your spend, day by day

```bash
bq query --use_legacy_sql=false --location=$REGION '
SELECT
  DATE(creation_time, "Asia/Kolkata")                         AS day,
  COUNT(*)                                                    AS queries,
  ROUND(SUM(total_bytes_billed) / POW(1024, 3), 3)            AS gib_billed,
  COUNTIF(cache_hit)                                          AS cache_hits
FROM `region-asia-south1`.INFORMATION_SCHEMA.JOBS_BY_USER
WHERE creation_time > TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 7 DAY)
  AND job_type = "QUERY" AND statement_type != "SCRIPT"
GROUP BY day
ORDER BY day'
```

Now turn bytes into money yourself: open the BigQuery pricing page (link in Docs), find the
**on-demand compute price per TiB** for `asia-south1`, and multiply by your total `gib_billed / 1024`.
(We do not print a price here — prices change; the pricing page is the only source of truth.)

✅ **Check:** one row per day you used BigQuery, and you have written down your own rupee figure.
It is probably small. Now multiply it by 65 students, every day, for a year. That is why this lab exists.

### 3. The usual suspect: `SELECT *` with no date filter

Here is a query that looks innocent. **Dry run it — do not run it:**

```bash
bq query --use_legacy_sql=false --dry_run \
  'SELECT * FROM bhooklagi_'$ME'.orders WHERE area = "Bidholi" ORDER BY order_ts DESC'
```

✅ **Check:** `Query successfully validated ... will process N bytes of data`. Note N. It reads
**every column of every day**, even though the `WHERE` keeps only Bidholi — filters on a normal
column do not reduce bytes scanned.

### 4. Rewrite it — and prove it

Make a partitioned, clustered copy once (a small one-off scan of your table):

```bash
bq query --use_legacy_sql=false --location=$REGION \
  'CREATE OR REPLACE TABLE bhooklagi_'$ME'.orders_by_day
   PARTITION BY DATE(order_ts)
   CLUSTER BY area
   AS SELECT * FROM bhooklagi_'$ME'.orders'
```

Now ask the question you actually had — final night, Bidholi, four columns:

```bash
bq query --use_legacy_sql=false --dry_run \
  'SELECT order_id, order_ts, amount, rider_id
   FROM bhooklagi_'$ME'.orders_by_day
   WHERE order_ts >= TIMESTAMP("2026-05-31 00:00:00+05:30")
     AND order_ts <  TIMESTAMP("2026-06-01 00:00:00+05:30")
     AND area = "Bidholi"'
```

✅ **Check:** the new N is a small fraction of Step 3's — you read 4 of 15 columns and about 1–2 of
31 day-partitions. Run it for real (drop `--dry_run`) and you get Bidholi's final-night orders.
Bonus nerd fact: the dry run does not count **clustering** savings, so the real bill is often lower still.

Now do the same for **your own worst query from Step 1**: dry-run it, rewrite it (named columns, a
date filter, the partitioned table), dry-run again.

✅ **Check:** you have two numbers for your own query, before and after. That pair is a CV bullet.

### 5. Build a small dashboard

```bash
cd ~
cat > dashboard-$ME.json <<'EOF'
{
  "displayName": "BhookLagi ops - ME_HANDLE",
  "mosaicLayout": {
    "columns": 12,
    "tiles": [
      {"xPos": 0, "yPos": 0, "width": 6, "height": 4, "widget": {
        "title": "BigQuery bytes billed (whole project, per 5 min)",
        "xyChart": {"dataSets": [{"plotType": "STACKED_BAR", "timeSeriesQuery": {"timeSeriesFilter": {
          "filter": "metric.type=\"bigquery.googleapis.com/query/scanned_bytes_billed\" resource.type=\"global\"",
          "aggregation": {"alignmentPeriod": "300s", "perSeriesAligner": "ALIGN_SUM", "crossSeriesReducer": "REDUCE_SUM"}}}}]}}},
      {"xPos": 6, "yPos": 0, "width": 6, "height": 4, "widget": {
        "title": "Queries in flight",
        "xyChart": {"dataSets": [{"plotType": "LINE", "timeSeriesQuery": {"timeSeriesFilter": {
          "filter": "metric.type=\"bigquery.googleapis.com/query/count\" resource.type=\"global\"",
          "aggregation": {"alignmentPeriod": "60s", "perSeriesAligner": "ALIGN_MAX", "crossSeriesReducer": "REDUCE_SUM"}}}}]}}},
      {"xPos": 0, "yPos": 4, "width": 12, "height": 4, "widget": {
        "title": "My dataset: stored bytes",
        "xyChart": {"dataSets": [{"plotType": "LINE", "timeSeriesQuery": {"timeSeriesFilter": {
          "filter": "metric.type=\"bigquery.googleapis.com/storage/stored_bytes\" resource.type=\"bigquery_dataset\" resource.label.\"dataset_id\"=\"bhooklagi_ME_HANDLE\"",
          "aggregation": {"alignmentPeriod": "3600s", "perSeriesAligner": "ALIGN_MEAN", "crossSeriesReducer": "REDUCE_SUM"}}}}]}}}
    ]
  }
}
EOF
sed -i "s/ME_HANDLE/$ME/g" dashboard-$ME.json
gcloud monitoring dashboards create --config-from-file=dashboard-$ME.json
```

⚠️ VERIFY-ON-GCP: the three metric types and the `bigquery_dataset` resource label name.

✅ **Check:** Console → **Monitoring → Dashboards** lists `BhookLagi ops - <your handle>`. Open it:
three charts. Storage data can take a while to appear — an empty chart for a few minutes is normal.

### 6. An alarm for the next `SELECT *` disaster

The course rule is "queries under about 1 GB". Let Cloud Monitoring enforce the spirit of it:

```bash
cat > alert-$ME.json <<'EOF'
{
  "displayName": "BhookLagi big scan - ME_HANDLE",
  "combiner": "OR",
  "conditions": [{
    "displayName": "More than 1 GiB billed in 5 minutes",
    "conditionThreshold": {
      "filter": "metric.type=\"bigquery.googleapis.com/query/scanned_bytes_billed\" AND resource.type=\"global\"",
      "aggregations": [{"alignmentPeriod": "300s", "perSeriesAligner": "ALIGN_SUM", "crossSeriesReducer": "REDUCE_SUM"}],
      "comparison": "COMPARISON_GT",
      "thresholdValue": 1073741824,
      "duration": "0s",
      "trigger": {"count": 1}
    }
  }],
  "documentation": {
    "content": "Someone billed more than 1 GiB of BigQuery scans in 5 minutes. Check region-asia-south1 INFORMATION_SCHEMA.JOBS for the culprit.",
    "mimeType": "text/markdown"
  }
}
EOF
sed -i "s/ME_HANDLE/$ME/g" alert-$ME.json
gcloud alpha monitoring policies create --policy-from-file=alert-$ME.json
```

⚠️ VERIFY-ON-GCP: whether `monitoring policies` is GA in 2026 (`gcloud monitoring policies create`)
or still `alpha`/`beta`.

✅ **Check:** Console → **Monitoring → Alerting** shows your policy, enabled, with no open incidents.
(It watches the whole project, so if a classmate runs a monster query, *your* alarm goes off too.
Your trainer has a demo policy with a tiny threshold, so you will see one fire.)

### 7. The budget: what it does and what it does not

You cannot see the billing account — only the trainer can, and that is correct. Your trainer shows
the class budget with `gcloud billing budgets list`. Know these three facts cold:

1. A **budget alert emails** billing admins when actual (or forecast) spend crosses thresholds, and
   can **publish to Pub/Sub** so code can react.
2. A budget **does not stop spending** by itself. Nothing switches off at 100%. Stopping needs
   automation you build (and you had better test it) — or hard **quotas**.
3. **Quotas are the real brakes**: BigQuery can cap query bytes per user per day, so one runaway
   query cannot eat the class budget. ⚠️ VERIFY-ON-GCP: whether the trainer set this custom quota.

✅ **Check:** answer out loud to your neighbour: "The class hits 100% of budget at 3 PM. Do our
queries stop?" (No — unless someone built that. Quotas, dry runs and alerts are what actually save us.)

## 🧠 Why this matters

BigQuery bills on-demand queries by **bytes scanned**, not by rows returned or time taken. So cost
control is mostly about reading less: name your columns, filter on the partition column, cluster on
what you filter by, and dry-run anything unfamiliar. `INFORMATION_SCHEMA.JOBS` is the receipt book;
Monitoring is the smoke detector; the budget is the letter from the bank. You want all three.

## 🔥 Boss level

Build a *class leaderboard* view — top 5 handles by GiB billed this week — without being able to see
other people's jobs. *Hint:* you cannot, and that is the point. Write the SQL against
`INFORMATION_SCHEMA.JOBS`, dry-run it, read the permission error, and tell the trainer which role
would fix it and why they should not give it to all 65 of you. (Answer in `solution/`.)

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `Access Denied: ... INFORMATION_SCHEMA.JOBS` | You queried `JOBS` (whole project), not `JOBS_BY_USER` | Use `JOBS_BY_USER` — the trainer has the bigger view |
| `Not found: Dataset ...:region-asia-south1` | The backticks got eaten or the region is misspelled | Keep the whole command in single quotes; the name is `` `region-asia-south1` `` |
| Step 1 returns 0 rows | Your queries ran in another region (a `US` dataset?) or more than 7 days ago | Try `region-us`; widen `INTERVAL 7 DAY` to `30 DAY` |
| `Invalid JSON payload` / `Unknown name` on dashboard create | A quote got mangled in the copy | Re-copy the whole block; check `jq . dashboard-$ME.json` parses |
| `ERROR: (gcloud.alpha) ... component not installed` | Alpha commands missing | `gcloud components install alpha` or try `gcloud beta monitoring policies create` |
| `PERMISSION_DENIED monitoring.alertPolicies.create` | Monitoring editor role missing | Tell a mentor your roll number |

## 🧹 Clean up

```bash
gcloud monitoring dashboards delete \
  $(gcloud monitoring dashboards list --filter="displayName='BhookLagi ops - $ME'" --format="value(name)") --quiet
gcloud alpha monitoring policies delete \
  $(gcloud alpha monitoring policies list --filter="displayName='BhookLagi big scan - $ME'" --format="value(name)") --quiet
bq rm -f -t bhooklagi_$ME.orders_by_day
rm -f ~/dashboard-$ME.json ~/alert-$ME.json
```

✅ **Check:** the dashboard and the policy are gone from the Console, and `bq ls bhooklagi_$ME` no longer lists `orders_by_day`.

> 💡 Keep the dashboard instead if your capstone team wants it for "show one dashboard" — delete it after the demo.

## 📌 You can now say

"I audited BigQuery spend with INFORMATION_SCHEMA, cut a query's scanned bytes with partitioning,
clustering and column pruning (proved with dry runs), and set up Cloud Monitoring dashboards and alerts."
Maps to: *Professional Data Engineer — Section 5: Maintaining and automating data workloads →
Optimizing resources* and *Monitoring and troubleshooting processes*.

## Docs

- INFORMATION_SCHEMA.JOBS / JOBS_BY_USER: https://cloud.google.com/bigquery/docs/information-schema-jobs
- Estimate query costs (dry run): https://cloud.google.com/bigquery/docs/best-practices-costs
- BigQuery pricing: https://cloud.google.com/bigquery/pricing
- Partitioned tables: https://cloud.google.com/bigquery/docs/partitioned-tables
- BigQuery metrics in Monitoring: https://cloud.google.com/monitoring/api/metrics_gcp_a_b
- Dashboards via API/gcloud: https://cloud.google.com/monitoring/dashboards/api-dashboard
- Alerting policies via API: https://cloud.google.com/monitoring/alerts/policies-in-api
- Budgets: https://cloud.google.com/billing/docs/how-to/budgets
- Custom BigQuery quotas: https://cloud.google.com/bigquery/docs/custom-quotas

> These pages were not re-fetched while writing this guide; every command is listed in `../TESTING.md`
> for a run on the real project before class.
