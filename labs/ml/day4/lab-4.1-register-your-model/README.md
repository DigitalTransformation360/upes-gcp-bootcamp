# ML 4.1 — Register your model

> ⏱ **35 min** · 👤 Solo · 💸 about ₹1 · 📶 Easy · ML Day 4 · Session 1

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

## The story

Kabir, in the group chat: *"The model from yesterday is great. Where is it?"* You: *"…on my Colab."*
Riya is not impressed. A model that lives in one notebook is a science project, not a product. Today
it gets a proper home with a version number, so the whole team can find it, compare it and ship it.

**By the end you will have** your delivery-time model saved in Cloud Storage and registered in the
Model Registry as `$ME-eta-sklearn`, with two versions and a `champion` alias on the better one.

> 🏷️ **Name check.** Vertex AI is now called **Gemini Enterprise Agent Platform**. The Python SDK
> (`google-cloud-aiplatform`) and the CLI (`gcloud ai …`) still use the old names. Nothing is wrong
> with the guide when you see "aiplatform".

## You will build

```mermaid
flowchart LR
  A[(bhooklagi_$ME.orders)] --> B[features.sql<br/>the recipe]
  B --> C[(eta_training_set)]
  C --> D[train_eta.py v1 / v2]
  D --> E[gs://upes-de-$ME-clean<br/>models/eta/v1 + v2]
  E --> F[Model Registry<br/>$ME-eta-sklearn]
  F --> G[version 1: default]
  F --> H[version 2: champion?]
```

## Before you start

- [ ] Cloud Shell is open and `echo $ME $PROJECT_ID $REGION` prints three values
- [ ] Your bucket exists: `gcloud storage ls gs://upes-de-$ME-clean` does not error
- [ ] You did ML 3.1 (a scikit-learn delivery-time pipeline). **Didn't finish it? Fine.** Steps 2–3
      are the catch-up and rebuild it for everyone.

## Steps

### 1. Make a Python toolbox that matches the server

The Model Registry serves your model in a **prebuilt scikit-learn container**. That container has a
fixed scikit-learn version. A model saved with a different version may refuse to load. So we pin.

```bash
mkdir -p ~/day4 && cd ~/day4
python3 -m venv ~/eta-venv
source ~/eta-venv/bin/activate
pip install -q "scikit-learn==1.5.2" "numpy==1.26.4" "pandas==2.2.3" \
  "google-cloud-bigquery[pandas]" db-dtypes google-cloud-aiplatform
python -c "import sklearn, numpy; print('sklearn', sklearn.__version__, 'numpy', numpy.__version__)"
```

✅ **Check:** the last line prints `sklearn 1.5.2 numpy 1.26.4`.

> ⚠️ VERIFY-ON-GCP: the pins must match the prebuilt container in step 5 (`sklearn-cpu.1-5`).
> Your trainer tests this before class. Every later Day 4 lab starts with `source ~/eta-venv/bin/activate`.

### 2. 🩹 Catch-up: load the orders and write the feature recipe

Everyone runs this, even if you finished ML 3.1. It gives the whole class **one** feature recipe
(`features.sql`) that training, batch prediction (ML 4.3) and the pipeline (ML 4.4) all reuse.

> 📛 **Why `eta_training_set` and not `eta_features`?** Because a scikit-learn model needs numbers:
> here `area` becomes `area_idx`, everything is FLOAT64, and there is a `split` column. Day 5's
> `eta_features` **view** keeps the human-readable columns that BigQuery ML prefers. Two shapes,
> two names, no collision — and nothing you build today overwrites a Day 2 or Day 5 object.

```bash
cd ~/day4
bq --location=$REGION mk -f --dataset $PROJECT_ID:bhooklagi_$ME
bq show bhooklagi_$ME.orders >/dev/null 2>&1 || \
  bq --location=$REGION load --source_format=CSV --autodetect \
  bhooklagi_$ME.orders "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv"

cat > features.sql <<EOF
CREATE OR REPLACE TABLE bhooklagi_$ME.eta_training_set AS
SELECT
  CAST(o.order_id AS STRING)                          AS order_id,
  CAST(EXTRACT(HOUR FROM o.order_ts) AS FLOAT64)      AS hour,
  CAST(EXTRACT(DAYOFWEEK FROM o.order_ts) AS FLOAT64) AS day_of_week,
  IF(m.match_date IS NULL, 0.0, 1.0)                  AS is_match_day,
  CAST(o.item_count AS FLOAT64)                       AS item_count,
  CAST(o.amount AS FLOAT64)                           AS amount,
  CAST(r.avg_prep_min AS FLOAT64)                     AS avg_prep_min,
  CAST(IFNULL((SELECT off FROM UNNEST(['Ballupur','Bidholi','Clement Town','Clock Tower',
    'Dalanwala','ISBT','Jakhan','Patel Nagar','Prem Nagar','Race Course','Rajpur Road',
    'Sahastradhara Road']) AS a WITH OFFSET off WHERE a = o.area), -1) AS FLOAT64) AS area_idx,
  CAST(o.delivered_min AS FLOAT64)                    AS delivered_min,
  CASE WHEN DATE(o.order_ts) < '2026-05-25' THEN 'train'
       WHEN DATE(o.order_ts) < '2026-05-31' THEN 'test'
       ELSE 'tonight' END                             AS split
FROM bhooklagi_$ME.orders AS o
LEFT JOIN shared.restaurants AS r USING (restaurant_id)
LEFT JOIN (SELECT DISTINCT SAFE_CAST(match_date AS DATE) AS match_date FROM shared.matches) AS m
  ON DATE(o.order_ts) = m.match_date
EOF

bq query --use_legacy_sql=false --location=$REGION --dry_run "$(cat features.sql)"
bq query --use_legacy_sql=false --location=$REGION "$(cat features.sql)"
bq query --use_legacy_sql=false --location=$REGION \
  "SELECT split, COUNT(*) AS n FROM bhooklagi_$ME.eta_training_set GROUP BY split ORDER BY split"
```

✅ **Check:** the dry run says it will process only a few MB. The last query shows three rows:
`test`, `tonight` (**5,200** — final night) and `train`. All three add up to **78,764**.

### 3. 🩹 Catch-up cell: train version 1

Your ML 3.1 pipeline probably used named pandas columns. The prebuilt serving container does not send
a DataFrame; it sends a plain list of numbers. So today's model eats exactly **7 numbers, in a fixed
order**. Same idea as ML 3.1, a serving-friendly shape.

```bash
cd ~/day4
cat > train_eta.py <<'EOF'
import json, os, sys
import joblib
from google.cloud import bigquery
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error
from sklearn.pipeline import Pipeline

ME, PROJECT = os.environ["ME"], os.environ["PROJECT_ID"]
VERSION = sys.argv[1] if len(sys.argv) > 1 else "v1"
FEATURES = ["hour", "day_of_week", "is_match_day", "item_count",
            "amount", "avg_prep_min", "area_idx"]          # the order matters!
SETTINGS = {"v1": dict(max_iter=100, learning_rate=0.1),
            "v2": dict(max_iter=300, learning_rate=0.05, max_leaf_nodes=63)}

bq = bigquery.Client(project=PROJECT, location="asia-south1")
df = bq.query(f"SELECT * FROM bhooklagi_{ME}.eta_training_set").to_dataframe()
train, test = df[df.split == "train"], df[df.split == "test"]

model = Pipeline([("gbr", HistGradientBoostingRegressor(
    categorical_features=[6], random_state=42, **SETTINGS[VERSION]))])
model.fit(train[FEATURES].to_numpy(dtype=float), train.delivered_min)
mae = mean_absolute_error(test.delivered_min, model.predict(test[FEATURES].to_numpy(dtype=float)))

os.makedirs(VERSION, exist_ok=True)
joblib.dump(model, f"{VERSION}/model.joblib")      # the container looks for exactly this name
json.dump({"version": VERSION, "test_mae_min": round(mae, 2), **SETTINGS[VERSION]},
          open(f"{VERSION}/metrics.json", "w"))
print(f"{VERSION}: trained on {len(train):,} orders, test MAE = {mae:.2f} min")
EOF
python train_eta.py v1
```

✅ **Check:** it prints `v1: trained on … orders, test MAE = … min` and `ls v1` shows
`metrics.json  model.joblib`. Write your MAE down.

### 4. Give the model a home in Cloud Storage

```bash
gcloud storage cp ~/day4/v1/model.joblib gs://upes-de-$ME-clean/models/eta/v1/model.joblib
gcloud storage ls gs://upes-de-$ME-clean/models/eta/v1/
```

✅ **Check:** the listing shows `gs://upes-de-$ME-clean/models/eta/v1/model.joblib`.

### 5. Register it in the Model Registry

```bash
cd ~/day4
gcloud ai models upload \
  --region=$REGION \
  --display-name=$ME-eta-sklearn \
  --container-image-uri=asia-docker.pkg.dev/vertex-ai/prediction/sklearn-cpu.1-5:latest \
  --artifact-uri=gs://upes-de-$ME-clean/models/eta/v1/ \
  --version-aliases=baseline \
  --version-description="$(cat v1/metrics.json)"

gcloud ai models list --region=$REGION --filter="display_name=$ME-eta-sklearn" \
  --format="value(name.basename())" | head -1 > model_id
export MODEL_ID=$(cat model_id) && echo "MODEL_ID=$MODEL_ID"
```

✅ **Check:** `MODEL_ID=` prints a long number. In the Console: left menu → **Agent Platform** →
**Model Registry** → `$ME-eta-sklearn` shows version **1** with aliases `default` and `baseline`.

> ⚠️ VERIFY-ON-GCP: container URI/tag, `--version-aliases`, `--version-description`, and whether the
> list output needs `name.basename()`.

Uploading is free. Nothing is running yet: a registered model is a *record plus files*, not a server.

### 6. Train version 2 and store it

Version 2 uses more, smaller learning steps and bigger trees. Same 7 inputs, same order.

```bash
cd ~/day4
python train_eta.py v2
gcloud storage cp v2/model.joblib gs://upes-de-$ME-clean/models/eta/v2/model.joblib
cat v1/metrics.json; echo; cat v2/metrics.json
```

✅ **Check:** you see two MAE values. Usually v2 is a little lower. If it isn't, that is a real
result, not a failure. Keep going.

### 7. Upload v2 as a new *version* (not a new model)

```bash
gcloud ai models upload \
  --region=$REGION \
  --parent-model=projects/$PROJECT_ID/locations/$REGION/models/$MODEL_ID \
  --display-name=$ME-eta-sklearn \
  --container-image-uri=asia-docker.pkg.dev/vertex-ai/prediction/sklearn-cpu.1-5:latest \
  --artifact-uri=gs://upes-de-$ME-clean/models/eta/v2/ \
  --version-aliases=challenger \
  --version-description="$(cat v2/metrics.json)"

gcloud ai models list-version $MODEL_ID --region=$REGION
```

✅ **Check:** two versions, **1** (`default`, `baseline`) and **2** (`challenger`). Still **one**
model in `gcloud ai models list`. Forgot `--parent-model`? You now have two separate models. See
*When it breaks*.

### 8. Crown the champion

An alias is a movable sticky note. Apps ask for `@champion`, and you move the note, not the app.

```bash
cd ~/day4
cat > aliases.py <<'EOF'
import json, os
from google.cloud import aiplatform
from google.cloud.aiplatform.models import ModelRegistry

aiplatform.init(project=os.environ["PROJECT_ID"], location=os.environ["REGION"])
reg = ModelRegistry(model=open("model_id").read().strip())
mae = {v: json.load(open(f"{v}/metrics.json"))["test_mae_min"] for v in ("v1", "v2")}
winner = "2" if mae["v2"] < mae["v1"] else "1"
reg.add_version_aliases(new_aliases=["champion"], version=winner)
for v in reg.list_versions():
    print(f"version {v.version_id}: aliases={list(v.version_aliases)}")
print("test MAE:", mae, "-> champion is version", winner)
EOF
python aliases.py
```

✅ **Check:** the output shows `champion` on the version with the lower MAE. Refresh the Registry
page and the same aliases appear there.

> ⚠️ VERIFY-ON-GCP: `ModelRegistry.add_version_aliases` / `list_versions` signatures.

## 🧠 Why this matters

A registry answers the questions every ML team gets at 2 a.m.: *which* model is live, *what* data
and settings made it, and *how* to go back. Versions keep history under one name. Aliases decouple
"what the app asks for" from "which file it gets". Training at scale (custom training jobs on bigger
CPUs, GPUs or TPUs, hyperparameter tuning) only changes *where* `train_eta.py` runs. The output still
lands here. Pinning library versions is how you stop "works on my laptop" from reaching production.

## 🔥 Boss level

Register a **BigQuery ML** model in the same registry without writing any Python: re-create your ML
2.1 model with `OPTIONS(model_registry='VERTEX_AI', vertex_ai_model_id='$ME-eta-bqml', ...)`, then find
it in the Registry next to your scikit-learn model. Hint: BigQuery ML's `CREATE MODEL` docs, section
"Register models to the Model Registry".

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `ERROR: Failed building wheel for numpy` during `pip install` | Cloud Shell's Python is newer than numpy 1.26 supports | Tell a mentor; they use the Python 3.12 fallback in `TESTING.md` |
| `Not found: Table ...:bhooklagi_$ME.orders` in step 2 | The load was skipped or failed | Run the `bq ... load` line on its own and read its error |
| `Unrecognized name: order_ts` or `No matching signature for function DATE` | Autodetect named or typed a column differently | `bq show --schema bhooklagi_$ME.orders` and match the names |
| `PERMISSION_DENIED: aiplatform.models.upload` | You are missing the Agent Platform user role | Mentor adds `roles/aiplatform.user` for you |
| `model.joblib ... not found` / `artifact_uri` error | The path points at the file, or at a folder with another name | `--artifact-uri` must be the **folder**, ending in `/`, with `model.joblib` inside |
| Two models called `$ME-eta-sklearn` | Step 7 ran without `--parent-model` | `gcloud ai models delete` the extra one (its ID is the newer one), then redo step 7 |
| `ModuleNotFoundError: numpy._core` later, when the model is served | The model was saved with numpy 2 | Re-run steps 1, 3 and 4 inside `~/eta-venv` |

## 🧹 Clean up

Keep the model, both versions and the bucket files: ML 4.2–4.5 use them. They cost almost nothing
because nothing is deployed. Only tidy local clutter:

```bash
rm -rf ~/day4/__pycache__
```

## 📌 You can now say

"I versioned a scikit-learn model in the Agent Platform Model Registry with pinned dependencies,
metrics in the version description, and aliases for champion/challenger."
Maps to: *PMLE §3.2 Training models (Model Registry)* and *§4.1 Serving models: organizing models
in Model Registry*.

## Docs

Written without live doc access; every uncertain flag is marked ⚠️ VERIFY-ON-GCP and listed in
`../TESTING.md`.

- Import models to the Model Registry: https://cloud.google.com/vertex-ai/docs/model-registry/import-model
- Model versioning and aliases: https://cloud.google.com/vertex-ai/docs/model-registry/versioning
- Prebuilt containers for prediction: https://cloud.google.com/vertex-ai/docs/predictions/pre-built-containers
- Export model artifacts for prediction (scikit-learn): https://cloud.google.com/vertex-ai/docs/training/exporting-model-artifacts
- `gcloud ai models upload`: https://cloud.google.com/sdk/gcloud/reference/ai/models/upload
- BigQuery ML and the Model Registry: https://cloud.google.com/bigquery/docs/managing-models-vertex
