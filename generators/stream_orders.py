#!/usr/bin/env python3
"""Replay BhookLagi's DPL final night into Pub/Sub.

The CSV holds real clock times from 31 May 2026. This script replays them in order,
compressed by --speed (default 60x, so one minute of match time takes one second).

  pip install --quiet google-cloud-pubsub
  python3 stream_orders.py --project $PROJECT_ID --topic orders-live-$ME --file orders_2026-05-31.csv

Add --dry-run first: it prints messages instead of publishing, and costs nothing.
Stop any time with Ctrl-C.
"""
import argparse
import csv
import json
import signal
import sys
import time
from datetime import datetime

RUNNING = True


def stop(_sig, _frm):
    global RUNNING
    RUNNING = False
    print("\nstopping…")


signal.signal(signal.SIGINT, stop)


def parse_ts(value):
    # '2026-05-31 20:14:07+05:30'
    return datetime.fromisoformat(value.replace(" ", "T"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--topic", required=True)
    ap.add_argument("--file", required=True, help="orders_2026-05-31.csv")
    ap.add_argument("--speed", type=float, default=60.0, help="60 = 1 match-minute per second")
    ap.add_argument("--from-hour", type=int, default=19, help="skip everything before this hour")
    ap.add_argument("--limit", type=int, default=0, help="stop after N messages (0 = all)")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    with open(args.file, newline="", encoding="utf-8") as fh:
        rows = [r for r in csv.DictReader(fh) if parse_ts(r["order_ts"]).hour >= args.from_hour]
    rows.sort(key=lambda r: r["order_ts"])
    if not rows:
        sys.exit(f"no rows at or after hour {args.from_hour} in {args.file}")
    print(f"{len(rows)} orders to replay, {args.speed:g}x speed "
          f"({rows[0]['order_ts']} → {rows[-1]['order_ts']})")

    publisher = topic_path = None
    if not args.dry_run:
        from google.cloud import pubsub_v1
        publisher = pubsub_v1.PublisherClient()
        topic_path = publisher.topic_path(args.project, args.topic)

    first = parse_ts(rows[0]["order_ts"])
    started = time.time()
    sent = 0
    for row in rows:
        if not RUNNING:
            break
        offset = (parse_ts(row["order_ts"]) - first).total_seconds() / args.speed
        wait = offset - (time.time() - started)
        if wait > 0:
            time.sleep(min(wait, 5.0))
        payload = {
            "order_id": row["order_id"],
            "order_ts": row["order_ts"].replace(" ", "T"),
            "customer_id": row["customer_id"],
            "restaurant_id": row["restaurant_id"],
            "area": row["area"],
            "item_count": int(row["item_count"]),
            "amount": float(row["amount"]),
            "payment_method": row["payment_method"],
            "channel": row["channel"],
            "published_at": datetime.now().astimezone().isoformat(timespec="seconds"),
        }
        if args.dry_run:
            print(json.dumps(payload))
        else:
            publisher.publish(topic_path, json.dumps(payload).encode("utf-8"), area=row["area"])
        sent += 1
        if sent % 25 == 0:
            print(f"  {sent:>5} orders sent  (match clock {row['order_ts'][11:19]})", flush=True)
        if args.limit and sent >= args.limit:
            break

    if publisher:
        publisher.stop() if hasattr(publisher, "stop") else None
    print(f"done: {sent} orders in {time.time() - started:.0f}s")


if __name__ == "__main__":
    main()
