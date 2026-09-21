#!/usr/bin/env python3
"""DE 4.3 - the student pipeline (batch, DirectRunner). Same code as the heredoc in the README.

  python3 orders_per_minute.py --input_csv orders_2026-05-31.csv --output_text out/orders_per_minute
  python3 orders_per_minute.py --input_csv orders_2026-05-31.csv \
      --output_table $PROJECT_ID:bhooklagi_$ME.orders_per_minute \
      --project $PROJECT_ID --temp_location gs://upes-de-$ME-raw/beam-tmp
"""
import argparse
import csv
import json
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
            (rows
             | "ToJson" >> beam.Map(json.dumps)
             | "WriteText" >> beam.io.WriteToText(args.output_text, file_name_suffix=".jsonl"))
        if args.output_table:
            rows | "WriteBQ" >> beam.io.WriteToBigQuery(
                args.output_table,
                schema="window_start:TIMESTAMP,area:STRING,orders:INTEGER",
                create_disposition=beam.io.BigQueryDisposition.CREATE_IF_NEEDED,
                write_disposition=beam.io.BigQueryDisposition.WRITE_TRUNCATE,
            )


if __name__ == "__main__":
    run()
