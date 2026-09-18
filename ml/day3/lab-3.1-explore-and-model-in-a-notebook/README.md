# ML 3.1 — Explore and model in a notebook

> ⏱ **45 min** · 👤 Solo · 💸 about ₹0 (free Colab + one small query) · 📶 Easy · ML Day 3 · Session 1

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

## The story

Yesterday you built `eta_model` in BigQuery ML without writing a line of Python. This morning Riya
(CTO) asks the obvious next question in the group chat: *"Can we do better than SQL?"* Kabir wants a
yes by lunch. You are going to find out honestly — same data, same test week, one number each.

**By the end you will have** a Colab notebook that pulls BhookLagi's orders out of BigQuery into
pandas, explores them, trains a scikit-learn pipeline that predicts `delivered_min`, and prints its
test-week MAE right next to your ML Day 2 `eta_model`'s MAE.

## You will build

```mermaid
flowchart LR
  A[(bhooklagi_$ME.orders)] -->|BigQuery client| C[pandas DataFrame<br/>in free Colab]
  B[(shared.restaurants)] -->|JOIN| C
  C --> D[Pipeline<br/>OneHotEncoder + GradientBoostingRegressor]
  D --> E[MAE on 25-31 May]
  F[(bhooklagi_$ME.eta_model<br/>from ML Day 2)] -->|ML.EVALUATE| G[MAE on 25-31 May]
  E --> H{Who wins?}
  G --> H
```

> 💡 **Why free Colab and not Colab Enterprise?** Colab Enterprise and Agent Platform Workbench run
> the notebook on a machine inside our Google Cloud project, and that machine is billed to the
> project. 65 of those add up fast. Free Colab (colab.research.google.com) runs on Google's side, and
> your own Google account signs in to our project to read the data. Your trainer demos Colab
> Enterprise and Workbench — they are exam topics — and the code below runs there unchanged, minus
> the sign-in cell.

## Before you start

- [ ] You can open https://colab.research.google.com with the **same Google account** that is on the
      class roster
- [ ] You know your roll number (`ME`, lowercase, e.g. `r0000001`) and the project ID from the trainer
- [ ] Your table `bhooklagi_$ME.orders` exists (BigQuery console → your project → `bhooklagi_$ME`)
- [ ] You finished ML 2.1, so `bhooklagi_$ME.eta_model` exists (no worries if not — Step 7 has a fallback)

## Steps

### 1. Open a notebook and sign in to the project

In Colab: **File → New notebook in Drive**. Rename it (click the title top-left) to
`ml31_explore_and_model_$ME`. Paste this into the first cell, **edit the two ✏️ lines**, and run it
with Shift+Enter. A pop-up asks you to pick a Google account and allow access — pick your roster
account.

```python
# ✏️ Edit these two lines, then run the cell. Nothing else in this notebook needs editing.
PROJECT_ID = "upes-de-lab-2026"   # ✏️ the project ID your trainer gave you
ME = "r0000001"                   # ✏️ your roll number, lowercase
REGION = "asia-south1"

import os
os.environ["GOOGLE_CLOUD_PROJECT"] = PROJECT_ID
os.environ["GOOGLE_CLOUD_QUOTA_PROJECT"] = PROJECT_ID   # bill API calls to the class project  ⚠️ VERIFY-ON-GCP

from google.colab import auth
auth.authenticate_user()          # signs this notebook in as YOU
print("Signed in. Project:", PROJECT_ID, "| you:", ME)
```

✅ **Check:** the cell prints `Signed in. Project: ... | you: r...` with your own roll number.

### 2. Install the two libraries we pin

```python
# scikit-learn is pinned because on ML Day 4 you serve this model in a container that expects 1.6.
%pip install -q "scikit-learn==1.6.1" db-dtypes   # ⚠️ VERIFY-ON-GCP: pin matches the ML Day 4 container
import sklearn
print("scikit-learn", sklearn.__version__)
```

✅ **Check:** it prints `scikit-learn 1.6.1`. If it prints another version, use **Runtime → Restart
session**, then run cells 1 and 2 again.

### 3. Ask BigQuery what the query will cost — before running it

```python
from google.cloud import bigquery
bq = bigquery.Client(project=PROJECT_ID, location=REGION)

SQL = f"""
SELECT o.order_id, o.area, o.item_count, o.amount, r.avg_prep_min,
       EXTRACT(HOUR FROM o.order_ts AT TIME ZONE 'Asia/Kolkata') AS order_hour,
       CAST(DATE(o.order_ts, 'Asia/Kolkata') AS STRING)           AS order_date,
       o.delivered_min
FROM `{PROJECT_ID}.bhooklagi_{ME}.orders` AS o
JOIN `{PROJECT_ID}.shared.restaurants`    AS r USING (restaurant_id)
"""
dry = bq.query(SQL, job_config=bigquery.QueryJobConfig(dry_run=True, use_query_cache=False))
print(f"This query would scan {dry.total_bytes_processed / 1e6:.1f} MB")
```

✅ **Check:** it prints a size of a few MB — tiny. If it says hundreds of MB, stop and call a mentor.

> 🕐 BigQuery stores timestamps in UTC. `AT TIME ZONE 'Asia/Kolkata'` gives you the Dehradun hour, so
> the 8 PM dinner rush shows up as 20 and not as 14.

### 4. Pull the orders into pandas and look before you model

```python
df = bq.query(SQL).to_dataframe()
df = df.astype({"item_count": "int64", "amount": "float64", "avg_prep_min": "float64",
                "order_hour": "int64", "delivered_min": "float64"})
print(df.shape)
df.describe()
```

```python
# Which areas are slow? Which hours? Which days?
print(df.groupby("area")["delivered_min"].mean().sort_values().round(1))
ax = df.groupby("order_hour")["delivered_min"].mean().plot(title="Average delivery minutes by hour")
```

```python
df.groupby("order_date")["delivered_min"].mean().plot(title="Average delivery minutes by day", rot=45)
```

✅ **Check:** `df.shape` prints `(78764, 8)` if your table holds the whole of May. `describe()` shows
no negative `delivered_min`. The day chart has spikes — those are DPL match nights, and the last point
is the final on 31 May.

### 5. Split by date, never at random

```python
train = df[df.order_date <= "2026-05-24"]    # 1-24 May: the model learns from these
test  = df[df.order_date >  "2026-05-24"]    # 25-31 May: locked away until the end
print("train:", len(train), "rows |", train.order_date.min(), "to", train.order_date.max())
print("test: ", len(test),  "rows |", test.order_date.min(),  "to", test.order_date.max())
```

✅ **Check:** train ends on `2026-05-24`, test runs `2026-05-25` to `2026-05-31`, and the two row
counts add up to `df.shape[0]`.

### 6. Build the pipeline and train it

```python
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.metrics import mean_absolute_error

FEATURES = ["area", "item_count", "amount", "avg_prep_min", "order_hour"]
LABEL = "delivered_min"

prep = ColumnTransformer(
    [("area", OneHotEncoder(handle_unknown="ignore", sparse_output=False), ["area"])],
    remainder="passthrough")                       # numbers pass straight through
model = Pipeline([("prep", prep),
                  ("gbr", GradientBoostingRegressor(random_state=42))])

model.fit(train[FEATURES], train[LABEL])           # 20-60 seconds on free Colab

baseline_mae = mean_absolute_error(test[LABEL], [train[LABEL].mean()] * len(test))
sk_mae = mean_absolute_error(test[LABEL], model.predict(test[FEATURES]))
print(f"Dumb baseline (always guess the average): {baseline_mae:.2f} min")
print(f"Your scikit-learn pipeline:               {sk_mae:.2f} min")
```

✅ **Check:** two MAEs print, in minutes, and your pipeline's is **lower** than the dumb baseline. If
it is not, a feature went missing — re-read `FEATURES`.

> 🧩 One `Pipeline` holds the preparation **and** the model, so the exact same one-hot encoding runs
> at training time and at prediction time. `delivered_min` is the answer, so it is never in `FEATURES`.

### 7. Score your ML Day 2 `eta_model` on the same test week

<details><summary>😬 Skipped ML 2.1, so no <code>eta_model</code>? Open this first.</summary>

Set `TRAIN_FALLBACK = True` and run this cell once (two to five minutes). It trains a stand-in
`eta_model` on the same features and the same 1–24 May rows. Then run the next cell.

```python
TRAIN_FALLBACK = False   # set to True ONLY if eta_model does not exist
if TRAIN_FALLBACK:
    bq.query(f"""
    CREATE MODEL IF NOT EXISTS `{PROJECT_ID}.bhooklagi_{ME}.eta_model`
    OPTIONS(model_type='BOOSTED_TREE_REGRESSOR', input_label_cols=['delivered_min']) AS
    SELECT o.area, o.item_count, o.amount, r.avg_prep_min,
           EXTRACT(HOUR FROM o.order_ts AT TIME ZONE 'Asia/Kolkata') AS order_hour,
           o.delivered_min
    FROM `{PROJECT_ID}.bhooklagi_{ME}.orders` AS o
    JOIN `{PROJECT_ID}.shared.restaurants`    AS r USING (restaurant_id)
    WHERE DATE(o.order_ts, 'Asia/Kolkata') <= '2026-05-24'
    """).result()
    print("Fallback eta_model trained.")
```
</details>

```python
EVAL_SQL = f"""
-- ⚠️ VERIFY-ON-GCP: inner SELECT must carry every feature your ML 2.1 eta_model used
SELECT mean_absolute_error
FROM ML.EVALUATE(MODEL `{PROJECT_ID}.bhooklagi_{ME}.eta_model`, (
  SELECT o.*, r.avg_prep_min,
         EXTRACT(HOUR FROM o.order_ts AT TIME ZONE 'Asia/Kolkata') AS order_hour
  FROM `{PROJECT_ID}.bhooklagi_{ME}.orders`  AS o
  JOIN `{PROJECT_ID}.shared.restaurants`     AS r USING (restaurant_id)
  WHERE DATE(o.order_ts, 'Asia/Kolkata') > '2026-05-24'))
"""
bqml_mae = bq.query(EVAL_SQL).to_dataframe()["mean_absolute_error"][0]
print(f"BigQuery ML eta_model: {bqml_mae:.2f} min")
```

✅ **Check:** one MAE in minutes prints. We send every column (`o.*`) so the model finds whatever
features you gave it on Day 2; extra columns are ignored.


### 8. The scoreboard — then Restart and run all

```python
import pandas as pd
scoreboard = pd.DataFrame({
    "model": ["dumb baseline", "BigQuery ML eta_model", "scikit-learn pipeline"],
    "test_mae_min": [baseline_mae, bqml_mae, sk_mae]}).sort_values("test_mae_min")
scoreboard.round(2)
```

Now **Runtime → Restart session and run all**. A notebook that only works in the order you happened
to click it is not a result.

✅ **Check:** after the clean run the scoreboard shows three rows, lowest MAE on top. Write your
pipeline's and your `eta_model`'s MAE on the whiteboard.

### 9. Save the pipeline for ML Day 4

```python
import joblib
from google.cloud import storage

joblib.dump(model, "model.joblib")
blob = storage.Client(project=PROJECT_ID).bucket(f"upes-de-{ME}-clean").blob("models/eta-sklearn/v1/model.joblib")
blob.upload_from_filename("model.joblib")
print("Saved to", f"gs://upes-de-{ME}-clean/models/eta-sklearn/v1/model.joblib")
```

✅ **Check:** it prints the `gs://` path, and Cloud Storage in the console shows `model.joblib` under
`upes-de-$ME-clean/models/eta-sklearn/v1/`. Tomorrow you register and serve exactly this file.

## 🧠 Why this matters

SQL models are fast to build; notebooks give you control — any library, any feature, any plot.
The skill is not "Python beats SQL", it is **comparing fairly**: same rows, same test week, same
metric. A date split matters because orders from one evening look alike, so a random split grades
the model on near-copies of what it learned. And a `Pipeline` is how you stop training and serving
from drifting apart — the exam calls it consistent preprocessing.

## 🔥 Boss level

Add a `is_match_day` feature (1 if the order date is a DPL match date in `shared.matches`, else 0) and
see if your MAE moves. Hint: `LEFT JOIN shared.matches AS m ON DATE(o.order_ts, 'Asia/Kolkata') = m.match_date`,
then add the column to `FEATURES`. Did the final night get easier to predict, or not?

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `MessageError: Error: credential propagation was unsuccessful` | The sign-in pop-up was blocked or closed | Allow pop-ups for colab.research.google.com and rerun cell 1 |
| `403 ... User does not have bigquery.jobs.create permission in project` | Wrong `PROJECT_ID`, or you signed in with a non-roster account | Check the spelling; **Runtime → Disconnect and delete runtime**, sign in with the roster account |
| `404 Not found: Table ...:bhooklagi_r....orders` | Typo in `ME`, or your Day 1 table is missing | Check the dataset name in the BigQuery console; ask a mentor to reload it from `gs://upes-de-shared/bhooklagi/orders/` |
| `ValueError: could not convert string to float: 'Bidholi'` | `area` reached the model without the encoder | Keep the `ColumnTransformer` exactly as in Step 6 |
| `ValueError: Please install the 'db-dtypes' package` | Library missing in this runtime | Rerun Step 2, then **Runtime → Restart session** |
| `Invalid table-valued function ML.EVALUATE ... column X not found` | Your Day 2 `eta_model` used a feature not in this query | Add that column to the inner `SELECT` of Step 7 |
| Every cell says `NameError` after lunch | Colab disconnected when idle and forgot everything | **Runtime → Run all** |

## 🧹 Clean up

```python
# Nothing in the class project is running. Free Colab is not billed to the project.
# Keep model.joblib in your bucket: ML Day 4 uses it.
```

In Colab: **File → Save** (the notebook lives in your Drive), then **Runtime → Disconnect and delete
runtime**.

## 📌 You can now say

"I explored BigQuery data in a notebook with pandas and built a scikit-learn pipeline that I
benchmarked fairly against a BigQuery ML model on a held-out week."
Maps to: *Professional Machine Learning Engineer — §2.2 Prototyping models in notebooks* (and §3.1,
choosing the model and the product).

## Docs

- Colab: https://colab.research.google.com/notebooks/intro.ipynb
- Colab Enterprise vs Workbench: https://cloud.google.com/vertex-ai/docs/workbench/notebook-solution
- BigQuery client library → pandas: https://cloud.google.com/bigquery/docs/bigquery-storage-python-pandas
- Dry-run queries: https://cloud.google.com/bigquery/docs/samples/bigquery-query-dry-run
- `ML.EVALUATE`: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-evaluate
- scikit-learn `ColumnTransformer` / `GradientBoostingRegressor`: https://scikit-learn.org/1.6/modules/compose.html
