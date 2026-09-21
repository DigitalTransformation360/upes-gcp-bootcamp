# DE Day 5 — Testing checklist

Run every command below on the real project (`upes-de-lab-2026`, `asia-south1`) **with a student-level
account** (the roles from `00-setup/grant-access.sh`), before delivery. The full commands are in each
lab's `README.md` and `solution/`; this file gives the order and the expected result. Tick each line,
and fix the guide wherever reality disagrees.

**Setup for the test run**

```bash
export ME=r0000001 PROJECT_ID=upes-de-lab-2026 REGION=asia-south1
gcloud config set project $PROJECT_ID
```

Numbers marked **(DATA-FACTS)** come from `labs/data/DATA-FACTS.json`. Day 5 leans on Day 2's
`bhooklagi_$ME.orders` (78,764 rows) — test on an account that has it, **and** once on a fresh
handle, because 5.3 and 5.5 tell the student to reload it from scratch.

⏱ **Budget about 3 hours for this day's test run.** The Airflow install in 5.1 alone is ~10 minutes,
and the SDP job in 5.2 and the ARIMA_PLUS training in 5.5 each take minutes of waiting.

---

## Trainer prerequisites (⚠️ VERIFY-ON-GCP — most are NOT yet in `trainer-setup.md`)

| # | Needed for | What to set up |
|---|---|---|
| P1 | DE 5.1 Path B | Service account `wf-runner@$PROJECT_ID.iam.gserviceaccount.com` with `roles/bigquery.jobUser` + `roles/bigquery.dataEditor` (project), and `roles/workflows.invoker`. Students need `roles/iam.serviceAccountUser` on it (they have the project-level role) to pass `--service-account`. Check whether "strict act-as" blocks this. |
| P2 | DE 5.1 Path B | Upload `labs/de/day5/lab-5.1-the-nightly-payout-dag/solution/payouts-workflow.yaml` to `gs://upes-de-shared/day5/payouts-workflow.yaml` — the guide copies it from there. **The guide fails at Step 9 without this.** |
| P3 | DE 5.1 Path B | Students now get `roles/workflows.editor` + `roles/cloudscheduler.admin` (added to `grant-access.sh`). Confirm a student can `gcloud workflows deploy` and `gcloud scheduler jobs create http` with the `wf-runner` OAuth SA. Enable `workflows.googleapis.com`, `workflowexecutions.googleapis.com`, `cloudscheduler.googleapis.com`. |
| P4 | DE 5.1 | Cloud Shell: ADC works without `gcloud auth application-default login`; home disk survives an `apache-airflow[google]` install (~1–2 GB). If not, the guide's `/tmp` venv note becomes the main path. |
| P5 | DE 5.2 | Enable `dlp.googleapis.com`. The SDP service agent (`service-<PROJECT_NUMBER>@dlp-api.iam.gserviceaccount.com`) needs `roles/bigquery.dataEditor` (or read on the student dataset + write for `sdp_findings`) — the storage inspection job in Step 4 fails without it. ⚠️ VERIFY the agent's exact email and whether it is auto-created on first API call. |
| P6 | DE 5.2 | `shared.customers` loaded with columns `customer_id, name, phone, email, upi_id, area, joined_on, app_version` and **6,000** rows. Confirm autodetect makes `phone` an INTEGER (the guide's Step 1 `CAST` depends on it) and `joined_on` a DATE. |
| P7 | DE 5.2 Step 8 | Trainer demo only: a policy-tag taxonomy in `asia-south1` with a `pii.phone` tag. Find where taxonomies live in the 2026 Console now that Data Catalog is shut down. |
| P8 | DE 5.3 | Decide whether a **custom BigQuery quota** (query bytes per user per day) is set — Step 7 asks the student to check. Have `gcloud billing budgets list` ready to show on screen. `gcloud components install alpha` available in Cloud Shell for the alerting policy. |
| P9 | DE 5.4 | One dataset per team, `bhooklagi_team_NN`, in `asia-south1`, every member `roles/bigquery.dataEditor` on it. Grant the Pub/Sub service agent (`service-<PROJECT_NUMBER>@gcp-sa-pubsub.iam.gserviceaccount.com`) `roles/bigquery.dataEditor` on **every team dataset** (same grant as DE 4.2, per dataset). |
| P10 | DE 5.4 | `stream_orders.py` reachable, and the DE 4.1 environment (`~/day4-env`) still present in students' Cloud Shell — the capstone assumes it. If Cloud Shell was reset, the replay tab needs the DE 4.1 install again (~2 min). |
| P11 | DE 5.5 | Confirm a student can `CREATE MODEL` in their own dataset with `roles/bigquery.user` (they own the dataset, so it should be fine) and that `holiday_region = "IN"` is accepted. |
| P12 | All | `gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv` present (5.3, 5.4, 5.5 reload from it) and `orders_2026-05-29/30/31.csv` individually (5.1 Step 7 and its Boss level). |

---

## DE 5.1 — The nightly payout DAG

Path A is Airflow in Cloud Shell; Path B is Workflows + Scheduler. **Test both** — Path B is the
fallback for the whole room.

| # | Step | Command / action | Expected |
|---|---|---|---|
| 1 | 1 | `python3 -m venv ~/airflow-venv` + `pip install "apache-airflow[google]==3.1.0" --constraint …` | Installs. ⚠️ Record the **actual minutes** and Cloud Shell's Python version; confirm a constraints file exists for that pair. If 3.1.0 has none, pick the version that does and change the guide |
| 2 | 1 | `airflow version` | Prints a version. ⚠️ Note any first-run warnings so students are not alarmed |
| 3 | 1 | `df -h ~` after install | Home not full. ⚠️ If it is, promote the `/tmp` venv note from the error table to the main steps |
| 4 | 2 | `cat > ~/airflow-env.sh` + `source` + `echo $AIRFLOW_CONN_GOOGLE_CLOUD_DEFAULT` | JSON contains the **real** project ID, not the literal `$PROJECT_ID` (the heredoc is unquoted on purpose — confirm it expands) |
| 5 | 3 | `nohup airflow standalone &`, then `tail -n 5 ~/airflow/standalone.log` | Starts. ⚠️ Check which password file Airflow 3.1 writes: `simple_auth_manager_passwords.json.generated` or `standalone_admin_password.txt` — the guide `cat`s both, keep whichever is real |
| 6 | 3 | Cloud Shell **Web Preview → port 8080**, log in as `admin` | UI opens, DAG list empty (examples off). ⚠️ Confirm web preview reaches `airflow standalone`'s bind address in 2026 (it must listen on `0.0.0.0`, not `127.0.0.1`) |
| 7 | 4 | The `cat > ~/airflow/dags/payouts_$ME.py <<'EOF'` block, then `sed`, then `python …payouts_$ME.py` | `DAG file parses`; `grep -c ME_HANDLE` prints `0`. ⚠️ Check `from airflow.sdk import DAG` is right for 3.1 and the `try/except` fallback does not mask a real error |
| 8 | 5 | `airflow dags reserialize` / `list-import-errors` / `list` / `unpause` | No import errors; `payouts_$ME` listed. ⚠️ `reserialize` is an Airflow 3 command — confirm it exists and is the right one (2.x used `airflow dags list` + a scheduler scan) |
| 9 | 5 | Refresh the UI → click the DAG → **Graph** | Five boxes in a line |
| 10 | 6 | `airflow dags trigger payouts_$ME --conf '{"day": "2026-05-31"}'` | `wait_for_file` goes to **up_for_reschedule** (light blue), nothing downstream starts. ⚠️ Confirm `--conf` params override `params={"day": …}` in Airflow 3 and that `{{ params.day }}` renders in the sensor's `object` |
| 11 | 7 | `gcloud storage cp gs://upes-de-shared/bhooklagi/orders/orders_2026-05-31.csv gs://upes-de-$ME-raw/incoming/` | Within ~1 min all five tasks green. ⚠️ Time it — if the sensor takes longer than `poke_interval=30`, say so in the guide |
| 12 | 7 | `SELECT * FROM bhooklagi_$ME.payout_summary` | **One row**: `orders_delivered` = **5200**, `late_pct` = **29.21**, `riders_paid` ≤ 400 (DATA-FACTS). ⚠️ Confirm `late_pct` really rounds to 29.21 and not 29.2 |
| 13 | 7 | `SELECT SUM(deliveries) FROM bhooklagi_$ME.rider_payouts WHERE payout_day = '2026-05-31'` | **5200** — the `deliveries_reconcile` gate passed for the right reason |
| 14 | 8 | `airflow dags trigger payouts_$ME --conf '{"day": "2026-06-01"}'` | Sensor times out after ~5 min; task **failed**; downstream **upstream_failed**. Logs contain `PAGE TANYA: rider payouts FAILED`. ⚠️ Confirm a `reschedule`-mode sensor honours `timeout` and that `on_failure_callback` fires on timeout (not skipped) |
| 15 | 8 | Check the retry behaviour | The sensor does **not** retry twice on timeout (the guide says so explicitly). If it does, fix the sentence |
| 16 | 9 | `gcloud storage cp gs://upes-de-shared/day5/payouts-workflow.yaml …` | File exists — see **P2**. This is the most likely Day-5 breakage |
| 17 | 9 | `gcloud workflows deploy payouts-$ME --service-account=wf-runner@…` | Deployed. ⚠️ Student needs `actAs` on `wf-runner` (P1) |
| 18 | 9 | `gcloud workflows run payouts-$ME --data='{"day":"2026-05-31"}'` | `state: SUCCEEDED`, `result: '"payouts done for 2026-05-31"'` — confirm the YAML returns exactly that string |
| 19 | 9 | `gcloud scheduler jobs create http payouts-nightly-$ME …` then `jobs run` | Job created; a second execution appears within seconds. ⚠️ Check the escaped `--message-body='{"argument": "{\"day\": \"2026-05-31\"}"}'` survives copy-paste out of the rendered Markdown — this is a known quoting trap |
| 20 | Boss | Copy 29 + 30 May into `incoming/`, trigger both days, then run 31 May again | `payout_summary` has exactly **one row per day**; re-running does not double a rider's payout |
| 21 | Clean | `pkill -f airflow`, delete scheduler job + workflow, `bq rm -f -t …orders_staging` | `gcloud scheduler jobs list` / `workflows list` show nothing with the handle. `rider_payouts` and `payout_summary` deliberately kept |

## DE 5.2 — Hide the phone numbers

| # | Step | Command | Expected |
|---|---|---|---|
| 1 | 1 | `CREATE OR REPLACE TABLE …customers AS SELECT * REPLACE (CAST(phone AS STRING) AS phone) FROM shared.customers` | **6000** rows. ⚠️ Fails if `shared.customers.phone` is already STRING — check and soften the guide's "classic" line if so |
| 2 | 2 | `content:inspect` curl with the two sample rows | `EMAIL_ADDRESS` + `PHONE_NUMBER` findings with quotes. ⚠️ Verify `PHONE_NUMBER` fires on a bare 10-digit Indian number with no country code — **if it does not, Step 2's check is wrong** and the guide needs `+91` in the sample rows |
| 3 | 2 | Same call, look for UPI | No finding for `…@bhookpay` (that is the teaching point) |
| 4 | 3 | `jq '.inspectConfig.customInfoTypes = …'` + curl | Two `BHOOKPAY_UPI_ID VERY_LIKELY` lines. ⚠️ Verify field names `customInfoTypes[].regex.pattern` and `.likelihood` |
| 5 | 4 | POST `dlpJobs` with `bigQueryOptions.rowsLimit: 1000` | `echo $JOB` prints `projects/.../locations/asia-south1/dlpJobs/i-…`. ⚠️ Verify `content:inspect` and `dlpJobs` both work at the **regional** endpoint `/v2/projects/$PROJECT_ID/locations/$REGION/…` |
| 6 | 4 | Poll the job | `"state": "DONE"` with `infoTypeStats` for all three detectors. ⚠️ Record how long it takes; if it is over ~3 min, warn the student |
| 7 | 4 | If `state: FAILED` | Read `errors[]` — almost always the SDP service agent's BigQuery rights (**P5**) |
| 8 | 5 | Findings query with `UNNEST(location.content_locations)` | Rows mapping `EMAIL_ADDRESS→email`, `PHONE_NUMBER→phone`, `BHOOKPAY_UPI_ID→upi_id`, counts ≤ 1000. ⚠️ Verify the `saveFindings` table's column path is exactly `location.content_locations[].record_location.field_id.name` |
| 9 | 6 | `CREATE OR REPLACE VIEW …customers_masked` + `LIMIT 3` | First row `C00001 · Aadhya R. · XXXXXX3255 · a***@example.com · <64 hex> · Race Course`. ✔ Matches `labs/data/customers.csv` (checked 21 Sep 2026) — you are confirming the load preserved it. Also check a one-word name does not break `SPLIT(name," ")[SAFE_OFFSET(1)]` |
| 10 | 7 | `CREATE OR REPLACE ROW ACCESS POLICY area_manager_bidholi … GRANT TO ("user:<me>")` | Created. ⚠️ Verify `gcloud config get-value account` splices in cleanly |
| 11 | 7 | Both `GROUP BY area` queries | **One row each: Bidholi** — the policy follows into the view |
| 12 | 7 | (optional, second account) Query the same table as a classmate | **Zero rows** — proves the "fails closed" surprise the guide promises |
| 13 | 9 | `bq update --set_label contains_pii:true --set_label data_owner:$ME --description …` | `bq show … | jq '{labels, description}'` shows both. ⚠️ Verify two `--set_label` flags in one command work |
| 14 | 9 | Knowledge Catalog search for `bhooklagi_$ME` | Table found with description + labels. ⚠️ Verify the 2026 Console path, label filter syntax, and **indexing delay** — if it is minutes, tell students to search a table they created earlier |
| 15 | Boss | `content:deidentify` with `cryptoDeterministicConfig` (transient key) | Returns transformed UPI values |
| 16 | Clean | `DROP ALL ROW ACCESS POLICIES`, `bq rm -f -t …sdp_findings`, `DELETE` the DLP job | `SELECT COUNT(*) FROM …customers` back to **6000**. ⚠️ `$JOB` is gone if the shell was reopened — give students `curl … /dlpJobs` + filter as a fallback |

## DE 5.3 — Who burned the budget?

| # | Step | Command | Expected |
|---|---|---|---|
| 1 | Before | `bq load … orders "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv"` (if missing) | **78764** (DATA-FACTS) |
| 2 | 1 | `JOBS_BY_USER` top-10 query | Up to 10 rows, biggest first. ⚠️ Verify `roles/bigquery.user` alone can read `JOBS_BY_USER`, and that `region-asia-south1` is the right prefix |
| 3 | 1 | On a **fresh** handle that has only just loaded data | May return very few rows — the guide assumes Days 2–4 history. Add a line for students who re-did their dataset |
| 4 | 2 | Daily spend query | One row per active day. ⚠️ Verify `total_bytes_billed` is non-null for cached jobs (it should be 0) |
| 5 | 3 | `--dry_run` on `SELECT * … WHERE area = "Bidholi"` | "will process N bytes"; record N |
| 6 | 4 | `CREATE OR REPLACE TABLE …orders_by_day PARTITION BY DATE(order_ts) CLUSTER BY area` | Created. ⚠️ Verify `PARTITION BY DATE(order_ts)` on a TIMESTAMP column is accepted (it partitions in **UTC** — the guide's Step 4 filter uses IST boundaries, so confirm the "1–2 partitions" claim is true) |
| 7 | 4 | `--dry_run` on the 4-column, date-filtered query | N much smaller than step 5's. **Record both numbers for the deck** |
| 8 | 5 | `gcloud monitoring dashboards create --config-from-file=dashboard-$ME.json` | Dashboard appears in Monitoring → Dashboards. ⚠️ Verify all three metric types exist in 2026: `query/scanned_bytes_billed`, `query/count`, `storage/stored_bytes`, and the `bigquery_dataset` resource label `dataset_id` |
| 9 | 5 | Open the dashboard | Charts render (storage chart may be empty at first — confirm how long) |
| 10 | 6 | `gcloud alpha monitoring policies create --policy-from-file=alert-$ME.json` | Policy listed + enabled. ⚠️ Verify whether `alpha` is still needed in 2026 or `gcloud monitoring policies create` is GA — the guide asks, answer it |
| 11 | 6 | Policy with no notification channel | Confirm creation succeeds **without** a channel (the guide never creates one). If a channel is mandatory, the guide needs one more step |
| 12 | 6 | Trainer's tiny-threshold demo policy | Fires an incident when the class runs a big query |
| 13 | 7 | `gcloud billing budgets list` (trainer account) | Shows the class budget — screenshot it for the slide |
| 14 | Boss | Dry run against `INFORMATION_SCHEMA.JOBS` as a student | `Access Denied` — confirm the exact error text for `solution/queries.sql` |
| 15 | Clean | Delete dashboard + policy by `displayName` filter, `bq rm -f -t …orders_by_day` | Both gone. ⚠️ Verify the `--filter="displayName='…'"` quoting works in Cloud Shell as written |

## DE 5.4 — Capstone: the DPL War Room

Test as a **team of two accounts**, not solo — most capstone failures are sharing failures.

| # | Step | Command / action | Expected |
|---|---|---|---|
| 1 | A | `export TEAM_DS=bhooklagi_${TEAM//-/_}` + `bq ls $TEAM_DS` | Both accounts see the team dataset (**P9**) |
| 2 | A | Non-captain runs a `CREATE TABLE` in `$TEAM_DS` | Succeeds — `dataEditor` is really on every member |
| 3 | B | `bq load --replace $TEAM_DS.orders_history "…orders_2026-05-*.csv"` | **78764** rows |
| 4 | C | `bq mk --table --time_partitioning_field=order_ts … orders_live` | Created with the 10-column schema. ⚠️ `amount:FLOAT` here vs `INTEGER` in batch — intentional (Pub/Sub JSON), confirm it does not confuse the gold-table SQL |
| 5 | C | `gcloud pubsub topics create` + `subscriptions create --bigquery-table … --use-table-schema` | Subscription state **ACTIVE**, not `PERMISSION_DENIED` (**P9** service-agent grant per team dataset) |
| 6 | C | `gcloud pubsub topics publish … TEST-001` | The test row lands in `orders_live` within seconds |
| 7 | C | `stream_orders.py --speed 60 --limit 300` | `orders_live` count grows. ⚠️ Time 300 messages at speed 60 and put the real duration in the brief |
| 8 | — | Minute-30 gate | `orders_history` = 78764 **and** ≥1 row in `orders_live` — reachable in 30 minutes by an average pair? Time it honestly |
| 9 | Boss | `solution/gold-tables.sql` six-then-spike | **27 bars** ✔ (27 sixes counted in `labs/data/ball_events.ndjson`, 21 Sep 2026) — confirm the SQL finds all 27 after the load |
| 10 | — | `solution/reference-chai.sh` | Runs end to end on a clean team dataset — this is the "stuck at minute 40" escape hatch and must work |
| 11 | Clean | Subscription + topic delete, transfer-config `jq` sweep, workflows loop | `gcloud pubsub subscriptions list --filter="name:orders-live-$TEAM"` prints nothing. ⚠️ Verify the `jq`/`xargs` sweep does not delete another team's scheduled query when team names are prefixes of each other (`team-1` vs `team-10`) |

## DE 5.5 — Bonus: Forecast tomorrow's rush

| # | Step | Command | Expected |
|---|---|---|---|
| 1 | 1 | `CREATE OR REPLACE TABLE …orders_hourly` (spine + counts) | Check query prints hours **744**, total **78764**, peak **1212** (DATA-FACTS). ⚠️ Verify `TIMESTAMP_TRUNC(…, HOUR, "Asia/Kolkata")` and the `GENERATE_TIMESTAMP_ARRAY` bounds give exactly 744 rows with no duplicate `hour_ts` |
| 2 | 2 | `CREATE MODEL … ARIMA_PLUS … holiday_region = "IN"` | Model created. ⚠️ Record training time; verify `holiday_region = "IN"` is accepted and `horizon = 48` with `ML.FORECAST(… 24 …)` is not a conflict |
| 3 | 2 | `bq ls bhooklagi_$ME` | `rush_forecast` listed as MODEL |
| 4 | 3 | `ML.ARIMA_EVALUATE` | Best row's `seasonal_periods` includes **DAILY**. ⚠️ **If it does not, the guide's check is wrong** — record what it actually returns and rewrite that line |
| 5 | 4 | `ML.FORECAST(… STRUCT(24 AS horizon, 0.9 AS confidence_level))` | 24 rows, `31 May 00:00` → `23:00` IST, evening highest. ⚠️ Confirm the forecast really starts at the right IST hour and not 05:30/18:30 (UTC leak) |
| 6 | 5 | Forecast vs actual join, hours 17–23 | `20:00` row: **actual = 1212**, above `high_90`, flagged `🔥 OUTSIDE BAND`. ⚠️ **Verify it is actually outside the band** — if ARIMA's band is wide enough to contain 1212, the whole lesson lands differently and the guide must say so |
| 7 | Boss | `solution/boss-xreg.sql` — `ARIMA_PLUS_XREG` with `is_match` | Runs; record whether the 20:00 gap shrinks, and put the honest answer in the trainer notes |
| 8 | Clean | `bq rm -f -m …rush_forecast`, `bq rm -f -t …orders_hourly` | Neither listed |

---

## All ⚠️ VERIFY-ON-GCP items

1. Airflow 3.1.0 + Cloud Shell's Python: constraints file exists; real install time; home-disk headroom.
2. Which password file `airflow standalone` writes in 3.1, and whether Cloud Shell Web Preview on 8080 reaches it.
3. `from airflow.sdk import DAG`, `airflow dags reserialize`, and `--conf` overriding `params` in Airflow 3.
4. `GCSObjectExistenceSensor` in `reschedule` mode honours `timeout`, fails (not skips), and fires `on_failure_callback` — and does **not** burn the two `retries`.
5. ADC in Cloud Shell for the Google provider without `application-default login`.
6. `gs://upes-de-shared/day5/payouts-workflow.yaml` staged (P2), `wf-runner` roles and `actAs` (P1), `workflows.editor` + `cloudscheduler.admin` sufficient (P3).
7. The Cloud Scheduler `--message-body` escaped JSON survives copy-paste from the rendered guide.
8. SDP: regional endpoint path, custom infoType field names, service-agent BigQuery rights (P5), `saveFindings` schema path, job duration.
9. `PHONE_NUMBER` fires on a bare 10-digit Indian mobile number with no `+91`.
10. `shared.customers` column types (P6) and that `C00001` is Aadhya Rawat, Race Course, phone ending 3255.
11. Row access policy "fails closed" for a user not named in any policy, and follows through a view.
12. Two `--set_label` flags in one `bq update`; Knowledge Catalog search path, label filter syntax and indexing delay.
13. `JOBS_BY_USER` readable with `roles/bigquery.user`; `total_bytes_billed` on cached jobs.
14. `PARTITION BY DATE(order_ts)` partitions in UTC — does the IST-bounded filter really touch only 1–2 partitions?
15. The three Monitoring metric types, the `bigquery_dataset` label name, and whether `monitoring policies create` is GA or still `alpha`.
16. An alerting policy can be created with **no** notification channel.
17. Custom BigQuery quota per user per day: set or not (P8) — Step 7 asks the student.
18. Pub/Sub service agent granted on **every** team dataset (P9); `--use-table-schema` with the FLOAT `amount`.
19. The capstone clean-up `jq`/`xargs` sweep is safe when team names are prefixes of each other.
20. ~~27 sixes in `ball_events.ndjson`~~ — ✔ confirmed locally (21 Sep 2026), only the SQL needs checking.
21. ARIMA_PLUS: `holiday_region = "IN"`, training time, `horizon`/`ML.FORECAST` interaction, `seasonal_periods` = DAILY, forecast starts on the right IST hour.
22. Whether 1212 actual really falls **outside** the 90% band at 20:00 — the punchline of 5.5.
23. Error-message wording in every "😵 When it breaks" table (paraphrased from memory; replace with the real text seen during testing).
