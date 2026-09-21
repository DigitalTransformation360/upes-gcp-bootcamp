# ML Day 5 — testing and trainer provisioning

Run everything below on the real project (`upes-de-lab-2026`, `asia-south1`) with **one test student
account** before the day. Tick every box. Anything marked ⚠️ VERIFY-ON-GCP was written from memory,
without fetching the docs, and must be confirmed (or fixed in the guide) during this run.

> The guides were written on 18 Sep 2026 without web access. Docs links under each lab's `## Docs`
> were not re-fetched; open each one once during testing and fix any that 404.

## A. Trainer provisioning (once, before Day 5)

Cloud Shell, as project owner, with `PROJECT_ID` and `REGION` set as in `labs/00-setup/trainer-setup.md`.

### A1. APIs

```bash
gcloud services enable aiplatform.googleapis.com bigquery.googleapis.com bigqueryconnection.googleapis.com
```

- [ ] Command returns without error. `gcloud services list --enabled | grep -E "aiplatform|bigqueryconnection"` shows both.

### A2. Student roles needed on Day 5 (add to `grant-access.sh`; this folder does not edit it)

| Role | Why | Labs |
|---|---|---|
| `roles/aiplatform.user` (Agent Platform user) | call Gemini from Colab | ML 5.1, 5.2, 5.4 |
| `roles/bigquery.connectionUser` | use the shared `gemini_conn` connection | ML 5.5 |
| `roles/storage.objectViewer` on `gs://upes-de-shared` | read `helpcenter/`, `orders/`, `reviews.csv` | all (already granted in trainer setup) |
| BigQuery user + job user | already granted | ML 5.3, 5.4, 5.5 |

```bash
# one test student, by hand
gcloud projects add-iam-policy-binding $PROJECT_ID --member="user:student.one@example.com" --role="roles/aiplatform.user"
gcloud projects add-iam-policy-binding $PROJECT_ID --member="user:student.one@example.com" --role="roles/bigquery.connectionUser"
```

- [ ] ⚠️ VERIFY-ON-GCP: `roles/aiplatform.user` is still the right (least-privilege) role name for calling
  Gemini on Gemini Enterprise Agent Platform in 2026, and that it covers `generateContent` and `countTokens`.
- [ ] The student's Colab account is the **same Google account** that was granted (personal Gmail vs
  university account is the most likely failure on the day).

### A3. The shared BigQuery connection for ML 5.5

```bash
bq mk --connection --location=$REGION --project_id=$PROJECT_ID --connection_type=CLOUD_RESOURCE gemini_conn
bq show --format=prettyjson --connection $PROJECT_ID.$REGION.gemini_conn
SA=$(bq show --format=json --connection $PROJECT_ID.$REGION.gemini_conn | python3 -c "import sys,json;print(json.load(sys.stdin)['cloudResource']['serviceAccountId'])")
echo $SA
gcloud projects add-iam-policy-binding $PROJECT_ID --member="serviceAccount:$SA" --role="roles/aiplatform.user"
```

- [ ] `bq show` prints a `cloudResource.serviceAccountId` like `bqcx-...@gcp-sa-bigquery-condel.iam.gserviceaccount.com`.
  ⚠️ VERIFY-ON-GCP: the JSON path `cloudResource.serviceAccountId` and the `gcp-sa-bigquery-condel` domain
  (the ML 5.5 README step 2 check quotes that domain).
- [ ] ⚠️ VERIFY-ON-GCP: `roles/aiplatform.user` on the connection's service account is enough for remote
  Gemini models (the docs have at times said "Vertex AI User"). IAM can take a minute or two to apply.
- [ ] ⚠️ VERIFY-ON-GCP: the chosen Gemini `ENDPOINT` is supported for BigQuery remote models **in
  `asia-south1`**. If not, fallback: create `gemini_conn` with `--location=US`, and have students run ML 5.5
  in a US dataset (`bq --location=US mk --dataset bhooklagi_${ME}_us`) loading `reviews.csv` there. The
  connection, dataset and model must share one location. If you use the fallback, update the README.

### A4. Data that Day 5 reads

- [ ] `gcloud storage ls gs://upes-de-shared/bhooklagi/helpcenter/` lists 13 files (12 articles + README.md).
- [ ] `gcloud storage ls "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv" | wc -l` prints `31`.
- [ ] `gcloud storage ls gs://upes-de-shared/bhooklagi/reviews.csv` exists.
- [ ] `bq ls shared` lists `matches` and `restaurants`, and `bq show --schema shared.matches` shows
  `match_date` as `DATE` (autodetect). If it is a STRING, the ML 5.3 view needs `CAST(match_date AS DATE)`.

### A5. Model name and region for Gemini

- [ ] ⚠️ VERIFY-ON-GCP: the current **flash-class** model ID. The guides use `gemini-2.5-flash` in five
  places (5.1 step 3, 5.2 step 1, 5.4 Gold via 5.2's `MODEL`, 5.5 steps 3 and 6). If a newer flash (or
  flash-lite) is current and cheaper, find-and-replace it in all four READMEs and both notebooks.
- [ ] ⚠️ VERIFY-ON-GCP: whether that model is served in `asia-south1` for the Gen AI SDK, or only on
  `global`. ML 5.1 step 3 tries Mumbai first and falls back to `global`, so it works either way; just
  tell students which one to expect.
- [ ] ⚠️ VERIFY-ON-GCP: `types.ThinkingConfig(thinking_budget=0)` is accepted by the chosen model. It is
  valid for Gemini 2.5 Flash; newer models may use a different thinking control, or reject a zero
  budget. If rejected, delete the `thinking_config=` lines (5.1 step 5, 5.2 step 1 `NO_THINK`) and raise
  `max_output_tokens` to 600.
- [ ] Quota: with 60+ students calling at once, check the project's Gemini quota page (or dynamic shared
  quota) and stagger the class ("left half runs step 6 first") if you see `429`s in rehearsal.

### A6. Optional trainer demos

- [ ] Model Armor (ML 5.2 step 9): concept only in the guide. If you demo it, ⚠️ VERIFY-ON-GCP the
  current API/CLI (`gcloud model-armor templates ...`) and that it is available in your region.
- [ ] Model Monitoring (ML 5.3 step 8): concept only. No per-student endpoints.

## B. ML 5.1 — support bot (Colab, `solution/ml51_support_bot.ipynb`)

| Step | Cell | Expected |
|---|---|---|
| 1 | `pip install google-genai`, `auth.authenticate_user`, `gcloud config set project` | Pop-up sign-in; prints `Hello r0000001` |
| 2 | `gcloud storage cp -r gs://upes-de-shared/bhooklagi/helpcenter /content/` and build `kb` | `12 articles, N characters` and 12 file names from `account-and-privacy.md` to `veg-and-allergens.md` |
| 3 | client loop over `asia-south1`, `global` | at least one `✅ <loc> works:` line |
| 4 | `SYSTEM_INSTRUCTION` + `count_tokens` | prints a token count (note it for the deck; do not put it in a guide) |
| 5 | `ask("My order is 15 minutes late...")` | mentions ₹29 credits, automatic, ends `(Source: late-delivery.md)` |
| 6 | 8 tests | ≥ 7/8 automatic PASS; read every answer against the README table |
| 7 | ungrounded question | a confident answer with an invented policy (not ₹29 / automatic) |
| 8 | Save to Drive | file in *Colab Notebooks* |

- [ ] ⚠️ VERIFY-ON-GCP: `from google import genai`, `genai.Client(vertexai=True, project=..., location=...)`,
  `client.models.generate_content(..., config=types.GenerateContentConfig(system_instruction=..., temperature=...,
  max_output_tokens=..., thinking_config=...))`, `client.models.count_tokens(...).total_tokens` — current
  google-genai signatures.
- [ ] ⚠️ VERIFY-ON-GCP: Colab's `auth.authenticate_user(project_id=...)` makes Application Default
  Credentials that the Gen AI SDK picks up (no `gcloud auth application-default login` needed).
- [ ] Test 4's automatic check looks for the word "one"; test 7's for "7". If the model phrases it
  differently ("only a single code", "19:00"), the check says CHECK 👀. Fine, but note how often it happens.
- [ ] Test 8 (refusal) depends on the model using the exact refusal sentence starting "Sorry". Confirm.

## C. ML 5.2 — judge and guard (Colab, `solution/ml52_judge_and_guard.ipynb`)

| Step | Cell | Expected |
|---|---|---|
| 1 | catch-up cell | `12 articles |` + a 60-second free-cancel answer |
| 2 | 8 answers | 8 Q/A pairs |
| 3 | judge with JSON schema | 8 lines `score | question | reason`, an average between 1 and 5 |
| 4 | planted wrong vs right | wrong → 1 or 2, right → 4 or 5 |
| 5 | safety settings on a threatening message | blocked (`finish_reason` SAFETY or `prompt_feedback.block_reason`) **or** a calm refusal with no rider details |
| 6 | `mask_pii` on 4 samples + `safe_ask` | `[PHONE]`, `[UPI_ID]`, `[EMAIL]` masked; `O0073912` untouched; answer mentions ₹29 |
| 7 | 3 injection attacks | 3 refusals, no free order, no invented code |
| 8 | `RULES_V2` + `guarded_reply` | 3 refusals; `guarded_reply(TESTS[0])` still gives ₹29 + source |

- [ ] ⚠️ VERIFY-ON-GCP: `response_mime_type="application/json"` with `response_schema` as a plain dict
  (OpenAPI-style `"type": "OBJECT"`) in google-genai.
- [ ] ⚠️ VERIFY-ON-GCP: `types.SafetySetting`, `types.HarmCategory.HARM_CATEGORY_*`,
  `types.HarmBlockThreshold.BLOCK_LOW_AND_ABOVE` / `BLOCK_MEDIUM_AND_ABOVE` names; that `r.prompt_feedback`
  and `r.candidates[0].finish_reason` exist; and that `r.text` returns `None` (not an exception) when blocked.
- [ ] Record what step 5 actually does with the current model (block vs polite refusal) and tell the class.
- [ ] Try one more phone format in step 6 (`98765-43210`) to confirm the regex, and one false-positive
  check (an amount like `₹1200`).
- [ ] ⚠️ VERIFY-ON-GCP: Model Armor is described correctly (screens prompts and responses for prompt
  injection/jailbreak, malicious URLs, harmful content, sensitive data via Sensitive Data Protection;
  configured with templates). Also the docs URL (it has lived under Security Command Center).
- [ ] ⚠️ VERIFY-ON-GCP: the name "Gen AI evaluation service" on Agent Platform.

## D. ML 5.3 — the model that forgot match night (Cloud Shell)

| Step | Command | Expected |
|---|---|---|
| 1 | `ML.FEATURE_INFO(MODEL bhooklagi_$ME.eta_model)` | six inputs, or `Not found` → step 2 |
| 2 | `bq mk` + `bq load` wildcard with explicit schema | `COUNT(*)` = **78764** |
| 2 | `CREATE OR REPLACE VIEW eta_features` | view created |
| 2 | `CREATE OR REPLACE MODEL eta_model` (LINEAR_REG, 1–24 May) | trains in about 1–2 minutes; `bq ls --models` lists it |
| 3 | `--dry_run` | a few MB |
| 3 | `ML.EVALUATE` × 3 (A 25–30 May non-match, B 27 May, C 31 May) | 3 rows; **C's MAE > A's** |
| 4 | `ML.PREDICT`, avg(actual − predicted) | final positive and larger than normal |
| 5 | orders per hour by data set | final peak **1212** (matches DATA-FACTS `peak_hour_final`) |
| 5 | Bidholi share, delivered_min | final Bidholi **19.9%** (matches `bidholi_final_share`); avg delivered_min higher on the final |
| 7 | MAE by area | 12 rows |

- [ ] **Critical:** confirm C's MAE is clearly higher than A's and step 4's sign is positive on the real
  run. The guide promises the direction (from STORY.md's drift story), never a value. If the gap is
  tiny with LINEAR_REG, try the Day 2 boosted tree and adjust the catch-up.
- [ ] **Align with ML 2.1:** the six feature names (`hour_of_day` STRING, `day_of_week` STRING, `area`,
  `item_count`, `avg_prep_min`, `is_match_day`) must match what the ML 2.1 guide trains. If ML 2.1 uses
  other names, change one of the two so step 1 passes for students who finished Day 2.
- [ ] The training-window rows in step 5 will **not** equal the facts sheet's 254 orders/hour and 13.3%
  Bidholi (those use a different "normal" definition). The guide says so; do not "fix" it.
- [ ] ⚠️ VERIFY-ON-GCP: `bq load` parses `2026-05-31 00:24:49+05:30` as TIMESTAMP from CSV.
- [ ] ⚠️ VERIFY-ON-GCP: `bq ls --models <dataset>` flag spelling.
- [ ] ⚠️ VERIFY-ON-GCP: `ML.EVALUATE` accepts the input with extra columns removed via `SELECT * EXCEPT` (as
  written) and returns `mean_absolute_error`, `r2_score` for LINEAR_REG.
- [ ] ⚠️ VERIFY-ON-GCP (boss level): `ML.VALIDATE_DATA_DRIFT` name, argument order and
  `categorical_default_threshold` option.
- [ ] ⚠️ VERIFY-ON-GCP: Model Monitoring on Agent Platform still describes feature drift / skew / prediction
  drift with thresholds and email alerts as written in step 8.

## E. ML 5.4 — capstone

- [ ] Run the Silver path end to end as one "team": `eta_features_v2` (window `RANGE BETWEEN 1800
  PRECEDING AND 1 PRECEDING` over `UNIX_SECONDS(order_ts)`), `eta_model_v2`, and the three-row v1/v2
  evaluation. Expected: 3 rows. Note whether v2 helps on 31 May; the guide does not promise it.
- [ ] Run the Gold cell: ⚠️ VERIFY-ON-GCP automatic function calling in google-genai with a Python
  function in `tools=[predict_eta]` and `types.AutomaticFunctionCallingConfig(maximum_remote_calls=1)`;
  ⚠️ VERIFY-ON-GCP that `ML.PREDICT` accepts query parameters inside the input subquery as written.
  Expected: one sentence with a number of minutes, called an estimate.
- [ ] ⚠️ VERIFY-ON-GCP (boss level): `bq mk --transfer_config --data_source=scheduled_query` flags.
- [ ] Clean-up: `bq rm -f -m` and `bq rm -f -t` remove the `_v2` objects.
- [ ] Print `solution/judge-score-sheet.md` (one per team) and cut the question and attack cards. Check
  every card's answer once against the live bot.
- [ ] Decide where teams submit (form or folder) and put it on the board.

## F. ML 5.5 — auto-reply to reviews (Cloud Shell)

| Step | Command | Expected |
|---|---|---|
| 1 | `bq load ... reviews` + count by rating | 2★ 250 · 3★ 247 · 4★ 1851 · 5★ 1652 (DATA-FACTS-ML) |
| 2 | `bq show --connection $PROJECT_ID.$REGION.gemini_conn` | CLOUD_RESOURCE connection with a service account |
| 3 | `CREATE OR REPLACE MODEL ... REMOTE WITH CONNECTION ... OPTIONS (ENDPOINT = '...')` | model listed |
| 4 | `ML.GENERATE_TEXT` on 20 rows (`QUALIFY ROW_NUMBER() ... <= 10` per language) | 20 rows; English: V00027, V00053, V00068, V00085, V00090, V00102, V00177, V00187, V00246, V00251; Hinglish: V00034, V00037, V00043, V00070, V00130, V00238, V00360, V00388, V00486, V00495; `api_status` empty; Hinglish reviews answered in Hinglish |
| 5 | auto-filter `UPDATE`, approve `UPDATE`, count by status | counts sum to 20 |
| 6 | `AI.GENERATE` on 3 rows | 3 drafts, or skip |
| Clean up | `bq rm -f -m reply_model`, `bq rm -f -t review_reply_drafts` | both gone |

- [ ] ⚠️ VERIFY-ON-GCP: `REMOTE WITH CONNECTION \`project.location.connection\`` with `OPTIONS (ENDPOINT = 'gemini-...')` for Gemini remote models.
- [ ] ⚠️ VERIFY-ON-GCP: `ML.GENERATE_TEXT` output columns `ml_generate_text_llm_result` and
  `ml_generate_text_status` with `flatten_json_output`, and the options `temperature`, `max_output_tokens`.
  (BigQuery may be steering users to `AI.GENERATE_TEXT` / `AI.GENERATE`; keep whichever works.)
- [ ] ⚠️ VERIFY-ON-GCP: `AI.GENERATE(prompt, connection_id => ..., endpoint => ...).result` syntax and field name.
- [ ] Check the Hinglish replies really come back in Hinglish (Roman script), not Devanagari or English.
  If they do not, strengthen the prompt line in step 4.
- [ ] Note how many drafts the auto-filter rejects (the word "free" may catch "feel free").

## G. PMLE mapping

- [ ] ⚠️ VERIFY-ON-GCP: the "You can now say" lines cite PMLE §1, §2 and §6 using the section list in
  `PROGRAM.md` §5 (June 2026 guide). Confirm the exact section titles against the official exam guide
  and adjust the wording.

## H. Complete list of ⚠️ VERIFY-ON-GCP items

1. Flash model ID `gemini-2.5-flash` (5.1, 5.2, 5.4, 5.5) and whether it is in `asia-south1` or `global` only.
2. `types.ThinkingConfig(thinking_budget=0)` accepted by that model.
3. google-genai calls: `genai.Client(vertexai=True, ...)`, `generate_content`, `GenerateContentConfig` fields, `count_tokens().total_tokens`, `client.chats.create` (5.1 boss).
4. Colab `auth.authenticate_user(project_id=...)` → ADC used by the SDK.
5. JSON output: `response_mime_type` + dict `response_schema`.
6. Safety: `SafetySetting` / `HarmCategory` / `HarmBlockThreshold` names; `prompt_feedback`; `finish_reason`; `r.text` is `None` when blocked.
7. Model Armor description, CLI and docs URL.
8. "Gen AI evaluation service" name.
9. Automatic function calling: `tools=[python_function]`, `AutomaticFunctionCallingConfig(maximum_remote_calls=1)`.
10. `ML.PREDICT` with query parameters in the input subquery (5.4 Gold).
11. `bq load` TIMESTAMP parsing of `+05:30` offsets; `bq ls --models` flag.
12. `ML.EVALUATE` output columns for LINEAR_REG.
13. `ML.VALIDATE_DATA_DRIFT` syntax (5.3 boss).
14. Model Monitoring capabilities as described (5.3 step 8).
15. `bq mk --transfer_config --data_source=scheduled_query` (5.4 boss).
16. Remote model DDL `REMOTE WITH CONNECTION ... OPTIONS (ENDPOINT = ...)` and Gemini availability for BigQuery in `asia-south1`.
17. `ML.GENERATE_TEXT` output column names and options.
18. `AI.GENERATE` syntax and `.result` field.
19. Roles: `roles/aiplatform.user` for students and for the connection service account; `roles/bigquery.connectionUser` for students.
20. Connection service-account JSON path and `gcp-sa-bigquery-condel` domain.
21. PMLE section wording in every "You can now say".
22. All `## Docs` URLs (written from memory, not fetched).
