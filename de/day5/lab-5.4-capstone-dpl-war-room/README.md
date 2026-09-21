# DE 5.4 — Capstone: the DPL War Room

> ⏱ **90 min** · 👥 Teams of 4–5 · 💸 about ₹5–10 per team (keep the live replay short) · 📶 Medium · DE Day 5 · Session 4

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

## The story

It is 31 May 2026, 6:30 PM. The DPL final — Doon Dragons vs Mussoorie Mist — starts at 7:30. Last
final night BhookLagi took **5,200 orders**, peaked at **1,212 orders an hour** (a normal evening
peaks at 254), and **29.2%** of deliveries were late. Kabir has booked a room, bought samosas and
put a TV on the wall. It is blank. 📺

> **Kabir:** "I want ONE screen. Live orders. Which areas are melting. And I don't want to call
> anyone at 1 AM to make it work tomorrow. Also Riya says no phone numbers on the TV. Go."

**By minute 90 your team will have** a working War Room: data flowing in live *and* from history,
gold tables, one automated step, one protected thing, one dashboard — and a 3-minute demo.

## This is a brief, not a recipe

Days 2–5 gave you every piece. Today you decide how to put them together. There is no single right
answer, and the judges reward **a small thing that works** over a big thing that almost works.

### The five must-haves

| # | Must-have | Minimum that counts | Where you learnt it |
|---|---|---|---|
| 1 | **Ingest live + batch** | Final-night orders arriving through Pub/Sub into BigQuery *and* the month's history loaded from files | DE 2.2, DE 4.2 |
| 2 | **Model gold tables** | At least **two** gold tables Kabir would understand (e.g. `area_demand`, `restaurant_leaderboard`) | DE 3.3 |
| 3 | **Automate one step** | One thing that runs without a human: a scheduled query, a Workflow, or an Airflow DAG | DE 3.4, DE 5.1 |
| 4 | **Protect one thing** | A masked view, a row access policy, or an SDP scan with findings — shown working | DE 3.5, DE 5.2 |
| 5 | **Show one dashboard** | A Data Studio report on your gold tables that answers "which areas are melting?" | DE 3.2, DE 4.2 |

### You will build (one possible shape — yours may differ)

```mermaid
flowchart LR
  subgraph Batch
    H[upes-de-shared<br/>31 order files] -->|bq load| OH[(orders_history)]
  end
  subgraph Live
    G[stream_orders.py] --> T((orders-live-$TEAM)) -->|BigQuery subscription| OL[(orders_live)]
  end
  OH --> GOLD[(gold: area_demand<br/>restaurant_leaderboard)]
  OL --> GOLD
  S[⏰ scheduled query / Workflow / DAG] -. refreshes .-> GOLD
  C[(customers)] --> MV[customers_masked 🔒]
  GOLD --> DS[📺 Data Studio War Room]
```

## Team roles (pick in the first 5 minutes)

| Role | Owns | In a team of 4 |
|---|---|---|
| 🧭 **Captain / integrator** | The team dataset, the clock, the architecture sketch, final say on scope | Also does the demo |
| 📡 **Stream wrangler** | Topic, BigQuery subscription, running the replay | — |
| 🏗️ **Warehouse modeller** | Batch load, gold tables, SQL | — |
| 🛡️ **Guardian** | Automation + protection (must-haves 3 and 4) | — |
| 🎬 **Storyteller** | Dashboard, demo script, the cost number | Merged with Guardian |

Everyone writes SQL. Roles decide who is *accountable*, not who is allowed to type.

## Choose your difficulty

| | 🥉 **Chai** (solid) | 🥈 **Masala** (confident) | 🥇 **Tandoori** (spicy 🔥) |
|---|---|---|---|
| Live | Replay with `--limit 300` | Full final-night replay | Full replay + a live "orders in last 5 minutes" tile |
| Batch | Load all 31 files | + join to `restaurants` for names and cuisines | + load `ball_events.ndjson` too |
| Gold | `area_demand`, `restaurant_leaderboard` | + final night vs a normal evening per area (Bidholi's share jumps) | + **the six-then-spike**: orders in the 2 minutes after each six |
| Automate | Hourly scheduled query | A Workflow or your DE 5.1 DAG adapted | DAG with a quality gate that fails loudly |
| Protect | `customers_masked` view | + row access policy for one area manager | + SDP scan with the custom UPI detector |
| Dashboard | 2 charts | 4 charts, one filter by area | + alerting policy on bytes billed |

All three tiers can score **20/20**. Pick the tier you can *finish*. You can go up a tier at minute
60 if you are green; you can drop a tier any time without shame.

## The clock (90 minutes)

| Minute | What happens | ✅ Must be true at the end |
|---|---|---|
| 0–10 | Read this brief. Pick roles and tier. Sketch the architecture on paper. Everyone runs Starter kit A. | Everyone can query `$TEAM_DS` |
| 10–30 | Batch load (B). Topic + table + subscription (C). One test message. | **Minute 30:** `orders_history` has **78764** rows, and one test order is in `orders_live` |
| 30–60 | Start the replay. Build gold tables. Guardian starts automation + protection. Storyteller connects Data Studio. | **Minute 60:** live rows are arriving, two gold tables exist, the dashboard shows one chart |
| 60–75 | Automation runs once for real. Protection proven with a query. Dashboard finished. | **Minute 75: FEATURE FREEZE.** 🧊 No new features after this. Only fixes. |
| 75–85 | Rehearse the 3-minute demo twice. Write down your bytes-billed number. Clean-up plan ready. | Demo runs in under 3:00 |
| 85–90 | Buffer. Breathe. Eat the samosa. | — |

## Starter kit (the boring bits, so you can spend time on the interesting ones)

**A. Everyone: the team dataset.** Your trainer pre-created one dataset per team and gave every
member edit rights. Dataset names cannot contain `-`, so `team-01` becomes `bhooklagi_team_01`:

```bash
export TEAM_DS=bhooklagi_${TEAM//-/_}
echo $TEAM_DS
bq ls $TEAM_DS
```

✅ **Check:** every teammate sees `bhooklagi_team_NN` (your number) and `bq ls` runs without an error.
(If the dataset is missing, the captain creates it with `bq --location=$REGION mk --dataset $PROJECT_ID:$TEAM_DS`
and shares it in the Console: **BigQuery → the dataset → Sharing → Permissions → Add principal →
BigQuery Data Editor**, one teammate e-mail at a time.)

**B. Batch history** (one load, all 31 days):

```bash
bq load --location=$REGION --source_format=CSV --skip_leading_rows=1 --replace \
  $TEAM_DS.orders_history "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv" \
  order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INTEGER,amount:INTEGER,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:INTEGER,delivered_min:INTEGER,is_late:BOOLEAN,rating:INTEGER,channel:STRING
```

✅ **Check:** `SELECT COUNT(*) FROM $TEAM_DS.orders_history` returns **78764**. (It includes the
final; for "history vs tonight" comparisons, filter `DATE(order_ts, "Asia/Kolkata") < "2026-05-31"`.)

**C. Live pipe** — exactly DE 4.2, with the team names (Stream wrangler only):

```bash
bq mk --table --time_partitioning_field=order_ts --time_partitioning_type=DAY \
  $PROJECT_ID:$TEAM_DS.orders_live \
  order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INTEGER,amount:FLOAT,payment_method:STRING,channel:STRING,published_at:TIMESTAMP
# (the trainer already let the Pub/Sub service agent write into every team dataset)
gcloud pubsub topics create orders-live-$TEAM
gcloud pubsub subscriptions create orders-live-$TEAM-bq --topic=orders-live-$TEAM \
  --bigquery-table=$PROJECT_ID:$TEAM_DS.orders_live --use-table-schema \
  --message-retention-duration=1h --expiration-period=1d
gcloud pubsub topics publish orders-live-$TEAM --message='{"order_id": "TEST-001", "order_ts": "2026-05-31T18:59:00+05:30", "customer_id": "C00000", "restaurant_id": "R0000", "area": "Bidholi", "item_count": 1, "amount": 99.0, "payment_method": "UPI", "channel": "app", "published_at": "2026-05-31T18:59:00+05:30"}'
```

Replay from a Cloud Shell tab with the DE 4.1 environment (`source ~/day4-env/bin/activate && cd ~/day4`):

```bash
ls orders_2026-05-31.csv || gcloud storage cp gs://upes-de-shared/bhooklagi/orders/orders_2026-05-31.csv .
python3 stream_orders.py --project $PROJECT_ID --topic orders-live-$TEAM \
  --file orders_2026-05-31.csv --speed 60 --limit 300
```

✅ **Check:** `SELECT COUNT(*) FROM $TEAM_DS.orders_live` grows while the replay runs.

Everything after this is yours. The full reference build is in [`solution/`](solution/) — peek only
if you are stuck; the judges will ask *why* you built it the way you did.

## 😰 Stuck at minute 40? Do this

1. **Stop typing. Say out loud what is broken, in one sentence.** Half the time that fixes it.
2. **Drop a tier.** Tandoori → Masala → Chai. Nobody loses marks for the tier.
3. **Live pipe will not work?** Load `orders_2026-05-31.csv` as a batch file into `orders_live` and
   say "simulated live" in the demo. You lose 1 point, not 4.
4. **SQL error you do not understand?** Paste the *exact* error to a mentor, with the query.
5. **Automation fighting you?** A BigQuery scheduled query is one command (see `solution/reference-chai.sh`). It counts.
6. **Nothing works at minute 60?** Freeze. Demo what works and tell us what you learnt from what did
   not. An honest "here is what broke" earns points in the rubric.

## 🎤 The 3-minute demo

| Time | What you show |
|---|---|
| 0:00–0:30 | The problem in Kabir's words, and your one-line answer |
| 0:30–1:30 | The architecture (your sketch or the Mermaid) and the **dashboard, live** |
| 1:30–2:15 | The automated step running (or its last run) and the protected thing (a query that proves it) |
| 2:15–2:45 | One thing that broke and how you fixed it |
| 2:45–3:00 | Your cost: GiB billed by the team today, from `INFORMATION_SCHEMA.JOBS_BY_USER` (DE 5.3) |

Then 1 minute of questions from the judges. Every team member speaks at least once.

## 🏆 Rubric (20 points)

| Area | Points | Full marks when… |
|---|---|---|
| Live + batch ingestion | 4 | Both land in BigQuery; you can show row counts for each |
| Gold tables | 3 | Two or more clear gold tables; names and columns make sense to Kabir |
| Automation | 3 | Runs with no human; you show a real run (history, log or `payout_summary`-style proof) |
| Protection | 3 | A query proves it (masked output, filtered rows, or findings table) |
| Dashboard | 3 | Answers "which areas are melting?" in under 10 seconds of looking |
| Cost awareness | 2 | You know your bytes billed and name one thing you did to keep it low |
| Demo + teamwork | 2 | Under 3 minutes, everyone speaks, honest about what broke |
| **Deduction** | −2 | Anything still running after clean-up (subscriptions, replays, schedules) |

The judge's score sheet is in [`solution/judge-score-sheet.md`](solution/judge-score-sheet.md).

## 🧠 Why this matters

Real data engineering is rarely "do this lab". It is a vague ask, a deadline, four people, and a
pile of tools. The skill being tested here is **scoping**: turning "one screen, live, no phone
numbers" into five must-haves, agreeing who owns each, cutting what does not fit, and protecting a
working demo from last-minute heroics. That is also how the Professional Data Engineer exam's case
studies read.

## 🔥 Boss level

Tandoori teams only: prove the **six-then-spike**. Load `ball_events.ndjson`, find each six in the
final, and show orders in the 2 minutes after each six against the 2 minutes before. *Hint:* a
`JOIN` on a time range, `TIMESTAMP_ADD(event_ts, INTERVAL 2 MINUTE)`. There are **27 sixes** in the
final — your chart should have 27 bars. (Starter SQL in `solution/gold-tables.sql`.)

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `Invalid dataset ID "bhooklagi_team-01"` | Hyphens are not allowed in dataset names | Use `export TEAM_DS=bhooklagi_${TEAM//-/_}` |
| Teammates get `Access Denied` on the team dataset | The captain's GRANT did not include them | Captain re-runs the GRANT with their exact sign-in e-mail |
| Subscription state `PERMISSION_DENIED` | Pub/Sub service agent cannot write into `$TEAM_DS` | Tell a mentor: the trainer grants the service agent on team datasets (TESTING.md) |
| `orders_live` stays at 0 but no error | Replay publishing to another topic, or table schema mismatch | `--topic orders-live-$TEAM`; compare schema with DE 4.2 Step 3 |
| Scheduled query creation fails `bigquery.transfers.update` | Missing Data Transfer permission | Use a Workflow (DE 5.1 Path B) instead, or ask a mentor |
| Data Studio shows no data | It is connected to the wrong project/dataset, or the table is still empty | Edit data source → pick `$PROJECT_ID` → `$TEAM_DS` → table |

## 🧹 Clean up (everyone, after judging)

```bash
gcloud pubsub subscriptions delete orders-live-$TEAM-bq --quiet
gcloud pubsub topics delete orders-live-$TEAM --quiet
bq ls --transfer_config --transfer_location=$REGION --format=json \
  | jq -r '.[] | select(.displayName | contains("'$TEAM'")) | .name' \
  | xargs -r -n1 bq rm -f --transfer_config
for W in $(gcloud workflows list --location=$REGION --format="value(name.basename())" | grep "$TEAM"); do
  gcloud workflows delete $W --location=$REGION --quiet
done
```

(Name your scheduled query and workflow with `$TEAM` in them, or this will not find them.)

Then press **Ctrl-C** in any replay tab. The captain keeps the dataset for tomorrow's feedback
session, then runs `bq rm -r -f -d $PROJECT_ID:$TEAM_DS`.

✅ **Check:** `gcloud pubsub subscriptions list --filter="name:orders-live-$TEAM"` prints nothing.

## 📌 You can now say

"In a 90-minute team capstone I designed and shipped a live + batch pipeline on Google Cloud —
Pub/Sub, BigQuery gold tables, an automated refresh, PII protection and a live dashboard — and
presented its cost."
Maps to: *Professional Data Engineer — all five sections*, especially *Section 1: Designing data
processing systems* (the case-study style questions).

## Docs

- BigQuery subscriptions: https://cloud.google.com/pubsub/docs/bigquery
- Scheduled queries: https://cloud.google.com/bigquery/docs/scheduling-queries
- GRANT statement (dataset access with SQL): https://cloud.google.com/bigquery/docs/reference/standard-sql/data-control-language
- Data Studio + BigQuery: https://cloud.google.com/bigquery/docs/visualize-looker-studio
- Professional Data Engineer exam guide: https://cloud.google.com/learn/certification/data-engineer

> These pages were not re-fetched while writing this guide; every command is listed in `../TESTING.md`
> for a run on the real project before class.
