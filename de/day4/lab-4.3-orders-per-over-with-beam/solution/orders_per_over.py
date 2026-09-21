#!/usr/bin/env python3
"""DE 4.3 - Orders per minute, per area, with Apache Beam.

BATCH (everyone, free, DirectRunner in Cloud Shell) - reads the final-night CSV and uses
real event-time 1-minute fixed windows:

  python3 orders_per_over.py --input_csv orders_2026-05-31.csv --output_text out/orders_per_minute

  python3 orders_per_over.py --input_csv orders_2026-05-31.csv \
      --output_table $PROJECT_ID:bhooklagi_$ME.orders_per_minute \
      --project $PROJECT_ID --temp_location gs://upes-de-$ME-raw/beam-tmp

STREAMING (trainer's single Dataflow job, or the Boss level locally) - reads the JSON that
stream_orders.py publishes, from a Pub/Sub subscription:

  python3 orders_per_over.py --input_subscription projects/$PROJECT_ID/subscriptions/orders-live-trainer-beam \
      --output_table $PROJECT_ID:shared.orders_per_minute_live \
      --runner DataflowRunner --project $PROJECT_ID --region $REGION \
      --temp_location gs://upes-de-shared/dataflow-tmp --job_name orders-per-over-trainer \
      --num_workers 1 --max_num_workers 1

Why the streaming path windows differently: the replayed orders carry event times from
31 May 2026, but Pub/Sub stamps each message with the time it was published (today). The
watermark follows publish time, so if we re-stamped every order with its May timestamp the
runner would treat all of them as months late and drop them. So in streaming we window on
arrival time (10-second windows) and put the order's own minute in the KEY. Each output row
is a partial count; queries SUM(orders) per window_start and area. Same table shape, same SQL.
"""
import argparse
import csv
import json
import logging
from datetime import datetime, timezone

import apache_beam as beam
from apache_beam.options.pipeline_options import PipelineOptions, SetupOptions, StandardOptions
from apache_beam.transforms import window

CSV_COLUMNS = [
    "order_id", "order_ts", "customer_id", "restaurant_id", "area", "item_count", "amount",
    "payment_method", "promo_code", "rider_id", "promised_min", "delivered_min", "is_late",
    "rating", "channel",
]
BQ_SCHEMA = "window_start:TIMESTAMP,area:STRING,orders:INTEGER"
BQ_TIME = "%Y-%m-%d %H:%M:%S UTC"


def parse_csv_line(line):
    """One CSV line -> a small dict. order_ts '2026-05-31 20:14:07+05:30' -> ISO with a T."""
    values = next(csv.reader([line]))
    row = dict(zip(CSV_COLUMNS, values))
    return {"order_id": row["order_id"], "order_ts": row["order_ts"].replace(" ", "T"), "area": row["area"]}


def parse_pubsub(message_bytes):
    """One Pub/Sub message (the JSON stream_orders.py publishes) -> the same small dict."""
    data = json.loads(message_bytes.decode("utf-8"))
    return {"order_id": data["order_id"], "order_ts": data["order_ts"], "area": data["area"]}


def event_seconds(order):
    """Event time as Unix seconds. fromisoformat understands the +05:30 offset."""
    return datetime.fromisoformat(order["order_ts"]).timestamp()


def order_minute_utc(order):
    """The minute the order was placed, as a BigQuery TIMESTAMP string in UTC."""
    ts = datetime.fromisoformat(order["order_ts"]).astimezone(timezone.utc)
    return ts.replace(second=0, microsecond=0).strftime(BQ_TIME)


class AddWindowStart(beam.DoFn):
    """(area, count) + the window it belongs to -> one output row."""

    def process(self, element, win=beam.DoFn.WindowParam):
        area, orders = element
        start = win.start.to_utc_datetime()  # naive datetime, already in UTC
        yield {"window_start": start.strftime(BQ_TIME), "area": area, "orders": int(orders)}


def build_batch(p, args):
    return (
        p
        | "ReadCSV" >> beam.io.ReadFromText(args.input_csv, skip_header_lines=1)
        | "Parse" >> beam.Map(parse_csv_line)
        | "StampEventTime" >> beam.Map(lambda o: window.TimestampedValue(o, event_seconds(o)))
        | "OneMinuteWindows" >> beam.WindowInto(window.FixedWindows(args.window_seconds))
        | "KeyByArea" >> beam.Map(lambda o: (o["area"], 1))
        | "CountPerArea" >> beam.CombinePerKey(sum)
        | "AddWindowStart" >> beam.ParDo(AddWindowStart())
    )


def build_stream(p, args):
    return (
        p
        | "ReadPubSub" >> beam.io.ReadFromPubSub(subscription=args.input_subscription)
        | "Parse" >> beam.Map(parse_pubsub)
        | "TenSecondArrivalWindows" >> beam.WindowInto(window.FixedWindows(10))
        | "KeyByMinuteAndArea" >> beam.Map(lambda o: ((order_minute_utc(o), o["area"]), 1))
        | "CountPerMinuteArea" >> beam.CombinePerKey(sum)
        | "ToRow" >> beam.Map(lambda kv: {"window_start": kv[0][0], "area": kv[0][1], "orders": int(kv[1])})
    )


def main(argv=None):
    ap = argparse.ArgumentParser()
    src = ap.add_mutually_exclusive_group(required=True)
    src.add_argument("--input_csv", help="local path or gs:// path to orders_2026-05-31.csv")
    src.add_argument("--input_subscription", help="projects/<project>/subscriptions/<name>")
    ap.add_argument("--output_text", help="write JSON lines here (batch only), e.g. out/orders_per_minute")
    ap.add_argument("--output_table", help="BigQuery table, PROJECT:DATASET.TABLE")
    ap.add_argument("--window_seconds", type=int, default=60, help="batch window size (default 60)")
    args, beam_args = ap.parse_known_args(argv)
    if not args.output_text and not args.output_table:
        ap.error("give --output_text or --output_table (or both)")
    streaming = bool(args.input_subscription)
    if streaming and args.output_text:
        ap.error("--output_text is for batch runs only")

    options = PipelineOptions(beam_args)
    options.view_as(SetupOptions).save_main_session = True
    options.view_as(StandardOptions).streaming = streaming

    with beam.Pipeline(options=options) as p:
        rows = build_stream(p, args) if streaming else build_batch(p, args)

        if args.output_text:
            (rows
             | "ToJson" >> beam.Map(json.dumps)
             | "WriteText" >> beam.io.WriteToText(args.output_text, file_name_suffix=".jsonl"))

        if args.output_table:
            rows | "WriteBQ" >> beam.io.WriteToBigQuery(
                args.output_table,
                schema=BQ_SCHEMA,
                create_disposition=beam.io.BigQueryDisposition.CREATE_IF_NEEDED,
                # batch: rerunning replaces the table (idempotent); streaming: append partial counts
                write_disposition=(beam.io.BigQueryDisposition.WRITE_APPEND if streaming
                                   else beam.io.BigQueryDisposition.WRITE_TRUNCATE),
            )


if __name__ == "__main__":
    logging.getLogger().setLevel(logging.WARNING)
    main()
