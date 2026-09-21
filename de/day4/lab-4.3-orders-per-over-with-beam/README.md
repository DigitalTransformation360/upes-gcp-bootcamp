# DE 4.3 — Orders per over with Beam

> ⏱ **50 min** · 👤 Solo (+ one class-wide Dataflow job run by the trainer) · 💸 ₹0 for you · 📶 Medium · DE Day 4 · Session 3

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data and the
> ball-by-ball events are generated, not real.

## The story

Kavya (marketing) has a theory: "Every time someone hits a six, Dehradun reaches for its phone and
orders a pizza." Riya wants proof, not vibes. The final had **27 sixes in 240 balls** and **5,200
orders**. You will count orders per minute per area with Apache Beam, line them up against the ball
events, and settle it.

**By the end you will have** a Beam pipeline that runs free in Cloud Shell, a table
`bhooklagi_$ME.orders_per_minute`, the same logic running live on Dataflow (the trainer's job, one for the
whole class), and one SQL query that shows the six-then-spike pattern.

## You will build

```mermaid
flowchart LR
  subgraph S1["You: free, DirectRunner in Cloud Shell"]
    C[orders_2026-05-31.csv] --> P[Beam: parse → event time<br/>→ 1-min fixed windows<br/>→ count per area]
    P --> T1[(bhooklagi_$ME.orders_per_minute)]
  end
  subgraph S2["Trainer: ONE Dataflow job"]
    G[stream_orders.py] --> TT((orders-live-trainer)) --> DF[Dataflow: orders-per-over-trainer]
    DF --> T2[(shared.orders_per_minute_live)]
  end
  B[(bhooklagi_$ME.ball_events)] --> J{{SQL join: orders per over}}
  T1 --> J
  T2 --> J
```

## Before you start

- [ ] DE 4.2 done: `~/day4/orders_2026-05-31.csv` exists and `source ~/day4-env/bin/activate` works
- [ ] Your bucket exists: `gcloud storage ls gs://upes-de-$ME-raw` does not error
- [ ] You know the words *PCollection* (a bag of elements), *transform* (a step) and *window* (a time bucket)
      from the session

> 💸 **The budget rule for this lab:** everyone runs Beam **locally** with the DirectRunner — it costs
> nothing. Only the trainer starts a Dataflow job. Team captains launch their own **only if the trainer
> says so** (never more than 3 at once).

## Steps

### 1. Install Beam (start this first, it is slow) ⚠️ VERIFY-ON-GCP (V1)

```bash
source ~/day4-env/bin/activate && cd ~/day4
pip install --quiet "apache-beam[gcp]"
python3 -c "import apache_beam as beam; print('Beam', beam.__version__)"
```

This takes a few minutes. Read steps 2 and 3 while it runs.

✅ **Check:** it prints `Beam 2.` followed by a version number.

### 2. Write the pipeline

```bash
cat > ~/day4/orders_per_minute.py <<'EOF'
import argparse, csv, json
from datetime import datetime

import apache_beam as beam
from apache_beam.options.pipeline_options import PipelineOptions
from apache_beam.transforms import window

COLUMNS = ["order_id", "order_ts", "customer_id", "restaurant_id", "area", "item_count", "amount",
           "payment_method", "promo_code", "rider_id", "promised_min", "delivered_min", "is_late",
           "rating", "channel"]


def parse(line):
    """CSV line -> the area, stamped with the time the order was placed (event time)."""
    row = dict(zip(COLUMNS, next(csv.reader([line]))))
    ts = datetime.fromisoformat(row["order_ts"].replace(" ", "T"))
    return window.TimestampedValue(row["area"], ts.timestamp())


class AddWindowStart(beam.DoFn):
    """(area, count) + its window -> one row for BigQuery."""
    def process(self, element, win=beam.DoFn.WindowParam):
        area, orders = element
        start = win.start.to_utc_datetime().strftime("%Y-%m-%d %H:%M:%S UTC")
        yield {"window_start": start, "area": area, "orders": orders}


def run():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input_csv", required=True)
    ap.add_argument("--output_text")
    ap.add_argument("--output_table")
    args, beam_args = ap.parse_known_args()

    with beam.Pipeline(options=PipelineOptions(beam_args)) as p:
        rows = (
            p
            | "Read" >> beam.io.ReadFromText(args.input_csv, skip_header_lines=1)
            | "ParseAndStamp" >> beam.Map(parse)
            | "OneMinuteWindows" >> beam.WindowInto(window.FixedWindows(60))
            | "PairWithOne" >> beam.Map(lambda area: (area, 1))
            | "CountPerArea" >> beam.CombinePerKey(sum)
            | "AddWindowStart" >> beam.ParDo(AddWindowStart())
        )
        if args.output_text:
            (rows | "ToJson" >> beam.Map(json.dumps)
                  | "WriteText" >> beam.io.WriteToText(args.output_text, file_name_suffix=".jsonl"))
        if args.output_table:
            rows | "WriteBQ" >> beam.io.WriteToBigQuery(
                args.output_table,
                schema="window_start:TIMESTAMP,area:STRING,orders:INTEGER",
                create_disposition=beam.io.BigQueryDisposition.CREATE_IF_NEEDED,
                write_disposition=beam.io.BigQueryDisposition.WRITE_TRUNCATE)


if __name__ == "__main__":
    run()
EOF
python3 -m py_compile ~/day4/orders_per_minute.py && echo "looks fine"
```

Read it top to bottom once. The whole idea is in the six `|` lines: read → stamp each order with **when it
happened** → drop it into a 1-minute bucket → count per area → label each count with its bucket.

✅ **Check:** it prints `looks fine`.

### 3. Run it locally, to a text file ⚠️ VERIFY-ON-GCP (V12)

```bash
python3 orders_per_minute.py --input_csv orders_2026-05-31.csv --output_text out/orders_per_minute
ls out/
head -3 out/orders_per_minute-*.jsonl
```

✅ **Check:** `out/` has one or more `orders_per_minute-0000x-of-0000y.jsonl` files and each line looks
like `{"window_start": "2026-05-31 14:30:00 UTC", "area": "Bidholi", "orders": 7}`. (14:30 UTC is 20:00 IST.)

### 4. Prove nothing got lost

```bash
cat out/orders_per_minute-*.jsonl | python3 -c "import sys, json; print(sum(json.loads(l)['orders'] for l in sys.stdin))"
```

✅ **Check:** it prints `5200` — every order of 31 May landed in exactly one window.

### 5. Same pipeline, now into BigQuery ⚠️ VERIFY-ON-GCP (V2, V12)

Change **one flag**. The pipeline code does not change — that is the point of Beam.

```bash
python3 orders_per_minute.py --input_csv orders_2026-05-31.csv \
  --output_table $PROJECT_ID:bhooklagi_$ME.orders_per_minute \
  --project $PROJECT_ID --temp_location gs://upes-de-$ME-raw/beam-tmp
```

(Beam writes temp files to your bucket, then runs a free BigQuery load job.)

✅ **Check:**

```bash
bq query --use_legacy_sql=false "SELECT SUM(orders) AS total, ROUND(100 * SUM(IF(area = 'Bidholi', orders, 0)) / SUM(orders), 1) AS bidholi_pct FROM bhooklagi_$ME.orders_per_minute"
```

prints `total 5200` and `bidholi_pct 19.9` — the campus crowd, up from about 13.3% on a normal day.

### 6. Load the ball events

```bash
cat > ball_events.schema.json <<'EOF'
[
  {"name": "match_id", "type": "STRING"},  {"name": "innings", "type": "INTEGER"},
  {"name": "over", "type": "INTEGER"},     {"name": "ball", "type": "INTEGER"},
  {"name": "batter", "type": "STRING"},    {"name": "bowler", "type": "STRING"},
  {"name": "runs", "type": "INTEGER"},     {"name": "is_four", "type": "BOOLEAN"},
  {"name": "is_six", "type": "BOOLEAN"},   {"name": "is_wicket", "type": "BOOLEAN"},
  {"name": "event_ts", "type": "TIMESTAMP"}
]
EOF
bq load --source_format=NEWLINE_DELIMITED_JSON --replace \
  $PROJECT_ID:bhooklagi_$ME.ball_events gs://upes-de-shared/bhooklagi/ball_events.ndjson ./ball_events.schema.json
bq query --use_legacy_sql=false "SELECT COUNT(*) AS balls, COUNTIF(is_six) AS sixes FROM bhooklagi_$ME.ball_events"
```

✅ **Check:** `balls 240`, `sixes 27`.

### 7. The reveal: orders per over

`over` is a reserved word in SQL, so it needs backticks — and in the shell those backticks need a
backslash. Copy exactly.

```bash
bq query --use_legacy_sql=false "
WITH overs AS (
  SELECT innings, \`over\` AS over_no, MIN(event_ts) AS over_start, COUNTIF(is_six) AS sixes
  FROM bhooklagi_$ME.ball_events GROUP BY innings, over_no),
bounded AS (
  SELECT *, LEAD(over_start) OVER (ORDER BY over_start) AS next_start FROM overs),
per_over AS (
  SELECT b.innings, b.over_no, b.sixes, SUM(o.orders) AS orders,
         TIMESTAMP_DIFF(b.next_start, b.over_start, SECOND) / 60 AS minutes
  FROM bounded b JOIN bhooklagi_$ME.orders_per_minute o
    ON o.window_start >= TIMESTAMP_TRUNC(b.over_start, MINUTE) AND o.window_start < b.next_start
  WHERE b.next_start IS NOT NULL
  GROUP BY b.innings, b.over_no, b.sixes, minutes)
SELECT IF(sixes > 0, 'over with a six', 'no six') AS over_type, COUNT(*) AS overs,
       ROUND(SUM(orders) / SUM(minutes), 1) AS orders_per_minute
FROM per_over GROUP BY over_type"
```

✅ **Check:** two rows. `over with a six` has a clearly higher `orders_per_minute` than `no six` —
roughly double or more. Kavya was right. 🏏🍕

### 8. Zoom in: three minutes before vs after each six

```bash
bq query --use_legacy_sql=false "
SELECT FORMAT_TIMESTAMP('%H:%M', s.event_ts, 'Asia/Kolkata') AS six_at_ist, s.batter,
  SUM(IF(o.window_start < TIMESTAMP_TRUNC(s.event_ts, MINUTE), o.orders, 0)) AS before_3_min,
  SUM(IF(o.window_start > TIMESTAMP_TRUNC(s.event_ts, MINUTE), o.orders, 0)) AS after_3_min
FROM bhooklagi_$ME.ball_events s
JOIN bhooklagi_$ME.orders_per_minute o
  ON o.window_start BETWEEN TIMESTAMP_SUB(TIMESTAMP_TRUNC(s.event_ts, MINUTE), INTERVAL 3 MINUTE)
                        AND TIMESTAMP_ADD(TIMESTAMP_TRUNC(s.event_ts, MINUTE), INTERVAL 3 MINUTE)
WHERE s.is_six
GROUP BY six_at_ist, s.batter, s.event_ts ORDER BY s.event_ts"
```

✅ **Check:** 27 rows, one per six. For most of them `after_3_min` is bigger than `before_3_min`. The
few that are not usually sit right after another six — the spikes overlap.

### 9. Watch the trainer's Dataflow job (do not run it yourself) ⚠️ VERIFY-ON-GCP (V16)

The trainer now replays the final into `orders-live-trainer` and runs **one** Dataflow job,
`orders-per-over-trainer`, built from the same idea. The exact commands are in this lab's
`TESTING.md` for the trainer.

Console: left menu → **Dataflow** → **Jobs** → `orders-per-over-trainer`. You see the same boxes as your
code: *ReadPubSub → Parse → windows → Count → WriteBQ*. Click a box to see how many elements have passed
through it.

Then query its output. It is **streaming**, so each row is a partial count — always `SUM` it:

```bash
bq query --use_legacy_sql=false "SELECT FORMAT_TIMESTAMP('%H:%M', window_start, 'Asia/Kolkata') AS minute_ist, SUM(orders) AS orders FROM shared.orders_per_minute_live GROUP BY minute_ist ORDER BY minute_ist DESC LIMIT 5"
```

✅ **Check:** run it twice, 30 seconds apart. The latest `minute_ist` moves forward while the trainer's
replay runs. That table is being written **right now** by workers you never had to manage.

> 🧠 Why does the live job window differently? Replayed orders carry *May* timestamps, but Pub/Sub stamps
> each message with *today*. The watermark follows publish time, so May events would all count as late
> data and be dropped. The live job windows on **arrival time** (10 s) and keeps the order's own minute in
> the key. Event time vs processing time — on the exam, and in real life.

### 10. Captains only, only if the trainer says so ⚠️ VERIFY-ON-GCP (V13, V14)

```bash
gcloud storage cp gs://upes-de-shared/day4/orders_per_over.py ~/day4/
gcloud pubsub subscriptions create orders-live-trainer-$TEAM --topic=orders-live-trainer --expiration-period=1d
python3 orders_per_over.py \
  --input_subscription projects/$PROJECT_ID/subscriptions/orders-live-trainer-$TEAM \
  --output_table $PROJECT_ID:bhooklagi_$ME.orders_per_minute_live \
  --runner DataflowRunner --project $PROJECT_ID --region $REGION \
  --temp_location gs://upes-de-$ME-raw/dataflow-tmp --job_name orders-per-over-$TEAM \
  --num_workers 1 --max_num_workers 1 --machine_type e2-standard-2
```

The launcher keeps printing job status and never returns, because a streaming job never "finishes".
Once the log says the job is running, press **Ctrl-C**: that stops the launcher, **not** the job.

✅ **Check:** `gcloud dataflow jobs list --region=$REGION --status=active --filter="name:orders-per-over-$TEAM"`
shows your job as `Running` after a few minutes. **Cancel it within 15 minutes** (see Clean up).

## 🧠 Why this matters

Beam separates **what** you compute from **where** it runs: the same code ran on the DirectRunner and, with
a different runner flag, on Dataflow, which adds autoscaling, monitoring and exactly-once processing.
**Windows** turn an endless stream into finite buckets (fixed, sliding, session). The **watermark** is
Beam's guess of "event time has reached here"; data behind it is *late*, and **triggers** plus
**allowed lateness** decide what to do with it. Dataflow is the default for new pipelines; Managed
Service for Apache Spark (formerly Dataproc) is the choice when you already have Spark code.

## 🔥 Boss level

Run `orders_per_over.py` in **streaming mode locally**: make a subscription `orders-live-$ME-beam` on
your own `orders-live-$ME` topic, run the pipeline with `--input_subscription` and no `--runner`
(DirectRunner) writing to `bhooklagi_$ME.orders_per_minute_stream`, then start `stream_orders.py` in
tab 2. Hint: the local runner is slower than Dataflow; stop it with Ctrl-C when the replay ends.
Bonus: change the batch pipeline to **sliding** windows of 5 minutes every minute and explain why the
total is no longer 5,200.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `ModuleNotFoundError: No module named 'apache_beam'` | venv not active, or install still running/failed | `source ~/day4-env/bin/activate`, then re-run the `pip install` |
| `ERROR: … Could not find a version that satisfies apache-beam` | Cloud Shell's Python is newer than the latest Beam supports | Tell a mentor; use `uv`/`pyenv` for an older Python, or pair with a neighbour |
| `ValueError: Invalid GCS location: None` or `temp_location` errors | `--temp_location` missing when writing to BigQuery | Add `--temp_location gs://upes-de-$ME-raw/beam-tmp` |
| `403 … storage.objects.create` on `beam-tmp` | Wrong bucket name (`$ME` empty?) | `echo $ME`; the bucket must be your own raw bucket |
| `Syntax error: Unexpected keyword OVER` | Backslashes before the backticks around `over` got lost | Copy step 7 again exactly |
| `total` is 10400 in step 5 | You changed WRITE_TRUNCATE to WRITE_APPEND and ran twice | Put WRITE_TRUNCATE back and re-run: reruns then replace, not add |
| Captain job: `ZONE_RESOURCE_POOL_EXHAUSTED` or `Quota 'CPUS' exceeded` | Regional CPU quota is used up | Cancel your job; the trainer's shared table is enough |

## 🧹 Clean up

```bash
rm -rf ~/day4/out
gcloud storage rm -r gs://upes-de-$ME-raw/beam-tmp
# captains only:
JOB_ID=$(gcloud dataflow jobs list --region=$REGION --status=active --filter="name:orders-per-over-$TEAM" --format="value(id)")
[ -n "$JOB_ID" ] && gcloud dataflow jobs cancel $JOB_ID --region=$REGION
gcloud pubsub subscriptions delete orders-live-trainer-$TEAM --quiet
gcloud storage rm -r gs://upes-de-$ME-raw/dataflow-tmp
```

Keep `orders_per_minute` and `ball_events` — Day 5 uses them. The `rm` of `dataflow-tmp` errors for
non-captains; that is fine. **Trainer:** cancel the class job too (`TESTING.md`, *Cost and quota watch*).

## 📌 You can now say

"I built an Apache Beam pipeline with event-time windows, ran it locally and on Dataflow, and joined its
output with event data in BigQuery to prove a real-time business pattern."
Maps to: *Professional Data Engineer — Section 2: Ingesting and processing the data → Building the pipelines
(Dataflow, Apache Beam, windowing, late data)*.

## Docs

- Beam programming guide (windowing, watermarks, triggers): https://beam.apache.org/documentation/programming-guide/
- Beam Python quickstart: https://beam.apache.org/get-started/quickstart-py/
- WriteToBigQuery (Python): https://beam.apache.org/documentation/io/built-in/google-bigquery/
- Dataflow pipeline options: https://cloud.google.com/dataflow/docs/reference/pipeline-options
- Stop a Dataflow job: https://cloud.google.com/dataflow/docs/guides/stopping-a-pipeline
- Dataflow streaming and Pub/Sub: https://cloud.google.com/dataflow/docs/concepts/streaming-with-cloud-pubsub
- bq load JSON: https://cloud.google.com/bigquery/docs/loading-data-cloud-storage-json
- Reserved keywords: https://cloud.google.com/bigquery/docs/reference/standard-sql/lexical#reserved_keywords
