# Day 1 — Testing checklist (labs 1.1–1.5)

Run this on the real lab project **signed in as a test student** (a roster account with only the
`grant-access.sh` roles), not as the trainer. The admin account will not hit the permission errors
students hit. Tick each line; anything that differs goes back into the guide.

Expected values marked **(facts)** come from `labs/data/DATA-FACTS.json`. Values marked **(measured)**
were counted from the generated CSVs on 18 Sep 2026 and are for the tester only; the guides do not quote them.

## 0. Pre-flight (trainer)

| # | Command / action | Expected |
|---|---|---|
| 0.1 | `gcloud storage ls gs://upes-de-shared/bhooklagi/orders/ \| wc -l` | 31 |
| 0.2 | `bq ls $PROJECT_ID:shared` | restaurants, menu_items, customers, riders, matches |
| 0.3 | `gcloud storage buckets describe gs://upes-de-$ME-raw` (as test student) | exists, ASIA-SOUTH1 |

## Lab 1.1 — Hello Cloud

| # | Command | Expected |
|---|---|---|
| 1 | `gcloud config set project upes-de-lab-2026` ; `gcloud config list` | account = student email, project = upes-de-lab-2026 |
| 2 | step 3 block (`read -p …` through `echo`) | prints lowercase roll number, project, `asia-south1`; three `export` lines appended to `~/.bashrc` |
| 3 | new tab: `echo $ME` | roll number |
| 4 | `gcloud auth list` ; `gcloud config get-value account` | student email, active `*` |
| 5 | `gcloud projects get-iam-policy $PROJECT_ID --format="table(bindings.role)" \| head -20` | **PERMISSION_DENIED** for a student ⚠️ VERIFY-ON-GCP (guide says "most likely"; confirm, and if it succeeds reword step 5) |
| 6 | `gcloud storage buckets get-iam-policy gs://upes-de-$ME-raw` | binding `roles/storage.admin` → `user:<student>` |
| 7 | `gcloud storage buckets describe gs://upes-de-$ME-raw --format="value(name,location)"` | `upes-de-<me>-raw  ASIA-SOUTH1` |
| 8 | `gcloud storage ls gs://upes-de-$ME-raw` | empty output |
| 9 | `gcloud storage ls gs://upes-de-shared/bhooklagi/` | menu_items.csv, restaurants.csv, riders.csv, orders/, … |
| 10 | `gcloud storage ls gs://upes-de-shared/bhooklagi/orders/ \| head -5` | orders_2026-05-01.csv … 05.csv |
| 11 | `gcloud storage cp gs://upes-de-shared/bhooklagi/menu_items.csv ~/menu_items.csv` ; `head -5` | header `item_id,restaurant_id,item_name,category,price,is_veg,spice_level`, `Dal Makhani` row |
| 12 | `grep -c "Momos" ~/menu_items.csv` | > 0 (measured: 105 rows in category "Momos & Tibetan") |
| 13 | `gcloud storage cp ~/menu_items.csv gs://upes-de-$ME-raw/day1/menu_items.csv` ; `gcloud storage ls -l …/day1/` | one object listed |
| 14 | `gcloud storage cp ~/menu_items.csv gs://upes-de-shared/bhooklagi/prank.csv` | **403 AccessDenied** (must fail) |
| 15 | `bq ls --project_id=$PROJECT_ID` | `shared` (+ other students' datasets). ⚠️ VERIFY-ON-GCP: roles/bigquery.user can list dataset names |
| 16 | `bq ls $PROJECT_ID:shared` | 5 tables |
| 17 | `bq show --schema --format=prettyjson $PROJECT_ID:shared.restaurants \| head -20` | schema JSON |
| 18 | `bq head -n 5 $PROJECT_ID:shared.restaurants` | 5 rows incl. Malsi Tandoor House |
| 19 | restaurants-by-area query, `--dry_run` then real | dry run: KB; real: Clock Tower top (measured: 21 of 120) |
| 20 | Boss: `cut -d, -f4 … \| sort \| uniq -c \| sort -nr` and SQL on `shared.menu_items` | agree; measured: North Indian 117, Momos & Tibetan 105 |
| 21 | Clean up: `gcloud storage rm gs://upes-de-$ME-raw/day1/menu_items.csv` ; `rm ~/menu_items.csv` | raw bucket empty |

## Lab 1.2 — First queries in BigQuery

| # | Command | Expected |
|---|---|---|
| 1 | Shakespeare top-10, `--dry_run` | "will process" low MB |
| 2 | Shakespeare top-10 real ; love/hate/bread query | small words on top; `love` far above `bread` |
| 3 | `bq --location=$REGION mk --dataset --description="BhookLagi intern $ME" $PROJECT_ID:bhooklagi_$ME` | dataset created, location asia-south1 |
| 4 | `bq load --source_format=CSV --skip_leading_rows=1 …day1_final_night gs://upes-de-shared/bhooklagi/orders/orders_2026-05-31.csv <schema>` | DONE; `bq show` Total Rows **5200 (facts)**. ⚠️ VERIFY-ON-GCP: `+05:30` offset parses into TIMESTAMP |
| 5 | Console: BigQuery Studio → Explorer → table → Details / Preview | 5,200 rows, asia-south1; Preview shows UTC |
| 6 | Q1 `SELECT COUNT(*)` | **5200 (facts)** |
| 7 | Q2 late % | **29.2 (facts: 29.21)** |
| 8 | Q3 hour in Asia/Kolkata, top 3 | **20 → 1212 (facts)**; then 21, 22 (measured 1148, 891) |
| 9 | Q4 area share top 5 | **Bidholi 19.9 (facts)** first; Rajpur Road second (measured 16.0) |
| 10 | wildcard load `"gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*"` → `day1_orders_may` | Total Rows **78764 (facts)**. ⚠️ VERIFY-ON-GCP: wildcard at end of object name accepted |
| 11 | Q5 UNION query `--dry_run`, then real | dry: few MB; real: `whole month 78764 19.2`, `final night 5200 29.2` **(facts)** |
| 12 | `bq ls -j -n 5 $PROJECT_ID` | 5 recent jobs, SUCCESS |
| 13 | Console: Job history → Personal history | bytes billed per job ⚠️ VERIFY-ON-GCP (panel names) |
| 14 | Boss (a) payment mix, whole numbers | UPI 62, CARD 18, WALLET 12, COD 8 **(facts)** |
| 15 | Boss (b) `ROUND(SUM(amount)/1e7, 2)` | **3.96 (facts: 39,616,354)** |

## Lab 1.3 — Your first dashboard

| # | Command / action | Expected |
|---|---|---|
| 1 | `CREATE OR REPLACE TABLE bhooklagi_$ME.day1_dashboard AS …` ; `bq show` | 78764 rows; `order_date` DATE, `late_flag` INTEGER |
| 2 | Open https://datastudio.google.com → Create → Report | blank report + connector list ⚠️ VERIFY-ON-GCP (2026 URL; old lookerstudio URL redirect) |
| 3 | BigQuery → My projects → upes-de-lab-2026 → bhooklagi_<me> → day1_dashboard → Add → Add to report | fields listed, Record Count present |
| 4 | Resource → Manage added data sources → Edit: late_flag Average + Percent; order_date Date | saved ⚠️ VERIFY-ON-GCP (menu path, Percent type name) |
| 5 | Scorecards: Record Count; late_flag | **78,764** and **19.2%** (facts) |
| 6 | Time series order_date × Record Count | 8 spikes (7 match days + final, facts `daily`); 31 May = **5,200** |
| 7 | Bar area × Record Count desc | **Rajpur Road 13,235** first, then Bidholi, Clock Tower, Prem Nagar (facts) |
| 8 | Donut payment_method | UPI ~62, card ~18, wallet ~12, COD ~8 (facts) |
| 9 | Column hour_ist, sorted asc | lunch bump 12–13, peak at 20 (measured month: 12,006 at 20) |
| 10 | Date range control = 31 May 2026 | 5,200 · 29.2% · hour 20 = 1,212 · Bidholi top (facts) ⚠️ VERIFY-ON-GCP: control picks up `order_date` automatically |
| 11 | Share with a second test account | viewer sees data (owner's credentials) |
| 12 | Boss: blend with shared.restaurants on restaurant_id | cuisine chart ⚠️ VERIFY-ON-GCP (Blend entry point in UI); SQL equivalent in `solution/dashboard.sh` |

## Lab 1.4 — Predict late deliveries with SQL

| # | Command | Expected |
|---|---|---|
| 1 | baseline query | `late_pct 19.2`, `lazy_model_accuracy 80.8` (facts-derived; final night lazy = 70.8) |
| 2 | training SELECT `--dry_run` | few MB |
| 3 | `CREATE OR REPLACE MODEL bhooklagi_$ME.late_model_day1 OPTIONS (model_type='LOGISTIC_REG', input_label_cols=['is_late']) AS …` | model created in 1–3 min. ⚠️ VERIFY-ON-GCP: BOOL label accepted (else cast label to STRING or INT64 in all queries); note the actual training time |
| 4 | `bq ls --models $PROJECT_ID:bhooklagi_$ME` | late_model_day1, LOGISTIC_REGRESSION ⚠️ VERIFY-ON-GCP (`--models` flag) |
| 5 | `ML.TRAINING_INFO` | iterations with falling loss; `eval_loss` column present |
| 6 | `ML.EVALUATE` (no input) | precision, recall, accuracy, roc_auc in [0,1]. **Record the test values** so trainers know what "normal" looks like; if recall at 0.5 is ~0, consider adding `auto_class_weights = TRUE` to the guide |
| 7 | `ML.EVALUATE` on 31 May | same columns; compare accuracy with 0.708 |
| 8 | `ML.PREDICT` top 10 by p_late | 10 rows; `predicted_is_late_probs` label is BOOL so `p.label = TRUE` works ⚠️ VERIFY-ON-GCP |
| 9 | `ML.CONFUSION_MATRIX` on 31 May | 2×2; cells sum to **5,200**; true row sums to measured 1,519 (29.2%) ⚠️ VERIFY-ON-GCP: column names for BOOL labels (`FALSE`/`TRUE` or `false`/`true`) |
| 10 | `ML.EVALUATE(…, STRUCT(0.3 AS threshold))` | recall ↑, precision ↓ vs step 7 |
| 11 | Boss: `late_model_day1_v2` with LEFT JOIN `shared.matches` | trains; roc_auc on 31 May printed |
| 12 | Clean up: `bq rm -f -m …late_model_day1` (+ v2), `bq rm -f -t` ×3, `bq ls` | dataset empty |

Also check: the solution script passes an extra `order_id` column into `ML.EVALUATE` / `ML.CONFUSION_MATRIX`
(via `$HELDOUT`). ⚠️ VERIFY-ON-GCP that extra non-feature columns are ignored there (the README versions
do not include `order_id` in those two, so students are unaffected).

## Lab 1.5 — What is India searching for? (bonus)

No fixed answers: daily sets change and expire. Check shapes and **bytes**.

| # | Command | Expected |
|---|---|---|
| 1 | `bq show --schema … international_top_rising_terms` | term, rank, percent_gain, refresh_date, week, score, country_name, country_code, region_name, region_code ⚠️ VERIFY-ON-GCP (exact column list) |
| 2 | `bq show … \| grep -A3 -E '"timePartitioning"\|"numBytes"'` | partitioned on `refresh_date` ⚠️ VERIFY-ON-GCP — **if not partitioned, every query in this lab scans the whole table; rewrite or make it a trainer demo** |
| 3 | MAX(refresh_date) last 3 days, `--dry_run` | MB, not GB. **Record the number.** |
| 4 | `LATEST=$(bq query --format=csv … \| tail -1)` ; `echo` | a date within 3 days |
| 5 | India rising, dry run then real | dry run well under 1 GB (**record it**); ≤15 rows |
| 6 | Uttarakhand, dry run then real | ≤25 rows. ⚠️ VERIFY-ON-GCP region spelled `Uttarakhand` |
| 7 | cricket filter | list or zero rows |
| 8 | Boss (a) join with `international_top_terms` | dry run < 1 GB ⚠️ VERIFY-ON-GCP (same partitioning on top_terms) |
| 9 | Boss (b) `--destination_table=$PROJECT_ID:bhooklagi_$ME.trends_uk` | **must fail** (US source → asia-south1 dataset). Note the real error text for the 😵 table |
| 10 | Clean up: `bq rm -f -t …trends_uk` ; `unset LATEST` | not found / nothing |

## All ⚠️ VERIFY-ON-GCP items

1. **1.1 step 5** — a student account gets PERMISSION_DENIED on `gcloud projects get-iam-policy` (no project-level viewer role).
2. **1.1 step 10** — `roles/bigquery.user` lets `bq ls --project_id=$PROJECT_ID` enumerate dataset names.
3. **1.2 step 3** — CSV load with an explicit `TIMESTAMP` column parses `2026-05-31 00:24:49+05:30` (UTC offset).
4. **1.2 step 9** — load URI wildcard at the end of the object name (`orders_2026-05-*`).
5. **1.2 step 10** — BigQuery Studio panel names "Job history" → "Personal history".
6. **1.3 step 2** — Data Studio URL in 2026 (`datastudio.google.com`) and whether `lookerstudio.google.com` redirects.
7. **1.3 step 4** — menu path Resource → Manage added data sources, and the field type "Numeric → Percent".
8. **1.3 step 9** — the date range control uses `order_date` without extra setup.
9. **1.3 boss** — where "Blend data" lives in the 2026 UI.
10. **1.4 step 3** — BOOL label column accepted by `LOGISTIC_REG` (and training time on ~74k rows).
11. **1.4 step 3** — `bq ls --models`.
12. **1.4 steps 7–8** — `predicted_is_late_probs.label` is BOOL; confusion-matrix column names for a BOOL label.
13. **1.4 solution** — extra `order_id` column accepted by ML.EVALUATE / ML.CONFUSION_MATRIX.
14. **1.5 step 1** — exact column list of `international_top_rising_terms`.
15. **1.5 step 1–2** — table partitioned by `refresh_date` (cost of every query depends on it).
16. **1.5 step 4** — region name spelling `Uttarakhand`.
17. **1.5 boss** — `international_top_terms` has the same columns/partitioning.
18. **All labs, 📌 lines** — exam section names (PDE "Designing for security and compliance", "Preparing data
    for visualization"; PMLE "Architecting low-code AI solutions → Developing ML models by using BigQuery ML")
    still match the current exam guides.
19. **Error texts in the 😵 tables** were written from memory; replace any that differ with the real text you see.

## Notes for the content owner

- `labs/data/menu_items.csv` has **897** items (898 lines with header), but `STORY.md` §5 says "~1,450".
  The Day 1 guides do not quote either number; fix `STORY.md` or the generator.
- Day 1 tables are prefixed `day1_` and the model is `late_model_day1`, so they never collide with the
  Day 2 names in `STORY.md` §7 (`orders`, `late_model`). Lab 1.4's clean-up drops them and keeps the dataset.
- Neither `shared` nor the trainer setup loads an `orders` table; Day 1 loads orders from the bucket itself.
