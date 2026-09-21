#!/usr/bin/env python3
"""Bonus lab: publish REAL live Wikipedia edits into Pub/Sub.

Source: Wikimedia EventStreams (https://stream.wikimedia.org/v2/stream/recentchange).
Wikimedia asks every client to send a descriptive User-Agent, so --contact is required.

  pip install --quiet google-cloud-pubsub requests
  python3 stream_wiki_edits.py --project $PROJECT_ID --topic wiki-edits-$ME \\
      --contact "UPES GCP bootcamp lab (you@example.com)" --minutes 5
"""
import argparse
import json
import signal
import time
from datetime import datetime

import requests

STREAM = "https://stream.wikimedia.org/v2/stream/recentchange"
RUNNING = True


def stop(_sig, _frm):
    global RUNNING
    RUNNING = False
    print("\nstopping…")


signal.signal(signal.SIGINT, stop)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True)
    ap.add_argument("--topic", required=True)
    ap.add_argument("--contact", required=True, help="who to contact, goes in the User-Agent")
    ap.add_argument("--minutes", type=float, default=5.0)
    ap.add_argument("--wiki", default="", help="only this wiki, e.g. hiwiki or enwiki")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    publisher = topic_path = None
    if not args.dry_run:
        from google.cloud import pubsub_v1
        publisher = pubsub_v1.PublisherClient()
        topic_path = publisher.topic_path(args.project, args.topic)

    headers = {"User-Agent": f"UPES-GCP-bootcamp/1.0 ({args.contact})", "Accept": "text/event-stream"}
    deadline = time.time() + args.minutes * 60
    sent = 0
    print(f"streaming live edits for {args.minutes:g} minutes…")
    with requests.get(STREAM, headers=headers, stream=True, timeout=(10, 90)) as resp:
        resp.raise_for_status()
        for raw in resp.iter_lines(decode_unicode=True):
            if not RUNNING or time.time() > deadline:
                break
            if not raw or not raw.startswith("data: "):
                continue
            try:
                change = json.loads(raw[6:])
            except json.JSONDecodeError:
                continue
            if change.get("type") not in ("edit", "new"):
                continue
            if args.wiki and change.get("wiki") != args.wiki:
                continue
            payload = {
                "wiki": change.get("wiki"),
                "title": change.get("title"),
                "user": change.get("user"),
                "is_bot": bool(change.get("bot")),
                "is_minor": bool(change.get("minor")),
                "change_size": (change.get("length") or {}).get("new", 0) - (change.get("length") or {}).get("old", 0),
                "event_ts": datetime.utcfromtimestamp(change.get("timestamp", 0)).isoformat() + "Z",
                "published_at": datetime.now().astimezone().isoformat(timespec="seconds"),
            }
            if args.dry_run:
                print(json.dumps(payload, ensure_ascii=False))
            else:
                publisher.publish(topic_path, json.dumps(payload).encode("utf-8"))
            sent += 1
            if sent % 50 == 0:
                print(f"  {sent:>5} edits sent", flush=True)
    print(f"done: {sent} edits")


if __name__ == "__main__":
    main()
