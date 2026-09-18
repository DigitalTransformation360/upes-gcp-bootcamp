#!/usr/bin/env python3
"""Replay the DPL final ball by ball into Pub/Sub.

Use the same --speed as stream_orders.py and start both together: the order spikes line up
with the sixes, which is the whole point of Day 3.

  pip install --quiet google-cloud-pubsub
  python3 stream_balls.py --project $PROJECT_ID --topic ball-events-$ME --file ball_events.ndjson
"""
import argparse
import json
import signal
import time
from datetime import datetime

RUNNING = True


def stop(_sig, _frm):
    global RUNNING
    RUNNING = False
    print("\nstopping…")


signal.signal(signal.SIGINT, stop)


def parse_ts(value):
    return datetime.fromisoformat(value.replace(" ", "T"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--topic", required=True)
    ap.add_argument("--file", required=True, help="ball_events.ndjson")
    ap.add_argument("--speed", type=float, default=60.0)
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    with open(args.file, encoding="utf-8") as fh:
        balls = [json.loads(line) for line in fh if line.strip()]
    balls.sort(key=lambda b: b["event_ts"])
    sixes = sum(1 for b in balls if b["is_six"])
    print(f"{len(balls)} balls, {sixes} sixes, {args.speed:g}x speed")

    publisher = topic_path = None
    if not args.dry_run:
        from google.cloud import pubsub_v1
        publisher = pubsub_v1.PublisherClient()
        topic_path = publisher.topic_path(args.project, args.topic)

    first = parse_ts(balls[0]["event_ts"])
    started = time.time()
    sent = 0
    for ball in balls:
        if not RUNNING:
            break
        offset = (parse_ts(ball["event_ts"]) - first).total_seconds() / args.speed
        wait = offset - (time.time() - started)
        if wait > 0:
            time.sleep(min(wait, 5.0))
        payload = dict(ball)
        payload["event_ts"] = ball["event_ts"].replace(" ", "T")
        payload["published_at"] = datetime.now().astimezone().isoformat(timespec="seconds")
        if args.dry_run:
            print(json.dumps(payload))
        else:
            publisher.publish(topic_path, json.dumps(payload).encode("utf-8"))
        sent += 1
        mark = "  SIX! 🏏" if ball["is_six"] else ("  WICKET" if ball["is_wicket"] else "")
        if ball["is_six"] or ball["is_wicket"] or sent % 30 == 0:
            print(f"  over {ball['over']}.{ball['ball']}  {ball['runs']} run(s){mark}", flush=True)
    print(f"done: {sent} balls in {time.time() - started:.0f}s")


if __name__ == "__main__":
    main()
