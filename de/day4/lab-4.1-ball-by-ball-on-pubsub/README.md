# DE 4.1 — Ball-by-ball on Pub/Sub

> ⏱ **35 min** · 👤 Solo · 💸 less than ₹1 · 📶 Easy · DE Day 4 · Session 1

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data and the
> ball-by-ball events are generated, not real. No real team, player or match is used.

## The story

It is 31 May 2026, DPL final night: Doon Dragons vs Mussoorie Mist. Riya (CTO) wants every ball of the
final to land in BhookLagi's systems the moment it is bowled, so the app can react to sixes. Files at
midnight are too late. Tonight you stop thinking in tables and start thinking in **events**.

**By the end you will have** your own Pub/Sub topic carrying all 240 balls of the final, two
subscriptions reading the same stream independently, and your own eyes on what "at-least-once"
delivery really means.

## You will build

```mermaid
flowchart LR
  G[stream_balls.py<br/>in Cloud Shell] -->|publish| T((ball-events-$ME<br/>topic))
  T --> S1[ball-events-$ME-sub<br/>pull subscription]
  T --> S2[ball-events-$ME-scoreboard<br/>second subscription]
  S1 --> Y[you, pulling with gcloud]
  S2 --> Z[an imaginary scoreboard app]
```

## Before you start

- [ ] Cloud Shell is open and `echo $ME $PROJECT_ID $REGION` prints your roll number, the lab project and `asia-south1`
- [ ] `gcloud config get-value project` prints the lab project
- [ ] You finished DE Day 3 (not strictly needed here, but the next labs use your `bhooklagi_$ME` dataset)

> 💡 Pub/Sub is a global service: topics and subscriptions have no region. Your data still lives in
> the region nearest the publisher unless you set a message storage policy. That is why no `$REGION`
> appears in this lab — the guide is not broken.

## Steps

### 1. Make a Day 4 workspace and a Python environment ⚠️ VERIFY-ON-GCP (V1)

Day 4 has three Python scripts. Give them one clean home and one virtual environment.

```bash
mkdir -p ~/day4 && cd ~/day4
python3 -m venv ~/day4-env
source ~/day4-env/bin/activate
pip install --quiet google-cloud-pubsub requests
gcloud storage cp gs://upes-de-shared/generators/*.py ~/day4/
gcloud storage cp gs://upes-de-shared/bhooklagi/ball_events.ndjson ~/day4/
ls ~/day4
```

✅ **Check:** `ls` shows `ball_events.ndjson`, `stream_balls.py`, `stream_orders.py` and
`stream_wiki_edits.py`, and your prompt starts with `(day4-env)`.

> 🔁 Opened a new Cloud Shell tab, or Cloud Shell restarted? Run `source ~/day4-env/bin/activate && cd ~/day4` again.

### 2. Create your topic

A **topic** is a named pipe that publishers write into. It does not store anything for readers by
itself — subscriptions do that.

```bash
gcloud pubsub topics create ball-events-$ME
```

✅ **Check:** `gcloud pubsub topics list --filter="name:ball-events-$ME" --format="value(name)"` prints
`projects/…/topics/ball-events-<your roll number>`.

### 3. Create a pull subscription ⚠️ VERIFY-ON-GCP (V4)

```bash
gcloud pubsub subscriptions create ball-events-$ME-sub \
  --topic=ball-events-$ME \
  --ack-deadline=20 \
  --message-retention-duration=1h \
  --expiration-period=1d
```

What those flags mean, in human:

| Flag | Meaning |
|---|---|
| `--ack-deadline=20` | After you pull a message you have 20 seconds to say "got it" (ack), or Pub/Sub sends it again |
| `--message-retention-duration=1h` | Unacked messages wait for you for 1 hour, then they are thrown away |
| `--expiration-period=1d` | If nobody uses this subscription for a day, Pub/Sub deletes it. Our safety net for the budget |

✅ **Check:** `gcloud pubsub subscriptions describe ball-events-$ME-sub --format="value(ackDeadlineSeconds,messageRetentionDuration)"`
prints `20` and `3600s`.

### 4. Publish one message by hand, then pull it

```bash
gcloud pubsub topics publish ball-events-$ME \
  --message='{"over": 1, "ball": 1, "runs": 6, "is_six": true, "note": "hello from Cloud Shell"}' \
  --attribute=source=manual
gcloud pubsub subscriptions pull ball-events-$ME-sub --limit=5 --auto-ack
```

✅ **Check:** the first command prints a `messageIds:` line. The pull shows a table with your JSON in
the `DATA` column and `source=manual` under `ATTRIBUTES`.

### 5. See at-least-once with your own eyes

Publish again, pull **without** acking, wait past the deadline, and pull again.

```bash
gcloud pubsub topics publish ball-events-$ME --message='{"test": "will you come back?"}'
gcloud pubsub subscriptions pull ball-events-$ME-sub --limit=1 --format="value(message.messageId)"
sleep 30
gcloud pubsub subscriptions pull ball-events-$ME-sub --limit=1 --auto-ack --format="value(message.messageId)"
```

✅ **Check:** both pulls print the **same message ID**. You did not ack the first time, so Pub/Sub
delivered it again. That is at-least-once delivery: a message can arrive twice, so your code must
be OK with duplicates. (If the second pull prints nothing, run it once more — pulls can return empty.)

### 6. Add a second subscription (fan-out), before the match starts

```bash
gcloud pubsub subscriptions create ball-events-$ME-scoreboard \
  --topic=ball-events-$ME \
  --message-retention-duration=1h \
  --expiration-period=1d
```

✅ **Check:** `gcloud pubsub topics list-subscriptions ball-events-$ME` lists **two** subscriptions.

> 🧠 A subscription only receives messages published **after** it was created. The two test messages
> from steps 4–5 will never reach the scoreboard. Order matters.

### 7. Dry-run the generator (free)

```bash
python3 stream_balls.py --project $PROJECT_ID --topic ball-events-$ME \
  --file ball_events.ndjson --speed 6000 --dry-run > dryrun.txt
head -3 dryrun.txt
grep -c '"match_id"' dryrun.txt
```

(`--speed 6000` makes the fake replay finish in seconds. The dry run still waits between balls.)

✅ **Check:** the first line says `240 balls, 27 sixes, 6000x speed`, the count prints `240`, and the
JSON lines have
`match_id`, `innings`, `over`, `ball`, `batter`, `bowler`, `runs`, `is_four`, `is_six`, `is_wicket`,
`event_ts` and `published_at`. Nothing was sent to Pub/Sub.

### 8. Go live: replay the final ⚠️ VERIFY-ON-GCP (V2)

Now for real, at 60x (one match-minute per second). The whole final takes a few minutes. Watch for `SIX! 🏏`.

```bash
python3 stream_balls.py --project $PROJECT_ID --topic ball-events-$ME \
  --file ball_events.ndjson --speed 60
```

✅ **Check:** it prints lines like `over 3.4  6 run(s)  SIX! 🏏` and finishes with `done: 240 balls in …s`.

### 9. Look at the backlog ⚠️ VERIFY-ON-GCP (V5)

Nobody has read the new messages yet. They are sitting in **both** subscriptions.

Console: left menu → **Pub/Sub** → **Subscriptions** → click `ball-events-<your roll number>-sub` →
**Metrics** tab. The chart "Unacked messages" (the backlog) climbs to about 240. The graph can lag a
minute or two behind — that is normal.

✅ **Check:** the same chart for `…-scoreboard` shows the same backlog. One publish, two copies: fan-out.

### 10. Drain one subscription

```bash
total=0
while true; do
  n=$(gcloud pubsub subscriptions pull ball-events-$ME-sub --limit=100 --auto-ack \
      --format="value(message.messageId)" | wc -l)
  [ "$n" -eq 0 ] && break
  total=$((total + n))
done
echo "pulled $total messages"
```

✅ **Check:** it prints `pulled 240 messages` (or a little more — duplicates are allowed; a little
less means a pull came back empty early, so run the loop again and add the numbers). The
scoreboard subscription still has its full backlog: reading one subscription never touches another.

### 11. Peek at a six from the scoreboard ⚠️ VERIFY-ON-GCP (V3)

```bash
gcloud pubsub subscriptions pull ball-events-$ME-scoreboard --limit=10 --auto-ack \
  --format="value(message.data)" | grep '"is_six": true' | head -3
```

✅ **Check:** zero to three JSON lines with `"is_six": true`. Zero is fine — you only pulled 10 of
240 balls. Run it a few more times and you will catch one.

## 🧠 Why this matters

Batch thinks "give me the table at midnight". Streaming thinks "tell me the moment it happens".
Pub/Sub decouples the two sides: the scorer publishes once and never needs to know who is listening —
BigQuery, a notification service, a fraud check. Each subscription is an independent queue with its own
backlog, ack deadline and retention. Delivery is **at-least-once**, so every consumer must be
idempotent (safe to run twice). Messages that keep failing should go to a **dead-letter topic** instead of
looping forever, and when order matters per key (per match, per rider), you publish with an
**ordering key**.

## 🔥 Boss level ⚠️ VERIFY-ON-GCP (V26)

Make the scoreboard subscription **replayable**: recreate it with `--retain-acked-messages`, replay the
final, ack everything, then use `gcloud pubsub subscriptions seek` with `--time` set to a few minutes ago
and pull again. The acked balls come back. Hint: this is how teams "rewind" a consumer after
shipping a bug.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `ALREADY_EXISTS: Resource already exists` | You ran the create twice (or reused a name) | Fine — carry on, it is already there |
| `NOT_FOUND: Resource not found (resource=ball-events-…)` | `$ME` is empty in this tab, so the name is wrong | `echo $ME`; if empty, re-run your setup lines or `source ~/.bashrc` |
| `PERMISSION_DENIED … pubsub.topics.publish` | Your account lacks Pub/Sub editor on the project | Tell a mentor your roll number |
| `ModuleNotFoundError: No module named 'google.cloud'` | The venv is not active in this tab | `source ~/day4-env/bin/activate` |
| `DefaultCredentialsError` from the generator | Python cannot find credentials | `gcloud auth application-default login`, follow the link, re-run |
| Pull prints `Listed 0 items.` | No backlog, or the subscription was made after the publish | Publish again, then pull |
| `INVALID_ARGUMENT … expiration` | Expiration must be longer than retention and at least 1 day | Keep `--expiration-period=1d` |

## 🧹 Clean up

Stop any running generator with **Ctrl-C** first. Keep the topic (DE 4.3 uses the ball data); delete
the subscriptions so nothing piles up.

```bash
gcloud pubsub subscriptions delete ball-events-$ME-sub ball-events-$ME-scoreboard --quiet
gcloud pubsub subscriptions list --filter="name:$ME" --format="value(name)"
```

The second command should print nothing about `ball-events-$ME`.

## 📌 You can now say

"I built a fan-out event stream on Pub/Sub and demonstrated at-least-once delivery, ack deadlines,
retention and backlog."
Maps to: *Professional Data Engineer — Section 2: Ingesting and processing the data → Planning and building
data pipelines (streaming, messaging)*.

## Docs

- Pub/Sub overview: https://cloud.google.com/pubsub/docs/overview
- Create a topic: https://cloud.google.com/pubsub/docs/create-topic
- Pull subscriptions: https://cloud.google.com/pubsub/docs/pull
- Subscription properties (retention, expiration): https://cloud.google.com/pubsub/docs/subscription-properties
- Exactly-once and at-least-once delivery: https://cloud.google.com/pubsub/docs/exactly-once-delivery
- Dead-letter topics: https://cloud.google.com/pubsub/docs/handling-failures
- Seek and replay: https://cloud.google.com/pubsub/docs/replay-overview
- `gcloud pubsub` reference: https://cloud.google.com/sdk/gcloud/reference/pubsub
- Professional Data Engineer exam guide: https://cloud.google.com/learn/certification/data-engineer
