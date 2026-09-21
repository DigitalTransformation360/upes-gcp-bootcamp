#!/usr/bin/env bash
# DE 4.5 — Live Wikipedia edits — every command in order.
# Source: Wikimedia Foundation EventStreams. A descriptive User-Agent (--contact) is required.
set -u
source ~/day4-env/bin/activate && cd ~/day4

CONTACT="UPES GCP bootcamp lab, student $ME, $(gcloud config get-value account 2>/dev/null)"

# dry run, ~20 s
python3 stream_wiki_edits.py --project $PROJECT_ID --topic wiki-edits-$ME \
  --contact "$CONTACT" --minutes 0.33 --dry-run > wiki_dry.txt
head -3 wiki_dry.txt

# table (schema file next to this script) + topic + BigQuery subscription
bq mk --table --time_partitioning_field=event_ts --time_partitioning_type=DAY \
  --description="Live Wikipedia edits. Source: Wikimedia Foundation EventStreams" \
  $PROJECT_ID:bhooklagi_$ME.wiki_edits ./wiki_edits.schema.json
gcloud pubsub topics create wiki-edits-$ME
gcloud pubsub subscriptions create wiki-edits-$ME-bq \
  --topic=wiki-edits-$ME \
  --bigquery-table=$PROJECT_ID:bhooklagi_$ME.wiki_edits \
  --use-table-schema \
  --message-retention-duration=1h \
  --expiration-period=1d
gcloud pubsub subscriptions describe wiki-edits-$ME-bq --format="value(bigqueryConfig.state)"   # ACTIVE

# live, 5 minutes (tab 2)
python3 stream_wiki_edits.py --project $PROJECT_ID --topic wiki-edits-$ME --contact "$CONTACT" --minutes 5
# boss level: python3 stream_wiki_edits.py --project $PROJECT_ID --topic wiki-edits-$ME --contact "$CONTACT" --wiki hiwiki --minutes 10

# queries
bq query --use_legacy_sql=false "SELECT FORMAT_TIMESTAMP('%H:%M', TIMESTAMP_TRUNC(event_ts, MINUTE), 'Asia/Kolkata') AS minute_ist, COUNT(*) AS edits FROM bhooklagi_$ME.wiki_edits GROUP BY minute_ist ORDER BY minute_ist"
bq query --use_legacy_sql=false "SELECT IF(is_bot, 'bot', 'human') AS who, COUNT(*) AS edits, ROUND(100 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS pct, ROUND(AVG(change_size), 0) AS avg_bytes_changed FROM bhooklagi_$ME.wiki_edits GROUP BY who"
bq query --use_legacy_sql=false "SELECT wiki, COUNT(*) AS edits FROM bhooklagi_$ME.wiki_edits GROUP BY wiki ORDER BY edits DESC LIMIT 10"
bq query --use_legacy_sql=false "SELECT FORMAT_TIMESTAMP('%H:%M:%S', event_ts, 'Asia/Kolkata') AS at_ist, title, is_bot, change_size FROM bhooklagi_$ME.wiki_edits WHERE wiki = 'hiwiki' ORDER BY event_ts DESC LIMIT 10"
bq query --use_legacy_sql=false "SELECT COUNT(*) AS edits, TIMESTAMP_DIFF(CURRENT_TIMESTAMP(), MAX(event_ts), SECOND) AS seconds_since_last_edit FROM bhooklagi_$ME.wiki_edits"

# clean up
gcloud pubsub subscriptions delete wiki-edits-$ME-bq --quiet
gcloud pubsub topics delete wiki-edits-$ME --quiet
bq rm -f -t bhooklagi_$ME.wiki_edits
rm -f ~/day4/wiki_dry.txt
