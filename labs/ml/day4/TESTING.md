# ML Day 4 — Testing and trainer runbook

Run everything here on the real lab project **before** Day 4. Test as the trainer with `ME=trainer`
(the trainer's run of ML 4.1 is also the model behind the ML 4.5 canary). Then repeat T1–T4 once more
from a **student-level test account** that only has the student roles, because most Day 4 failures are
permissions, not code.

The guides were written without live access to the docs. Every flag, container URI, SDK call and role
marked ⚠️ VERIFY-ON-GCP is collected in the **VERIFY list** at the bottom. Tick it off as you test and
fix the guides where reality differs.

> Names: Gemini Enterprise Agent Platform = formerly Vertex AI. `gcloud ai …`, `aiplatform.googleapis.com`
> and the `google-cloud-aiplatform` SDK still use the old names.

> Design note: the Day 4 labs run Python in **Cloud Shell** inside a pinned virtualenv
> (`~/eta-venv`), not in Colab. The prebuilt serving container, Cloud Run and batch prediction all need
> the model saved with exactly the pinned scikit-learn/numpy versions, and Cloud Shell already has
> `$ME`, `$PROJECT_ID`, `$REGION` and credentials. Cost is still ₹0 (Cloud Shell is free).

---

## T0. Trainer provisioning (once, the day before)

```bash
export PROJECT_ID=upes-de-lab-2026
export REGION=asia-south1
gcloud config set project $PROJECT_ID
PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format="value(projectNumber)")
```

### T0.1 APIs

```bash
gcloud services enable aiplatform.googleapis.com run.googleapis.com cloudbuild.googleapis.com \
  artifactregistry.googleapis.com bigquery.googleapis.com storage.googleapis.com
```

Expected: `Operation ... finished successfully` (or no output if already enabled).

### T0.2 Extra student roles for Day 4

`labs/00-setup/grant-access.sh` already grants `run.developer`, `artifactregistry.writer`,
`iam.serviceAccountUser`, `bigquery.user`, `bigquery.jobUser`. ML Day 4 also needs the roles below.
Add them to the ML-track section of `grant-access.sh` (owned by the setup author) or run per student:

```bash
for ROLE in roles/aiplatform.user roles/cloudbuild.builds.editor roles/serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding $PROJECT_ID \
    --member="user:student@example.com" --role="$ROLE" --condition=None --quiet >/dev/null
done
```

| Role | Why | Lab |
|---|---|---|
| `roles/aiplatform.user` | upload models, aliases, batch jobs, pipeline runs, endpoint predict | 4.1, 4.3, 4.4, 4.5 |
| `roles/cloudbuild.builds.editor` | `gcloud run deploy --source` starts a Cloud Build | 4.2 |
| `roles/serviceusage.serviceUsageConsumer` | use APIs billed to the project from Cloud Shell | all |
| `roles/iam.serviceAccountUser` (already granted) | act as the Cloud Run runtime SA and `pipelines-runner` | 4.2, 4.4 |

⚠️ VERIFY-ON-GCP: whether `roles/run.developer` lets a deployer **invoke** their own
`--no-allow-unauthenticated` service (ML 4.2 step 5). If not, either add `roles/run.invoker` at
project level for students (simple, fine in a lab project) or teach `gcloud run services proxy`.

### T0.3 Cloud Run source deploys (ML 4.2)

```bash
# the repo that `gcloud run deploy --source` pushes to; pre-create so students aren't prompted
gcloud artifacts repositories create cloud-run-source-deploy \
  --repository-format=docker --location=$REGION \
  --description="Cloud Run source deploys (UPES ML Day 4)"

# the build service account (default compute SA on newer projects) needs to build + push + log
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:$PROJECT_NUMBER-compute@developer.gserviceaccount.com" \
  --role="roles/run.builder" --condition=None
```

Expected: repo created; binding updated. ⚠️ VERIFY-ON-GCP: which SA Cloud Build uses in this project
(`gcloud builds get-default-service-account`), that `roles/run.builder` is the right role name, and
the name/permissions of the source-staging bucket (`run-sources-$PROJECT_ID-$REGION`). If students
get 403 uploading source, pre-create that bucket and grant them `roles/storage.objectAdmin` on it.

### T0.4 Agent Platform service agent (ML 4.1 upload, 4.3 batch, 4.5 deploy)

```bash
AIP_AGENT="service-$PROJECT_NUMBER@gcp-sa-aiplatform.iam.gserviceaccount.com"
gcloud projects add-iam-policy-binding $PROJECT_ID --member="serviceAccount:$AIP_AGENT" \
  --role="roles/storage.objectViewer" --condition=None
gcloud projects add-iam-policy-binding $PROJECT_ID --member="serviceAccount:$AIP_AGENT" \
  --role="roles/bigquery.dataEditor" --condition=None
gcloud projects add-iam-policy-binding $PROJECT_ID --member="serviceAccount:$AIP_AGENT" \
  --role="roles/bigquery.jobUser" --condition=None
```

The service agent only exists after the API has been used once. If the binding fails with "does not
exist", run `gcloud beta services identity create --service=aiplatform.googleapis.com` first.
⚠️ VERIFY-ON-GCP: whether the default `aiplatform.serviceAgent` role already covers reading model
files from student buckets and writing batch output to student datasets (then these grants are
belt-and-braces only), and which identity the batch job actually uses to write to BigQuery.

### T0.5 Pipeline runner service account (ML 4.4)

```bash
gcloud iam service-accounts create pipelines-runner --display-name="UPES ML pipelines runner"
RUNNER="pipelines-runner@$PROJECT_ID.iam.gserviceaccount.com"
for ROLE in roles/aiplatform.user roles/bigquery.dataEditor roles/bigquery.jobUser roles/storage.objectAdmin; do
  gcloud projects add-iam-policy-binding $PROJECT_ID --member="serviceAccount:$RUNNER" \
    --role="$ROLE" --condition=None --quiet >/dev/null
done
gcloud storage cp labs/ml/day4/lab-4.4-a-three-step-ml-pipeline/solution/pipeline.py \
  gs://upes-de-shared/labs/ml/day4/pipeline.py
```

Expected: SA created, four bindings, `pipeline.py` copied. Students already hold
`iam.serviceAccountUser` at project level, which lets them run as this SA.
The `features.sql` it runs reads `shared.*` and `bhooklagi_*`; project-level `bigquery.dataEditor`
covers both.

### T0.6 Quotas and budget (look, don't guess)

Console → **IAM & Admin → Quotas**, region `asia-south1`, and write the numbers here:

| Quota | Needed | Decides |
|---|---|---|
| Custom model serving CPUs (batch prediction) | 2 per job | ML 4.3 mode: 🅰 everyone (≥130), 🅱 captains (≥ 2 × teams), 🅲 trainer only |
| Concurrent pipeline runs / custom training CPUs | 1–2 per running step | ML 4.4: if low, stagger rows of the room by 5 minutes |
| Cloud Build concurrent builds | ~30 at peak | ML 4.2: if low, builds queue (slow, not broken) |
| Online prediction requests per minute | 65 × 40 in ~2 min | ML 4.5 |

⚠️ VERIFY-ON-GCP: exact quota names in 2026, and whether a batch job over quota fails or waits.
Set a budget alert at 50% / 90% before Day 4.

### T0.7 Cloud Shell Python

```bash
python3 --version
```

If it is **3.13 or newer**, `numpy==1.26.4` has no wheel and ML 4.1 step 1 fails. Fallback for the
whole class (tell students at the start of Day 4):

```bash
pip install --user -q uv && ~/.local/bin/uv venv --python 3.12 ~/eta-venv
source ~/eta-venv/bin/activate
~/.local/bin/uv pip install "scikit-learn==1.5.2" "numpy==1.26.4" "pandas==2.2.3" \
  "google-cloud-bigquery[pandas]" db-dtypes google-cloud-aiplatform
```

⚠️ VERIFY-ON-GCP: better still, check the actual versions inside the prebuilt container and move all
pins (ML 4.1 step 1, ML 4.2 `requirements.txt`) to match it; see V1.

---

## T1. ML 4.1 — Register your model

| # | Command (from the guide) | Expected |
|---|---|---|
| 1 | step 1 block (venv + pins) | `sklearn 1.5.2 numpy 1.26.4` |
| 2a | `bq --location=$REGION mk -f --dataset $PROJECT_ID:bhooklagi_$ME` | created, or silent if it exists |
| 2b | `bq ... load ... "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv"` | 78,764 rows loaded (`bq show` → `numRows`) |
| 2c | `bq query --dry_run "$(cat features.sql)"` | a few MB |
| 2d | split counts query | `test`, `tonight` = 5,200, `train`; total 78,764 |
| 3 | `python train_eta.py v1` | `v1: trained on N orders, test MAE = X min`; record X here: ____ |
| 4 | `gcloud storage cp … models/eta/v1/model.joblib` | object listed |
| 5 | `gcloud ai models upload … --version-aliases=baseline` | model created; `model_id` file holds a numeric ID |
| 6 | `python train_eta.py v2` + copy | v2 MAE recorded: ____ (v2 < v1 expected, not guaranteed) |
| 7 | upload with `--parent-model` + `gcloud ai models list-version $MODEL_ID --region=$REGION` | 2 versions; `default,baseline` on 1, `challenger` on 2 |
| 8 | `python aliases.py` | `champion` on the lower-MAE version |

Also check: the schema autodetected for `bhooklagi_$ME.orders` has `order_ts` as TIMESTAMP (or
DATETIME), `delivered_min` as INTEGER, and `shared.matches.match_date` casts to DATE. Look at the
min/max of `delivered_min` to sanity-check the ML 4.4 thresholds (60 = must pass, 1 = must fail).

## T2. ML 4.2 — Cloud Run

| # | Command | Expected |
|---|---|---|
| 1 | copy model into `~/day4/eta-api` | `model.joblib` present |
| 2 | heredocs | 5 files |
| 3 | local uvicorn + curl | `{"eta_min":…,"model_version":"v1"}` |
| 4 | `gcloud run deploy eta-api-$ME --source . --region $REGION --no-allow-unauthenticated --min-instances 0 --max-instances 2 --cpu 1 --memory 512Mi …` | `Service URL: https://eta-api-…run.app`; build 2–4 min |
| 5 | curl without token / with identity token / POST /predict | 403 HTML / `{"ok":true…}` / same `eta_min` as local |
| 6 | forced new revision + 5 timed curls | request 1 slow (2–6 s), 2–5 fast (<0.5 s). Record: ____ / ____ |
| clean | `gcloud run services delete …` + `gcloud artifacts docker images delete …/cloud-run-source-deploy/eta-api-$ME --delete-tags` | both succeed |

Test once **as a student account** (T0.2/T0.3 permissions). ⚠️ VERIFY-ON-GCP: image path in
`cloud-run-source-deploy` is `…/eta-api-$ME` (source deploy naming), and `gcloud run services proxy`
availability (GA or `gcloud beta`).

## T3. ML 4.3 — Batch

| # | Command | Expected |
|---|---|---|
| 1 | create `eta_batch_input` | 5,200 rows |
| 2 | `python batch.py` | `Submitted: …batchPredictionJobs/…`; job succeeds in 15–25 min. Record duration: ____ |
| 3 | `python local_batch.py` | `Wrote 5,200 predictions with v…` |
| 4 | `python skew.py` | line 1 = v1 test MAE; at least one of lines 2–3 clearly worse. If **neither** is worse, swap the demo to a bigger mistake (e.g. `is_match_day` always 0) and update the guide |
| 5 | state + `bq show --schema` on `predictions_*` | `JOB_STATE_SUCCEEDED`; columns include `key` and `prediction` |
| 6 | agreement query | `matched` 5,200, `biggest_difference_min` ≈ 0 |
| 7 | final-night MAE query | record: ____ vs test MAE ____ (feeds ML 5.3) |
| clean | drop `eta_batch_input` and `predictions_*` | gone |

Record the job's real cost (Billing → Reports, label `lab=ml-4-3`) and fix the badge "₹5–10" if needed.

## T4. ML 4.4 — Pipeline

| # | Command | Expected |
|---|---|---|
| 1 | `pip install "kfp>=2.7,<3"` | `kfp 2.x` |
| 2 | `gcloud storage cp gs://upes-de-shared/labs/ml/day4/pipeline.py .` + grep | 4 components, 1 pipeline, 1 `dsl.If`, 1 `set_cpu_limit` |
| 3 | `python pipeline.py compile` | `eta_pipeline.yaml`; header `# Name: bhooklagi-eta-pipeline` |
| 4 | `python pipeline.py 60` | run succeeds, 4 green steps, 8–12 min. Record: ____ |
| 6 | `model_promotions` query + model labels | 1 row; `"stage": "approved"` |
| 7 | `python pipeline.py 1` | steps 1–2 cached, gate `promoted=0`, promote skipped; still 1 row |
| clean | `gcloud storage rm -r …/pipeline-root`, `bq rm -m …eta_candidate`, `bq rm -t …model_promotions` | gone |

Record the per-run cost (label `lab=ml-4-4`). If concurrent runs queue badly, plan to stagger.

## T5. ML 4.5 — the ONE shared endpoint (trainer only)

Pre-req: T1 done as `ME=trainer` so `~/day4/model_id` holds the trainer's model with versions 1 and 2.
Cost: 2 × `n1-standard-2` replicas while deployed, roughly ₹20–30/hour in total (⚠️ VERIFY price).
**Deploy ~20 minutes before the wrap session; undeploy right after.**

### T5.1 Create the endpoint

```bash
export ME=trainer
cd ~/day4 && export MODEL_ID=$(cat model_id)
gcloud ai endpoints create --region=$REGION --display-name=bhooklagi-eta-shared --labels=lab=ml-4-5
export ENDPOINT_ID=$(gcloud ai endpoints list --region=$REGION \
  --filter="display_name=bhooklagi-eta-shared" --format="value(name.basename())")
echo $ENDPOINT_ID
```

Expected: a numeric ID.

### T5.2 Deploy v1 (100%) and v2 (0%)

```bash
gcloud ai endpoints deploy-model $ENDPOINT_ID --region=$REGION \
  --model=$MODEL_ID@1 --display-name=eta-v1 \
  --machine-type=n1-standard-2 --min-replica-count=1 --max-replica-count=1 \
  --traffic-split=0=100
export V1_DM=$(gcloud ai endpoints describe $ENDPOINT_ID --region=$REGION \
  --format="value(deployedModels[0].id)")

gcloud ai endpoints deploy-model $ENDPOINT_ID --region=$REGION \
  --model=$MODEL_ID@2 --display-name=eta-v2 \
  --machine-type=n1-standard-2 --min-replica-count=1 --max-replica-count=1 \
  --traffic-split=0=0,$V1_DM=100
export V2_DM=$(gcloud ai endpoints describe $ENDPOINT_ID --region=$REGION \
  --format="json(deployedModels)" | jq -r '.deployedModels[] | select(.displayName=="eta-v2") | .id')
echo "v1=$V1_DM v2=$V2_DM"
```

Expected: each deploy takes ~10–15 min and ends with `Deployed a model to the endpoint …`; two IDs
printed. Smoke test: `gcloud ai endpoints predict $ENDPOINT_ID --region=$REGION --json-request=<(echo '{"instances": [[20, 1, 1, 3, 450, 18, 1]]}')` → one prediction.
Tell the class "the endpoint is up".

### T5.3 Live: the canary (90 / 10)

```bash
gcloud ai endpoints update $ENDPOINT_ID --region=$REGION --traffic-split=$V1_DM=90,$V2_DM=10
```

Fallback if `update` has no `--traffic-split`:

```bash
python -c "
import os
from google.cloud import aiplatform
aiplatform.init(project=os.environ['PROJECT_ID'], location=os.environ['REGION'])
ep = aiplatform.Endpoint(os.environ['ENDPOINT_ID'])
ep.update(traffic_split={os.environ['V1_DM']: 90, os.environ['V2_DM']: 10})
print(ep.gca_resource.traffic_split)
"
```

Expected: `describe` shows `trafficSplit` 90/10. Students' step 4 tallies ≈ 10% version 2.

### T5.4 Live: rollback

```bash
gcloud ai endpoints update $ENDPOINT_ID --region=$REGION --traffic-split=$V1_DM=100,$V2_DM=0
```

Expected: students' step 6 shows `20 version=1`.

### T5.5 Undeploy and delete (straight after the session, do not skip)

```bash
gcloud ai endpoints undeploy-model $ENDPOINT_ID --region=$REGION --deployed-model-id=$V2_DM --quiet
gcloud ai endpoints undeploy-model $ENDPOINT_ID --region=$REGION --deployed-model-id=$V1_DM --quiet
gcloud ai endpoints delete $ENDPOINT_ID --region=$REGION --quiet
gcloud ai endpoints list --region=$REGION
```

Expected: the last command lists no `bhooklagi-eta-shared`. Also check that no student-created
endpoints exist (`gcloud ai endpoints list --region=$REGION` should be empty) and no batch jobs are
still running (Console → Batch predictions).

### T5.6 End-of-day sweep

```bash
gcloud run services list --region=$REGION --format="value(metadata.name)" | grep '^eta-api-'
gcloud ai endpoints list --region=$REGION
gcloud artifacts docker images list $REGION-docker.pkg.dev/$PROJECT_ID/cloud-run-source-deploy
```

Delete anything left (Cloud Run services cost ₹0 while idle, but images take storage).

---

## VERIFY list (every ⚠️ VERIFY-ON-GCP in the Day 4 guides)

| # | Where | What to confirm |
|---|---|---|
| V1 | 4.1 s1/s5, 4.2 `requirements.txt` | Prebuilt container URI `asia-docker.pkg.dev/vertex-ai/prediction/sklearn-cpu.1-5:latest` exists in 2026 and its scikit-learn/numpy match the pins `scikit-learn==1.5.2`, `numpy==1.26.4`. If a newer container (e.g. `sklearn-cpu.1-6`, numpy 2) exists, move every pin to it |
| V2 | 4.1 s1, T0.7 | Cloud Shell Python version; wheels exist for the pins (numpy 1.26.4 has none for 3.13) |
| V3 | 4.1 s2 | `bq load --autodetect` on `orders_2026-05-*.csv` gives `order_ts` TIMESTAMP/DATETIME and a header row; `SAFE_CAST(match_date AS DATE)` works on the autodetected type; the area list matches the data (`SELECT DISTINCT area`) |
| V4 | 4.1 s3 | `HistGradientBoostingRegressor(categorical_features=[6])` accepts float-coded categories and treats `-1` as missing in 1.5.2 |
| V5 | 4.1 s5/s7 | `gcloud ai models upload` flags `--version-aliases`, `--version-description`, `--parent-model`; `gcloud ai models list --format="value(name.basename())"` gives the numeric ID; `gcloud ai models list-version` exists (singular) |
| V6 | 4.1 s8 | `ModelRegistry(model=...)`, `add_version_aliases(new_aliases=[...], version="2")` moves an alias already on another version; `list_versions()` fields `version_id`, `version_aliases` |
| V7 | 4.1 Boss | BigQuery ML `model_registry='VERTEX_AI'` option name and behaviour in `asia-south1` |
| V8 | 4.2 s4/s5 | `--source .` uses the Dockerfile; repo `cloud-run-source-deploy` naming; build SA + `roles/run.builder`; `run.developer` can invoke own private service; identity token from `gcloud auth print-identity-token` accepted |
| V9 | 4.2 When it breaks | `gcloud run services proxy` GA or beta |
| V10 | 4.3 s2 | `aiplatform.Model(model_name=ID, version="champion")`; `batch_predict(... instance_type="array", key_field="order_id", included_fields=[...])` accepted together; `n1-standard-2` allowed for batch in `asia-south1`; typical duration and cost |
| V11 | 4.3 s5/s6 | BigQuery output table name `predictions_<timestamp>`; columns `key` and `prediction` and their types; `CAST(prediction AS FLOAT64)` works |
| V12 | 4.3 s2 | Behaviour when the batch CPU quota is exhausted (fail vs queue) |
| V13 | 4.4 s2/s3 | kfp ≥2.7: `dsl.If`, `dsl.PIPELINE_JOB_NAME_PLACEHOLDER`, NamedTuple return + `Output[Metrics]` in one component, `set_cpu_limit("1").set_memory_limit("2G")` on Agent Platform Pipelines (machine chosen); compiled YAML header lines |
| V14 | 4.4 s4 | `PipelineJob.submit(service_account=...)` with `pipelines-runner`; caching behaviour on the threshold-1 run (steps 1–2 cached) |
| V15 | 4.4 promote | `ALTER MODEL … SET OPTIONS (labels = [...])` is supported for BigQuery ML models |
| V16 | 4.4 Boss | `PipelineJob.create_schedule(cron=..., max_run_count=1)` signature |
| V17 | 4.5 s1/s2 | `gcloud ai endpoints list --filter="display_name=…"`; `describe` format paths `deployedModels[].modelVersionId`, `trafficSplit` |
| V18 | 4.5 s4 | REST predict response includes `deployedModelId` and `modelVersionId` |
| V19 | T5.2 | `--model=$MODEL_ID@1` version syntax for `deploy-model`; `--traffic-split=0=0,…` (deploy at 0%) allowed; `n1-standard-2` with the sklearn container in `asia-south1` |
| V20 | T5.3/T5.4 | `gcloud ai endpoints update --traffic-split` exists; else the Python fallback |
| V21 | T0.2–T0.5 | Role names (`roles/run.builder`, `roles/cloudbuild.builds.editor`, `roles/aiplatform.user`); service-agent needs; source-staging bucket permissions |
| V22 | T0.6 | 2026 quota names and default values on a new billing account in `asia-south1` |
| V23 | T5 | `n1-standard-2` online-prediction price in `asia-south1` (badge and cost note) |
| V24 | solution/cloudbuild.yaml | Illustration only; if ever run, confirm images and the `--target` install approach |
