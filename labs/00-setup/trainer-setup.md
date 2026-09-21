# Trainer setup — both tracks

Everything the students do runs in **one Google Cloud project owned by 360DT**, with billing enabled
and a budget. Students never need a credit card. Budget about **three hours** for the work here, plus
the per-day prep in §7 (the AutoML model and the Airflow environment each need their own evening).

> ⚠️ Items marked **VERIFY** must be re-checked against the Console/docs on the day, because IAM role
> names and some CLI flags move around. Each day's `TESTING.md` is the detailed checklist — this file
> is the master list and the order to do things in. Where they disagree, `TESTING.md` is newer.

## 0. Decide these first

| Thing | Value used in all guides |
|---|---|
| Project ID | `upes-de-lab-2026` (change once here and in `students.csv`, and tell the students) |
| Region | `asia-south1` (Mumbai) |
| Student handle `$ME` | lowercase roll number, e.g. `r0000001` |
| Tracks | **DE** (Siddarth sir, Vikas sir) and **ML** (Bipeen). Day 1 is shared |
| Teams | 4–5 people, one **captain** each, **per track** (`de-team-01`, `ml-team-01`) |

```bash
export PROJECT_ID=upes-de-lab-2026
export REGION=asia-south1
export BILLING_ACCOUNT=XXXXXX-XXXXXX-XXXXXX
```

## 1. Create the project and cap the spend

```bash
gcloud projects create $PROJECT_ID --name="UPES GCP Bootcamp"
gcloud beta billing projects link $PROJECT_ID --billing-account=$BILLING_ACCOUNT
gcloud config set project $PROJECT_ID
gcloud config set compute/region $REGION
PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format="value(projectNumber)")
echo $PROJECT_NUMBER
```

Set a **budget with alerts at 50 / 90 / 100%** (Billing → Budgets & alerts). A budget **does not stop
spending** — it emails you. Put a calendar reminder to check the project every evening of the
bootcamp. ⚠️ **VERIFY** the budget exists before Day 1; it is the one control that protects you.

Consider a **custom BigQuery quota** (query bytes billed per user per day). It is the only thing that
actually *stops* a runaway query, and DE 5.3 step 7 asks students whether you set one.

## 2. Enable the APIs

```bash
# shared + Data Engineering track
gcloud services enable \
  storage.googleapis.com bigquery.googleapis.com bigqueryconnection.googleapis.com \
  bigquerydatatransfer.googleapis.com dataform.googleapis.com \
  pubsub.googleapis.com dataflow.googleapis.com \
  run.googleapis.com cloudfunctions.googleapis.com eventarc.googleapis.com \
  cloudbuild.googleapis.com artifactregistry.googleapis.com \
  cloudscheduler.googleapis.com workflows.googleapis.com workflowexecutions.googleapis.com \
  composer.googleapis.com \
  dlp.googleapis.com dataplex.googleapis.com \
  monitoring.googleapis.com logging.googleapis.com \
  cloudresourcemanager.googleapis.com

# Machine Learning track
gcloud services enable \
  aiplatform.googleapis.com \
  vision.googleapis.com translate.googleapis.com language.googleapis.com \
  notebooks.googleapis.com compute.googleapis.com documentai.googleapis.com
```

(The last line is for the trainer's Colab Enterprise / Workbench / Document AI demos. Students use
**free Colab**, which needs nothing enabled here.)

## 3. Stage the data everyone reads

From this repo's root, with the generated data in `labs/data/`:

```bash
gcloud storage buckets create gs://upes-de-shared --location=$REGION --uniform-bucket-level-access
gcloud storage cp -r labs/data/* gs://upes-de-shared/bhooklagi/
```

⚠️ **The `bhooklagi/` prefix matters.** Every guide reads
`gs://upes-de-shared/bhooklagi/orders/…`, `…/bhooklagi/menu-cards/…`, `…/bhooklagi/helpcenter/…`.

```bash
# spot-check the paths the labs actually use
gcloud storage ls gs://upes-de-shared/bhooklagi/orders/orders_2026-05-31.csv
gcloud storage ls gs://upes-de-shared/bhooklagi/menu-cards/*.png    # six PNGs
gcloud storage ls gs://upes-de-shared/bhooklagi/helpcenter/         # twelve .md files
gcloud storage ls gs://upes-de-shared/bhooklagi/reviews.csv
```

**DE 5.1 Path B** also needs the workflow YAML in its own folder:

```bash
gcloud storage cp labs/de/day5/lab-5.1-the-nightly-payout-dag/solution/payouts-workflow.yaml \
  gs://upes-de-shared/day5/payouts-workflow.yaml
```

Now the shared read-only BigQuery dataset:

```bash
bq --location=$REGION mk --dataset --description "Shared BhookLagi reference data" $PROJECT_ID:shared
for T in restaurants menu_items customers riders matches; do
  bq load --source_format=CSV --autodetect $PROJECT_ID:shared.$T gs://upes-de-shared/bhooklagi/$T.csv
done
# shared.orders — the ML track's AutoML model and several catch-up blocks read it
bq --location=$REGION load --source_format=CSV --skip_leading_rows=1 --autodetect \
  $PROJECT_ID:shared.orders "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv"
bq query --use_legacy_sql=false "SELECT COUNT(*) AS n FROM \`$PROJECT_ID.shared.orders\`"
```

✅ `n = 78764`. ⚠️ **VERIFY** `shared.orders.order_ts` autodetects as TIMESTAMP and
`shared.matches.match_date` as DATE (DE 3.3 and ML 5.3 join on them), and that `shared.customers.phone`
lands as INTEGER (DE 5.2 step 1 casts it to STRING and makes a teaching point of it).

## 4. Fill in the roster

Copy `students.csv.example` to `students.csv` and fill it in. **The `track` column is new and required:**

```
email,me,track,team,captain
student.one@example.com,r0000001,de,de-team-01,yes
student.five@example.com,r0000005,ml,ml-team-01,yes
```

- `me` becomes `$ME` — lowercase, letters and digits only, unique.
- `track` is `de`, `ml` or `both` (use `both` for staff accounts).
- One `captain: yes` per team. Captains are the only students who launch cloud jobs.
- `students.csv` is git-ignored on purpose: it holds personal email addresses. Keep it out of the repo.

## 5. Grant access and pre-create each student's buckets

```bash
bash labs/00-setup/grant-access.sh students.csv --dry-run   # prints every command it would run
bash labs/00-setup/grant-access.sh students.csv             # then do it
```

The script is idempotent — re-run it whenever a student is added or a role is missing.

| Everyone | BigQuery user + job user, Service Usage consumer, service account user, logs viewer |
|---|---|
| **DE track** | Pub/Sub editor, Cloud Run functions + Run developer/invoker, Eventarc developer, Artifact Registry writer, Cloud Build editor, Dataflow viewer, Dataform editor, SDP user, Knowledge Catalog viewer, Monitoring editor, Composer user, Workflows editor, Cloud Scheduler admin |
| **ML track** | Agent Platform (`aiplatform.user`), Translate user, BigQuery connection user, Cloud Build editor, Run developer/invoker, Artifact Registry writer |
| **Captains** | DE: Dataflow developer · ML: `storage.objectAdmin` (build staging, custom jobs) |
| **Per bucket** | admin on `upes-de-<me>-raw` and `-clean` only — nobody can delete a classmate's lake |
| **Read-only** | `shared` dataset + `gs://upes-de-shared` |

⚠️ **VERIFY by running labs as a test student, never as your own admin account** — an Owner account
hides exactly the permission errors the students will hit:

- **DE:** Lab 1.1 · DE 3.4 (Dataform) · DE 4.2 · DE 4.4 · DE 5.1 Path B
- **ML:** Lab 1.1 · ML 3.1 (free Colab sign-in) · ML 3.4 (Vision + Translate) · ML 4.2 · ML 5.1

> 💸 **Cost note:** `roles/aiplatform.user` also lets an ML student create endpoints and training
> jobs. There is no narrower predefined role that still allows Experiments. Mitigation is the budget
> alert plus the evening check in §8.

## 6. Service accounts and service agents

Most "it worked for me but not for them" bugs on Days 3–5 are a missing **service agent** grant.

```bash
# DE 3.4 — Dataform
gcloud iam service-accounts create dataform-runner --display-name="Dataform runner"
for ROLE in roles/bigquery.jobUser roles/bigquery.dataEditor; do
  gcloud projects add-iam-policy-binding $PROJECT_ID \
    --member="serviceAccount:dataform-runner@$PROJECT_ID.iam.gserviceaccount.com" \
    --role="$ROLE" --condition=None --quiet >/dev/null
done

# DE 5.1 Path B — Workflows + Scheduler
gcloud iam service-accounts create wf-runner --display-name="Workflows runner"
for ROLE in roles/bigquery.jobUser roles/bigquery.dataEditor roles/workflows.invoker; do
  gcloud projects add-iam-policy-binding $PROJECT_ID \
    --member="serviceAccount:wf-runner@$PROJECT_ID.iam.gserviceaccount.com" \
    --role="$ROLE" --condition=None --quiet >/dev/null
done

# ML 4.4 — pipeline runner
gcloud iam service-accounts create pipelines-runner --display-name="ML pipelines runner"
for ROLE in roles/aiplatform.user roles/bigquery.dataEditor roles/bigquery.jobUser roles/storage.objectAdmin; do
  gcloud projects add-iam-policy-binding $PROJECT_ID \
    --member="serviceAccount:pipelines-runner@$PROJECT_ID.iam.gserviceaccount.com" \
    --role="$ROLE" --condition=None --quiet >/dev/null
done
```

Service **agents** (Google-managed, they exist only after the API has been used once — if a binding
fails with "does not exist", run `gcloud beta services identity create --service=<api>` first):

| Agent | Needs | For |
|---|---|---|
| `service-$PROJECT_NUMBER@gcp-sa-pubsub.iam.gserviceaccount.com` | `bigquery.dataEditor` on **each** student and team dataset | DE 4.2, DE 5.4 |
| `service-$PROJECT_NUMBER@gcp-sa-dlp.iam.gserviceaccount.com` | read student dataset + write `sdp_findings` | DE 5.2 |
| `service-$PROJECT_NUMBER@gcp-sa-aiplatform.iam.gserviceaccount.com` | `storage.objectViewer`, `bigquery.dataEditor`, `bigquery.jobUser` | ML 4.1, 4.3, 4.5 |
| Cloud Storage agent (`gcloud storage service-agent`) | `pubsub.publisher` | DE 4.4 Eventarc trigger |
| Cloud Build SA (`gcloud builds get-default-service-account`) | `run.builder` | ML 4.2, DE 4.4 source deploys |
| `service-$PROJECT_NUMBER@gcp-sa-dataform.iam.gserviceaccount.com` | `serviceAccountTokenCreator` on `dataform-runner` | DE 3.4 |

Also for ML 4.2, pre-create the repo so students are not prompted mid-lab:

```bash
gcloud artifacts repositories create cloud-run-source-deploy \
  --repository-format=docker --location=$REGION --description="Cloud Run source deploys"
```

## 7. Per-day prep (the things with a lead time)

| When | Track | What | Detail in |
|---|---|---|---|
| **3+ working days before** | DE | **Raise quotas**: Dataflow/Compute CPU in `asia-south1` (the trainer's class job plus up to 3 captain jobs) and in-use IPs, or run Dataflow with `--disable-public-ips`. Quota requests are not instant | `de/day4/TESTING.md` |
| 2 days before | ML | Warm up the **Experiments metadata store** in `asia-south1` (the first run in a region creates it — do not let 65 students race for it) | `ml/day3/TESTING.md` A4 |
| Evening before ML Day 3 | ML | Train the **ONE AutoML model** for the whole class from `shared.eta_automl_train`. This is the only AutoML training of the bootcamp | `ml/day3/TESTING.md` Part B |
| Before ML Day 5 | ML | Create the shared BigQuery connection **`gemini_conn`** and grant its service account `aiplatform.user` | `ml/day5/TESTING.md` A3 |
| Morning of ML Day 4 | ML | Deploy **ONE shared endpoint** for the ML 4.5 canary demo — and **undeploy it the same afternoon**. It bills while deployed | `ml/day4/TESTING.md` |
| Before DE Day 5 | DE | Students run **their own Airflow free inside Cloud Shell** (`airflow standalone`). Test the install time on a real Cloud Shell first — it is ~10 minutes and the guide's Step 1 depends on it | `de/day5/TESTING.md` |
| Optional, evening before DE Day 5 | DE | Managed Service for Apache Airflow (Cloud Composer) as a **demo only**, if the budget allows. It takes 25–40 min to create and **bills per hour while idle** | below |
| Before both capstones | Both | One dataset per team (`bhooklagi_de_team_01`, `bhooklagi_ml_team_01` — no hyphens), every member `bigquery.dataEditor`, plus the Pub/Sub agent grant on each | `de/day5/TESTING.md` P9 |

```bash
# optional Composer demo environment
gcloud composer environments create upes-airflow \
  --location=$REGION --image-version=composer-3-airflow-2 --environment-size=small
# ...and delete it the day after. It bills whether anyone uses it or not.
gcloud composer environments delete upes-airflow --location=$REGION --quiet
```

⚠️ **VERIFY** the current `--image-version` string and whether the project needs `--service-account`;
both change between releases. If it cannot be created in time, DE 5.1 Path B (Workflows + Cloud
Scheduler) is the fallback and is written into the guide. Decide **before** the day and say so.

## 8. The evening checklist (run after each day)

```bash
# DE: streaming jobs still running?
gcloud dataflow jobs list --region=$REGION --status=active
gcloud pubsub subscriptions list --format="table(name)"

# ML: endpoints or training jobs left up? (these are the expensive ones)
gcloud ai endpoints list --region=$REGION
gcloud ai custom-jobs list --region=$REGION --filter="state=JOB_STATE_RUNNING"
gcloud ai batch-prediction-jobs list --region=$REGION --filter="state=JOB_STATE_RUNNING"

# both: anything scheduled that will run tonight?
gcloud scheduler jobs list --location=$REGION
gcloud workflows list --location=$REGION
bq ls --transfer_config --transfer_location=$REGION

# what did today cost? (Billing → Reports, group by service)
```

Cancel stray Dataflow jobs, undeploy endpoints, delete abandoned subscriptions, and glance at the
budget. Ten minutes a day here is what keeps the bill sane. 🧹

## 9. Teardown after Day 5

```bash
gcloud composer environments delete upes-airflow --location=$REGION --quiet   # if you created one
gcloud ai endpoints list --region=$REGION     # undeploy + delete anything left
gcloud projects delete $PROJECT_ID            # only after students have exported anything they want
```

Tell students on Day 5 morning that the project disappears after the bootcamp, and that their code
lives in this GitHub repo — their work is theirs to keep, their cloud resources are not.
