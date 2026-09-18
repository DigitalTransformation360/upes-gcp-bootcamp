# Trainer setup — do this before Day 1

Everything the students do runs in **one Google Cloud project owned by 360DT**, with billing enabled
and a budget. Students never need a credit card. Budget for about two hours of work here, plus about
40 minutes on Day 3 evening for the Airflow environment.

> ⚠️ Items marked **VERIFY** must be re-checked against the Console/docs on the day, because IAM role
> names and some CLI flags move around. `labs/dayN/TESTING.md` is the checklist for the labs themselves.

## 0. Decide these first

| Thing | Value used in all guides |
|---|---|
| Project ID | `upes-de-lab-2026` (change once here and in `students.csv`, and tell the students) |
| Region | `asia-south1` (Mumbai) |
| Student handle `$ME` | lowercase roll number, e.g. `r0000001` |
| Teams | 10–15 teams of 4–5; one **captain** per team (captains get Dataflow rights) |

## 1. Create the project and cap the spend

```bash
export PROJECT_ID=upes-de-lab-2026
export REGION=asia-south1
export BILLING_ACCOUNT=XXXXXX-XXXXXX-XXXXXX

gcloud projects create $PROJECT_ID --name="UPES DE Bootcamp"
gcloud beta billing projects link $PROJECT_ID --billing-account=$BILLING_ACCOUNT
gcloud config set project $PROJECT_ID
gcloud config set compute/region $REGION
```

Set a **budget with alerts at 50 / 90 / 100%** on this project (Billing → Budgets & alerts). A budget
does not stop spending — it emails you. Also put a calendar reminder to check the project the evening
of each day. ⚠️ **VERIFY** the budget exists before Day 1; this is the one control that protects you.

## 2. Enable the APIs

```bash
gcloud services enable \
  storage.googleapis.com bigquery.googleapis.com bigqueryconnection.googleapis.com \
  pubsub.googleapis.com dataflow.googleapis.com \
  run.googleapis.com cloudfunctions.googleapis.com eventarc.googleapis.com \
  cloudbuild.googleapis.com artifactregistry.googleapis.com \
  cloudscheduler.googleapis.com workflows.googleapis.com \
  composer.googleapis.com \
  dlp.googleapis.com dataplex.googleapis.com \
  monitoring.googleapis.com logging.googleapis.com \
  cloudresourcemanager.googleapis.com
```

## 3. Stage the data everyone reads

From this repo's root, with the generated data in `labs/data/`:

```bash
gcloud storage buckets create gs://upes-de-shared --location=$REGION --uniform-bucket-level-access
gcloud storage cp -r labs/data/* gs://upes-de-shared/bhooklagi/
gcloud storage buckets add-iam-policy-binding gs://upes-de-shared \
  --member="domain:upes.ac.in" --role="roles/storage.objectViewer"
```

If the students' accounts are not all on one domain, the access script in step 5 grants this per user
instead. ⚠️ **VERIFY** which account domain the students will actually sign in with — personal Gmail
is fine, but then `domain:` bindings do not work.

Also create the shared read-only BigQuery dataset (Day 2 onwards reference it):

```bash
bq --location=$REGION mk --dataset --description "Shared BhookLagi reference data" $PROJECT_ID:shared
bq load --source_format=CSV --autodetect $PROJECT_ID:shared.restaurants gs://upes-de-shared/bhooklagi/restaurants.csv
bq load --source_format=CSV --autodetect $PROJECT_ID:shared.menu_items  gs://upes-de-shared/bhooklagi/menu_items.csv
bq load --source_format=CSV --autodetect $PROJECT_ID:shared.customers   gs://upes-de-shared/bhooklagi/customers.csv
bq load --source_format=CSV --autodetect $PROJECT_ID:shared.riders      gs://upes-de-shared/bhooklagi/riders.csv
bq load --source_format=CSV --autodetect $PROJECT_ID:shared.matches     gs://upes-de-shared/bhooklagi/matches.csv
```

Then give everyone read access to `shared` only (not the whole project's data):

```bash
# repeat per student, or let grant-access.sh do it
bq add-iam-policy-binding --member="user:student@example.com" \
  --role="roles/bigquery.dataViewer" $PROJECT_ID:shared
```

## 4. Fill in the roster

Copy `students.csv.example` to `students.csv` and fill it in:

```
email,me,team,captain
student.one@example.com,r0000001,team-01,yes
```

- `me` becomes `$ME` — lowercase, letters and digits only, and it must be unique.
- One `captain: yes` per team. Captains are the only ones who launch Dataflow jobs.

## 5. Grant access and pre-create each student's buckets

```bash
bash labs/00-setup/grant-access.sh students.csv --dry-run   # read what it will do
bash labs/00-setup/grant-access.sh students.csv             # then do it
```

The script gives every student, at project level: BigQuery user + job user, Pub/Sub editor, Cloud Run
functions developer, Eventarc developer, service account user, Sensitive Data Protection user,
Knowledge Catalog viewer, Monitoring editor, Logs viewer. It pre-creates
`upes-de-<me>-raw` and `upes-de-<me>-clean` and makes the student admin **of those buckets only**, so
nobody can delete a classmate's lake. Captains additionally get Dataflow developer.

⚠️ **VERIFY** the role list runs clean on your project — run the script for one test account first and
do Lab 1.1, Lab 3.2 and Lab 4.2 end to end with that account, not with your own admin account. An
admin account hides exactly the permission errors students will hit.

## 6. Quotas to raise before Day 3

Day 3 puts ~80 students on Pub/Sub and up to 15 Dataflow jobs in one project and region.

- Check **Dataflow / Compute Engine CPU quota in `asia-south1`**: 15 jobs × 2 workers can need 30–60
  vCPUs. Default quota on a new project is usually far lower. Request the increase **at least three
  working days before** (quota requests are not instant).
- Check the **in-use IP addresses** quota in the same region, or run Dataflow with
  `--disable-public-ips` (then Private Google Access must be on for the subnet). ⚠️ **VERIFY**
- Pub/Sub has no quota worth raising for this size.

## 7. Managed Service for Apache Airflow (Cloud Composer) — create it the evening before Day 4

One environment for the whole class. It takes roughly 25–40 minutes to create, so do not do this in
front of the room.

```bash
gcloud composer environments create upes-airflow \
  --location=$REGION \
  --image-version=composer-3-airflow-2 \
  --environment-size=small
```

⚠️ **VERIFY** the current `--image-version` string and whether your project needs
`--service-account`; both change between Composer releases. Then find the DAGs bucket and let students
write into the `dags/` folder only:

```bash
gcloud composer environments describe upes-airflow --location=$REGION --format="value(config.dagGcsPrefix)"
# gs://<bucket>/dags  -> grant students objectAdmin on that bucket path, and roles/composer.user on the project
```

**Delete the environment the day after the bootcamp.** It bills per hour whether anyone uses it or not:

```bash
gcloud composer environments delete upes-airflow --location=$REGION --quiet
```

If the environment cannot be created in time, every Day 4 guide has the Cloud Scheduler + Workflows
fallback path. Decide which path you are teaching **before** Day 4 and tell the students.

## 8. The evening checklist (run after each day)

```bash
# streaming jobs still running?
gcloud dataflow jobs list --region=$REGION --status=active
# subscriptions holding a backlog?
gcloud pubsub subscriptions list --format="table(name)"
# what did today cost? (Billing -> Reports, group by service)
```

Cancel stray Dataflow jobs, delete abandoned subscriptions, and glance at the budget. Ten minutes a
day here is what keeps the bill sane.

## 9. Teardown after Day 4

```bash
gcloud composer environments delete upes-airflow --location=$REGION --quiet
gcloud projects delete $PROJECT_ID     # do this only after students have exported anything they want
```

Tell students on Day 4 morning that the project disappears after the bootcamp, and that their code
lives in this GitHub repo — their work is theirs to keep, their cloud resources are not.
