# DE Day 3 — Testing checklist

Run every command below on the real project (`upes-de-lab-2026`, `asia-south1`) **with a student-level
account** (the roles from `00-setup/grant-access.sh`), before delivery. The full commands are in each
lab's `README.md` and `solution/*.sh`; this file gives the order and the expected result. Tick each
line, and fix the guide wherever reality disagrees.

**Setup for the test run**

```bash
export ME=r0000001 PROJECT_ID=upes-de-lab-2026 REGION=asia-south1
gcloud config set project $PROJECT_ID
```

Numbers marked **(DATA-FACTS)** come from `labs/data/DATA-FACTS.json`. Numbers marked **(local)** were
counted from the CSV files on 18 Sep 2026 for the tester only. They are **not** quoted to students,
whose guides say "above zero" or "equal to …" instead.

---

## Trainer prerequisites (not yet in `trainer-setup.md` / `grant-access.sh` — ⚠️ VERIFY-ON-GCP)

| # | Needed for | What to set up |
|---|---|---|
| P1 | DE 3.4 Dataform | Enable `dataform.googleapis.com`. Grant students a role that can create repositories/workspaces (`roles/dataform.editor`, or `roles/dataform.admin` if editor cannot create repositories). |
| P2 | DE 3.4 Dataform | Create service account `dataform-runner@$PROJECT_ID.iam.gserviceaccount.com` with `roles/bigquery.jobUser` (project) and `roles/bigquery.dataEditor` (project, or per student dataset). Grant the Dataform service agent `service-PROJECT_NUMBER@gcp-sa-dataform.iam.gserviceaccount.com` `roles/iam.serviceAccountTokenCreator` on it. Students already have `roles/iam.serviceAccountUser` (actAs). Check whether "strict act-as mode" is on by default in 2026. |
| P3 | DE 3.4 Plan B | Enable `bigquerydatatransfer.googleapis.com`. Check a student can create a scheduled query: needs `bigquery.transfers.update` (in `roles/bigquery.admin`, **not** obviously in `roles/bigquery.user`). If students cannot, Plan B stops at "run the script by hand" and the trainer schedules one copy as a demo. |
| P4 | All labs | Confirm `gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv` and `gs://upes-de-shared/bhooklagi/orders_dirty.csv` exist (trainer-setup copies `labs/data/*` recursively). |
| P5 | DE 3.3 | Confirm `shared.restaurants` (`restaurant_id` STRING, `area` STRING) and `shared.matches` (`match_date` autodetected as DATE) types. If `match_date` is STRING, change the join to `SAFE_CAST(m.match_date AS DATE)`. |

---

## Catch-up block (identical in every lab, Step 1)

| # | Command | Expected |
|---|---|---|
| C1 | `bq show bhooklagi_$ME … \|\| bq --location=$REGION mk --dataset bhooklagi_$ME` | Creates the dataset only if missing; silent if it exists |
| C2 | `bq show bhooklagi_$ME.orders … \|\| bq --location=$REGION load … "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv" <explicit schema>` | Loads only if missing. ⚠️ Check the wildcard URI works and `order_ts` values like `2026-05-01 00:04:32+05:30` load into TIMESTAMP |
| C3 | `SELECT COUNT(*) FROM bhooklagi_$ME.orders` | **78,764** (DATA-FACTS) |
| C4 | (3.4, 3.5 only) `bq show …orders_clean \|\| CREATE TABLE … orders_clean CLUSTER BY order_id AS SELECT * FROM …orders` | 78,764 rows |

Also test C2 on a dataset that has a Day 2 `orders` table loaded with **autodetect**: later labs must
still work (types should be the same: INTEGER amount, BOOLEAN is_late, INTEGER rating).

---

## DE 3.1 — The bill saver (`lab-3.1-the-bill-saver/solution/solution.sh`)

| # | Step | Command | Expected |
|---|---|---|---|
| 1 | 1 | catch-up C1–C3 | 78,764 |
| 2 | 2 | `CREATE OR REPLACE TABLE …orders_flat AS SELECT DATE(order_ts,'Asia/Kolkata') AS order_date, * …` | Table created; `bq show` Total Rows 78764, no partitioning line |
| 3 | 3 | `CREATE OR REPLACE TABLE …orders_fast PARTITION BY order_date CLUSTER BY area AS …` | Table created; `bq show` shows DAY partitioning on `order_date`, clustered by `area` ⚠️ check exact `bq show` wording |
| 4 | 3 | `SELECT partition_id, total_rows FROM …INFORMATION_SCHEMA.PARTITIONS …` | Top row `20260531`, **5,200** (DATA-FACTS). 31 partitions in total |
| 5 | 4 | dry run of Kabir's query on `orders_flat` | "…will process N bytes"; record N (whole table's `order_date`, `area`, `amount` columns) |
| 6 | 5 | dry run on `orders_fast` | Much smaller N (one partition). Record the ratio for the deck |
| 7 | 6 | dry run `SELECT *` / `SELECT * … LIMIT 10` / `SELECT order_id, amount` | First two identical; third a fraction |
| 8 | 7 | real runs, `--nouse_cache --label=lab:de31` | Same answer from both tables; Bidholi ≈ 19.9% of 5,200 (DATA-FACTS) ⚠️ check `--label` flag syntax |
| 9 | 7 | receipts query on `` `region-asia-south1`.INFORMATION_SCHEMA.JOBS_BY_USER `` | Two rows; `fast` processed < `flat`. ⚠️ check `total_bytes_billed` minimum per query/table (10 MB?) and whether jobs appear in the view within seconds |
| 10 | 8 | `ALTER TABLE …orders_fast SET OPTIONS (require_partition_filter = TRUE)` then unfiltered dry run | Dry run **fails** with "Cannot query over table … without a filter over column(s) 'order_date' …" ⚠️ check exact text |
| 11 | Boss | dry run of `orders_x20` CREATE (20× copy) | Under 1 GB. Then real build; `area` filter should now lower bytes processed |
| 12 | Clean | `bq rm -f -t …orders_flat`, `…orders_x20` | Gone; `orders_fast` kept (used in 3.2 boss) |

## DE 3.2 — Make the dashboard instant (`lab-3.2-make-the-dashboard-instant/solution/solution.sh`)

| # | Step | Command | Expected |
|---|---|---|---|
| 1 | 1 | catch-up | 78,764 |
| 2 | 2 | same query twice with `--label=lab:de32` | Same 5 rows twice |
| 3 | 2 | receipts query (`cache_hit`, `total_bytes_processed`) | Newest `cache_hit=true`, 0 bytes; older `false` ⚠️ check labels are recorded on cached jobs |
| 4 | 3 | exact vs `APPROX_COUNT_DISTINCT` per area | 12 area rows; `diff` 0 or ±small |
| 5 | 4 | `bq cp -f …orders …orders_dash` | 78764 rows |
| 6 | 5 | `CREATE MATERIALIZED VIEW …mv_area_daily OPTIONS (enable_refresh = TRUE, refresh_interval_minutes = 30) AS SELECT DATE(order_ts,'Asia/Kolkata') AS order_date, area, COUNT(*), SUM(amount), COUNTIF(is_late), APPROX_COUNT_DISTINCT(customer_id) … GROUP BY order_date, area` | Created. ⚠️ check COUNTIF + APPROX_COUNT_DISTINCT + `DATE(ts, tz)` + GROUP BY alias are all allowed in an incremental MV |
| 7 | 5 | `SELECT SUM(orders) … WHERE order_date = '2026-05-31'` | **5,200** (DATA-FACTS) |
| 8 | 6 | dry runs: base aggregation vs MV | MV far smaller ⚠️ check whether smart tuning rewrites the base-table dry run |
| 9 | 7 | Bidholi 31 May from MV → `INSERT … 'TEST-$ME' …` → Bidholi again | Second value = first + 1, immediately ⚠️ confirm DML INSERT output format |
| 10 | 8 | Data Studio: BigQuery connector → `mv_area_daily` → time series + drop-down | Spike on 31 May ⚠️ check 2026 URL (lookerstudio.google.com vs a Data Studio domain), menu names, "Refresh data" location |
| 11 | Boss | partitioned MV on `orders_fast` (which has `require_partition_filter`) | ⚠️ record what actually happens and put the answer in the trainer notes |
| 12 | Clean | `bq rm -f -t` MV, `mv_area_daily_p`, `orders_dash` | Gone |

## DE 3.3 — Raw to gold (`lab-3.3-raw-to-gold/solution/solution.sh`)

| # | Step | Command | Expected |
|---|---|---|---|
| 1 | 1 | catch-up | 78,764 |
| 2 | 2 | `bq load --replace … orders_bronze gs://upes-de-shared/bhooklagi/orders_dirty.csv <all STRING>` | Loaded |
| 3 | 2 | `gcloud storage cat … \| wc -l` / `COUNT(*)` | 2,694 lines / **2,693** rows (local) |
| 4 | 3 | detective query | total 2,693 · distinct 2,500 · blank_area 160 · negative 118 · na_rating 94 · dd/mm dates 88 · lowercase 74 (all local, counted with duplicates) |
| 5 | 3 | peek query `LIKE '%/%' OR rating = 'NA'` | 5 rows showing `24/05/2026 …` and/or `NA` |
| 6 | 4 | `CREATE OR REPLACE TABLE …orders_silver AS …` | Created ⚠️ check `%Ez` parses `+05:30`, and the 3-arg `SAFE.PARSE_TIMESTAMP(fmt, str, 'Asia/Kolkata')` |
| 7 | 4 | silver check query | silver_rows 2,500 = distinct 2,500 (local); blank_area, negative, bad_dates, odd_payments all 0 |
| 8 | 5 | `CREATE OR REPLACE TABLE …orders_clean CLUSTER BY order_id AS … WHERE DATE(order_ts,'Asia/Kolkata') <> '2026-05-24'` | **75,265** rows (78,764 − 3,499, DATA-FACTS) |
| 9 | 6 | MERGE silver → orders_clean | "Number of affected rows: 2500" (local) ⚠️ check `bq` prints affected rows for MERGE and that `INSERT ROW` works with identical column order |
| 10 | 7 | same MERGE again | "Number of affected rows: 0" |
| 11 | 8 | MERGE Day 2 orders for 24 May | Affected rows **1,068** (local: 999 inserts + 69 ratings filled that were `NA`) |
| 12 | 8 | totals query | total **78,764**, may_24 **3,499**, revenue **39,616,354** (DATA-FACTS) |
| 13 | 8 | (solution only) `orders EXCEPT DISTINCT orders_clean` | 0 differences (local check: every cleaned dirty row equals its original once `NA` ratings are refilled) |
| 14 | 9 | `restaurant_leaderboard` + top 5 | Row count = `SELECT COUNT(*) FROM shared.restaurants` (120 in STORY.md) |
| 15 | 10 | `area_demand` + 31 May top 3 | `is_match_day` true; Bidholi `share_of_day_pct` **19.9** (DATA-FACTS `bidholi_final_share`) ⚠️ confirm it rounds to 19.9 at 1 dp |
| 16 | Boss | payment mix | UPI 61.95 · CARD 18.15 · WALLET 11.89 · COD 8.01 (DATA-FACTS) |
| 17 | Clean | `bq rm -f -t` bronze, silver | Gone; `orders_clean`, `restaurant_leaderboard`, `area_demand` kept |

## DE 3.4 — Quality gates (`lab-3.4-quality-gates/solution/dataform/`, `solution/plan-b.sh`)

| # | Step | Command / action | Expected |
|---|---|---|---|
| 1 | 1 | catch-up incl. C4 | 78,764 in `orders_clean` |
| 2 | 2 | `echo` names; Console → BigQuery → Dataform → Create repository (`bhooklagi-$ME`, `asia-south1`, `dataform-runner@…`) | Repository listed ⚠️ check menu location, the service-account field, and P1/P2 |
| 3 | 3 | Create development workspace `ws-$ME` → Initialize | `workflow_settings.yaml` + `definitions/` ⚠️ check default `dataformCoreVersion` is 3.x (the SQLX uses 3.x syntax) |
| 4 | 4 | paste 4 lines from `cat <<EOF` | Compiles with the student's dataset |
| 5 | 5 | `sources.sqlx` declaration without `schema` | Compiles ⚠️ check a declaration defaults to `defaultDataset`; if not, add `schema: "bhooklagi_…"` to the guide via an `echo` |
| 6 | 6–8 | `stg_orders.sqlx`, `assert_orders_sane.sqlx`, `area_daily.sqlx` | Compiled graph: orders_clean → stg_orders → assert_orders_sane → area_daily + 3 assertion nodes ⚠️ check `dependencies` on an assertion makes the table skip on failure |
| 7 | 9 | Start execution → All actions | All green; `bq ls` shows `stg_orders` VIEW, `area_daily` TABLE, assertion views; `final_night` **5,200** ⚠️ check assertion view names (the clean-up `awk` matches `assertions` and `assert_orders_sane`) |
| 8 | 10 | add `OR rating IS NULL`, run | `assert_orders_sane` fails, `area_daily` skipped. Remove the line → green again |
| 9 | 11 | Commit → Push to default branch → release config `nightly` (Never) → workflow config `gates-0600` (`0 6 * * *`, `Asia/Kolkata`) → Execute | Next run 06:00; manual run succeeds ⚠️ check button names, and that a release config with frequency "Never" is compiled when the workflow config runs |
| 10 | Plan B | `cat > ~/gates_$ME.sql <<EOF … EOF` + `bq query "$(cat …)"` | Script succeeds; `area_daily_sql` created |
| 11 | Plan B | failing `ASSERT … AS 'Every order must be rated'` | Error containing `Every order must be rated` ⚠️ check error format |
| 12 | Plan B | `bq --location=$REGION mk --transfer_config --data_source=scheduled_query --display_name=quality-gates-$ME --schedule="every day 00:30" --params="$(jq -n --rawfile q … '{query: $q}')"` | Transfer config created ⚠️ check `--location` as a global flag, schedule syntax, `jq --rawfile` exists in Cloud Shell's jq, and P3 |
| 13 | Plan B | `bq ls --transfer_config --transfer_location=$REGION \| grep quality-gates-$ME` | One line |
| 14 | Clean | delete workflow + release configs (Console); `bq rm -f --transfer_config <name>` via jq; `bq rm` assertion views and `area_daily_sql` | Nothing scheduled remains ⚠️ check `bq rm -f --transfer_config` accepts the full resource name |

## DE 3.5 — Share it safely (`lab-3.5-share-it-safely/solution/solution.sh`, two test accounts)

| # | Step | Command | Expected |
|---|---|---|---|
| 1 | 1 | catch-up incl. C4 | 78,764 |
| 2 | 2 | `bq --location=$REGION mk --dataset … share_$ME` | Dataset in `asia-south1` |
| 3 | 3 | `CREATE OR REPLACE VIEW share_$ME.area_summary …` + schema grep | 7 columns, no `customer_id` |
| 4 | 4 | `bq show` → `jq '.access += [{"view": …}]'` → `bq update --source` | Access list contains the view ⚠️ check `bq update --source` accepts the full `bq show` JSON (etag etc.) |
| 5 | 5 | `read -p … SAMEER` + `bq add-iam-policy-binding --member=user:$SAMEER --role=roles/bigquery.dataViewer $PROJECT_ID:share_$ME` | Binding added ⚠️ check dataset-level `bq add-iam-policy-binding` works for a dataset **owner** without project IAM rights, and where the binding shows (`bq show` access list vs `bq get-iam-policy`) |
| 6 | 6 | (buddy account) query `share_$OWNER.area_summary` for 31 May | Top 3 areas; Bidholi near the top ⚠️ confirm |
| 7 | 6 | (buddy account) `SELECT customer_id FROM bhooklagi_$OWNER.orders_clean` | `Access Denied` — confirm `roles/bigquery.user` at project level does **not** grant read on another student's dataset |
| 8 | Boss | row access policy through an authorised view | ⚠️ record behaviour |
| 9 | Clean | remove binding, `jq '.access \|= map(select(.view.datasetId != $d))'`, `bq update --source`, `bq rm -r -f -d share_$ME` | Share dataset gone; no view entries left |

**Convention note:** DE 3.5 introduces two extra shell variables, `$SAMEER` and `$OWNER`, filled by
`read -p` prompts (so no command has an edit-me placeholder). Confirm this is acceptable under
`CONVENTIONS.md` rule 1, or replace with a trainer-provided buddy list.

---

## All ⚠️ VERIFY-ON-GCP items

1. `bq query --label=lab:de31` — label flag syntax and that labels appear in `JOBS_BY_USER.labels` (also for cached jobs).
2. On-demand minimum bytes billed per query / per referenced table (10 MB?) — 3.1 Step 7 wording.
3. Dry runs give an upper bound for clustered tables (no cluster pruning in the estimate).
4. `bq show` wording for partitioning/clustering lines; `require_partition_filter` error text.
5. `INFORMATION_SCHEMA.JOBS_BY_USER` columns used (`cache_hit`, `statement_type`, `labels`, `total_bytes_billed`) and how quickly jobs appear.
6. `bq load` of `+05:30` timestamps into TIMESTAMP with an explicit schema; wildcard `gs://…/orders_2026-05-*.csv`.
7. Data Studio 2026 URL, "Create → Report", connector and menu names, "Refresh data".
8. Materialised view: `COUNTIF`, `APPROX_COUNT_DISTINCT`, `DATE(ts, 'Asia/Kolkata')` and `GROUP BY` alias allowed in an incremental MV; the exact `COUNT(DISTINCT)` error text.
9. Smart tuning visible (or not) in dry runs against the base table.
10. MV returns fresh results immediately after a DML `INSERT` into the base table.
11. Partitioned MV on a base table with `require_partition_filter = TRUE` (3.2 boss).
12. `bq query` prints "Number of affected rows" for `MERGE`; `INSERT ROW` in `MERGE`; error texts used in 3.3's table.
13. `PARSE_TIMESTAMP` `%Ez` for `+05:30`, and the 3-argument `SAFE.PARSE_TIMESTAMP`.
14. Dataform: Console location in 2026, repository creation with a custom service account ("strict act-as"), the student role needed, `dataformCoreVersion` default, declaration defaulting to `defaultDataset`, assertion view names, `dependencies` on an assertion skipping the table, workflow/release configuration UI and the "Execute" button name, incremental syntax in the boss solution.
15. Scheduled queries: student permission `bigquery.transfers.update`, `bq --location mk --transfer_config` flags, `every day 00:30` syntax, DDL scripts without `--target_dataset`, `jq --rawfile` in Cloud Shell, `bq rm -f --transfer_config <resource name>`.
16. `ASSERT … AS 'message'` error format.
17. Authorised views: `bq update --source` with the full dataset JSON, the Console menu name ("Sharing → Authorize views"), location-mismatch error text.
18. Dataset-level `bq add-iam-policy-binding` / `remove-iam-policy-binding` for a dataset owner, and where the binding is displayed.
19. Row access policies applied when reading through an authorised view (3.5 boss).
20. `shared.matches.match_date` type (DATE vs STRING) for the `area_demand` join.
21. Bidholi's 31 May share rounds to 19.9 at one decimal in `area_demand`.
22. Error-message wording in every "😵 When it breaks" table (paraphrased from memory; replace with the real text seen during testing).
