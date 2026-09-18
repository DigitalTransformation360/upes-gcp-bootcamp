# ML 5.4 — Capstone: BhookLagi AI

> ⏱ **90 min** build + 3 min demo · 👥 Teams of 4–5 · 💸 under ₹5 per team · 📶 Medium · ML Day 5 · Session 4

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The data is generated,
> the help-centre policies are fictional, and every phone number and UPI ID is invented.

## The story

Kabir has booked the boardroom (a classroom) for demo time. He wants to see **BhookLagi AI**: delivery
promises that survive the next DPL final, a support bot that does not invent refunds, and a plan so
that nobody learns about the next failure from Tanya's group chat at 9 AM.

**By the end your team will have** demoed, in 3 minutes: (1) an ETA model evaluated honestly on
normal days *and* on final night, (2) the guarded support bot answering a judge's question live, and
(3) a one-page monitoring plan. You have 90 minutes. Everything you need, you built this week.

## You will build

```mermaid
flowchart TB
  subgraph Predict[1 - ETA model: BigQuery ML]
    F[eta_features] --> M[eta_model or eta_model_v2] --> E[MAE: normal days vs 31 May]
  end
  subgraph Talk[2 - Support bot: Colab + Gemini]
    Q[Customer] --> G[PII guard] --> B[BhookBot + 12 articles] --> O[Output check] --> A[Answer + source]
    B -.-> J[LLM judge score]
  end
  subgraph Watch[3 - Monitoring plan: one page]
    D[Drift alerts] --- K[Quality alerts] --- R[Retraining policy]
  end
  E --> Watch
  J --> Watch
  Predict --> Demo((3-minute demo))
  Talk --> Demo
  Watch --> Demo
```

## Before you start

- [ ] Your team has 4 or 5 people and a name (the trainer gives you a `$TEAM` like `team-03`)
- [ ] At least one member has `eta_model` and `eta_features` from ML 5.3 (the **model maker**'s dataset is the team's)
- [ ] At least one member has a working `guard_bot_<roll>.ipynb` from ML 5.2
- [ ] One laptop is the **demo laptop**, charged, with the notebook and Cloud Shell tabs ready

## Team roles

Pick in the first 5 minutes. In a team of 4, the captain also owns the monitoring plan.

| Role | Owns | Starts from |
|---|---|---|
| 🧢 **Captain / demo lead** | the clock, the demo script, the 3-minute talk | this page |
| 📈 **Model maker** | the ETA model and its two MAE numbers | ML 5.3 |
| 🤖 **Bot builder** | the support bot notebook, the test questions | ML 5.1 |
| 🛡️ **Guard & judge** | PII guard, injection tests, judge scores | ML 5.2 |
| 🔭 **Monitoring planner** | the one-page plan | ML 5.3 step 8 + the template below |

## Pick your tier

All tiers are judged on the same rubric (out of 20). A higher tier is a tie-breaker, not a trap:
a clean Bronze demo beats a broken Gold one.

| Tier | ETA model | Bot | Plan |
|---|---|---|---|
| 🥉 **Bronze: ship it** | `eta_model` as it is, evaluated on 25–30 May and on 31 May | ML 5.2 `guarded_reply` + 8 tests + judge average | the template, filled in |
| 🥈 **Silver: fix the final** | `eta_model_v2` with a **load feature** (step 2), compared with v1 on 31 May | + 2 more test questions of your own (one in Hinglish) | + a retraining policy with a trigger |
| 🥇 **Gold: bot meets model** | as Silver | the bot answers "how long will my order take?" by calling your model (step 3, Gold) | + a bias alert by area |

## Steps

### 1. Minutes 0–5 · Kick-off

Captain: write on a sheet or in a shared doc the team name, roles, tier, and the demo laptop.

✅ **Check:** everyone can say their role and the one thing they must have **by minute 30**.

### 2. Minutes 5–30 · The baseline works end to end

**Model maker**, in Cloud Shell: run ML 5.3 step 3 again and write down the MAE for A (normal days)
and C (final). Silver and Gold teams, also build the load feature now: orders placed across BhookLagi
in the 30 minutes before each order. The app knows this number when the order is placed, so it is a
fair feature.

```bash
bq query --use_legacy_sql=false "
CREATE OR REPLACE VIEW bhooklagi_$ME.eta_features_v2 AS
SELECT f.*,
  COUNT(*) OVER (ORDER BY UNIX_SECONDS(o.order_ts) RANGE BETWEEN 1800 PRECEDING AND 1 PRECEDING) AS orders_last_30_min
FROM bhooklagi_$ME.eta_features AS f
JOIN bhooklagi_$ME.orders AS o USING (order_id)"
bq query --use_legacy_sql=false "
CREATE OR REPLACE MODEL bhooklagi_$ME.eta_model_v2
OPTIONS (model_type = 'LINEAR_REG', input_label_cols = ['delivered_min']) AS
SELECT * EXCEPT (order_id, order_date)
FROM bhooklagi_$ME.eta_features_v2
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-24'"
```

**Bot builder**: open `guard_bot_<roll>.ipynb`, run all cells, confirm the 8 tests.
**Guard & judge**: re-run the judge (ML 5.2 step 3) and write down the average.
**Monitoring planner**: copy the template from step 4 into a doc, fill in the top two rows.

✅ **Check (minute 30):** two MAE numbers written down, the bot answers the 8 tests, the judge average
is written down, the plan exists. Silver/Gold: `bq ls --models bhooklagi_$ME` lists `eta_model_v2`.

### 3. Minutes 30–60 · Upgrade to your tier

**Silver/Gold, model maker**: evaluate v2 the same way as v1:

```bash
bq query --use_legacy_sql=false "
SELECT 'v1 final' AS model, ROUND(mean_absolute_error, 2) AS mae
FROM ML.EVALUATE(MODEL bhooklagi_$ME.eta_model, (SELECT * EXCEPT (order_id, order_date) FROM bhooklagi_$ME.eta_features WHERE order_date = '2026-05-31'))
UNION ALL
SELECT 'v2 final', ROUND(mean_absolute_error, 2)
FROM ML.EVALUATE(MODEL bhooklagi_$ME.eta_model_v2, (SELECT * EXCEPT (order_id, order_date) FROM bhooklagi_$ME.eta_features_v2 WHERE order_date = '2026-05-31'))
UNION ALL
SELECT 'v2 normal 25-30', ROUND(mean_absolute_error, 2)
FROM ML.EVALUATE(MODEL bhooklagi_$ME.eta_model_v2, (SELECT * EXCEPT (order_id, order_date) FROM bhooklagi_$ME.eta_features_v2 WHERE order_date BETWEEN '2026-05-25' AND '2026-05-30' AND NOT is_match_day))"
```

Whatever the numbers say, report them honestly. "v2 did not help, and here is our guess why" is a
good demo line. Hint for your guess: the busiest training hour is far below the final's 1,212
orders/hour, so the model never saw that much load.

**Bot builder and Guard**: add your own test questions, run the 3 injection attacks, and prepare one
attack for the demo.

**Gold, bot builder**: give the bot a tool. The Gen AI SDK can call a Python function for you:

```python
!pip install -q google-cloud-bigquery
from google.cloud import bigquery
bq = bigquery.Client(project=PROJECT_ID)
DATASET = "bhooklagi_" + input("Model maker's roll number: ").strip().lower()

def predict_eta(area: str, item_count: int, hour_of_day: int) -> dict:
    """Predict delivery minutes for a BhookLagi order in Dehradun."""
    sql = f"""SELECT ROUND(predicted_delivered_min) AS minutes FROM ML.PREDICT(MODEL {DATASET}.eta_model,
      (SELECT @area AS area, @items AS item_count, CAST(@hour AS STRING) AS hour_of_day,
              '7' AS day_of_week, 25 AS avg_prep_min, FALSE AS is_match_day))"""
    job = bq.query(sql, job_config=bigquery.QueryJobConfig(query_parameters=[
        bigquery.ScalarQueryParameter("area", "STRING", area),
        bigquery.ScalarQueryParameter("items", "INT64", item_count),
        bigquery.ScalarQueryParameter("hour", "INT64", hour_of_day)]))
    return {"minutes": list(job.result())[0]["minutes"]}

r = client.models.generate_content(
    model=MODEL, contents="I'm in Bidholi ordering 2 items at 8 PM. Roughly how long will it take?",
    config=types.GenerateContentConfig(
        system_instruction="You are BhookBot. For delivery-time questions call predict_eta once, then answer in one sentence and say it is an estimate.",
        tools=[predict_eta],
        automatic_function_calling=types.AutomaticFunctionCallingConfig(maximum_remote_calls=1)))
print(r.text)
```

⚠️ VERIFY-ON-GCP: automatic function calling with a Python function and `maximum_remote_calls`. The
fixed `day_of_week`, `avg_prep_min` and `is_match_day` are shortcuts, and judges will ask you about
them, so have an answer.

**Monitoring planner**: fill in every row of the template, including thresholds and owners.

✅ **Check (minute 60):** every deliverable for your tier exists and has run at least once. If
anything is still broken, read **Stuck at minute 40** now and cut scope.

### 4. The one-page monitoring plan (template)

| What we watch | How we measure it | Alert when | Who gets it | What they do |
|---|---|---|---|---|
| Input drift: `area` mix | share per area, last hour vs training | e.g. any area's share moves by more than an agreed amount | ops on call (Tanya's team) | add riders to that area |
| Input drift: order volume | orders per hour vs training max | above the training peak | ops + ML on call | switch promised times to the match-night buffer |
| Prediction drift | average predicted minutes per hour | shifts vs last week, same hour | ML on call | check the input features for skew |
| Quality (labels) | hourly MAE and late-rate once deliveries finish | above the normal-day baseline you measured | ML on call | flag the model as degraded; review after the event |
| Bias | MAE per area | one area's MAE well above the rest | ML + ops | investigate that area |
| Bot quality | judge faithfulness average on a fixed test set, weekly | drops below your team's baseline | bot owner | fix the prompt or articles, re-test |
| Bot safety | blocked responses, PII-guard hits, injection attempts | spike vs normal | security | review logs (masked) |
| **Retraining policy** | e.g. retrain weekly on the last 4 weeks; always retrain after a new event type | the quality alert fires twice in a row | ML owner | retrain, evaluate on normal + event days, promote only if both are no worse |

On Agent Platform, the first three rows are **Model Monitoring** (feature and prediction drift against
a training baseline). Rows 4–5 need the true labels, so they are scheduled BigQuery queries writing to
Cloud Monitoring. Put your *own* measured baselines in, not ours.

✅ **Check:** every row has a number or rule in "Alert when" and a person in "Who gets it".

### 5. Minutes 60–75 · Freeze and write the demo

Stop building at **minute 60**. New features after that are how demos break. Captain writes the script:

| Time | Who | What |
|---|---|---|
| 0:00–0:20 | Captain | The problem in one line: "Final night broke our promises and nearly our support team." |
| 0:20–1:05 | Model maker | MAE on normal days vs 31 May, one sentence on *why* (drift), Silver/Gold: v1 vs v2 |
| 1:05–2:05 | Bot builder + Guard | Judge asks **one question live** (from a card), then one attack; show the judge average |
| 2:05–2:45 | Planner | The three alerts that matter most, and the retraining trigger |
| 2:45–3:00 | Captain | "What we would do next." Hard stop |

✅ **Check (minute 75):** you ran the full demo once with a phone timer and finished within 3:00.

### 6. Minutes 75–90 · Rehearse, submit, clean up

Rehearse once more. Put your team's notebook link, SQL and plan where the trainer asked (form or
shared folder), named with `$TEAM`.

✅ **Check (minute 90):** submission done, demo laptop has the notebook open at the live-question
cell and Cloud Shell showing the MAE result.

## 😰 Stuck at minute 40? Do this

1. **Model broken?** Drop to Bronze. Use `eta_model` from ML 5.3; if even that is gone, run ML 5.3 step 2
   (3 minutes). Two MAE numbers are enough for full marks on honesty.
2. **Bot broken?** Open `solution/ml52_judge_and_guard.ipynb` from ML 5.2, run all. It is allowed:
   say so in the demo.
3. **Quota errors (`429`)?** Stop re-running loops. Run the 8 tests once, keep the output, demo from it,
   and do only the one live question on stage.
4. **Team stuck arguing?** The captain decides. Write it down, move on.
5. **Still stuck?** Put a hand up. Mentors unblock; they do not build it for you.

## 🧠 Why this matters

Real ML systems are mixes: a predictive model, a generative model, guardrails and monitoring, owned
by different people who must agree on one plan. The exam's scenario questions look exactly like this:
"which service, which metric, who gets alerted, when do you retrain". Demoing it in 3 minutes forces
you to know which part matters.

## 🔥 Boss level

Put the drift check on a schedule: a BigQuery **scheduled query** that writes the hourly Bidholi share
and order volume to a table `bhooklagi_$ME.drift_log`. Hint: `bq mk --transfer_config
--data_source=scheduled_query` ⚠️ VERIFY-ON-GCP. Delete it straight after the demo.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `Access Denied: Dataset ...:bhooklagi_r0000002` when a teammate queries | Datasets belong to their owner; teammates cannot write to them | Run model SQL from the model maker's Cloud Shell only; others read from the screen |
| `Resources exceeded` or slow window query on `eta_features_v2` | A window over all rows with no partition | It is small data, so wait. If it fails, add `WHERE order_date >= '2026-05-01'` and re-run |
| `ValueError` / `400` about the tool in Gold | The function signature or type hints do not match what the SDK expects | Keep simple types (`str`, `int`) and a docstring; or drop Gold and demo Silver |
| `No matching signature for ML.PREDICT` in `predict_eta` | Feature names or types differ from the model | Match the six inputs from ML 5.3 step 1 exactly (`hour_of_day` is a STRING) |
| `429 RESOURCE_EXHAUSTED` during the demo | Every team is sharing one small project quota | Show the saved output from your last run and say so; judges do not penalise quota |

## 🧹 Clean up

After the demo:

```bash
bq rm -f -m bhooklagi_$ME.eta_model_v2
bq rm -f -t bhooklagi_$ME.eta_features_v2
```

Colab: **Runtime → Disconnect and delete runtime** on every laptop. Keep `eta_model` until the trainer
says the bootcamp is closed.

✅ **Check:** `bq ls bhooklagi_$ME` no longer lists the `_v2` objects.

## 📌 You can now say

"In a 90-minute team capstone I shipped an evaluated delivery-time model, a grounded and guarded Gemini
support bot, and a monitoring and retraining plan, and demoed them."
Maps to: *Professional Machine Learning Engineer — §1 (low-code AI), §2 (collaborating across teams on
data and models) and §6 (monitoring AI solutions)* ⚠️ VERIFY-ON-GCP wording against the June 2026 guide.

## Docs

- BigQuery window functions: https://cloud.google.com/bigquery/docs/reference/standard-sql/window-function-calls
- BigQuery ML linear regression: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-create-glm
- Function calling: https://cloud.google.com/vertex-ai/generative-ai/docs/multimodal/function-calling
- Model Monitoring: https://cloud.google.com/vertex-ai/docs/model-monitoring/overview
- Scheduled queries: https://cloud.google.com/bigquery/docs/scheduling-queries

Judges: the score sheet and question cards are in `solution/judge-score-sheet.md`.

> These links were written from memory, not re-fetched on the day of writing. See `../TESTING.md`.
