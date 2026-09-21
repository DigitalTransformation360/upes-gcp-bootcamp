# DE 4.2 — Live orders into BigQuery

> ⏱ **40 min** · 👤 Solo · 💸 about ₹1 · 📶 Easy–medium · DE Day 4 · Session 2

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real.

## The story

Final night, 7 PM. Arjun (operations) is on the phone: "I need to *see* the orders climbing, not read a
report tomorrow." Riya says no new servers and no pipeline code tonight. Good news: Pub/Sub can write
straight into BigQuery by itself.

**By the end you will have** every final-night order flowing from a Pub/Sub topic into
`bhooklagi_$ME.orders_live` within seconds, a `COUNT(*)` you can watch grow, and a live
orders-per-minute chart in Data Studio.

## You will build

```mermaid
flowchart LR
  G[stream_orders.py<br/>Cloud Shell tab 2] -->|JSON messages| T((orders-live-$ME))
  T --> S[orders-live-$ME-bq<br/>BigQuery subscription]
  S -->|Storage Write API| B[(bhooklagi_$ME.orders_live)]
  B --> D[Data Studio<br/>orders per minute]
  SA[Pub/Sub service agent] -. needs Data Editor on the dataset .-> B
```

## Before you start

- [ ] You did DE 4.1 step 1: `~/day4` exists and `source ~/day4-env/bin/activate` works
- [ ] `bq show bhooklagi_$ME` prints your dataset (made on Day 2). If it says *Not found*, run
      `bq --location=$REGION mk --dataset $PROJECT_ID:bhooklagi_$ME`
- [ ] Two Cloud Shell tabs open (click **+** next to the tab name). Tab 1 for queries, tab 2 for the generator

## Steps

### 1. Get the final-night orders

```bash
source ~/day4-env/bin/activate && cd ~/day4
gcloud storage cp gs://upes-de-shared/bhooklagi/orders/orders_2026-05-31.csv ~/day4/
head -2 orders_2026-05-31.csv
```

✅ **Check:** the header starts `order_id,order_ts,customer_id,restaurant_id,area,…` and the second line
is an order from 31 May 2026.

### 2. Look at what the generator will send

The table must match the **message**, not the CSV. The generator sends 10 fields and drops the rest.

```bash
python3 stream_orders.py --project $PROJECT_ID --topic orders-live-$ME \
  --file orders_2026-05-31.csv --speed 6000 --dry-run > orders_dry.txt
head -2 orders_dry.txt
```

✅ **Check:** line 1 reads `<N> orders to replay, 6000x speed (2026-05-31 19:… → 2026-05-31 23:…)`.
**Write N down.** Line 2 is JSON with exactly these keys: `order_id, order_ts, customer_id,
restaurant_id, area, item_count, amount, payment_method, channel, published_at`.

### 3. Create the table with a matching schema

```bash
cat > orders_live.schema.json <<'EOF'
[
  {"name": "order_id",       "type": "STRING",    "mode": "REQUIRED"},
  {"name": "order_ts",       "type": "TIMESTAMP", "mode": "REQUIRED"},
  {"name": "customer_id",    "type": "STRING"},
  {"name": "restaurant_id",  "type": "STRING"},
  {"name": "area",           "type": "STRING"},
  {"name": "item_count",     "type": "INTEGER"},
  {"name": "amount",         "type": "FLOAT"},
  {"name": "payment_method", "type": "STRING"},
  {"name": "channel",        "type": "STRING"},
  {"name": "published_at",   "type": "TIMESTAMP"}
]
EOF
bq mk --table \
  --time_partitioning_field=order_ts --time_partitioning_type=DAY \
  --description="DPL final night, streamed from Pub/Sub" \
  $PROJECT_ID:bhooklagi_$ME.orders_live ./orders_live.schema.json
```

✅ **Check:** `bq show --schema --format=prettyjson bhooklagi_$ME.orders_live | grep -c '"name"'` prints `10`.

> Yesterday's lesson still holds: partition on the time column, so tomorrow's dashboard queries do not
> scan the whole table.

### 4. Create the topic

```bash
gcloud pubsub topics create orders-live-$ME
```

✅ **Check:** `gcloud pubsub topics describe orders-live-$ME --format="value(name)"` prints the full topic path.

### 5. Let Pub/Sub write into your dataset ⚠️ VERIFY-ON-GCP (V8, V9, V28)

A BigQuery subscription writes as Google's **Pub/Sub service agent**, a robot account that belongs to
the project: `service-<project number>@gcp-sa-pubsub.iam.gserviceaccount.com`. It needs
**BigQuery Data Editor** on your dataset. You own your dataset, so you can grant it with SQL.

```bash
PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format="value(projectNumber)")
echo "service-$PROJECT_NUMBER@gcp-sa-pubsub.iam.gserviceaccount.com"
bq query --location=$REGION --use_legacy_sql=false \
  "GRANT \`roles/bigquery.dataEditor\` ON SCHEMA bhooklagi_$ME TO 'serviceAccount:service-$PROJECT_NUMBER@gcp-sa-pubsub.iam.gserviceaccount.com'"
```

✅ **Check:** `bq show --format=prettyjson bhooklagi_$ME | grep gcp-sa-pubsub` prints one line with the
service agent's email.

> The backslash in front of each backtick is on purpose: inside double quotes, a bare backtick means
> "run a command" to the shell. Copy the line exactly.

### 6. Create the BigQuery subscription ⚠️ VERIFY-ON-GCP (V7, V10)

```bash
gcloud pubsub subscriptions create orders-live-$ME-bq \
  --topic=orders-live-$ME \
  --bigquery-table=$PROJECT_ID:bhooklagi_$ME.orders_live \
  --use-table-schema \
  --message-retention-duration=1h \
  --expiration-period=1d
```

`--use-table-schema` tells Pub/Sub: "each message is JSON; put each key into the column with the same
name". No Dataflow, no code.

✅ **Check:** `gcloud pubsub subscriptions describe orders-live-$ME-bq --format="value(bigqueryConfig.state)"`
prints `ACTIVE`. Anything else? Jump to *When it breaks*.

### 7. Send one test order by hand ⚠️ VERIFY-ON-GCP (V6)

```bash
gcloud pubsub topics publish orders-live-$ME --message='{"order_id": "TEST-001", "order_ts": "2026-05-31T18:59:00+05:30", "customer_id": "C00000", "restaurant_id": "R0000", "area": "Bidholi", "item_count": 1, "amount": 99.0, "payment_method": "UPI", "channel": "app", "published_at": "2026-05-31T18:59:00+05:30"}'
sleep 15
bq query --use_legacy_sql=false "SELECT order_id, area, amount, order_ts FROM bhooklagi_$ME.orders_live"
```

✅ **Check:** one row, `TEST-001`, Bidholi, 99.0. The `order_ts` shows as `2026-05-31 13:29:00 UTC` —
BigQuery stores timestamps in UTC, and 18:59 IST is 13:29 UTC. Nothing is wrong.

### 8. Start the final (tab 2) ⚠️ VERIFY-ON-GCP (V2)

In **tab 2**:

```bash
source ~/day4-env/bin/activate && cd ~/day4
python3 stream_orders.py --project $PROJECT_ID --topic orders-live-$ME \
  --file orders_2026-05-31.csv --speed 60
```

✅ **Check:** every few seconds it prints `   25 orders sent  (match clock 19:0…)`, then 50, 75… The
match clock moves about a minute per second. The full replay takes about five minutes.

### 9. Watch COUNT(*) grow (tab 1)

Run this, wait 20 seconds, press ↑ and Enter to run it again. Do it four or five times.

```bash
bq query --use_legacy_sql=false "SELECT COUNT(*) AS orders_so_far, FORMAT_TIMESTAMP('%H:%M', MAX(order_ts), 'Asia/Kolkata') AS match_clock_ist, TIMESTAMP_DIFF(CURRENT_TIMESTAMP(), MAX(published_at), SECOND) AS seconds_behind FROM bhooklagi_$ME.orders_live"
```

✅ **Check:** `orders_so_far` climbs every run, `match_clock_ist` moves forward, and `seconds_behind`
stays small (a handful of seconds). When the generator prints `done:`, `orders_so_far` equals your
**N + 1** (the +1 is `TEST-001`).

### 10. Orders per minute, in SQL

```bash
bq query --use_legacy_sql=false "SELECT FORMAT_TIMESTAMP('%H:%M', TIMESTAMP_TRUNC(order_ts, MINUTE), 'Asia/Kolkata') AS minute_ist, COUNT(*) AS orders FROM bhooklagi_$ME.orders_live WHERE order_id != 'TEST-001' GROUP BY minute_ist ORDER BY orders DESC LIMIT 5"
```

✅ **Check:** five minutes that fall while the match is on (it starts at 19:30 IST), each with far more
orders than a quiet minute. Suspicious, right? Those are sixes. You will prove it in DE 4.3.

### 11. A live chart in Data Studio ⚠️ VERIFY-ON-GCP (V11, V27)

First, print the SQL with **your** dataset name already filled in:

```bash
echo "SELECT DATETIME_TRUNC(DATETIME(order_ts, 'Asia/Kolkata'), MINUTE) AS match_minute, COUNT(*) AS orders FROM $PROJECT_ID.bhooklagi_$ME.orders_live WHERE order_id != 'TEST-001' GROUP BY match_minute"
```

Copy the printed line. Then:

1. Open **Data Studio (formerly Looker Studio)** at https://lookerstudio.google.com → **Create** → **Report**.
2. Pick the **BigQuery** connector → **Custom query** → your lab project → paste the SQL → **Add**.
3. Change the chart to a **Time series**. Dimension: `match_minute`. Metric: `orders` (Sum).
4. Rerun the generator in tab 2 (step 8) for more data if you like, and use **⋮ → Refresh data** in the top bar.

✅ **Check:** a spiky line from 19:00 to midnight. The spikes are the story of the night.

## 🧠 Why this matters

A **BigQuery subscription** is the zero-code path from events to a warehouse: Pub/Sub writes each message
through the BigQuery Storage Write API, so data is queryable within seconds. It only works if the message
shape matches the table, which is why you checked the payload before writing the schema. Delivery is still
at-least-once, so real reports de-duplicate on `order_id`. When you need transforms, windows or joins in
flight, you graduate to Dataflow (next lab). BigQuery **continuous queries** are the third option: SQL that
runs forever on new rows — a concept today, because it needs a capacity reservation.

## 🔥 Boss level

Give `orders-live-$ME-bq` a **dead-letter topic** (`orders-live-$ME-dead`, with a subscription so the
dead letters are kept) and `--max-delivery-attempts=5`. Then publish a message the table cannot accept, such as
`{"order_id": "BAD", "order_ts": "not a date"}`, and find it in the dead-letter subscription. Hint:
the service agent needs publish rights on the dead-letter topic and subscribe rights on the subscription —
`gcloud` tells you exactly which.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| Step 6 fails with `PERMISSION_DENIED … service account … does not have permission` or the state is `PERMISSION_DENIED` | Step 5 did not run, or ran for a different dataset | Re-run step 5, wait a minute, then delete and recreate the subscription |
| State `SCHEMA_MISMATCH`, or rows never arrive | A table column is missing, misspelt or the wrong type for the JSON | Compare `orders_dry.txt` with `bq show --schema bhooklagi_$ME.orders_live`, recreate the table, then the subscription |
| `Access Denied: … datasets.setIamPolicy` on the GRANT | You are not the owner of `bhooklagi_$ME` (someone else made it) | Tell a mentor; they grant the role for you |
| `Not found: Dataset …:bhooklagi_…` | Dataset missing or `$ME` empty in this tab | `echo $ME`; create the dataset (see *Before you start*) |
| Count stuck at 1 after the generator ran | Generator published to another topic | Check the `--topic` value in tab 2 is `orders-live-$ME` |
| Data Studio shows old numbers | Data Studio caches query results | **⋮ → Refresh data**; set the data source's freshness to the shortest option |

## 🧹 Clean up

1. Tab 2: press **Ctrl-C** if the generator is still running.
2. Delete the subscription so nothing keeps writing. Keep the table — it is a gold table and DE 4.3 and Day 5 read it.

```bash
gcloud pubsub subscriptions delete orders-live-$ME-bq --quiet
gcloud pubsub subscriptions list --filter="name:orders-live-$ME" --format="value(name)"
```

The second command prints nothing. (Keep the topic `orders-live-$ME` for now; it costs nothing idle.)

## 📌 You can now say

"I streamed events from Pub/Sub into a partitioned BigQuery table with a BigQuery subscription and
built a live dashboard on it, with no pipeline code."
Maps to: *Professional Data Engineer — Section 2: Ingesting and processing the data (streaming ingestion)*
and *Section 4: Preparing and using data for analysis (visualisation)*.

## Docs

- BigQuery subscriptions: https://cloud.google.com/pubsub/docs/bigquery
- Create a BigQuery subscription: https://cloud.google.com/pubsub/docs/create-bigquery-subscription
- Service agents: https://cloud.google.com/iam/docs/service-agents
- BigQuery GRANT statement: https://cloud.google.com/bigquery/docs/reference/standard-sql/data-control-language
- Partitioned tables: https://cloud.google.com/bigquery/docs/partitioned-tables
- Continuous queries: https://cloud.google.com/bigquery/docs/continuous-queries-introduction
- Dead-letter topics: https://cloud.google.com/pubsub/docs/handling-failures
- Data Studio data freshness: https://support.google.com/looker-studio/answer/7020039
