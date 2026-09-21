# ML Day 3 — Testing and trainer provisioning

For **Bipeen** (trainer) or whoever dry-runs the day. Run everything here on the **real class project**
at least two days before ML Day 3, with a **test student account** (not an Owner account — Owners hide
missing permissions). The AutoML model (Part B) is trained **the evening before**.

Placeholders: `$PROJECT_ID`, `$REGION` (= `asia-south1`), `$ME` (the test student's roll number).
In the notebooks these are the `PROJECT_ID`, `REGION`, `ME` variables in the first cell.

> 📏 **Never write metric values into the guides.** Record the MAEs you see in your own trainer notes
> (for the whiteboard), not in any README.

---

## Part A — Provisioning (once, before the day)

### A1. Enable the APIs this day needs

`labs/00-setup/trainer-setup.md` §2 does not yet enable the ML Day 3 APIs. Run:

```bash
gcloud services enable \
  aiplatform.googleapis.com \
  vision.googleapis.com \
  translate.googleapis.com \
  language.googleapis.com \
  --project=$PROJECT_ID
# trainer demo only (Colab Enterprise / Workbench / Document AI slides):
gcloud services enable notebooks.googleapis.com dataform.googleapis.com compute.googleapis.com \
  documentai.googleapis.com --project=$PROJECT_ID
```

✅ `gcloud services list --enabled --project=$PROJECT_ID | grep -E "aiplatform|vision|translate|language"` shows four lines.

⚠️ VERIFY-ON-GCP: the exact API set Colab Enterprise needs for the demo (`dataform`, `compute`,
`aiplatform` is our understanding).

### A2. Extra student roles

`grant-access.sh` (00-setup) does not yet grant these. Add them there, or run this loop once:

```bash
tail -n +2 students.csv | cut -d, -f1 | while read EMAIL; do
  for ROLE in roles/aiplatform.user roles/serviceusage.serviceUsageConsumer roles/cloudtranslate.user; do
    gcloud projects add-iam-policy-binding $PROJECT_ID \
      --member="user:$EMAIL" --role="$ROLE" --condition=None --quiet >/dev/null
  done
  echo "granted $EMAIL"
done
```

| Role | Why | Used in |
|---|---|---|
| `roles/aiplatform.user` | Create experiments and runs; read Model Registry and evaluations | ML 3.2, ML 3.3 |
| `roles/serviceusage.serviceUsageConsumer` | The notebooks set `GOOGLE_CLOUD_QUOTA_PROJECT` to the class project, so every API call from free Colab is billed to it; the caller needs `serviceusage.services.use` | all five labs |
| `roles/cloudtranslate.user` | Translation API calls | ML 3.4 (and 3.5 Boss level) |

Already granted by the Day 1 setup and still needed: BigQuery user + job user, `bigquery.dataViewer`
on `shared`, `storage.objectViewer` on `upes-de-shared`, admin on `upes-de-$ME-clean`.

⚠️ **Cost note:** `aiplatform.user` also lets a student create endpoints and training jobs. There is no
narrower predefined role that allows Experiments. Mitigation: the budget alerts, plus this check at
the end of the day:

```bash
gcloud ai endpoints list --region=$REGION --project=$PROJECT_ID
gcloud ai custom-jobs list --region=$REGION --project=$PROJECT_ID --filter="state=JOB_STATE_RUNNING"
```

✅ Both lists are empty.

### A3. Data in the shared bucket

The Day 1 setup copies `labs/data/*` to `gs://upes-de-shared/bhooklagi/`. Confirm the ML files:

```bash
gcloud storage ls gs://upes-de-shared/bhooklagi/menu-cards/*.png
gcloud storage ls -l gs://upes-de-shared/bhooklagi/reviews.csv
```

✅ Six PNGs (`menu-01-en-R0010.png` … `menu-06-hi-R0057.png`) and one `reviews.csv`. (The `src/` HTML
folder is copied too; the lab filters on `.png`, so it is harmless.)

Also confirm `shared.menu_items` and `shared.restaurants` exist (`bq ls $PROJECT_ID:shared`).

### A4. Warm up the Experiments metadata store in `asia-south1`

The first experiment in a region creates the project's default metadata store. Do it yourself so 65
students do not race to create it:

```bash
pip install --quiet --upgrade google-cloud-aiplatform
python3 -c "
from google.cloud import aiplatform
aiplatform.init(project='$PROJECT_ID', location='asia-south1', experiment='trainer-warmup', experiment_tensorboard=False)
aiplatform.start_run(run='warmup-1'); aiplatform.log_metrics({'ok': 1}); aiplatform.end_run()
print('metadata store ready')"
```

✅ Prints `metadata store ready`; console → Experiments (region `asia-south1`) lists `trainer-warmup`.

---

## Part B — Train the ONE AutoML model (the evening before)

This is the only AutoML training of the whole bootcamp (PROGRAM.md §6). Students only read it.

### B1. Make sure `shared.orders` exists

```bash
bq show $PROJECT_ID:shared.orders >/dev/null 2>&1 || \
bq --location=$REGION load --source_format=CSV --skip_leading_rows=1 --autodetect \
  $PROJECT_ID:shared.orders "gs://upes-de-shared/bhooklagi/orders/*.csv"
bq query --use_legacy_sql=false "SELECT COUNT(*) AS n FROM \`$PROJECT_ID.shared.orders\`"
```

✅ `n = 78764`, and `order_ts` is a TIMESTAMP (`bq show --schema $PROJECT_ID:shared.orders`).

### B2. Build the training table — same five features as the students, plus a split column

```bash
bq query --use_legacy_sql=false --location=$REGION "
CREATE OR REPLACE TABLE \`$PROJECT_ID.shared.eta_automl_train\` AS
SELECT o.area, o.item_count, o.amount, r.avg_prep_min,
       EXTRACT(HOUR FROM o.order_ts AT TIME ZONE 'Asia/Kolkata') AS order_hour,
       o.delivered_min,
       CASE WHEN DATE(o.order_ts, 'Asia/Kolkata') <= '2026-05-17' THEN 'TRAIN'
            WHEN DATE(o.order_ts, 'Asia/Kolkata') <= '2026-05-24' THEN 'VALIDATE'
            ELSE 'TEST' END AS ml_split
FROM \`$PROJECT_ID.shared.orders\` AS o
JOIN \`$PROJECT_ID.shared.restaurants\` AS r USING (restaurant_id)"
bq query --use_legacy_sql=false "SELECT ml_split, COUNT(*) n FROM \`$PROJECT_ID.shared.eta_automl_train\` GROUP BY 1"
```

✅ Three rows; the counts equal the `fit` / `val` / `test` counts printed by ML 3.2 Step 3 on your test
account. No `order_date`, `rating` or `is_late` in the table — those would leak or mean nothing at
prediction time.

⚠️ VERIFY-ON-GCP: the values AutoML expects in a predefined split column. Our understanding is
`TRAIN` / `VALIDATE` / `TEST` (case as written); if the job rejects them, try `training` /
`validation` / `test` and update ML 3.3 Step 3's ✅ Check to match.

### B3. Train (Cloud Shell, about 2 minutes to submit; the training itself takes hours)

```bash
python3 - <<'EOF'
import os
from google.cloud import aiplatform
PROJECT_ID = os.environ["PROJECT_ID"]
aiplatform.init(project=PROJECT_ID, location="asia-south1")
ds = aiplatform.TabularDataset.create(
    display_name="trainer-eta-automl-data",
    bq_source=f"bq://{PROJECT_ID}.shared.eta_automl_train")
job = aiplatform.AutoMLTabularTrainingJob(
    display_name="trainer-eta-automl-job",
    optimization_prediction_type="regression",
    optimization_objective="minimize-mae",
    column_specs={"area": "categorical", "item_count": "numeric", "amount": "numeric",
                  "avg_prep_min": "numeric", "order_hour": "numeric"})
job.run(dataset=ds, target_column="delivered_min",
        predefined_split_column_name="ml_split",
        budget_milli_node_hours=1000,          # 1 node hour, the minimum
        model_display_name="trainer-eta-automl",
        disable_early_stopping=False,
        sync=False)
print("submitted:", job.resource_name)
EOF
```

(`export PROJECT_ID=...` first if Cloud Shell does not have it.) Console alternative: Agent Platform →
Datasets → Create → Tabular, *Regression/classification*, source BigQuery `shared.eta_automl_train` →
Train new model → AutoML → target `delivered_min` → Data split **Manual**, column `ml_split` → keep
only the five features → objective **MAE** → budget 1 node hour → Start.

✅ Console → Training (region `asia-south1`) shows `trainer-eta-automl-job` running. When it finishes,
`gcloud ai models list --region=$REGION --filter="display_name=trainer-eta-automl"` returns one model.
Wall-clock time is longer than the 1-node-hour budget (provisioning and evaluation); start by early
evening. Check the AutoML tabular pricing page before you start — training bills per node hour.

⚠️ VERIFY-ON-GCP: AutoML tabular training is offered in `asia-south1`; `column_specs` restricts the
features to exactly those five columns (and ignores `ml_split` as a feature); the argument names above
in the current SDK.

**Fallback if AutoML tabular is not available in `asia-south1`:** train it with BigQuery ML instead
(`CREATE MODEL shared.eta_automl OPTIONS(model_type='AUTOML_REGRESSOR', input_label_cols=['delivered_min'], budget_hours=1.0)`
on the TRAIN + VALIDATE rows) and tell students to use `ML.EVALUATE` on the TEST rows in ML 3.3 Steps
1–2 instead of the console. ⚠️ VERIFY-ON-GCP: `AUTOML_REGRESSOR` availability in the region.

### B4. After it finishes

1. Open the model → **Evaluate**: note MAE, RMSE and the top features in your trainer notes.
2. Confirm the training pipeline page shows the manual split on `ml_split`.
3. Log in as the test student and do ML 3.3 Steps 1–4. The student sees the model and the Evaluate
   tab, and the SDK cell prints the same MAE.
4. **Do not deploy it.** After the bootcamp, delete the model, the dataset and the training pipeline:
   `gcloud ai models delete <MODEL_ID> --region=$REGION` (IDs from `gcloud ai models list`).

---

## Part C — Dry run, lab by lab

Run each notebook in **free Colab** signed in as the test student. Expected results are counts and
behaviours, never metric values.

### ML 3.1 — `lab-3.1-explore-and-model-in-a-notebook/solution/ml31_explore_and_model.ipynb`

| Step / cell | Expect |
|---|---|
| 1 sign-in | Pop-up to choose an account; prints `Signed in. Project: … \| you: …` |
| 2 install | `scikit-learn 1.6.1` |
| 3 dry run | A few MB. Record the exact figure for the slide if wanted |
| 4 load + explore | `(78764, 8)`; `describe()` has no negative `delivered_min`; three plots render (hour bump; day spikes on match days; 31 May highest) |
| 5 split | train `2026-05-01`→`2026-05-24`, test `2026-05-25`→`2026-05-31`; counts sum to 78,764 |
| 6 pipeline | Fits in under about a minute; pipeline MAE < baseline MAE |
| 7 fallback cell | With `TRAIN_FALLBACK = False` does nothing. Test once with `True` on an account without `eta_model` (2–5 min) |
| 7 ML.EVALUATE | One MAE. **Test against the real ML 2.1 guide's `eta_model`** — if its features are named differently (e.g. `hour` not `order_hour`) or it used a `TRANSFORM`, adjust the inner SELECT in the guide |
| 8 scoreboard | Three rows; *Restart session and run all* completes cleanly |
| 9 save | `gs://upes-de-$ME-clean/models/eta-sklearn/v1/model.joblib` exists |

### ML 3.2 — `lab-3.2-three-experiments-one-winner/solution/ml32_three_experiments.ipynb`

| Step / cell | Expect |
|---|---|
| 1 sign-in + install | Two version strings; scikit-learn `1.6.1` |
| 2 load | Same shape as ML 3.1 |
| 3 split | fit ends 05-17, val 05-18→05-24, test 05-25→05-31 |
| 4 init | Prints `<me>-eta-depth in asia-south1`; no TensorBoard instance is created (check console → TensorBoard: none new) |
| 5 three runs | Three lines; `depth-max` has the lowest train MAE. Run the cell **twice** — the second time the `start()` helper resumes instead of failing |
| 6 compare | `get_experiment_df` table with three rows; console → Experiments → Compare shows the same numbers |
| 7 winner | Winner = lowest `val_mae` |
| 8 final | Fourth run `<me>-winner-final` with `test_mae` only |

### ML 3.3 — `lab-3.3-automl-vs-you/README.md` (+ `solution/ml33_automl_vs_you.ipynb`)

| Step / cell | Expect |
|---|---|
| 1 Model Registry | Test student sees `trainer-eta-automl` in `asia-south1` |
| 2 Evaluate tab | MAE, RMSE, R² and a feature importance chart are visible to the student role |
| 3 split counts | `TRAIN`/`VALIDATE`/`TEST` counts equal ML 3.2 Step 3 |
| 4 SDK | Prints the same MAE as the console |
| 5 scoreboard | Four rows after typing the numbers |

### ML 3.4 — `lab-3.4-read-the-menu-card/solution/ml34_read_the_menu_card.ipynb`

| Step / cell | Expect |
|---|---|
| 1 sign-in + install | No errors |
| 2 list | Six `.png` names |
| 3 display | The Basmati Dhaba Station card renders |
| 4 OCR | Devanagari dish names and `₹` prices print |
| 5 rows | 9 `(price, name)` lines for `menu-05`, including `18` (tandoori roti); title and footer dropped. **If rows split or merge, tune the `0.015` tolerance in the guide** |
| 6 translate | Every line starts `hi`; record what `शाही पनीर` returns (for the slide poll) |
| 7 all cards | Per-card counts 9, 9, 9, 7, 9, 6 = 49 rows |
| 8 load | `49 rows in …menu_ocr` |
| 9 check | English cards: prices found for all or nearly all rows. Note which Hindi-card names miss, so mentors can help with Step 10 |
| 10 glossary | After filling it, name matches go up |

### ML 3.5 — `lab-3.5-what-are-customers-saying/solution/ml35_customer_sentiment.ipynb`

| Step / cell | Expect |
|---|---|
| 2 load | `(4000, 8)`; `hinglish` ≈ `0.344`; ratings 2★ 250 · 3★ 247 · 4★ 1,851 · 5★ 1,652 |
| 3 sample | `80 reviews to score` |
| 4 score | 80 rows with a score or an error; **record** what `detected_lang` and `error` show for Hinglish — the guide deliberately lets students discover it |
| 5 summary | English mean score rises with the stars |
| 6 forced `en` | 40 extra calls; a two-column table |
| 7 disagreements | A short (possibly empty) list |

---

## Part D — Every ⚠️ VERIFY-ON-GCP item

| # | Lab | What to verify | If it is wrong |
|---|---|---|---|
| 1 | all | In **free** Colab, `google.colab.auth.authenticate_user()` gives the client libraries the student's credentials, and `GOOGLE_CLOUD_QUOTA_PROJECT` makes Vision / Translation / Natural Language bill the class project | Pass `client_options={"quota_project_id": PROJECT_ID}` to each client |
| 2 | all | Students need `roles/serviceusage.serviceUsageConsumer` for the quota-project header (A2) | Grant it; the error message names the role |
| 3 | 3.1, 3.2 | `%pip install "scikit-learn==1.6.1"` installs cleanly on the current Colab Python version and matches the ML Day 4 serving container | Change the pin in 3.1/3.2 and in ML Day 4 together |
| 4 | 3.1 | ML 3.1 Step 7's `ML.EVALUATE` subquery supplies every feature the real ML 2.1 `eta_model` expects | Edit the inner SELECT |
| 5 | 3.2 | `aiplatform.init(..., experiment_tensorboard=False)` is accepted and skips the backing TensorBoard | Drop the argument and delete the auto-created TensorBoard after the day |
| 6 | 3.2 | `start_run(run=..., resume=True)` resumes an existing run; `start_run` on an existing name raises (caught by `start()`) | Use a time-stamped run name instead |
| 7 | 3.2 | `aiplatform.get_experiment_df(EXPERIMENT)` column names `run_name`, `param.max_depth`, `metric.val_mae` | Print `exp_df.columns` and fix the list |
| 8 | 3.2 | `aiplatform.Experiment(EXPERIMENT).delete()` (commented clean-up line) | Delete from the console |
| 9 | 3.2, 3.3 | Console navigation: search "Experiments" / "Model Registry" finds the pages under the Agent Platform name, with a region drop-down | Update the words in the guides |
| 10 | 3.3 | Predefined split values `TRAIN` / `VALIDATE` / `TEST` | See B2 |
| 11 | 3.3 | AutoML tabular regression available in `asia-south1`; `column_specs` limits features; SDK argument names in B3 | Fallback in B3 |
| 12 | 3.3 | `Model.get_model_evaluation().metrics` converts with `dict()` and has key `meanAbsoluteError` | Adjust Step 4 |
| 13 | 3.3 | The student role can see the Evaluate tab and feature importance (not only the model list) | Grant `roles/aiplatform.viewer` too |
| 14 | 3.4 | `roles/cloudtranslate.user` is needed for Translation Basic (v2) with user credentials | Remove it from A2 if not needed |
| 15 | 3.4 | `translate_v2.Client().translate(list, target_language="en", format_="text")` returns `detectedSourceLanguage` per item | Adjust Steps 6–7 |
| 16 | 3.4 | OCR row grouping works on the real PNG resolution (tolerance 1.5% of page height) and `₹` is read as `₹` | Tune the tolerance; widen the price regex |
| 17 | 3.4 | `shared.menu_items.price` loaded as INT64 so the JOIN on price works | `CAST(m.price AS INT64)` in Step 9 |
| 18 | 3.5 | `google.cloud.language_v2` `analyze_sentiment` returns `document_sentiment.score/magnitude` and `language_code`; how it handles Hinglish (auto-detect `en`? `hi` → error?) | Switch to `language_v1` with the same fields |
| 19 | demo | APIs needed for the trainer's Colab Enterprise demo (A1) | Enable what the console asks for |
| 20 | 3.3 | BigQuery ML `AUTOML_REGRESSOR` fallback availability | Show AutoML from the slides only |

## Part E — Notes for the deck (`decks/build/specs/ml-day3.js`) — not changed by this folder

- The ML 3.4 code slide uses `gs://upes-de-shared/menu-cards/…`; the real path is
  `gs://upes-de-shared/bhooklagi/menu-cards/…` (trainer-setup copies to `bhooklagi/`).
- Slides and lab slides say *Colab Enterprise*; per PROGRAM.md §6 students use **free Colab** and
  Colab Enterprise is the trainer's demo. The code is identical apart from the sign-in cell.
- The ML 3.1 slide uses `HistGradientBoostingRegressor`; the guide uses `GradientBoostingRegressor`
  as briefed. Both are fine; say so if a student notices.
- The ML 3.3 slide says "Note what AutoML leaned on that you did not use"; the AutoML model is trained
  on the **same five features** for a fair fight, so the guide asks which of those it leaned on most.
