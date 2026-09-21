# DE Day 4 — Testing checklist (trainer)

Run everything here on the real project **with a test student account** (made by `grant-access.sh`),
not your admin account — admin hides the permission errors students will hit. Budget about 2.5 hours.

These guides were written **without live access to Google Cloud or its docs**. Every command is the best
current knowledge, and each uncertain flag, role or name carries a `⚠️ VERIFY-ON-GCP (Vn)` tag in the
guide. The full list is in section 4. When a check passes, delete the tag from the guide.

Environment for every block below:

```bash
export PROJECT_ID=upes-de-lab-2026 REGION=asia-south1 ME=r0000001 TEAM=team-01
gcloud config set project $PROJECT_ID
```

---

## 1. Trainer prep (once, the day before DE Day 4)

```bash
# 1a. Scripts students copy from the shared bucket (DE 4.1 step 1, DE 4.3 step 10)
gcloud storage cp labs/generators/*.py gs://upes-de-shared/generators/
gcloud storage cp labs/de/day4/lab-4.3-orders-per-over-with-beam/solution/orders_per_over.py gs://upes-de-shared/day4/
gcloud storage ls gs://upes-de-shared/generators/ gs://upes-de-shared/day4/
#   expect: stream_balls.py, stream_orders.py, stream_wiki_edits.py, orders_per_over.py

# 1b. Data the labs read (should already be there from trainer-setup.md step 3)
gcloud storage ls gs://upes-de-shared/bhooklagi/ball_events.ndjson \
  gs://upes-de-shared/bhooklagi/menu_updates.csv gs://upes-de-shared/bhooklagi/orders/orders_2026-05-31.csv

PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format="value(projectNumber)")

# 1c. Pub/Sub service agent exists (DE 4.2, 4.5)                                   ⚠️ V8
gcloud beta services identity create --service=pubsub.googleapis.com --project=$PROJECT_ID
#   expect: service-$PROJECT_NUMBER@gcp-sa-pubsub.iam.gserviceaccount.com

# 1d. Cloud Storage service agent may publish events (DE 4.4, Eventarc)             ⚠️ V18
GCS_SA=$(gcloud storage service-agent --project=$PROJECT_ID)
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:$GCS_SA" --role=roles/pubsub.publisher

# 1e. The auto-loader's robot account (DE 4.4)                                      ⚠️ V17
gcloud iam service-accounts create upes-auto-loader --display-name="DE 4.4 auto-loader"
for ROLE in roles/bigquery.dataEditor roles/bigquery.jobUser roles/storage.objectViewer \
            roles/eventarc.eventReceiver roles/run.invoker; do
  gcloud projects add-iam-policy-binding $PROJECT_ID \
    --member="serviceAccount:upes-auto-loader@$PROJECT_ID.iam.gserviceaccount.com" --role=$ROLE
done

# 1f. Build account for function deploys (source deploys use Cloud Build)          ⚠️ V19
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:$PROJECT_NUMBER-compute@developer.gserviceaccount.com" \
  --role=roles/cloudbuild.builds.builder

# 1g. Dataflow worker account = default compute SA; give it what the class job needs  ⚠️ V15
for ROLE in roles/dataflow.worker roles/pubsub.subscriber roles/pubsub.viewer \
            roles/bigquery.dataEditor roles/storage.objectAdmin; do
  gcloud projects add-iam-policy-binding $PROJECT_ID \
    --member="serviceAccount:$PROJECT_NUMBER-compute@developer.gserviceaccount.com" --role=$ROLE
done

# 1h. Let students SEE Dataflow jobs (not in grant-access.sh)                      ⚠️ V16
#     per student, or add roles/dataflow.viewer to grant-access.sh
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="user:student.one@example.com" --role=roles/dataflow.viewer

# 1i. Quota check — see section 3
```

---

## 2. Every lab, command by command

Each lab's `solution/commands.sh` holds the full command list in order. Run it block by block (not as
one script — several steps need a second tab or a wait) and tick the expected result.

### DE 4.1 — Ball-by-ball on Pub/Sub (`lab-4.1-ball-by-ball-on-pubsub/solution/commands.sh`)

| Step | Command (short) | Expected |
|---|---|---|
| 1 | venv + `pip install google-cloud-pubsub requests` + copy scripts | `(day4-env)` prompt; 4 files in `~/day4` · ⚠️ V1 |
| 2 | `gcloud pubsub topics create ball-events-$ME` | `Created topic` |
| 3 | `subscriptions create … --ack-deadline=20 --message-retention-duration=1h --expiration-period=1d` | describe prints `20` and `3600s` · ⚠️ V4 |
| 4 | publish + `pull --auto-ack` | JSON in DATA, `source=manual` in ATTRIBUTES |
| 5 | pull without ack, `sleep 30`, pull again | same messageId twice |
| 6 | second subscription `…-scoreboard` | `list-subscriptions` shows 2 |
| 7 | generator `--dry-run --speed 6000` | `240 balls, 27 sixes, 6000x speed`; grep count `240` |
| 8 | generator live `--speed 60` | `SIX! 🏏` lines; `done: 240 balls in …s` · ⚠️ V2 |
| 9 | Console → Pub/Sub → Subscriptions → Metrics | backlog ≈ 240 on both subs · ⚠️ V5 |
| 10 | drain loop | `pulled 240 messages` (≥ 240) |
| 11 | `pull --format="value(message.data)" \| grep is_six` | decoded JSON lines · ⚠️ V3 |
| Clean | delete both subscriptions | list shows none for `ball-events-$ME` |

### DE 4.2 — Live orders into BigQuery (`lab-4.2-live-orders-into-bigquery/solution/`)

| Step | Command (short) | Expected |
|---|---|---|
| 2 | `stream_orders.py … --dry-run --speed 6000` | `N orders to replay` (write N down), 10-key JSON |
| 3 | `bq mk --table … orders_live orders_live.schema.json` | schema has 10 fields |
| 5 | `GRANT roles/bigquery.dataEditor ON SCHEMA …` via `bq query --location` | dataset JSON contains `gcp-sa-pubsub` · ⚠️ V8 V9 V28 |
| 6 | `subscriptions create orders-live-$ME-bq --bigquery-table=… --use-table-schema` | state `ACTIVE` · ⚠️ V7 V10 |
| 7 | publish TEST-001 | row visible after ~15 s, `order_ts` = `2026-05-31 13:29:00 UTC` · ⚠️ V6 |
| 8–9 | generator live; COUNT(*) | count climbs; final = N + 1; `seconds_behind` small |
| 10 | top 5 minutes | five busy minutes during the match |
| 11 | Data Studio custom query, time series | spiky line 19:00–24:00 · ⚠️ V11 V27 |
| Clean | delete subscription | nothing listed |
| Boss | dead-letter topic, `--max-delivery-attempts=5`, bad message | bad message in `…-dead-sub` · ⚠️ V6 |

### DE 4.3 — Orders per over with Beam (`lab-4.3-orders-per-over-with-beam/solution/`)

| Step | Command (short) | Expected |
|---|---|---|
| 1 | `pip install "apache-beam[gcp]"` in the venv | prints `Beam 2.x`; note install time · ⚠️ V1 |
| 2 | heredoc → `orders_per_minute.py`, `py_compile` | `looks fine` |
| 3 | DirectRunner → `--output_text out/orders_per_minute` | `.jsonl` shards · ⚠️ V12 |
| 4 | sum of `orders` in the text output | `5200` |
| 5 | DirectRunner → BigQuery with `--temp_location gs://upes-de-$ME-raw/beam-tmp` | `total 5200`, `bidholi_pct 19.9` · ⚠️ V2 V12 |
| 6 | `bq load` ball events with schema | `balls 240`, `sixes 27` |
| 7 | per-over query | `over with a six` clearly higher than `no six` (dev check: roughly double) |
| 8 | before/after each six | 27 rows, `after_3_min > before_3_min` for most |
| 9 | trainer job (below), students query `shared.orders_per_minute_live` | latest minute moves forward |
| 10 | captain job (only if quota allows, max 3) | `Running`, then cancelled · ⚠️ V13 V14 |

**The trainer's class job** — `solution/trainer_dataflow.sh`. Start it at the beginning of Session 3 so
it is `Running` by step 9 (startup takes a few minutes).

```bash
cd ~/day4 && source ~/day4-env/bin/activate
gcloud pubsub topics create orders-live-trainer
gcloud pubsub subscriptions create orders-live-trainer-beam \
  --topic=orders-live-trainer --message-retention-duration=1h --expiration-period=1d
python3 orders_per_over.py \
  --input_subscription projects/$PROJECT_ID/subscriptions/orders-live-trainer-beam \
  --output_table $PROJECT_ID:shared.orders_per_minute_live \
  --runner DataflowRunner --project $PROJECT_ID --region $REGION \
  --temp_location gs://upes-de-shared/dataflow-tmp --job_name orders-per-over-trainer \
  --num_workers 1 --max_num_workers 1 --machine_type e2-standard-2 --enable_streaming_engine
# Ctrl-C the launcher once the job shows Running — the job keeps running.     ⚠️ V13 V14
# second tab, once Running:
python3 stream_orders.py --project $PROJECT_ID --topic orders-live-trainer --file orders_2026-05-31.csv --speed 60
bq query --use_legacy_sql=false "SELECT COUNT(*) AS rows_written, SUM(orders) AS orders FROM shared.orders_per_minute_live"
#   expect: SUM(orders) climbs to the generator's N (the 19:00-onwards count), rows_written > number of minutes
```

Then run query 4 in `solution/reveal.sql` (the reveal on the live table) — same pattern as step 7.

### DE 4.4 — The auto-loader (`lab-4.4-the-auto-loader/solution/`)

| Step | Command (short) | Expected |
|---|---|---|
| 0 | `gcloud iam service-accounts describe upes-auto-loader@…` | prints the email (needs prep 1e) |
| 1 | `CREATE TABLE IF NOT EXISTS … menu_prices` | 7 columns |
| 3 | `gcloud functions deploy auto-loader-$ME --gen2 --runtime=python312 … --trigger-event-filters …` | `state: ACTIVE`; one Eventarc trigger · ⚠️ V17 V19 V22 |
| 4 | copy `menu_updates.csv` to `incoming/`, wait 45 s | `prices 60`, `items 60` |
| 5 | `gcloud functions logs read` | `loaded 60 rows …`, `merged … into menu_prices` · ⚠️ V20 |
| 6 | same file again | still 60 / 60, `last_load` moved |
| 7 | broken file (4 of 6 columns) | `ERROR load failed …`; `menu_prices` still 60 · ⚠️ V21 |
| Clean | `gcloud functions delete`, `rm incoming/`, drop staging tables | trigger gone too (`gcloud eventarc triggers list --location=$REGION`) |

Time the deploy: if it is over 5 minutes, have students start it before the S4 talk.

### DE 4.5 — Live Wikipedia edits (`lab-4.5-live-wikipedia-edits/solution/`)

| Step | Command (short) | Expected |
|---|---|---|
| 1 | `CONTACT=…$(gcloud config get-value account)` | roll number + email |
| 2 | dry run `--minutes 0.33` | JSON with 8 keys; dozens of edits · ⚠️ V23 |
| 3–4 | table + topic + BigQuery subscription | state `ACTIVE` |
| 5 | live `--minutes 5` | `done: <n> edits` |
| 6–9 | per-minute, bots vs humans, top wikis, hiwiki, freshness | sensible live numbers; hiwiki may be empty |
| Clean | delete sub, topic, table | nothing listed |

**Load test for 4.5:** have 5–10 people run step 2 at the same time from Cloud Shell. If Wikimedia returns
`429`, tell the class to run it in pairs. ⚠️ V23

---

## 3. Cost and quota watch (trainer)

**Prices:** this guide quotes none. Check the official pages on the day, and after your own test run look
at **Billing → Reports**, grouped by service, to see what one student run really cost. The 💸 badges on the
guides are estimates to confirm this way. ⚠️ V25

- Pub/Sub: https://cloud.google.com/pubsub/pricing
- BigQuery (queries, storage, Storage Write API): https://cloud.google.com/bigquery/pricing
- Dataflow: https://cloud.google.com/dataflow/pricing
- Cloud Run (functions run on it): https://cloud.google.com/run/pricing
- Eventarc: https://cloud.google.com/eventarc/pricing
- Cloud Build: https://cloud.google.com/build/pricing
- Artifact Registry (function images): https://cloud.google.com/artifact-registry/pricing
- Cloud Storage: https://cloud.google.com/storage/pricing

### Dataflow CPU quota in asia-south1

A streaming job with one `e2-standard-2` worker needs 2 vCPUs plus an IP address. The class job plus at most
3 captain jobs is 8 vCPUs. New billing accounts often have low regional limits, so check **three working
days before** and request an increase in Console → IAM & Admin → Quotas if needed.

```bash
gcloud compute regions describe $REGION --flatten=quotas \
  --filter="quotas.metric=CPUS OR quotas.metric=E2_CPUS OR quotas.metric=IN_USE_ADDRESSES" \
  --format="table(quotas.metric,quotas.limit,quotas.usage)"
```

If `CPUS` minus `usage` is below 8, allow no captain jobs — the class job alone is enough for the lab.

### During the day

```bash
# Dataflow jobs still running (should be at most 1 + 3)
gcloud dataflow jobs list --region=$REGION --status=active \
  --format="table(id,name,type,state,creationTime)"

# Cancel one (stops now; drain = finish in-flight data first, slower)
gcloud dataflow jobs cancel JOB_ID_FROM_THE_LIST --region=$REGION
# gcloud dataflow jobs drain JOB_ID_FROM_THE_LIST --region=$REGION

# Cancel EVERY active job (end of Session 3, and end of day)
for J in $(gcloud dataflow jobs list --region=$REGION --status=active --format="value(id)"); do
  gcloud dataflow jobs cancel $J --region=$REGION
done
```

### End of day — subscriptions, functions, images

```bash
# All Day 4 subscriptions (BigQuery subscriptions keep writing while generators run)
gcloud pubsub subscriptions list --format="table(name.basename(),topic.basename(),bigqueryConfig.table)"

# Delete every Day 4 subscription in the project
for S in $(gcloud pubsub subscriptions list --format="value(name.basename())" \
           | grep -E '^(ball-events|orders-live|wiki-edits)-'); do
  gcloud pubsub subscriptions delete $S --quiet
done

# Day 4 topics (idle topics cost nothing, but tidy up after Day 5)
gcloud pubsub topics list --format="value(name.basename())" | grep -E '^(ball-events|orders-live|wiki-edits)-'

# Functions left deployed (scale to zero, but images stay in Artifact Registry)
gcloud functions list --regions=$REGION --format="table(name,state)"
for F in $(gcloud functions list --regions=$REGION --format="value(name.basename())" | grep '^auto-loader-'); do
  gcloud functions delete $F --region=$REGION --quiet
done
gcloud artifacts repositories list --location=$REGION     # function images; delete after the bootcamp

# Eventarc triggers left behind
gcloud eventarc triggers list --location=$REGION
```

All student subscriptions are created with `--expiration-period=1d`, so forgotten ones delete themselves
after a day without use — but a subscription attached to a busy topic never goes idle. Run the loop above.

---

## 4. Everything marked ⚠️ VERIFY-ON-GCP

| # | Where | What to confirm |
|---|---|---|
| V1 | 4.1 s1, 4.3 s1 | Cloud Shell has `python3 -m venv`; pip installs into it; the Cloud Shell Python version is supported by the current `apache-beam[gcp]`; how long the Beam install takes |
| V2 | 4.1 s8, 4.2 s8, 4.3 s5 | Python client libraries (Pub/Sub, Beam's BigQuery IO) find credentials in Cloud Shell without `gcloud auth application-default login` |
| V3 | 4.1 s11 | `gcloud pubsub subscriptions pull --format="value(message.data)"` prints the decoded message, not base64 |
| V4 | 4.1 s3 | `--expiration-period=1d` together with `--message-retention-duration=1h` is accepted; `describe` shows `3600s` |
| V5 | 4.1 s9 | Console path and chart name for the backlog (Subscription → Metrics → "Unacked messages") |
| V6 | 4.2 s7 | BigQuery subscription with `--use-table-schema` accepts ISO-8601 strings with a `+05:30` offset (and `Z`) for TIMESTAMP columns; a bad timestamp is nacked (Boss level dead-letter) |
| V7 | 4.2 s6 | `--bigquery-table` accepts `PROJECT:DATASET.TABLE` (vs `PROJECT.DATASET.TABLE`) |
| V8 | 4.2 s5, prep 1c | Pub/Sub service agent email format `service-<number>@gcp-sa-pubsub.iam.gserviceaccount.com`; `roles/bigquery.dataEditor` on the dataset is enough (docs may also ask for `roles/bigquery.metadataViewer`); `gcloud beta services identity create` still exists |
| V9 | 4.2 s5 | `GRANT … ON SCHEMA` works for a student who created the dataset (creator becomes owner) and needs `--location` |
| V10 | 4.2 s6, 4.5 s4 | `bigqueryConfig.state` values (`ACTIVE`, `PERMISSION_DENIED`, `SCHEMA_MISMATCH`, …) |
| V11 | 4.2 s11 | Data Studio URL (lookerstudio.google.com still valid or redirecting after the rename), BigQuery **Custom query** path, **⋮ → Refresh data** and data-freshness option names |
| V12 | 4.3 s3–5 | Beam Python: `Timestamp.to_utc_datetime()`, `WriteToBigQuery` FILE_LOADS from the DirectRunner with `--temp_location`, `WRITE_TRUNCATE` in batch |
| V13 | 4.3 s10, trainer job | Dataflow Python flags `--machine_type` (alias of `--worker_machine_type`), `--enable_streaming_engine`, `--num_workers/--max_num_workers` on a streaming job; `e2-standard-2` accepted with Streaming Engine |
| V14 | 4.3 s10, trainer job | Launcher blocks on a streaming job and Ctrl-C leaves the job running |
| V15 | prep 1g | Roles the default compute SA needs as Dataflow worker (worker, Pub/Sub subscriber + viewer, BigQuery data editor, storage object admin) |
| V16 | 4.3 s9, prep 1h | Students can open the Dataflow job graph (needs `roles/dataflow.viewer`, not in `grant-access.sh` today) |
| V17 | 4.4 s3, prep 1e | Roles for the function/trigger robot account; `--service-account` and `--trigger-service-account` flags on `gcloud functions deploy` |
| V18 | prep 1d | Cloud Storage service agent needs `roles/pubsub.publisher` for Eventarc storage triggers; `gcloud storage service-agent` command |
| V19 | 4.4 s3, prep 1f | `--gen2` still accepted; `python312` offered in asia-south1 (`gcloud functions runtimes list --region=$REGION`); Cloud Build account and role needed for source deploys |
| V20 | 4.4 s5 | `gcloud functions logs read … --region` shows Cloud Run functions logs (may need `--gen2`) |
| V21 | 4.4 s7 | A CSV row with 4 of 6 columns fails the autodetect load (not NULL-padded) |
| V22 | 4.4 s3 | Trigger appears in `gcloud eventarc triggers list --location=$REGION` with the function name in it; first delivery delay after deploy |
| V23 | 4.5 s2 | Wikimedia stream URL and User-Agent policy unchanged; no 429s when many Cloud Shell users connect at once |
| V24 | 4.4 Docs | Path of the Cloud Run functions retries page |
| V25 | all badges | 💸 estimates on each guide, checked against Billing → Reports after the test run |
| V26 | 4.1 Boss | `gcloud pubsub subscriptions seek --time` format and `--retain-acked-messages` |
| V27 | 4.2 s11 | Unquoted project ID with hyphens in `FROM project-id.dataset.table` in a Data Studio custom query |
| V28 | 4.2 s5 | `bq show --format=prettyjson` on the dataset lists the service agent after a GRANT |
