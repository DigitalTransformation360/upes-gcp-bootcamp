# DE 4.4 — The auto-loader

> ⏱ **40 min** · 👤 Solo · 💸 about ₹1 · 📶 Medium · DE Day 4 · Session 4

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data and
> partner files are generated, not real.

## The story

Partner restaurants email Arjun new price lists as CSV files, and someone copies them into BigQuery by
hand. On final night that someone was asleep, and Doon's favourite cold coffee sold at the old price all
evening. Riya's rule: "If a file lands in the bucket, it is in BigQuery a minute later. No humans."

**By the end you will have** a Cloud Run function, `auto-loader-$ME`, that wakes up whenever a CSV lands in
`incoming/` in your raw bucket, loads it into BigQuery, MERGEs it into a clean `menu_prices` table, and
survives the same file arriving twice.

## You will build

```mermaid
flowchart LR
  U[you: gcloud storage cp] --> GCS[(gs://upes-de-$ME-raw<br/>incoming/*.csv)]
  GCS -->|object finalized event| EA[Eventarc trigger]
  EA --> F[Cloud Run function<br/>auto-loader-$ME]
  F -->|load job, replace| S[(…_staging)]
  S -->|MERGE on item_id| M[(bhooklagi_$ME.menu_prices)]
  F --> L[Cloud Logging]
```

## Before you start

- [ ] `gcloud storage ls gs://upes-de-$ME-raw` works (your raw bucket from Day 2)
- [ ] `bq show bhooklagi_$ME` works
- [ ] The trainer has created the function's robot account. This must print an email, not an error:
      `gcloud iam service-accounts describe upes-auto-loader@$PROJECT_ID.iam.gserviceaccount.com --format="value(email)"`

> 📛 **Naming note:** Cloud Functions is now **Cloud Run functions**. The CLI still says
> `gcloud functions`, and that is correct. Your function runs on Cloud Run under the hood.

## Steps

### 1. Make the clean table

```bash
bq query --use_legacy_sql=false "CREATE TABLE IF NOT EXISTS bhooklagi_$ME.menu_prices (item_id STRING NOT NULL, restaurant_id STRING, item_name STRING, price NUMERIC, effective_from DATE, source_file STRING, loaded_at TIMESTAMP)"
```

✅ **Check:** `bq show --schema bhooklagi_$ME.menu_prices` lists 7 columns.

### 2. Write the function

```bash
mkdir -p ~/day4/auto-loader && cd ~/day4/auto-loader
cat > requirements.txt <<'EOF'
functions-framework==3.*
google-cloud-bigquery==3.*
EOF
cat > main.py <<'EOF'
import json, os, re

import functions_framework
from google.cloud import bigquery

DATASET = os.environ["DATASET"]
client = bigquery.Client()

# file-name prefix -> MERGE statement (staging -> clean table, keyed on item_id)
MERGE_RULES = {
    "menu_updates": """
MERGE `{project}.{dataset}.menu_prices` T
USING `{staging}` S
ON T.item_id = S.item_id
WHEN MATCHED THEN UPDATE SET
  price = CAST(S.new_price AS NUMERIC), effective_from = CAST(S.effective_from AS DATE),
  source_file = @source_file, loaded_at = CURRENT_TIMESTAMP()
WHEN NOT MATCHED THEN INSERT
  (item_id, restaurant_id, item_name, price, effective_from, source_file, loaded_at)
VALUES
  (S.item_id, S.restaurant_id, S.item_name, CAST(S.new_price AS NUMERIC),
   CAST(S.effective_from AS DATE), @source_file, CURRENT_TIMESTAMP())
""",
}


def log(severity, message, **fields):
    print(json.dumps({"severity": severity, "message": message, **fields}, default=str))


@functions_framework.cloud_event
def load_csv(cloud_event):
    bucket, name = cloud_event.data["bucket"], cloud_event.data["name"]
    if not name.startswith("incoming/") or not name.lower().endswith(".csv"):
        log("INFO", f"skipped {name}: not a CSV under incoming/")
        return

    table = re.sub(r"[^a-z0-9_]", "_", os.path.splitext(os.path.basename(name))[0].lower())
    staging = f"{client.project}.{DATASET}.{table}_staging"
    uri = f"gs://{bucket}/{name}"

    job = client.load_table_from_uri(uri, staging, job_config=bigquery.LoadJobConfig(
        source_format=bigquery.SourceFormat.CSV, skip_leading_rows=1, autodetect=True,
        write_disposition=bigquery.WriteDisposition.WRITE_TRUNCATE))
    try:
        job.result()
    except Exception as err:
        log("ERROR", f"load failed for {uri}", errors=job.errors or str(err))
        raise
    log("INFO", f"loaded {job.output_rows} rows from {uri} into {staging}")

    for prefix, sql in MERGE_RULES.items():
        if table.startswith(prefix):
            q = client.query(
                sql.format(project=client.project, dataset=DATASET, staging=staging),
                job_config=bigquery.QueryJobConfig(query_parameters=[
                    bigquery.ScalarQueryParameter("source_file", "STRING", name)]))
            q.result()
            log("INFO", f"merged {staging} into menu_prices", rows_affected=q.num_dml_affected_rows)
EOF
ls
```

Three ideas to notice: it **ignores** anything outside `incoming/` (so it can never trigger itself);
the staging load **replaces** the table each time; and the clean table only changes through **MERGE**.

✅ **Check:** `ls` shows `main.py` and `requirements.txt`.

### 3. Deploy it with a storage trigger ⚠️ VERIFY-ON-GCP (V17, V19, V22)

```bash
gcloud functions deploy auto-loader-$ME \
  --gen2 \
  --runtime=python312 \
  --region=$REGION \
  --source=. \
  --entry-point=load_csv \
  --trigger-event-filters="type=google.cloud.storage.object.v1.finalized" \
  --trigger-event-filters="bucket=upes-de-$ME-raw" \
  --service-account=upes-auto-loader@$PROJECT_ID.iam.gserviceaccount.com \
  --trigger-service-account=upes-auto-loader@$PROJECT_ID.iam.gserviceaccount.com \
  --set-env-vars=DATASET=bhooklagi_$ME \
  --memory=256Mi \
  --max-instances=2
```

This builds a container and wires an Eventarc trigger. It takes 2–4 minutes. Good time for water. 💧

✅ **Check:** it ends with `state: ACTIVE`. Then
`gcloud eventarc triggers list --location=$REGION --filter="name:auto-loader-$ME" --format="value(name)"`
prints one trigger. New triggers can take a couple of minutes to start delivering.

### 4. Drop a real file in

```bash
gcloud storage cp gs://upes-de-shared/bhooklagi/menu_updates.csv gs://upes-de-$ME-raw/incoming/menu_updates.csv
sleep 45
bq query --use_legacy_sql=false "SELECT COUNT(*) AS prices, COUNT(DISTINCT item_id) AS items, MAX(loaded_at) AS last_load FROM bhooklagi_$ME.menu_prices"
```

✅ **Check:** `prices 60`, `items 60`, and `last_load` a moment ago. You did not run a single `bq load`. 🎉
(Still 0? Wait 30 seconds and run the query again — the very first event after a deploy can be slow.)

### 5. Read the logs ⚠️ VERIFY-ON-GCP (V20)

```bash
gcloud functions logs read auto-loader-$ME --region=$REGION --limit=10
```

✅ **Check:** lines saying `loaded 60 rows from gs://upes-de-…/incoming/menu_updates.csv into …menu_updates_staging`
and `merged … into menu_prices`. In the Console: **Cloud Run** → your service → **Logs** shows the same, with
colour-coded severity because the function prints JSON with a `severity` field.

### 6. Upload the same file again (idempotency)

Partners resend files. Networks retry. Pub/Sub delivers at least once. Your pipeline must not double-count.

```bash
gcloud storage cp gs://upes-de-shared/bhooklagi/menu_updates.csv gs://upes-de-$ME-raw/incoming/menu_updates.csv
sleep 45
bq query --use_legacy_sql=false "SELECT COUNT(*) AS prices, COUNT(DISTINCT item_id) AS items, MAX(loaded_at) AS last_load FROM bhooklagi_$ME.menu_prices"
```

✅ **Check:** still `prices 60`, `items 60` — but `last_load` moved. The function ran again, and MERGE
updated the same 60 rows instead of adding 60 new ones. With a plain append you would now have 120 rows
and a very confused finance team.

### 7. Break it on purpose ⚠️ VERIFY-ON-GCP (V21)

```bash
printf 'item_id,restaurant_id,item_name,old_price,new_price,effective_from\nI00001,R0001,Broken Samosa,oops\n' > menu_updates_broken.csv
gcloud storage cp menu_updates_broken.csv gs://upes-de-$ME-raw/incoming/menu_updates_broken.csv
sleep 45
gcloud functions logs read auto-loader-$ME --region=$REGION --limit=10
```

✅ **Check:** an `ERROR` line `load failed for gs://…/menu_updates_broken.csv` with BigQuery's reason (the
row has too few columns). And `menu_prices` still has 60 good rows — a bad file did not poison the clean
table, because the MERGE never ran.

### 8. Think about the dead letter

Right now the broken file is logged and **dropped**. We deployed without `--retry`, on purpose: with
retries on, a file that can never load would be retried again and again — a **poison message**.
Production answers:

- turn retries on **and** send events that keep failing to a **dead-letter topic** (Eventarc delivers
  storage events through Pub/Sub, so the same idea from DE 4.1 applies);
- or catch the error, move the file to `quarantine/`, alert a human, and return success.

✅ **Check:** in one sentence, tell your neighbour why `quarantine/` must be **outside** `incoming/`.
(Answer: otherwise moving the file triggers the function again — an infinite loop.)

## 🧠 Why this matters

Event-driven loading replaces "a cron job that checks the bucket every 5 minutes" with "the bucket tells
you". Eventarc routes a Cloud Storage event to a Cloud Run function, which scales to zero when idle — you
pay for seconds of work, not an always-on server. Because delivery is at-least-once and humans resend
files, loads must be **idempotent**: replace staging, MERGE into clean tables on a business key. And
every event-driven system needs a plan for poison messages: retry, dead-letter, quarantine, alert.

## 🔥 Boss level

Build the quarantine: on failure, copy the object to `quarantine/<name>` with the
`google-cloud-storage` library, log it, and **return** instead of raising. Hint: the function's robot
account needs `roles/storage.objectCreator` on your bucket — you are the bucket admin, so you can grant it
with `gcloud storage buckets add-iam-policy-binding`.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| Deploy fails: `Permission 'iam.serviceaccounts.actAs' denied` | You cannot act as the robot account | Tell a mentor your roll number (they add Service Account User) |
| Deploy fails mentioning **Cloud Build** or the build service account | Project-level build permissions are missing | Trainer fixes once for everyone (see `TESTING.md`) |
| Deploy fails: `… service-…@gs-project-accounts… does not have pubsub.publisher` | Cloud Storage's service agent cannot publish events | Trainer grants it once (see `TESTING.md`) |
| `Invalid runtime` | The Python runtime name is retired or not yet offered | `gcloud functions runtimes list --region=$REGION` and pick the newest `python3xx` |
| File uploaded but no logs at all | Trigger still warming up, or the file is not under `incoming/` | Wait 2 minutes; check the object path with `gcloud storage ls -r gs://upes-de-$ME-raw/incoming/` |
| `Access Denied: … bigquery.tables.create` in logs | The robot account cannot write to your dataset | Mentor checks its BigQuery Data Editor role |
| `UPDATE/MERGE must match at most one source row` | The CSV has the same `item_id` twice | Clean the file, or de-duplicate staging with `QUALIFY ROW_NUMBER()` in the MERGE source |

## 🧹 Clean up

```bash
gcloud functions delete auto-loader-$ME --region=$REGION --quiet
gcloud storage rm -r gs://upes-de-$ME-raw/incoming/
bq rm -f -t bhooklagi_$ME.menu_updates_staging
bq rm -f -t bhooklagi_$ME.menu_updates_broken_staging
rm -rf ~/day4/auto-loader ~/day4/menu_updates_broken.csv
```

Deleting the function also deletes its Eventarc trigger. Keep `menu_prices` — it is your clean table.
(The broken staging table may not exist; the error is fine.)

## 📌 You can now say

"I built an event-driven, idempotent loader: Cloud Storage → Eventarc → Cloud Run function → BigQuery MERGE,
with structured logging and a plan for poison messages."
Maps to: *Professional Data Engineer — Section 2: Ingesting and processing the data (event-driven
ingestion)* and *Section 5: Maintaining and automating data workloads*.

## Docs

- Cloud Run functions, Cloud Storage triggers: https://cloud.google.com/run/docs/triggering/storage-triggers
- `gcloud functions deploy`: https://cloud.google.com/sdk/gcloud/reference/functions/deploy
- Eventarc overview: https://cloud.google.com/eventarc/docs/overview
- Cloud Storage event types: https://cloud.google.com/eventarc/docs/reference/supported-events
- Retries and idempotency: https://cloud.google.com/run/docs/function-retries ⚠️ VERIFY-ON-GCP (V24)
- Structured logging: https://cloud.google.com/logging/docs/structured-logging
- BigQuery MERGE: https://cloud.google.com/bigquery/docs/reference/standard-sql/dml-syntax#merge_statement
- Load CSV from Cloud Storage: https://cloud.google.com/bigquery/docs/loading-data-cloud-storage-csv
