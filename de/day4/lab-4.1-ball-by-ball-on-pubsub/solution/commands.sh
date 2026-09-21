#!/usr/bin/env bash
# DE 4.1 — Ball-by-ball on Pub/Sub — every command in order.
# Needs: $ME, $PROJECT_ID set (student setup). Run in Cloud Shell.
set -u

# 1. workspace + venv
mkdir -p ~/day4 && cd ~/day4
python3 -m venv ~/day4-env
source ~/day4-env/bin/activate
pip install --quiet google-cloud-pubsub requests
gcloud storage cp gs://upes-de-shared/generators/*.py ~/day4/
gcloud storage cp gs://upes-de-shared/bhooklagi/ball_events.ndjson ~/day4/

# 2. topic
gcloud pubsub topics create ball-events-$ME

# 3. pull subscription
gcloud pubsub subscriptions create ball-events-$ME-sub \
  --topic=ball-events-$ME \
  --ack-deadline=20 \
  --message-retention-duration=1h \
  --expiration-period=1d

# 4. publish + pull by hand
gcloud pubsub topics publish ball-events-$ME \
  --message='{"over": 1, "ball": 1, "runs": 6, "is_six": true, "note": "hello from Cloud Shell"}' \
  --attribute=source=manual
gcloud pubsub subscriptions pull ball-events-$ME-sub --limit=5 --auto-ack

# 5. at-least-once: pull without ack, wait past the deadline, pull again -> same messageId
gcloud pubsub topics publish ball-events-$ME --message='{"test": "will you come back?"}'
gcloud pubsub subscriptions pull ball-events-$ME-sub --limit=1 --format="value(message.messageId)"
sleep 30
gcloud pubsub subscriptions pull ball-events-$ME-sub --limit=1 --auto-ack --format="value(message.messageId)"

# 6. fan-out: second subscription BEFORE the replay
gcloud pubsub subscriptions create ball-events-$ME-scoreboard \
  --topic=ball-events-$ME \
  --message-retention-duration=1h \
  --expiration-period=1d
gcloud pubsub topics list-subscriptions ball-events-$ME

# 7. dry run
python3 stream_balls.py --project $PROJECT_ID --topic ball-events-$ME \
  --file ball_events.ndjson --speed 6000 --dry-run > dryrun.txt
head -3 dryrun.txt
grep -c '"match_id"' dryrun.txt          # expect 240

# 8. live replay
python3 stream_balls.py --project $PROJECT_ID --topic ball-events-$ME \
  --file ball_events.ndjson --speed 60

# 10. drain the first subscription
total=0
while true; do
  n=$(gcloud pubsub subscriptions pull ball-events-$ME-sub --limit=100 --auto-ack \
      --format="value(message.messageId)" | wc -l)
  [ "$n" -eq 0 ] && break
  total=$((total + n))
done
echo "pulled $total messages"             # expect 240 (a few more = duplicates)

# 11. peek at sixes on the second subscription
gcloud pubsub subscriptions pull ball-events-$ME-scoreboard --limit=10 --auto-ack \
  --format="value(message.data)" | grep '"is_six": true' | head -3

# Boss level (sketch)
# gcloud pubsub subscriptions delete ball-events-$ME-scoreboard --quiet
# gcloud pubsub subscriptions create ball-events-$ME-scoreboard --topic=ball-events-$ME \
#   --retain-acked-messages --message-retention-duration=1h --expiration-period=1d
# ...replay, drain, then:
# gcloud pubsub subscriptions seek ball-events-$ME-scoreboard --time=$(date -u -d '-10 min' +%Y-%m-%dT%H:%M:%SZ)

# Clean up (keep the topic for DE 4.3)
gcloud pubsub subscriptions delete ball-events-$ME-sub ball-events-$ME-scoreboard --quiet
