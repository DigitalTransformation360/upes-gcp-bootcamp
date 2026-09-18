# ML 3.2 — Three experiments, one winner

> ⏱ **40 min** · 👤 Solo · 💸 about ₹0 (free Colab + a few KB of run metadata) · 📶 Medium-easy · ML Day 3 · Session 2

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

## The story

After ML 3.1, Kabir posts in the group chat: *"Someone got a better MAE last night by changing a
setting. Which setting? Nobody knows."* 😬 Riya's rule from today: every run gets logged, and the
winner is picked on data the model never trained on. No screenshots of a lucky cell.

**By the end you will have** three logged runs in an experiment called `$ME-eta-depth` on Gemini
Enterprise Agent Platform, a side-by-side table of their train and validation MAE, one run you can
point at and say *"that one is overfitting"*, and one honest test-week number for the winner.

## You will build

```mermaid
flowchart LR
  A[(orders + restaurants)] --> B[pandas in free Colab]
  B --> C[fit 1-17 May]
  B --> D[validate 18-24 May]
  B --> E[test 25-31 May<br/>locked until the end]
  C --> R1[run: depth 3]
  C --> R2[run: depth 8]
  C --> R3[run: depth max]
  R1 & R2 & R3 -->|log_params + log_metrics| X[(Experiment<br/>$ME-eta-depth)]
  D --> X
  X --> W{lowest val_mae}
  W --> E
```

> 🏷️ **Name check.** Gemini Enterprise Agent Platform is the 2026 name for what used to be Vertex AI.
> The Python SDK still installs as `google-cloud-aiplatform` and imports as `aiplatform`, and most
> blog posts still say "Vertex AI Experiments". Old name in code, same product — not a mistake.

## Before you start

- [ ] ML 3.1 worked for you (sign-in cell, BigQuery query, pipeline)
- [ ] Open a **new** Colab notebook: **File → New notebook in Drive**, name it `ml32_experiments_$ME`
- [ ] Your trainer confirmed Agent Platform is enabled and you have the *Agent Platform User* role

## Steps

### 1. Sign in and install

```python
# ✏️ Edit these two lines, then run the cell.
PROJECT_ID = "upes-de-lab-2026"   # ✏️ the project ID your trainer gave you
ME = "r0000001"                   # ✏️ your roll number, lowercase
REGION = "asia-south1"

import os
os.environ["GOOGLE_CLOUD_PROJECT"] = PROJECT_ID
os.environ["GOOGLE_CLOUD_QUOTA_PROJECT"] = PROJECT_ID   # ⚠️ VERIFY-ON-GCP

from google.colab import auth
auth.authenticate_user()
print("Signed in. Project:", PROJECT_ID, "| you:", ME)
```

```python
%pip install -q "scikit-learn==1.6.1" db-dtypes --upgrade google-cloud-aiplatform
from google.cloud import aiplatform          # the SDK keeps its Vertex-era name
import sklearn
print("aiplatform", aiplatform.__version__, "| scikit-learn", sklearn.__version__)
```

✅ **Check:** the first cell prints your roll number; the second prints two version numbers, with
scikit-learn `1.6.1`.

### 2. Load the same data as ML 3.1

```python
from google.cloud import bigquery
bq = bigquery.Client(project=PROJECT_ID, location=REGION)
df = bq.query(f"""
SELECT o.area, o.item_count, o.amount, r.avg_prep_min,
       EXTRACT(HOUR FROM o.order_ts AT TIME ZONE 'Asia/Kolkata') AS order_hour,
       CAST(DATE(o.order_ts, 'Asia/Kolkata') AS STRING)           AS order_date,
       o.delivered_min
FROM `{PROJECT_ID}.bhooklagi_{ME}.orders` AS o
JOIN `{PROJECT_ID}.shared.restaurants`    AS r USING (restaurant_id)
""").to_dataframe()
df = df.astype({"item_count": "int64", "amount": "float64", "avg_prep_min": "float64",
                "order_hour": "int64", "delivered_min": "float64"})
print(df.shape)
```

✅ **Check:** the same shape you saw in ML 3.1.

### 3. Cut the data into three honest pieces

```python
fit  = df[df.order_date <= "2026-05-17"]                                  # learn
val  = df[(df.order_date > "2026-05-17") & (df.order_date <= "2026-05-24")]  # compare runs
test = df[df.order_date > "2026-05-24"]                                   # final exam, once
for name, part in [("fit", fit), ("val", val), ("test", test)]:
    print(f"{name:5}", len(part), "rows", part.order_date.min(), "->", part.order_date.max())
```

✅ **Check:** three lines — `fit` ends `2026-05-17`, `val` runs `05-18` to `05-24`, `test` runs
`05-25` to `05-31`.

> 🔒 **Validation picks the winner. Test only grades it.** If you peek at the test week while
> choosing, it stops being an exam and becomes practice.

### 4. Create your experiment

```python
EXPERIMENT = f"{ME}-eta-depth"
aiplatform.init(project=PROJECT_ID, location=REGION,
                experiment=EXPERIMENT, experiment_tensorboard=False)   # ⚠️ VERIFY-ON-GCP
print("Logging to experiment:", EXPERIMENT, "in", REGION)
```

✅ **Check:** it prints your experiment name and `asia-south1`. Always set `location` — without it,
the SDK picks its own default region and your runs land somewhere else.

### 5. Three runs, three tree depths

```python
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from sklearn.tree import DecisionTreeRegressor
from sklearn.metrics import mean_absolute_error

FEATURES = ["area", "item_count", "amount", "avg_prep_min", "order_hour"]
LABEL = "delivered_min"

def make_model(depth):
    prep = ColumnTransformer(
        [("area", OneHotEncoder(handle_unknown="ignore", sparse_output=False), ["area"])],
        remainder="passthrough")
    return Pipeline([("prep", prep),
                     ("tree", DecisionTreeRegressor(max_depth=depth, random_state=42))])

def start(run_name):
    try:
        aiplatform.start_run(run=run_name)
    except Exception:                      # already exists from an earlier "Run all"
        aiplatform.start_run(run=run_name, resume=True)   # ⚠️ VERIFY-ON-GCP

results = {}
for depth in [3, 8, None]:                 # None = grow until it memorises May
    run_name = f"{ME}-depth-{depth or 'max'}"
    start(run_name)
    model = make_model(depth).fit(fit[FEATURES], fit[LABEL])
    train_mae = mean_absolute_error(fit[LABEL], model.predict(fit[FEATURES]))
    val_mae   = mean_absolute_error(val[LABEL], model.predict(val[FEATURES]))
    aiplatform.log_params({"model": "DecisionTreeRegressor", "max_depth": str(depth),
                           "features": ",".join(FEATURES), "fit_days": "1-17 May"})
    aiplatform.log_metrics({"train_mae": train_mae, "val_mae": val_mae,
                            "gap": val_mae - train_mae})
    aiplatform.end_run()
    results[depth] = val_mae
    print(f"{run_name:22} train_mae={train_mae:6.2f}  val_mae={val_mae:6.2f}")
```

✅ **Check:** three lines print, one per run. Parameters are what you *chose* (`max_depth`); metrics
are what you *measured* (`train_mae`, `val_mae`).

### 6. Compare the runs — in pandas and in the console

```python
exp_df = aiplatform.get_experiment_df(EXPERIMENT)       # ⚠️ VERIFY-ON-GCP: column names
cols = [c for c in exp_df.columns if c in
        ("run_name", "param.max_depth", "metric.train_mae", "metric.val_mae", "metric.gap")]
exp_df[cols].sort_values("metric.val_mae").round(2)
```

Now the console: top search bar → type **Experiments** → open the result under Agent Platform
(it may still say Vertex AI). Check the **region** drop-down says `asia-south1`, click
`$ME-eta-depth`, tick all three runs, click **Compare**.

✅ **Check:** the table in the notebook and the console both show three runs with the same numbers.

### 7. Spot the overfitter

Look at the `gap` column (`val_mae − train_mae`) and answer in a notebook text cell:

- Which run has the **lowest train MAE**? It is usually `depth-max` — it memorised May.
- Which run has the **lowest val MAE**? That is the one that learned something that carries over.
- A tiny train MAE with a big gap = **overfitting**. Both numbers high = **underfitting**.

```python
best_depth = min(results, key=results.get)
print("Winner on validation: max_depth =", best_depth)
```

✅ **Check:** the winner printed is the run with the lowest `val_mae` in Step 6 — **not** the lowest
`train_mae`. If your deepest tree does not show a big gap, say so; the honest reading is the lesson.

### 8. The final exam — once

```python
final = make_model(best_depth).fit(df[df.order_date <= "2026-05-24"][FEATURES],
                                   df[df.order_date <= "2026-05-24"][LABEL])
test_mae = mean_absolute_error(test[LABEL], final.predict(test[FEATURES]))

start(f"{ME}-winner-final")
aiplatform.log_params({"model": "DecisionTreeRegressor", "max_depth": str(best_depth),
                       "fit_days": "1-24 May"})
aiplatform.log_metrics({"test_mae": test_mae})
aiplatform.end_run()
print(f"Winner (max_depth={best_depth}) on the test week: {test_mae:.2f} min")
```

✅ **Check:** a fourth run `$ME-winner-final` appears in the console with one metric, `test_mae`.
Put it next to your ML 3.1 pipeline MAE and your `eta_model` MAE — all three are graded on 25–31 May,
so they are finally comparable. Keep the three numbers: ML 3.3 needs them.

## 🧠 Why this matters

"It worked on my laptop once" is not a result. Experiment tracking records *what you chose*
(parameters), *what you measured* (metrics) and *which run* produced them, so anyone — including you
next week — can see why a model won. The train–validation gap is the cheapest overfitting detector
there is. And the test set is used **once**: every extra peek quietly turns it into training data.

## 🔥 Boss level

Add a fourth run to the same experiment using `GradientBoostingRegressor` from ML 3.1 with
`learning_rate=0.05, n_estimators=300`. Log `learning_rate` and `n_estimators` as params. Does it
beat the best tree on `val_mae`? Hint: swap the `"tree"` step in `make_model` for a `"gbr"` step.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `403 Permission 'aiplatform.metadataStores.get' denied` (or `...experiments.create`) | Your account lacks the Agent Platform User role | Tell a mentor your roll number and email |
| `ValueError: ... must match the regular expression [a-z0-9][a-z0-9-]{0,127}` | `ME` has capitals, spaces or `_` | Use your roll number in lowercase, letters and digits only |
| `ValueError` or `TypeError` inside `log_params` | A value was `None` or a list | Log strings or numbers only — that is why the code uses `str(depth)` |
| `ValueError: No run set. Make sure to call aiplatform.start_run(...)` | `start()` failed silently earlier, or `end_run()` already ran | Rerun the whole Step 5 cell |
| Runs print fine but the console shows nothing | Console region drop-down is on another region | Switch it to `asia-south1` |
| `404 ... Table ...bhooklagi_r....orders` | Typo in `ME` | Same fix as ML 3.1 |

## 🧹 Clean up

Keep the experiment — ML 3.3 compares against it, and your trainer deletes every experiment at the
end of the bootcamp. If you made a mess and want to start over:

```python
# Deletes YOUR experiment and its runs. Only run this if you really want a clean slate.
# aiplatform.Experiment(EXPERIMENT).delete()
```

Then in Colab: **File → Save**, **Runtime → Disconnect and delete runtime**.

## 📌 You can now say

"I tracked hyperparameter experiments on Gemini Enterprise Agent Platform, diagnosed overfitting
from the train–validation gap, and reported one untouched test-set result."
Maps to: *Professional Machine Learning Engineer — §2.3 Tracking and running ML experiments*.

## Docs

- Log data to an experiment run: https://cloud.google.com/vertex-ai/docs/experiments/log-data
- Create and manage experiment runs: https://cloud.google.com/vertex-ai/docs/experiments/create-manage-exp-run
- Compare runs: https://cloud.google.com/vertex-ai/docs/experiments/compare-analyze-runs
- `aiplatform.init` reference: https://cloud.google.com/python/docs/reference/aiplatform/latest/google.cloud.aiplatform#google_cloud_aiplatform_init
- scikit-learn decision trees: https://scikit-learn.org/1.6/modules/tree.html
