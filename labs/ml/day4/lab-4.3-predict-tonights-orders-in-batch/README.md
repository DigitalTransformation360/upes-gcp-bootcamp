# ML 4.3 — Predict tonight's orders in batch

> ⏱ **35 min** · 👤 Solo (the cloud job may be one per team) · 💸 ₹0 solo, roughly ₹5–10 per cloud job · 📶 Easy–medium · ML Day 4 · Session 3

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

## The story

It's 31 May, the DPL final. Tanya doesn't need one prediction in 50 ms. She needs an ETA for **all
5,200 orders** of the night in one table, so ops can see which areas will run late and plan riders.
That's a **batch** job: no server waiting around, just "here's a table, give me a table back".

**By the end you will have** predictions for every final-night order in BigQuery, made two ways (a
managed batch prediction job and a free local run), proof that both agree, and proof of what happens
when training and serving prepare features differently.

> 🏷️ Vertex AI is now **Gemini Enterprise Agent Platform**. The SDK (`google-cloud-aiplatform`) and
> `gcloud ai` keep the old names.

## You will build

```mermaid
flowchart LR
  A[(eta_training_set<br/>split = tonight)] --> B[(eta_batch_input<br/>5,200 rows)]
  B --> C[Batch prediction job<br/>$ME-eta-sklearn @champion<br/>1 × n1-standard-2]
  C --> D[(predictions_… table)]
  B --> E[local_batch.py<br/>same model.joblib]
  E --> F[(eta_tonight_local)]
  D -. compare: should match .-> F
```

## Before you start

- [ ] `echo $ME $PROJECT_ID $REGION` prints three values
- [ ] `source ~/eta-venv/bin/activate && cd ~/day4` works
- [ ] 🩹 **Catch-up:** run this. Any `MISSING`? Do ML 4.1 steps 1–5 and 8 first.

```bash
cd ~/day4
bq show bhooklagi_$ME.eta_training_set >/dev/null 2>&1 && echo "features READY" || echo "features MISSING"
test -f v1/model.joblib && test -f v2/model.joblib && echo "models READY" || echo "models MISSING"
test -s model_id && echo "registry READY: $(cat model_id)" || echo "registry MISSING"
```

- [ ] Your trainer has said which mode the **cloud job** runs in today:
      🅰 everyone submits, 🅱 **team captains only (default)**, or 🅲 the trainer submits one for the
      class. Everyone does every other step.

## Steps

### 1. Build tonight's input table, from the same recipe

We do **not** write new feature code for serving. We reuse the rows `features.sql` already made.

```bash
bq query --use_legacy_sql=false --location=$REGION \
"CREATE OR REPLACE TABLE bhooklagi_$ME.eta_batch_input AS
 SELECT order_id, hour, day_of_week, is_match_day, item_count, amount, avg_prep_min, area_idx
 FROM bhooklagi_$ME.eta_training_set
 WHERE split = 'tonight'"
bq query --use_legacy_sql=false --location=$REGION \
  "SELECT COUNT(*) AS orders_tonight FROM bhooklagi_$ME.eta_batch_input"
```

✅ **Check:** `orders_tonight` is **5,200**. Notice there is **no** `delivered_min` column. Tonight
hasn't happened yet, as far as the model knows.

### 2. Submit the batch prediction job (🅰 / 🅱 only)

The job starts a small machine, loads the `champion` version, feeds it rows as arrays in exactly the
`FEATURES` order, writes a new table and shuts the machine down.

```bash
cd ~/day4
cat > batch.py <<'EOF'
import os
from google.cloud import aiplatform

ME, PROJECT, REGION = os.environ["ME"], os.environ["PROJECT_ID"], os.environ["REGION"]
FEATURES = ["hour", "day_of_week", "is_match_day", "item_count",
            "amount", "avg_prep_min", "area_idx"]            # same order as training!
aiplatform.init(project=PROJECT, location=REGION)
model = aiplatform.Model(model_name=open("model_id").read().strip(), version="champion")
job = model.batch_predict(
    job_display_name=f"{ME}-eta-tonight",
    bigquery_source=f"bq://{PROJECT}.bhooklagi_{ME}.eta_batch_input",
    bigquery_destination_prefix=f"bq://{PROJECT}.bhooklagi_{ME}",
    instances_format="bigquery",
    predictions_format="bigquery",
    instance_type="array",
    key_field="order_id",
    included_fields=FEATURES,
    machine_type="n1-standard-2",
    starting_replica_count=1,
    max_replica_count=1,
    labels={"owner": ME, "lab": "ml-4-3"},
    sync=False,
)
job.wait_for_resource_creation()
print("Submitted:", job.resource_name)
EOF
python batch.py
```

✅ **Check:** it prints `Submitted: projects/…/batchPredictionJobs/…`. In the Console: **Agent
Platform** → **Batch predictions** shows `$ME-eta-tonight` as *Pending* or *Running*. It takes
**15–25 minutes**, mostly starting the machine. Carry on with steps 3–4 meanwhile.

> ⚠️ VERIFY-ON-GCP: `version="champion"`, `instance_type` + `key_field` + `included_fields` together,
> and that `n1-standard-2` is accepted for batch prediction in `asia-south1`.

### 3. The free way: batch on your own machine

Same model file, same input table, a `for` loop's worth of work. For 5,200 rows this takes seconds.

```bash
cd ~/day4
cat > local_batch.py <<'EOF'
import json, os
import joblib
from google.cloud import bigquery

ME, PROJECT = os.environ["ME"], os.environ["PROJECT_ID"]
FEATURES = ["hour", "day_of_week", "is_match_day", "item_count",
            "amount", "avg_prep_min", "area_idx"]
mae = {v: json.load(open(f"{v}/metrics.json"))["test_mae_min"] for v in ("v1", "v2")}
champ = "v2" if mae["v2"] < mae["v1"] else "v1"              # same rule as ML 4.1's aliases.py

bq = bigquery.Client(project=PROJECT, location="asia-south1")
df = bq.query(f"SELECT * FROM bhooklagi_{ME}.eta_batch_input").to_dataframe()
model = joblib.load(f"{champ}/model.joblib")
df["eta_min"] = model.predict(df[FEATURES].to_numpy(dtype=float))
df["model_version"] = champ
job = bq.load_table_from_dataframe(
    df[["order_id", "eta_min", "model_version"]],
    f"{PROJECT}.bhooklagi_{ME}.eta_tonight_local",
    job_config=bigquery.LoadJobConfig(write_disposition="WRITE_TRUNCATE"))
job.result()
print(f"Wrote {len(df):,} predictions with {champ} to bhooklagi_{ME}.eta_tonight_local")
EOF
python local_batch.py
```

✅ **Check:** `Wrote 5,200 predictions with v… to bhooklagi_$ME.eta_tonight_local`.

### 4. Break it on purpose: training-serving skew

Imagine the app team rebuilds the features in Python instead of reusing `features.sql`. Two tiny,
very realistic mistakes:

- **Day of week:** pandas says Monday = 0 … Sunday = 6. BigQuery says Sunday = 1 … Saturday = 7.
- **Area order:** they number areas in the order of the app's dropdown, not alphabetically.

```bash
cd ~/day4
cat > skew.py <<'EOF'
import os
import joblib
from google.cloud import bigquery
from sklearn.metrics import mean_absolute_error

ME, PROJECT = os.environ["ME"], os.environ["PROJECT_ID"]
FEATURES = ["hour", "day_of_week", "is_match_day", "item_count",
            "amount", "avg_prep_min", "area_idx"]
bq = bigquery.Client(project=PROJECT, location="asia-south1")
test = bq.query(f"SELECT * FROM bhooklagi_{ME}.eta_training_set WHERE split = 'test'").to_dataframe()
model = joblib.load("v1/model.joblib")

def mae(frame):
    return mean_absolute_error(frame.delivered_min, model.predict(frame[FEATURES].to_numpy(dtype=float)))

print(f"same recipe as training      : {mae(test):.2f} min")
dow = test.copy(); dow["day_of_week"] = (dow["day_of_week"] + 5) % 7        # pandas convention
print(f"pandas day-of-week numbering : {mae(dow):.2f} min")
area = test.copy(); area["area_idx"] = (area["area_idx"] + 5) % 12          # dropdown order
print(f"areas numbered differently   : {mae(area):.2f} min")
EOF
python skew.py
```

✅ **Check:** three MAE lines. The first equals your v1 test MAE from ML 4.1. At least one of the
other two is clearly worse. **No error was raised.** The model happily answered with the wrong inputs.
That silence is why skew is dangerous.

### 5. Collect the cloud job's output (🅰 / 🅱, once it says *Succeeded*)

```bash
cd ~/day4
python -c "
import os
from google.cloud import aiplatform
aiplatform.init(project=os.environ['PROJECT_ID'], location=os.environ['REGION'])
for j in aiplatform.BatchPredictionJob.list():
    if j.display_name == os.environ['ME'] + '-eta-tonight':
        print(j.display_name, j.state.name)
"
OUT=$(bq ls --max_results=1000 bhooklagi_$ME | awk '/predictions_/{print $1}' | sort | tail -1)
echo "Output table: $OUT"
bq show --schema --format=prettyjson bhooklagi_$ME.$OUT
```

✅ **Check:** the state is `JOB_STATE_SUCCEEDED`, `OUT` is a name like `predictions_2026_09_…`, and
the schema has a `key` column (your `order_id`) and a `prediction` column.

> ⚠️ VERIFY-ON-GCP: the output column names (`key`, `prediction`) and the prediction column's type.

### 6. Do both ways agree?

```bash
bq query --use_legacy_sql=false --location=$REGION \
"SELECT COUNT(*) AS matched,
        ROUND(MAX(ABS(CAST(p.prediction AS FLOAT64) - l.eta_min)), 6) AS biggest_difference_min
 FROM bhooklagi_$ME.$OUT AS p
 JOIN bhooklagi_$ME.eta_tonight_local AS l
   ON CAST(p.key AS STRING) = l.order_id"
```

✅ **Check:** `matched` = **5,200** and `biggest_difference_min` is `0` (or something like `1e-6`).
Same model + same features = same answers, whether a laptop or a cloud job did the work.

### 7. How good was the model on final night?

Now we "fast-forward" to after the match and compare with what really happened.

```bash
bq query --use_legacy_sql=false --location=$REGION \
"SELECT ROUND(AVG(ABS(l.eta_min - f.delivered_min)), 2) AS final_night_mae_min,
        ROUND(AVG(f.delivered_min), 1) AS actual_avg_min,
        ROUND(AVG(l.eta_min), 1) AS predicted_avg_min
 FROM bhooklagi_$ME.eta_tonight_local AS l
 JOIN bhooklagi_$ME.eta_training_set AS f USING (order_id)"
```

✅ **Check:** compare `final_night_mae_min` with your test MAE from ML 4.1. Final night has ~4.5× the
normal peak (1,212 vs 254 orders/hour) and 29.2% late deliveries vs 19.2% overall. If the model
under-predicts, you've found tomorrow's (ML 5.3) problem a day early. Keep the number.

## 🧠 Why this matters

**Batch vs online** is an exam favourite. Batch: high throughput, no latency promise, you pay for a
machine only while the job runs; perfect for "score tonight's orders" or "email every customer".
Online: low latency per request, but something must be up and waiting (Cloud Run bills per request;
an Agent Platform endpoint bills every node-hour, even at 3 a.m.). The deeper lesson is **consistent
features**: one recipe (`features.sql`, BigQuery ML's `TRANSFORM`, or a feature store) used for
training *and* serving, so skew can't sneak in silently.

| | Batch job | Cloud Run (ML 4.2) | Agent Platform endpoint |
|---|---|---|---|
| Latency | minutes | ms (+ cold start) | ms |
| Idle cost | ₹0 | ₹0 | a machine per hour |
| Best for | whole tables, schedules | small models, spiky traffic | GPUs, traffic split, monitoring |

## 🔥 Boss level

Make the batch job **write to Cloud Storage as JSONL** instead of BigQuery. Export `eta_batch_input`
to `gs://upes-de-$ME-clean/batch/in/` as newline-delimited JSON, then change `batch.py` to use
`gcs_source`, `instances_format="jsonl"` and `gcs_destination_prefix`. Only if your trainer's mode
allows a second job. Otherwise explain on paper what would change.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `Quota exceeded for ... custom_model_serving_cpus` (or the job sits *Pending* forever) | Too many jobs at once in `asia-south1` | This is why mode 🅱 exists. Cancel yours in the Console; your captain's job counts for the team |
| Job fails: `Failed to load model ... sklearn` / `numpy._core` | Model saved with different library versions than the container | Retrain in `~/eta-venv` (ML 4.1 steps 1, 3, 4), re-upload a new version |
| `includedFields ... cannot be set together with ...` | Field-selection options conflict | Remove `included_fields=FEATURES` (the table has only those columns plus the key) and resubmit |
| `Access Denied: ... bhooklagi_$ME` in the job's error | The platform's service agent can't write to your dataset | Mentor checks the service-agent roles in `TESTING.md` |
| Step 6 returns `matched = 0` | `key` came back as another type, or the job used another version than your local run | Check the schema from step 5; confirm `champion` is on the same version `local_batch.py` printed |
| `Not found: Table ... eta_tonight_local` | Step 3 didn't finish | Re-run `python local_batch.py` |

## 🧹 Clean up

```bash
bq rm -f -t bhooklagi_$ME.eta_batch_input
bq ls --max_results=1000 bhooklagi_$ME | awk '/predictions_/{print $1}' | \
  xargs -r -I{} bq rm -f -t bhooklagi_$ME.{}
```

Keep `eta_tonight_local` and `eta_training_set`: ML 4.4 and ML 5.3 use them. A batch job leaves nothing
running once it finishes. That's the point.

✅ **Check:** `bq ls bhooklagi_$ME` no longer lists `eta_batch_input` or any `predictions_` table.

## 📌 You can now say

"I scored a full night of orders with a managed batch prediction job from BigQuery to BigQuery, proved
it matched local inference, and demonstrated training-serving skew."
Maps to: *PMLE §4.1 Serving models (batch inference, pre- and post-processing)* and *§3.1/§4.1
consistent feature engineering between training and serving*.

## Docs

Written without live doc access; uncertain items are marked ⚠️ VERIFY-ON-GCP and listed in
`../TESTING.md`.

- Batch predictions for custom-trained models: https://cloud.google.com/vertex-ai/docs/predictions/get-batch-predictions
- BigQuery input/output and `instanceConfig`: https://cloud.google.com/vertex-ai/docs/reference/rest/v1/projects.locations.batchPredictionJobs
- `Model.batch_predict` (Python SDK): https://cloud.google.com/python/docs/reference/aiplatform/latest/google.cloud.aiplatform.Model#google_cloud_aiplatform_Model_batch_predict
- Training-serving skew: https://cloud.google.com/architecture/ml-on-gcp-best-practices
