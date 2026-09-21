# DE 4.5 — Bonus: Live Wikipedia edits

> ⏱ **30 min** · 👤 Solo · 💸 less than ₹1 · 📶 Easy–medium · DE Day 4 · Wrap (bonus)

> This lab uses **real, live public data**. Source: Wikimedia Foundation EventStreams
> (https://stream.wikimedia.org/v2/stream/recentchange). Everything else in this workshop — BhookLagi,
> the DPL — is made up.

## The story

The DPL replay was generated. This one is not. Right now, somewhere in the world, people (and bots) are
editing Wikipedia — including the Hindi Wikipedia. Wikimedia publishes every change as a public live
stream. Sameer (analyst) bets you cannot turn that firehose into a live table in under 30 minutes. Prove
him wrong with exactly the tools from DE 4.2.

**By the end you will have** real Wikipedia edits streaming through `wiki-edits-$ME` into
`bhooklagi_$ME.wiki_edits`, and answers to three questions: how many edits per minute, how many by bots,
and what is happening on Hindi Wikipedia.

## You will build

```mermaid
flowchart LR
  W[Wikimedia EventStreams<br/>real live edits] -->|HTTP stream + User-Agent| G[stream_wiki_edits.py<br/>Cloud Shell]
  G -->|JSON| T((wiki-edits-$ME))
  T --> S[wiki-edits-$ME-bq<br/>BigQuery subscription]
  S --> B[(bhooklagi_$ME.wiki_edits)]
  B --> Q[edits/min · bots vs humans · hiwiki]
```

## Before you start

- [ ] DE 4.2 done — in particular step 5, which let the Pub/Sub service agent write into `bhooklagi_$ME`
- [ ] `source ~/day4-env/bin/activate && cd ~/day4` works and `ls stream_wiki_edits.py` finds the script
- [ ] `python3 -c "import requests"` prints nothing (no error)

## Steps

### 1. Why the script insists on `--contact`

Wikimedia serves this stream for free to everyone. In return, its User-Agent policy asks every client to
say **who it is and how to reach them**, so if a script misbehaves their engineers can email the owner
instead of blocking everyone. Anonymous or fake-browser User-Agents can get blocked. The script builds
`UPES-GCP-bootcamp/1.0 (<your contact>)` and refuses to run without `--contact`.

We use your own Google account email as the contact:

```bash
CONTACT="UPES GCP bootcamp lab, student $ME, $(gcloud config get-value account 2>/dev/null)"
echo "$CONTACT"
```

✅ **Check:** it prints your roll number and your email address.

### 2. Dry run for 20 seconds ⚠️ VERIFY-ON-GCP (V23)

```bash
python3 stream_wiki_edits.py --project $PROJECT_ID --topic wiki-edits-$ME \
  --contact "$CONTACT" --minutes 0.33 --dry-run > wiki_dry.txt
head -3 wiki_dry.txt
grep -c '"wiki"' wiki_dry.txt
```

✅ **Check:** line 1 is `streaming live edits for 0.33 minutes…`, then JSON with `wiki`, `title`,
`user`, `is_bot`, `is_minor`, `change_size`, `event_ts`, `published_at`. The count is a real number of
real edits in 20 seconds — usually dozens or more. Titles may be in any language. That is the world, live.

(A `DeprecationWarning` about `utcfromtimestamp` may appear. It is harmless.)

### 3. Make the table

The schema matches the JSON the script publishes, key for key.

```bash
cat > wiki_edits.schema.json <<'EOF'
[
  {"name": "wiki",         "type": "STRING"},
  {"name": "title",        "type": "STRING"},
  {"name": "user",         "type": "STRING"},
  {"name": "is_bot",       "type": "BOOLEAN"},
  {"name": "is_minor",     "type": "BOOLEAN"},
  {"name": "change_size",  "type": "INTEGER"},
  {"name": "event_ts",     "type": "TIMESTAMP"},
  {"name": "published_at", "type": "TIMESTAMP"}
]
EOF
bq mk --table --time_partitioning_field=event_ts --time_partitioning_type=DAY \
  --description="Live Wikipedia edits. Source: Wikimedia Foundation EventStreams" \
  $PROJECT_ID:bhooklagi_$ME.wiki_edits ./wiki_edits.schema.json
```

✅ **Check:** `bq show --schema bhooklagi_$ME.wiki_edits` lists the 8 fields.

### 4. Topic and BigQuery subscription ⚠️ VERIFY-ON-GCP (V10)

```bash
gcloud pubsub topics create wiki-edits-$ME
gcloud pubsub subscriptions create wiki-edits-$ME-bq \
  --topic=wiki-edits-$ME \
  --bigquery-table=$PROJECT_ID:bhooklagi_$ME.wiki_edits \
  --use-table-schema \
  --message-retention-duration=1h \
  --expiration-period=1d
```

No new permission needed: the Pub/Sub service agent already has Data Editor on your whole dataset
from DE 4.2.

✅ **Check:** `gcloud pubsub subscriptions describe wiki-edits-$ME-bq --format="value(bigqueryConfig.state)"`
prints `ACTIVE`.

### 5. Stream for 5 minutes

Run this in **tab 2** (remember `source ~/day4-env/bin/activate && cd ~/day4` and set `CONTACT` again
there — step 1):

```bash
python3 stream_wiki_edits.py --project $PROJECT_ID --topic wiki-edits-$ME \
  --contact "$CONTACT" --minutes 5
```

✅ **Check:** it prints `   50 edits sent`, `  100 edits sent`… and stops by itself after 5 minutes with
`done: <number> edits`.

### 6. Edits per minute (tab 1, while it runs)

```bash
bq query --use_legacy_sql=false "SELECT FORMAT_TIMESTAMP('%H:%M', TIMESTAMP_TRUNC(event_ts, MINUTE), 'Asia/Kolkata') AS minute_ist, COUNT(*) AS edits FROM bhooklagi_$ME.wiki_edits GROUP BY minute_ist ORDER BY minute_ist"
```

✅ **Check:** one row per minute of **today**, IST, with edit counts. Run it again a minute later — a new
row appears. This is real data, so your numbers will not match your neighbour's exactly.

### 7. Bots vs humans

```bash
bq query --use_legacy_sql=false "SELECT IF(is_bot, 'bot', 'human') AS who, COUNT(*) AS edits, ROUND(100 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS pct, ROUND(AVG(change_size), 0) AS avg_bytes_changed FROM bhooklagi_$ME.wiki_edits GROUP BY who"
```

✅ **Check:** two rows, `bot` and `human`, with percentages that add up to 100. Discuss: are bots a big
share? Do they make bigger or smaller changes? (Wikidata, which lives in the same stream, is famously
bot-heavy.)

### 8. The busiest wikis, and Hindi Wikipedia

```bash
bq query --use_legacy_sql=false "SELECT wiki, COUNT(*) AS edits FROM bhooklagi_$ME.wiki_edits GROUP BY wiki ORDER BY edits DESC LIMIT 10"
bq query --use_legacy_sql=false "SELECT FORMAT_TIMESTAMP('%H:%M:%S', event_ts, 'Asia/Kolkata') AS at_ist, title, is_bot, change_size FROM bhooklagi_$ME.wiki_edits WHERE wiki = 'hiwiki' ORDER BY event_ts DESC LIMIT 10"
```

✅ **Check:** the first list is led by big wikis (`wikidatawiki`, `commonswiki`, `enwiki` are the usual
suspects). The second shows recent Hindi Wikipedia edits in Devanagari — or **no rows**, which is also
a real answer: hiwiki is much quieter, and 5 minutes may catch few edits or none. Try Boss level.

### 9. How fresh is it?

```bash
bq query --use_legacy_sql=false "SELECT COUNT(*) AS edits, TIMESTAMP_DIFF(CURRENT_TIMESTAMP(), MAX(event_ts), SECOND) AS seconds_since_last_edit FROM bhooklagi_$ME.wiki_edits"
```

✅ **Check:** while the script runs, `seconds_since_last_edit` is small — from a keyboard somewhere on
Earth to your warehouse in seconds.

## 🧠 Why this matters

Same pipeline, completely different data: once events are JSON on a Pub/Sub topic, a BigQuery
subscription lands them without code. Real streams are messier than replays — volumes change by the
minute, fields can be missing, and the source has rules (the User-Agent policy) you must respect. Note
also **event time** (`event_ts`, when the edit happened) vs **processing time** (`published_at`) — the same
distinction as in DE 4.3. And usernames are real people: analyse in aggregate, never single anyone out.

## 🔥 Boss level

Run a Hindi-only stream for 10 minutes with `--wiki hiwiki --minutes 10`, then find the **largest single
addition** on hiwiki and the share of minor edits. Hint: `--wiki` filters inside the script, so the topic
only receives hiwiki edits — cheaper downstream. Extra: build a Data Studio time series of edits per minute
split by `is_bot`.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `error: the following arguments are required: --contact` | You left out `--contact` | Set `CONTACT` (step 1) and pass `--contact "$CONTACT"` |
| `requests.exceptions.HTTPError: 403 Client Error` or `429 Too Many Requests` | Wikimedia rejected or rate-limited the client (bad User-Agent, or too many from one IP) | Check `$CONTACT` is not empty; wait a minute; do not run several copies at once |
| `ReadTimeout` or `ConnectionError` | The stream paused or the connection dropped | Run the script again; it starts from "now" |
| `ModuleNotFoundError: No module named 'requests'` | venv not active | `source ~/day4-env/bin/activate` |
| State `SCHEMA_MISMATCH` / rows never arrive | Table columns differ from the JSON keys | Compare `wiki_dry.txt` with the schema file; recreate table, then subscription |
| No hiwiki rows | Hindi Wikipedia is quieter than English | Not an error — run the Boss level for longer |

## 🧹 Clean up

The script stops itself after `--minutes`; press **Ctrl-C** if it is still running. Then:

```bash
gcloud pubsub subscriptions delete wiki-edits-$ME-bq --quiet
gcloud pubsub topics delete wiki-edits-$ME --quiet
bq rm -f -t bhooklagi_$ME.wiki_edits
rm -f ~/day4/wiki_dry.txt
```

✅ `gcloud pubsub subscriptions list --filter="name:wiki-edits-$ME" --format="value(name)"` prints nothing.

## 📌 You can now say

"I ingested a real public event stream into BigQuery in real time with Pub/Sub and analysed it with SQL,
respecting the source's usage policy."
Maps to: *Professional Data Engineer — Section 2: Ingesting and processing the data (streaming ingestion)*
and *Section 4: Preparing and using data for analysis*.

## Docs

- Wikimedia EventStreams: https://wikitech.wikimedia.org/wiki/Event_Platform/EventStreams
- Wikimedia User-Agent policy: https://foundation.wikimedia.org/wiki/Policy:User-Agent_policy
- recentchange schema: https://schema.wikimedia.org/repositories/primary/jsonschema/mediawiki/recentchange/latest.yaml
- BigQuery subscriptions: https://cloud.google.com/pubsub/docs/bigquery
- Window functions (`OVER ()`): https://cloud.google.com/bigquery/docs/reference/standard-sql/window-function-calls

**Credit:** Source: Wikimedia Foundation EventStreams. Wikipedia content is by its contributors, under the
licences stated on each wiki.
