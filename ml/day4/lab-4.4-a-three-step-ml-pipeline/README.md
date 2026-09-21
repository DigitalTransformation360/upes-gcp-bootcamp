# ML 4.4 — A three-step ML pipeline

> ⏱ **50 min** · 👤 Solo · 💸 about ₹3–5 per run · 📶 Medium · ML Day 4 · Session 4

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

## The story

Riya: *"Every Monday someone retrains the ETA model by hand, forgets a step, and ships whatever comes
out. Next week that someone is on leave."* She wants a machine to do it: rebuild the features, train,
check the score, and **only** promote the new model if it's actually good. Humans get a green or red
box, not a 40-cell notebook.

**By the end you will have** a Kubeflow (KFP v2) pipeline running on Agent Platform Pipelines:
`prepare → train → evaluate-and-gate → promote`. You'll run it twice, once passing the gate and once
failing it, and you'll know how a team would run it automatically with Cloud Build.

> 🏷️ **Agent Platform Pipelines** is the 2026 name for Vertex AI Pipelines. The SDK
> (`google-cloud-aiplatform`, `aiplatform.PipelineJob`) and `gcloud ai` still use the old names.

## You will build

```mermaid
flowchart LR
  A[1 prepare<br/>run features.sql] -->|train rows| B[2 train<br/>BigQuery ML<br/>CREATE MODEL]
  B -->|model name| C{3 evaluate<br/>and gate<br/>MAE < threshold?}
  C -->|promote| D[4 promote<br/>label + audit row]
  C -->|reject| E[stop: old model stays]
  F[(bhooklagi_$ME)] -.-> A & B & C & D
  G[gs://upes-de-$ME-clean/pipeline-root] -.artifacts.-> C
```

## Before you start

- [ ] `echo $ME $PROJECT_ID $REGION` prints three values
- [ ] `source ~/eta-venv/bin/activate && cd ~/day4` works (ML 4.1, step 1)
- [ ] 🩹 **Catch-up:** run this. `MISSING`? Do ML 4.1 steps 1–2 (5 minutes). You don't need the
      scikit-learn model today: this pipeline trains with BigQuery ML.

```bash
test -s ~/day4/features.sql && echo "recipe READY" || echo "recipe MISSING"
bq show bhooklagi_$ME.eta_training_set >/dev/null 2>&1 && echo "features READY" || echo "features MISSING"
```

## Steps

### 1. Add the Kubeflow Pipelines SDK to your toolbox

```bash
source ~/eta-venv/bin/activate
pip install -q "kfp>=2.7,<3"
python -c "import kfp; print('kfp', kfp.__version__)"
```

✅ **Check:** it prints `kfp 2.` followed by a minor version.

### 2. Get the pipeline and read it (really read it)

```bash
cd ~/day4
gcloud storage cp gs://upes-de-shared/labs/ml/day4/pipeline.py .
grep -n "@dsl.component\|@dsl.pipeline\|dsl.If\|set_cpu_limit" pipeline.py
```

✅ **Check:** 4 `@dsl.component` lines, 1 `@dsl.pipeline`, 1 `dsl.If` and 1 `set_cpu_limit`.

Open it in the Cloud Shell Editor (`cloudshell edit pipeline.py`) and find these five ideas:

| In the code | What it means |
|---|---|
| `@dsl.component(base_image="python:3.11-slim", packages_to_install=[...])` | Each step is a Python function that runs in **its own container**. Imports go *inside* the function, because the container only sees that function. |
| `prepare(... features_sql=...)` | Step 1 runs the **same** `features.sql` you wrote in ML 4.1. One recipe everywhere, no skew. |
| `train(... train_rows=p.output ...)` | Passing an output **creates the arrow** in the graph: train waits for prepare. It also refuses to train on fewer than 1,000 rows. |
| `evaluate_and_gate(...) -> NamedTuple(decision, mae)` + `metrics.log_metric` | Runs `ML.EVALUATE` on the held-out `test` split and logs the MAE so it shows in the UI. |
| `with dsl.If(g.outputs["decision"] == "promote"):` | The **gate**. `promote` only runs inside this branch. |

Why BigQuery ML for training here? The step only *sends SQL*. BigQuery does the heavy lifting, so each
pipeline step needs a tiny machine (`set_cpu_limit("1")`) for a minute or two. No training cluster.

> ⚠️ VERIFY-ON-GCP: `dsl.If`, `dsl.PIPELINE_JOB_NAME_PLACEHOLDER`, `NamedTuple` + `Output[Metrics]`
> in one component, and the machine picked for `set_cpu_limit("1")`.

### 3. Compile it

```bash
cd ~/day4
python pipeline.py compile
grep -c "mae-beats-threshold" eta_pipeline.yaml
head -5 eta_pipeline.yaml
```

✅ **Check:** `compiled -> eta_pipeline.yaml`, the `grep -c` count is at least 1, and the header shows
`# PIPELINE DEFINITION` and `# Name: bhooklagi-eta-pipeline`. Compiling is free, offline, and catches
typos before the cloud does. It's the "CI" part of MLOps in miniature.

### 4. Run it: a threshold you will beat

`60` minutes of MAE is a very low bar, so this run should reach **promote**.

```bash
cd ~/day4
python pipeline.py 60
```

✅ **Check:** it prints `submitted projects/…/pipelineJobs/bhooklagi-eta-pipeline-… with mae_threshold=60.0`.

### 5. Watch the graph

Console → left menu → **Agent Platform** → **Pipelines** → **Runs** → your `$ME-eta-pipeline` run.
Boxes go grey → blue (running) → green. The first run takes **8–12 minutes**: each step starts a
container and installs the BigQuery library. Meanwhile, read step 8.

Or from Cloud Shell:

```bash
python -c "
import os
from google.cloud import aiplatform
aiplatform.init(project=os.environ['PROJECT_ID'], location=os.environ['REGION'])
for j in aiplatform.PipelineJob.list(order_by='create_time desc'):
    if j.display_name == os.environ['ME'] + '-eta-pipeline':
        print(j.create_time, j.state.name)
"
```

✅ **Check:** all four boxes are green and the run says *Succeeded* (`PIPELINE_STATE_SUCCEEDED`).
Click **3 evaluate and gate** → **Output** / metrics: `test_mae_min`, `mae_threshold_min` = 60 and
`promoted` = 1.

### 6. Prove the promotion happened

```bash
bq query --use_legacy_sql=false --location=$REGION \
  "SELECT model, ROUND(test_mae_min, 2) AS mae, pipeline_run, promoted_at
   FROM bhooklagi_$ME.model_promotions ORDER BY promoted_at"
bq show --format=prettyjson -m bhooklagi_$ME.eta_candidate | grep -A3 '"labels"'
```

✅ **Check:** one row in `model_promotions`, and the model carries the label `"stage": "approved"`.
Compare this MAE (BigQuery ML linear regression) with your scikit-learn MAE from ML 4.1. Which wins?

### 7. Run it again: a threshold nothing can beat

```bash
cd ~/day4
python pipeline.py 1
```

✅ **Check:** this run finishes in a couple of minutes. **1 prepare** and **2 train** show a *cached*
icon (same inputs as before, so the platform reused the results instead of paying again). **3
evaluate and gate** runs and logs `promoted` = 0. **4 promote** is skipped (greyed out / "not
triggered"). Re-run the step 6 query: still **one** row. The gate worked: a bad model never reached
"approved".

> 💡 Caching is great for cost, but it trusts that same inputs = same outputs. If the *data* changed
> but the parameters didn't, turn it off for that run (`enable_caching=False`).

### 8. Read: when should it retrain, and who presses the button?

**A retraining policy** is a written rule, not a feeling. For BhookLagi's ETA model:

| Trigger | Example rule | Why |
|---|---|---|
| Schedule | every Monday 03:00 | new week of orders, cheap, predictable |
| New data | 7 new days of orders landed | more recent patterns |
| Performance drop | live MAE > 1.3 × last week's | the world changed (ML 5.3's match-night drift) |
| Code change | a new feature merged | the recipe itself changed |

The gate stays in *every* case: retraining is automatic, **promotion is earned**.

**CI/CD/CT with Cloud Build**, the three loops:

- **CI (continuous integration):** on every push, Cloud Build runs unit tests and `python pipeline.py
  compile`. A broken pipeline never reaches the cloud.
- **CD (continuous delivery):** Cloud Build stores the compiled `eta_pipeline.yaml` (in Cloud Storage or
  Artifact Registry as a pipeline template) and deploys the serving side (e.g. a Cloud Run revision).
- **CT (continuous training):** a schedule or a trigger starts the pipeline; the gate decides.

See `solution/cloudbuild.yaml` for an example trigger file (we don't run it today).

✅ **Check:** say out loud which of the four triggers you'd pick for match nights, and why.

## 🧠 Why this matters

A pipeline turns "that one person's notebook" into a repeatable, audited process. Every run records its inputs,
parameters, outputs and metrics (that's ML metadata and lineage), so you can answer *"which data made
the model that's live?"* six months later. Components in containers make steps reusable and
independently cached. A gate with a threshold is the smallest possible version of "don't ship a
worse model", and it's the heart of continuous training.

## 🔥 Boss level

Put it on a schedule, once. Use `PipelineJob.create_schedule(...)` with a cron of `"0 3 * * 1"`
(Mondays, 03:00) and `max_run_count=1`, so it can never run more than once. Find it under **Pipelines
→ Schedules**, then delete it in the Console. Stretch: switch `model_type` to
`BOOSTED_TREE_REGRESSOR` via `parameter_values` and see if it passes a threshold of your MAE from
step 6.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `ModuleNotFoundError: No module named 'kfp'` | The venv isn't active | `source ~/eta-venv/bin/activate`, then step 1 |
| `PERMISSION_DENIED ... iam.serviceAccounts.actAs ... pipelines-runner` | You can't run pipelines as the shared runner account | Mentor grants you `roles/iam.serviceAccountUser` (see `TESTING.md`) |
| Step fails: `Access Denied: Dataset ...:bhooklagi_$ME` | The runner service account can't write to your dataset | Mentor checks the runner's BigQuery roles in `TESTING.md` |
| Step 1 fails: `FileNotFoundError: ... features.sql` (when submitting) | You skipped ML 4.1 step 2 | Do it, then re-run step 4 |
| `The replica workerpool0-0 exited with a non-zero status` | Code inside a component crashed | Click the red box → **Logs**: the real Python error is there |
| Run stuck *Pending* for a long time | Many classmates' steps are waiting for quota | Wait; it runs when a slot frees up. Don't resubmit (that doubles the queue) |
| `Unrecognized name: area_idx` in step 2 | Your `eta_training_set` was built by an older recipe | Re-run ML 4.1 step 2 |

## 🧹 Clean up

Pipeline artifacts here are only a few KB, but tidy up anyway:

```bash
gcloud storage rm -r gs://upes-de-$ME-clean/pipeline-root
bq rm -f -m bhooklagi_$ME.eta_candidate
bq rm -f -t bhooklagi_$ME.model_promotions
```

Did the Boss level? Make sure **Pipelines → Schedules** shows nothing of yours.

✅ **Check:** `gcloud storage ls gs://upes-de-$ME-clean/` no longer lists `pipeline-root/`.

## 📌 You can now say

"I built and ran a KFP v2 pipeline on Agent Platform Pipelines that rebuilds features, trains a BigQuery
ML model and only promotes it when it beats an MAE threshold, and I can explain CI/CD/CT with Cloud
Build."
Maps to: *PMLE §5.1 Developing end-to-end ML pipelines*, *§5.2 Automating model retraining* and
*§5.3 Tracking and auditing metadata*.

## Docs

Written without live doc access; uncertain items are marked ⚠️ VERIFY-ON-GCP and listed in
`../TESTING.md`.

- Build a pipeline: https://cloud.google.com/vertex-ai/docs/pipelines/build-pipeline
- Run a pipeline (`PipelineJob`): https://cloud.google.com/vertex-ai/docs/pipelines/run-pipeline
- Configure caching: https://cloud.google.com/vertex-ai/docs/pipelines/configure-caching
- Machine types for pipeline steps: https://cloud.google.com/vertex-ai/docs/pipelines/machine-types
- Schedule pipeline runs: https://cloud.google.com/vertex-ai/docs/pipelines/schedule-pipeline-run
- KFP v2 control flow (`dsl.If`): https://www.kubeflow.org/docs/components/pipelines/user-guides/core-functions/control-flow/
- MLOps: continuous delivery and automation pipelines: https://cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning
