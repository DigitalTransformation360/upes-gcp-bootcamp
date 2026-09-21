# DE 5.1 — The nightly payout DAG

> ⏱ **45 min** · 👤 Solo · 💸 about ₹0–1 (Airflow runs free inside Cloud Shell; only tiny BigQuery jobs bill) · 📶 Medium-easy · DE Day 5 · Session 1

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

## The story

Tanya (Head of city ops) is fed up. Every morning someone opens a laptop, runs five queries in the
right order and works out what each rider earned last night. On final night that someone was asleep
and 400 riders were not paid until lunch. Kabir: "WHY IS THIS A HUMAN?? 😭"

**By the end you will have** your own Airflow running in Cloud Shell and a DAG, `payouts_$ME`, that
waits for the day's order file, loads it, works out every rider's payout, refuses to continue if the
numbers look wrong, and writes a one-row summary for Tanya — with retries and a "page Tanya" alarm
when it fails.

## You will build

```mermaid
flowchart LR
  F[orders_2026-05-31.csv<br/>lands in upes-de-$ME-raw/incoming] --> S{{wait_for_file<br/>GCS sensor}}
  S --> L[load_orders<br/>→ orders_staging]
  L --> P[rider_payouts<br/>₹30/delivery + ₹10 on-time bonus]
  P --> Q{quality_gate<br/>rows > 0, no negatives,<br/>deliveries reconcile}
  Q --> M[(payout_summary)]
  Q -. fails .-> T[📟 page_tanya<br/>failure callback]
```

> 📝 **Names, 2026 edition.** Google's hosted Airflow is now called **Managed Service for Apache
> Airflow** (it was Cloud Composer). The CLI has not caught up: it is still `gcloud composer ...`.
> Same product — the guide is not wrong. Today you run **open-source Airflow yourself, for free,
> inside Cloud Shell**. Your trainer may show the managed one as a demo; the DAG file is identical.

## Before you start

- [ ] Cloud Shell is open, and `echo $ME $PROJECT_ID $REGION` prints three values
- [ ] Your dataset `bhooklagi_$ME` exists (`bq ls bhooklagi_$ME` works) and your bucket `gs://upes-de-$ME-raw` exists
- [ ] You have ~10 minutes of patience for one install (start it first, read while it runs)

## Steps

### 1. Start the Airflow install (do this first — it is the slow bit)

```bash
python3 -m venv ~/airflow-venv
source ~/airflow-venv/bin/activate
AIRFLOW_VERSION=3.1.0
PYTHON_VERSION="$(python -c 'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}")')"
pip install --quiet "apache-airflow[google]==${AIRFLOW_VERSION}" \
  --constraint "https://raw.githubusercontent.com/apache/airflow/constraints-${AIRFLOW_VERSION}/constraints-${PYTHON_VERSION}.txt"
```

The **constraints file** pins every dependency to a set the Airflow team tested together. Without it,
pip picks the newest of everything and Airflow installs are famous for breaking. `[google]` pulls in
the Google provider (the GCS and BigQuery operators).

⚠️ VERIFY-ON-GCP: install time in Cloud Shell (expect several minutes), the Python version Cloud
Shell ships, and that `3.1.0` has a constraints file for it. If pip says no constraints file exists,
your trainer will give you the version to use.

✅ **Check:** `airflow version` prints the version number. (Some warnings on first run are normal.)

### 2. Tell Airflow where it lives and how to reach Google Cloud

```bash
cat > ~/airflow-env.sh <<EOF
source ~/airflow-venv/bin/activate
export AIRFLOW_HOME=~/airflow
export AIRFLOW__CORE__LOAD_EXAMPLES=False
export AIRFLOW_CONN_GOOGLE_CLOUD_DEFAULT='{"conn_type": "google_cloud_platform", "extra": {"project": "$PROJECT_ID"}}'
EOF
source ~/airflow-env.sh
mkdir -p ~/airflow/dags
echo $AIRFLOW_CONN_GOOGLE_CLOUD_DEFAULT
```

That connection has **no key file on purpose**: the Google provider then uses Application Default
Credentials — in Cloud Shell, that is you. No service-account keys lying around. 🔐

⚠️ VERIFY-ON-GCP: that ADC works in Cloud Shell without extra login. If Step 7 fails with
`DefaultCredentialsError`, run `gcloud auth application-default login` once and restart Airflow.

✅ **Check:** the `echo` prints JSON containing your real project ID, not the text `$PROJECT_ID`.

### 3. Start Airflow in the background and open the UI

```bash
nohup airflow standalone > ~/airflow/standalone.log 2>&1 &
sleep 60
tail -n 5 ~/airflow/standalone.log
cat ~/airflow/simple_auth_manager_passwords.json.generated 2>/dev/null || cat ~/airflow/standalone_admin_password.txt
```

`standalone` starts everything (database, scheduler, web UI) in one go — perfect for learning, never
for production. Now click **Web Preview** (the eye-ish icon at the top right of Cloud Shell) →
**Preview on port 8080**. Log in as `admin` with the password printed above.

✅ **Check:** the Airflow UI opens in a new tab and shows an empty DAG list (examples are off).

### 4. Write the DAG

Copy this whole block in one go.

```bash
cat > ~/airflow/dags/payouts_$ME.py <<'EOF'
"""DE 5.1 - BhookLagi nightly rider payouts (fictional company, generated data)."""
import logging
from datetime import timedelta

import pendulum

try:  # Airflow 3
    from airflow.sdk import DAG
except ImportError:  # Airflow 2
    from airflow import DAG

from airflow.providers.google.cloud.operators.bigquery import (
    BigQueryCheckOperator,
    BigQueryInsertJobOperator,
)
from airflow.providers.google.cloud.sensors.gcs import GCSObjectExistenceSensor
from airflow.providers.google.cloud.transfers.gcs_to_bigquery import GCSToBigQueryOperator

ME = "ME_HANDLE"
PROJECT = "PROJECT_HANDLE"
REGION = "asia-south1"
DS = f"{PROJECT}.bhooklagi_{ME}"
RAW_BUCKET = f"upes-de-{ME}-raw"


def page_tanya(context):
    ti = context["task_instance"]
    logging.error("PAGE TANYA: rider payouts FAILED at task '%s' (run %s)!",
                  ti.task_id, context.get("run_id"))


default_args = {"owner": ME, "retries": 2, "retry_delay": timedelta(minutes=1),
                "on_failure_callback": page_tanya}

ORDERS_SCHEMA = [
    {"name": "order_id", "type": "STRING"}, {"name": "order_ts", "type": "TIMESTAMP"},
    {"name": "customer_id", "type": "STRING"}, {"name": "restaurant_id", "type": "STRING"},
    {"name": "area", "type": "STRING"}, {"name": "item_count", "type": "INTEGER"},
    {"name": "amount", "type": "INTEGER"}, {"name": "payment_method", "type": "STRING"},
    {"name": "promo_code", "type": "STRING"}, {"name": "rider_id", "type": "STRING"},
    {"name": "promised_min", "type": "INTEGER"}, {"name": "delivered_min", "type": "INTEGER"},
    {"name": "is_late", "type": "BOOLEAN"}, {"name": "rating", "type": "INTEGER"},
    {"name": "channel", "type": "STRING"},
]

# Made-up rule: Rs 30 per delivery + Rs 10 if on time. DELETE + INSERT = safe to re-run.
PAYOUT_SQL = """
CREATE TABLE IF NOT EXISTS `DATASET.rider_payouts` (
  payout_day DATE, rider_id STRING, deliveries INT64, on_time INT64, payout_inr INT64
) PARTITION BY payout_day;
DELETE FROM `DATASET.rider_payouts` WHERE payout_day = DATE '{{ params.day }}';
INSERT INTO `DATASET.rider_payouts`
SELECT DATE '{{ params.day }}', rider_id, COUNT(*), COUNTIF(NOT is_late),
       COUNT(*) * 30 + COUNTIF(NOT is_late) * 10
FROM `DATASET.orders_staging`
GROUP BY rider_id;
""".replace("DATASET", DS)

QUALITY_SQL = """
SELECT
  (SELECT COUNT(*) FROM `DATASET.orders_staging`) > 0 AS has_rows,
  (SELECT COUNTIF(amount < 0) FROM `DATASET.orders_staging`) = 0 AS no_negative_amounts,
  (SELECT COUNTIF(payout_inr < 0) FROM `DATASET.rider_payouts`
     WHERE payout_day = DATE '{{ params.day }}') = 0 AS no_negative_payouts,
  (SELECT SUM(deliveries) FROM `DATASET.rider_payouts`
     WHERE payout_day = DATE '{{ params.day }}')
    = (SELECT COUNT(*) FROM `DATASET.orders_staging`) AS deliveries_reconcile
""".replace("DATASET", DS)

SUMMARY_SQL = """
CREATE TABLE IF NOT EXISTS `DATASET.payout_summary` (
  payout_day DATE, riders_paid INT64, orders_delivered INT64,
  total_payout_inr INT64, late_pct FLOAT64, run_at TIMESTAMP);
DELETE FROM `DATASET.payout_summary` WHERE payout_day = DATE '{{ params.day }}';
INSERT INTO `DATASET.payout_summary`
SELECT DATE '{{ params.day }}',
  (SELECT COUNT(*) FROM `DATASET.rider_payouts` WHERE payout_day = DATE '{{ params.day }}'),
  (SELECT COUNT(*) FROM `DATASET.orders_staging`),
  (SELECT SUM(payout_inr) FROM `DATASET.rider_payouts` WHERE payout_day = DATE '{{ params.day }}'),
  (SELECT ROUND(100 * COUNTIF(is_late) / COUNT(*), 2) FROM `DATASET.orders_staging`),
  CURRENT_TIMESTAMP();
""".replace("DATASET", DS)

with DAG(
    dag_id=f"payouts_{ME}",
    schedule="30 1 * * *",
    start_date=pendulum.datetime(2026, 9, 1, tz="Asia/Kolkata"),
    catchup=False,
    default_args=default_args,
    params={"day": "2026-05-31"},
    tags=["bhooklagi", "de-5.1"],
) as dag:
    wait_for_file = GCSObjectExistenceSensor(
        task_id="wait_for_file", bucket=RAW_BUCKET,
        object="incoming/orders_{{ params.day }}.csv",
        mode="reschedule", poke_interval=30, timeout=5 * 60)
    load_orders = GCSToBigQueryOperator(
        task_id="load_orders", bucket=RAW_BUCKET,
        source_objects=["incoming/orders_{{ params.day }}.csv"],
        destination_project_dataset_table=f"{DS}.orders_staging",
        schema_fields=ORDERS_SCHEMA, source_format="CSV", skip_leading_rows=1,
        write_disposition="WRITE_TRUNCATE", location=REGION)
    rider_payouts = BigQueryInsertJobOperator(
        task_id="rider_payouts", location=REGION,
        configuration={"query": {"query": PAYOUT_SQL, "useLegacySql": False}})
    quality_gate = BigQueryCheckOperator(
        task_id="quality_gate", sql=QUALITY_SQL, use_legacy_sql=False, location=REGION)
    summary = BigQueryInsertJobOperator(
        task_id="payout_summary", location=REGION,
        configuration={"query": {"query": SUMMARY_SQL, "useLegacySql": False}})

    wait_for_file >> load_orders >> rider_payouts >> quality_gate >> summary
EOF
sed -i "s/ME_HANDLE/$ME/g; s/PROJECT_HANDLE/$PROJECT_ID/g" ~/airflow/dags/payouts_$ME.py
python ~/airflow/dags/payouts_$ME.py && echo "DAG file parses"
```

✅ **Check:** you see `DAG file parses`, and `grep -c ME_HANDLE ~/airflow/dags/payouts_$ME.py` prints `0`.

### 5. Make Airflow see it

```bash
airflow dags reserialize
airflow dags list-import-errors
airflow dags list | grep payouts_$ME
airflow dags unpause payouts_$ME
```

✅ **Check:** `list-import-errors` shows nothing for your file, the `grep` shows `payouts_$ME`, and in
the UI your DAG appears (refresh; it can take up to a minute). Click it → **Graph**: five boxes in a line.

> 💡 Unpausing may start one scheduled run straight away. That is fine — the DAG is idempotent
> (DELETE then INSERT), so running a day twice never pays a rider twice.

### 6. Trigger it *before* the file exists (yes, on purpose)

```bash
airflow dags trigger payouts_$ME --conf '{"day": "2026-05-31"}'
```

Watch the Graph view. `wait_for_file` turns light-blue/"up for reschedule": the sensor is checking
the bucket every 30 seconds and finding nothing. This is Airflow waiting patiently for an upstream
system, which is half of what orchestration is.

✅ **Check:** `wait_for_file` is waiting (not failed, not green) and nothing after it has started.

### 7. Drop the day's file and watch the dominoes

```bash
gcloud storage cp gs://upes-de-shared/bhooklagi/orders/orders_2026-05-31.csv gs://upes-de-$ME-raw/incoming/
```

Within about a minute the sensor goes green, then `load_orders`, `rider_payouts`, `quality_gate`,
`payout_summary`. Click any box → **Logs** to see the BigQuery job IDs.

✅ **Check:** all five boxes are green, and this prints **one row with `orders_delivered` = 5200 and
`late_pct` = 29.21** (final night: 5,200 orders, 29.2% late), with `riders_paid` at most 400:

```bash
bq query --use_legacy_sql=false 'SELECT * FROM bhooklagi_'$ME'.payout_summary ORDER BY payout_day'
```

### 8. Break it on purpose and meet the failure callback

Trigger a day whose file will never arrive (BhookLagi has no June data):

```bash
airflow dags trigger payouts_$ME --conf '{"day": "2026-06-01"}'
```

The sensor pokes for 5 minutes (`timeout=5 * 60`), gives up, and the task fails and calls
`page_tanya`. (A sensor that times out fails straight away; `retries` is for flaky errors like a
network blip, not for "the file is not there".) While you wait, start Step 9 — then come back.

✅ **Check:** after it fails, open `wait_for_file` → Logs (last attempt) and find the line
`PAGE TANYA: rider payouts FAILED`. The tasks after it are orange/"upstream_failed", not run. 💥

### 9. Path B (fallback): the same job with Cloud Scheduler + Workflows

Use this if Airflow will not install, or do it as a second path if you are fast. No servers, no
Python — a YAML file that calls BigQuery directly. Your trainer created a service account
`wf-runner` for this.

```bash
cd ~
gcloud storage cp gs://upes-de-shared/day5/payouts-workflow.yaml payouts-workflow-$ME.yaml
sed -i "s/ME_HANDLE/$ME/g" payouts-workflow-$ME.yaml
gcloud workflows deploy payouts-$ME --location=$REGION \
  --source=payouts-workflow-$ME.yaml \
  --service-account=wf-runner@$PROJECT_ID.iam.gserviceaccount.com
gcloud storage ls gs://upes-de-$ME-raw/incoming/orders_2026-05-31.csv || \
  gcloud storage cp gs://upes-de-shared/bhooklagi/orders/orders_2026-05-31.csv gs://upes-de-$ME-raw/incoming/
gcloud workflows run payouts-$ME --location=$REGION --data='{"day":"2026-05-31"}'
```

(The full YAML is in [`solution/payouts-workflow.yaml`](solution/payouts-workflow.yaml) — read it:
same load → payouts → quality gate → summary, with a `retry` block and a `raise` that fails the run.)

Now make it nightly:

```bash
gcloud scheduler jobs create http payouts-nightly-$ME --location=$REGION \
  --schedule="30 1 * * *" --time-zone="Asia/Kolkata" \
  --uri="https://workflowexecutions.googleapis.com/v1/projects/$PROJECT_ID/locations/$REGION/workflows/payouts-$ME/executions" \
  --http-method=POST \
  --message-body='{"argument": "{\"day\": \"2026-05-31\"}"}' \
  --oauth-service-account-email=wf-runner@$PROJECT_ID.iam.gserviceaccount.com
gcloud scheduler jobs run payouts-nightly-$ME --location=$REGION
gcloud workflows executions list payouts-$ME --location=$REGION --limit=3
```

✅ **Check:** `workflows run` ends with `state: SUCCEEDED` and `result: '"payouts done for 2026-05-31"'`;
a second execution appears in the list a few seconds after `scheduler jobs run`.

## 🧠 Why this matters

Cron can start a script at 1:30 AM. It cannot wait for a late file, retry a flaky step, stop when the
numbers are wrong, tell you which step broke, or re-run 30 May without re-running 31 May. That is
what an **orchestrator** is for. **Which tool when:** one API call on a timer → Cloud Scheduler. A
handful of Google API calls in order → **Workflows** (serverless, you pay per step). Many pipelines
with dependencies, sensors, backfills and a big team → **Airflow** (managed, it is Managed Service
for Apache Airflow). And whichever you pick: make every task **idempotent**, so re-running is boring.

## 🔥 Boss level

**Backfill.** Copy 29 and 30 May into `incoming/` and pay those riders too, without touching the
DAG file. Then prove nobody was paid twice: `payout_summary` must have exactly one row per day.
*Hint:* `--conf` is your friend; run the same day twice and count rows.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `No matching distribution found` / `Could not open requirements file` for the constraints URL | No constraints file for that Airflow + Python pair | Check `python --version`; ask the trainer for the tested `AIRFLOW_VERSION` |
| `OSError: [Errno 28] No space left on device` during pip | Cloud Shell home is small and Airflow + Google libs are big | `rm -rf ~/.cache/pip`, delete old venvs; or make the venv under `/tmp` (lost when the session ends) |
| `google.auth.exceptions.DefaultCredentialsError` in a task log | The Google provider cannot find credentials | `gcloud auth application-default login`, then stop (`pkill -f "airflow"`) and restart Step 3 |
| DAG never appears in the UI | Import error, or the scheduler has not re-scanned yet | `airflow dags list-import-errors`; wait a minute; check the file is in `~/airflow/dags` |
| `Not found: Dataset ...:bhooklagi_...` | `sed` did not replace the handles | `grep HANDLE ~/airflow/dags/payouts_$ME.py` must print nothing; re-run the `sed` |
| Web Preview shows "Error: could not connect" | Airflow is still starting, or it died | `tail -n 30 ~/airflow/standalone.log`; wait 30 s and refresh |
| Workflow fails `403 ... bigquery.jobs.create` | `wf-runner` lacks BigQuery roles | Tell a mentor — the trainer grants them once for the class |
| Run stuck "queued" forever | DAG is paused | `airflow dags unpause payouts_$ME` |

## 🧹 Clean up

```bash
pkill -f "airflow" || true
gcloud scheduler jobs delete payouts-nightly-$ME --location=$REGION --quiet
gcloud workflows delete payouts-$ME --location=$REGION --quiet
gcloud storage rm gs://upes-de-$ME-raw/incoming/orders_2026-05-31.csv
bq rm -f -t bhooklagi_$ME.orders_staging
# keep rider_payouts and payout_summary: the capstone may use them
# free disk later with: rm -rf ~/airflow-venv ~/airflow
```

✅ **Check:** `gcloud scheduler jobs list --location=$REGION` and `gcloud workflows list --location=$REGION` show nothing with your handle.

## 📌 You can now say

"I built an idempotent Airflow DAG with a GCS sensor, BigQuery load/transform, a data-quality gate,
retries and failure alerting — and the same pipeline serverless with Workflows and Cloud Scheduler."
Maps to: *Professional Data Engineer — Section 2: Ingesting and processing the data → Deploying and
operationalizing the pipelines (job automation and orchestration)*, and *Section 5: Maintaining and
automating data workloads*.

## Docs

- Airflow installation with constraints: https://airflow.apache.org/docs/apache-airflow/stable/installation/installing-from-pypi.html
- Airflow quick start (`airflow standalone`): https://airflow.apache.org/docs/apache-airflow/stable/start.html
- Google provider operators: https://airflow.apache.org/docs/apache-airflow-providers-google/stable/operators/cloud/bigquery.html
- Cloud Shell web preview: https://cloud.google.com/shell/docs/using-web-preview
- Managed Service for Apache Airflow (Cloud Composer): https://cloud.google.com/composer/docs
- Workflows BigQuery connector: https://cloud.google.com/workflows/docs/reference/googleapis/bigquery/Overview
- Schedule a workflow with Cloud Scheduler: https://cloud.google.com/workflows/docs/schedule-workflow

> These pages were not re-fetched while writing this guide; every command is listed in `../TESTING.md`
> for a run on the real project before class.
