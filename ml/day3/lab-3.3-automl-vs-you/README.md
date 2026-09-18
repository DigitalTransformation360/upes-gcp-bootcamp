# ML 3.3 — AutoML vs you

> ⏱ **35 min** · 👤 Solo · 💸 ₹0 for you (the trainer trained ONE model for the whole class) · 📶 Easy · ML Day 3 · Session 3

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

## The story

Kabir, 1:20 PM: *"AutoML trains the model for you. So why did we spend the whole morning writing
Python?"* 🤔 Fair question. Last night your trainer trained **one** AutoML model on exactly the
features you used, with exactly your test week held back. It is waiting in Model Registry. Now it is
a fair fight.

**By the end you will have** read the AutoML model's evaluation in the console, proved it sat the
same exam as your models, a four-row scoreboard, and a three-line verdict for Riya: switch to AutoML
or not, by how much, and at what cost in effort.

## You will build

```mermaid
flowchart LR
  T[(shared.eta_automl_train<br/>same 5 features + ml_split)] -->|trained once, by the trainer| A[trainer-eta-automl<br/>Model Registry]
  A -->|Evaluate tab| M1[AutoML test MAE<br/>+ feature importance]
  Y1[ML 2.1 eta_model] --> S[Scoreboard<br/>25-31 May, MAE]
  Y2[ML 3.1 pipeline] --> S
  Y3[ML 3.2 winner] --> S
  M1 --> S
  S --> V[3-line verdict for Riya]
```

> 🏷️ AutoML is part of Gemini Enterprise Agent Platform (formerly Vertex AI). The console may still
> say Vertex AI in places, and the SDK is still `google-cloud-aiplatform`. Same thing.

## Before you start

- [ ] You have three numbers written down: your `eta_model` test MAE and your pipeline MAE (ML 3.1),
      and your winner's `test_mae` (ML 3.2). Lost one? Rerun that notebook with **Runtime → Run all**.
- [ ] You are signed in to the console (console.cloud.google.com) with your roster account, on the
      class project
- [ ] A new Colab notebook named `ml33_automl_vs_you_$ME`

## Steps

### 1. Find the trainer's model in Model Registry

Console → top search bar → type **Model Registry** → open it (under Agent Platform / Vertex AI).
Set the **region** drop-down to `asia-south1`. Click **`trainer-eta-automl`**, then its latest
version.

✅ **Check:** you see a model whose details say it was trained with **AutoML**, objective
**regression**, target column `delivered_min`. Look, do not touch: it is the whole class's model, and nobody deploys it.

### 2. Read its report card

Click the **Evaluate** tab. You will see:

- **MAE**, **RMSE**, **R²** and friends, computed on the model's **test** rows
- **Feature importance** — a bar chart of how much each input column moved the predictions

Write down the **MAE** and the **top two features**.

✅ **Check:** you have the AutoML MAE in minutes, plus two feature names from the list `area`,
`item_count`, `amount`, `avg_prep_min`, `order_hour`.

### 3. Check it sat the same exam as you

An MAE on different rows is apples vs oranges. Two checks. First, in the console, open the model
version's **training pipeline** (the link on the version details page) and look at **data split**: it
should say *manual* / *predefined*, using the column `ml_split`. Second, count the rows in each split
in Colab:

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

from google.cloud import bigquery
bq = bigquery.Client(project=PROJECT_ID, location=REGION)
bq.query(f"""
SELECT ml_split, COUNT(*) AS n_rows
FROM `{PROJECT_ID}.shared.eta_automl_train`
GROUP BY ml_split ORDER BY n_rows DESC
""").to_dataframe()
```

✅ **Check:** three rows — `TRAIN`, `VALIDATE`, `TEST` — and the `TEST` count equals the `test` row
count from ML 3.2 Step 3 (25–31 May). `TRAIN` matches your `fit` count, `VALIDATE` your `val` count.
Same rows, same metric: now the comparison is fair.

### 4. (Optional) Read the same numbers with the SDK

Everything in the console is also an API call. This is how a pipeline would read it on ML Day 4.

```python
from google.cloud import aiplatform
aiplatform.init(project=PROJECT_ID, location=REGION)

automl = aiplatform.Model.list(filter='display_name="trainer-eta-automl"')[0]
ev = automl.get_model_evaluation()                      # ⚠️ VERIFY-ON-GCP: metric key names
metrics = dict(ev.metrics)
automl_mae = metrics.get("meanAbsoluteError")
print("AutoML test MAE:", automl_mae)
print({k: metrics[k] for k in metrics if k in ("rootMeanSquaredError", "rSquared", "meanAbsolutePercentageError")})
```

✅ **Check:** the MAE printed is the same as the one on the Evaluate tab in Step 2.

### 5. Build the scoreboard

```python
import pandas as pd
scoreboard = pd.DataFrame({
    "model": ["BigQuery ML eta_model (ML 2.1)", "scikit-learn pipeline (ML 3.1)",
              "best tree from experiments (ML 3.2)", "AutoML (trainer)"],
    "test_mae_min": [0.0, 0.0, 0.0, 0.0],     # ✏️ type your four MAEs here, in this order
    "your_effort": ["10 lines of SQL", "about 40 lines of Python", "about 60 lines + tracking",
                    "0 lines, about 1 node hour of training"],
}).sort_values("test_mae_min")
scoreboard
```

✅ **Check:** four rows, none of them `0.0`, lowest MAE on top. That top row is today's winner.

### 6. What did AutoML lean on?

Compare AutoML's top two features (Step 2) with what you saw in ML 3.1 Step 4 — the hour chart and
the area table. Answer in a Colab text cell (**+ Text**):

1. Does AutoML's most important feature match the pattern you spotted by eye?
2. Is there a feature AutoML barely used? Would you drop it, or is it cheap to keep?

✅ **Check:** two short answers in your notebook. There is no single right answer; there is a right
habit — look at what the model uses before you trust it.

### 7. When does low-code win? Write Riya's verdict

Use this table to think, then write **three lines** in a text cell:

| | BigQuery ML | Your notebook | AutoML |
|---|---|---|---|
| Time to a first model | minutes | an hour | a night, but zero effort |
| Control over features and model | some | total | little |
| Training cost | tiny | free (Colab) | the biggest of the three |
| Good when… | data already in BigQuery, SQL team | you need custom logic or a library | you need a strong baseline fast |

Verdict template: *"Winner: \_\_\_ at \_\_\_ min MAE. The gap to the next model is \_\_\_ min. I recommend
\_\_\_ because \_\_\_."*

✅ **Check:** three lines, with real numbers from your scoreboard, and a reason that mentions effort
or cost — not only the MAE.

## 🧠 Why this matters

AutoML searches model types and settings for you — it automates the *search*, not the *thinking*.
You still choose the features, the target, the split and the metric, and leakage still leaks (put
`rating` or `is_late` in the table and AutoML will happily cheat with them). Treat AutoML as the
**bar to beat**: if your hand-built model cannot beat it, ship AutoML and spend your time elsewhere.
Picking the right tool is itself exam material: ARIMA for time series, trees for tables, deep
networks for images and audio, and a foundation model from **Model Garden** when the task is language
or vision that someone has already pre-trained.

## 🔥 Boss level

AutoML also reports **RMSE**. RMSE punishes big misses more than MAE. Work out your ML 3.1 pipeline's
RMSE on the test week (`from sklearn.metrics import root_mean_squared_error`) and compare. Does the
ranking of the two models change? What would Tanya (city ops) care about more — the average miss or
the occasional 30-minute disaster?

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| Model Registry is empty | Region drop-down is on another region | Switch to `asia-south1` |
| `Permission denied` / *You don't have permission to view this model* | Your account lacks the Agent Platform viewer or user role | Tell a mentor your roll number and email |
| `IndexError: list index out of range` in Step 4 | The filter found no model — wrong region or display name | Check `REGION`, and the exact name on the Model Registry page |
| `404 Not found: Table ...shared.eta_automl_train` | The trainer's table is missing or has another name | Ask the trainer; the console checks in Steps 1–2 still work |
| Your `TEST` count does not match your ML 3.2 test count | Your `orders` table has more or fewer rows than the shared one | Compare `SELECT COUNT(*)` of both; mention it in your verdict — the comparison is then not exact |
| `KeyError` / `None` for `meanAbsoluteError` | The metric key is named differently in this SDK version | `print(metrics.keys())` and pick the MAE key |

## 🧹 Clean up

Nothing to clean up — you created nothing. **Do not** deploy the AutoML model to an endpoint: an
endpoint bills every hour it exists. Save the notebook (**File → Save**) and **Runtime → Disconnect
and delete runtime**.

## 📌 You can now say

"I benchmarked a hand-built scikit-learn model against an AutoML tabular model on the same held-out
week and recommended one based on accuracy, effort and cost."
Maps to: *Professional Machine Learning Engineer — §1.1 Developing ML models by using AutoML* (and
§3.1, choosing the model type and product).

## Docs

- AutoML tabular overview: https://cloud.google.com/vertex-ai/docs/tabular-data/overview
- Data splits for tabular AutoML: https://cloud.google.com/vertex-ai/docs/tabular-data/data-splits
- Evaluate AutoML tabular models: https://cloud.google.com/vertex-ai/docs/tabular-data/classification-regression/evaluate-model
- Model Registry: https://cloud.google.com/vertex-ai/docs/model-registry/introduction
- Model Garden: https://cloud.google.com/vertex-ai/generative-ai/docs/model-garden/explore-models
