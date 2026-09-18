# Lab 1.5 — Bonus: What is India searching for?

> ⏱ **20–30 min** · 👤 Solo or pairs · 💸 low, **only if the dry run says well under 1 GB** · 📶 Easy · Day 1 · Wrap-up (bonus)

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.
>
> **This lab uses real public data. Data source: Google Trends.** Credit it the same way anywhere you show
> these results (a slide, a post, a screenshot for your group chat).

## The story

The marketing team at BhookLagi wants to name tonight's combo after whatever Dehradun is obsessed with
right now. Nobody agrees on what that is. Google publishes what people across India are searching for,
refreshed every day, as a public BigQuery dataset. You have 20 minutes to settle the argument with data.

**By the end you will have** today's top rising searches across India, the list for Uttarakhand, and the
cricket searches, all from one public table, without scanning more than you meant to.

## You will build

```mermaid
flowchart LR
  T[(bigquery-public-data<br/>.google_trends<br/>.international_top_rising_terms)] -- dry run first --> L[freshest refresh_date<br/>$LATEST]
  L --> A[Rising across India]
  L --> B[Rising in Uttarakhand]
  L --> C[Cricket searches]
  A & B & C --> N[Combo name for tonight<br/>Data source: Google Trends]
```

## Before you start

- [ ] Lab 1.1 is done: `echo "$ME $PROJECT_ID"` prints both
- [ ] You know the rule: **`--dry_run` before every query in this lab.** This table is much bigger than
      BhookLagi's.

## Steps

### 1. Meet the table (free)

```bash
bq show --schema --format=prettyjson bigquery-public-data:google_trends.international_top_rising_terms
bq show --format=prettyjson bigquery-public-data:google_trends.international_top_rising_terms | grep -A3 -E '"timePartitioning"|"numBytes"'
```

✅ **Check:** the schema lists `term`, `rank`, `percent_gain`, `refresh_date`, `week`, `score`,
`country_name`, `country_code`, `region_name` and `region_code`. The second command shows the table is
partitioned by `refresh_date` and how big it is overall. ⚠️ VERIFY-ON-GCP (partitioning field and size)

What the columns mean: every day Google adds a fresh **daily set**, stamped with `refresh_date`, holding
the top 25 **rising** search terms for each region of each country. `rank` 1 is the fastest riser,
`percent_gain` is how much it grew. A term appears on several rows (one per `week`), so we count distinct
things below.

### 2. Find the freshest daily set, cheaply

Daily sets **expire**: older ones are deleted after a while, and today's set may not be loaded yet. So we
look only at the last few days and pick the newest one.

```bash
bq query --use_legacy_sql=false --dry_run \
  'SELECT MAX(refresh_date) FROM `bigquery-public-data.google_trends.international_top_rising_terms` WHERE refresh_date >= DATE_SUB(CURRENT_DATE(), INTERVAL 3 DAY)'
```

✅ **Check:** the dry run says it will process a small amount (MB, not GB). If it says GB, stop and call a
mentor.

```bash
LATEST=$(bq query --use_legacy_sql=false --format=csv \
  'SELECT MAX(refresh_date) FROM `bigquery-public-data.google_trends.international_top_rising_terms` WHERE refresh_date >= DATE_SUB(CURRENT_DATE(), INTERVAL 3 DAY)' | tail -1)
echo "Freshest daily set: $LATEST"
```

✅ **Check:** a date from the last three days, like `2026-09-17`. If it prints an empty line, see
😵 When it breaks.

> From here on the SQL sits in **double** quotes so that `$LATEST` gets filled in. The backticks around
> the table name are written `` \` `` so Cloud Shell does not try to run them as a command.

### 3. What is rising across India today?

Which terms are rising in the most Indian states at once?

```bash
bq query --use_legacy_sql=false --dry_run \
  "SELECT term, COUNT(DISTINCT region_name) AS states, MIN(rank) AS best_rank
   FROM \`bigquery-public-data.google_trends.international_top_rising_terms\`
   WHERE refresh_date = '$LATEST' AND country_code = 'IN'
   GROUP BY term ORDER BY states DESC, best_rank LIMIT 15"
```

✅ **Check:** well under 1 GB. Now run the same command **without** `--dry_run`.

✅ **Check:** up to 15 terms, each with how many states it is rising in. Expect film titles, cricket
matches, exam results, festivals and at least one thing you have never heard of. Your list is **today's**
list; your friend who does this tomorrow will get a different one.

### 4. What is Uttarakhand searching for?

```bash
bq query --use_legacy_sql=false --dry_run \
  "SELECT DISTINCT term, rank, percent_gain
   FROM \`bigquery-public-data.google_trends.international_top_rising_terms\`
   WHERE refresh_date = '$LATEST' AND country_code = 'IN' AND region_name = 'Uttarakhand'
   ORDER BY rank"
```

Dry run looks fine? Run it without `--dry_run`.

✅ **Check:** up to 25 rows, `rank` from 1 upwards. ⚠️ VERIFY-ON-GCP (the region is spelled
`Uttarakhand` in this table). Compare with step 3: which of Dehradun's obsessions are local, and which are
national?

### 5. The cricket check

BhookLagi lives on cricket. Are people searching for matches today? Match searches usually look like
"team vs team".

```bash
bq query --use_legacy_sql=false \
  "SELECT term, COUNT(DISTINCT region_name) AS states, MIN(rank) AS best_rank
   FROM \`bigquery-public-data.google_trends.international_top_rising_terms\`
   WHERE refresh_date = '$LATEST' AND country_code = 'IN'
     AND (LOWER(term) LIKE '% vs %' OR LOWER(term) LIKE '%cricket%' OR LOWER(term) LIKE '%score%')
   GROUP BY term ORDER BY states DESC LIMIT 10"
```

(This is the same shape and size as step 3, which you already dry-ran.)

✅ **Check:** either a list of match-style searches or **zero rows**. Zero rows is a real answer: no big
match today. Data does not have to be exciting to be true.

### 6. Pick tonight's combo name

With your neighbour, choose one rising term and turn it into a BhookLagi combo name (keep it kind; no real
people's names in anything mean). Post it in the class chat as:

`Tonight's combo: <name> — inspired by <term>, rising in <n> states. Data source: Google Trends.`

✅ **Check:** your post includes **"Data source: Google Trends"**. No credit, no combo.

## 🧠 Why this matters

Public datasets let you join the world's data to your own without downloading anything, and you pay only for
what you scan. That is exactly why **partition filters** matter: a filter on `refresh_date` lets BigQuery skip
every other day's data before it reads a byte, and the dry run proves it. Also notice **freshness**: this table
changes daily and old sets vanish, so any number you quote has a date attached. Trends data shows what is
*rising* relative to before, not what is most popular, so read it as a signal, not a census.

## 🔥 Boss level

The same dataset has `international_top_terms` (most searched, not fastest rising). For Uttarakhand on
`$LATEST`, find the terms that appear in **both** tables. Dry-run first. Then, for bonus pride: try to save
your step 4 result into your dataset by adding `--destination_table=$PROJECT_ID:bhooklagi_$ME.trends_uk`
to the step 4 command. It fails. Read the error and explain to
your neighbour why (hint: where does the public data live, and where does your dataset live?).

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `echo $LATEST` prints nothing | No daily set in the last 3 days yet, or the query errored | Change `INTERVAL 3 DAY` to `INTERVAL 7 DAY` in step 2 and rerun both commands there |
| Dry run says tens of GB | `$LATEST` is empty, so the date filter is not doing its job | `echo $LATEST`; if empty, redo step 2. Never run a multi-GB query here |
| Step 4 returns zero rows | The region name is spelled differently | Run step 3's query with `SELECT DISTINCT region_name` to see the exact spellings |
| `bash: bigquery-public-data.google_trends...: command not found` | Backticks inside double quotes without the `\` | Copy the command again exactly, including `` \` `` |
| `Access Denied: Project bigquery-public-data: User does not have bigquery.jobs.create permission` | `gcloud` is not pointing at the lab project, so the job tried to run in Google's project | `gcloud config set project $PROJECT_ID` |
| `Not found: Dataset ...:bhooklagi_... was not found in location US` | You mixed the public (US) data with your Mumbai dataset | Keep them in separate queries; that is the boss-level lesson |

## 🧹 Clean up

This lab created nothing: no tables, no files, no jobs left running. Clear the variable and you are done.
(The `bq rm` line is a safety net in case your boss-level table somehow got created; "not found" is fine.)

```bash
bq rm -f -t $PROJECT_ID:bhooklagi_$ME.trends_uk
unset LATEST
```

✅ **Check:** `bq ls $PROJECT_ID:bhooklagi_$ME` shows the same (empty) dataset as after Lab 1.4's clean-up.
That is Day 1 finished. Go pick your track.

## 📌 You can now say

"I queried Google Trends' public BigQuery dataset with partition-pruned, dry-run-checked SQL to find what
India is searching for today."
Maps to: *Professional Data Engineer — Preparing and using data for analysis (exploring and sharing
public datasets); Storing the data (partitioning for cost)*.

## Docs

- BigQuery public datasets: https://cloud.google.com/bigquery/public-data
- Querying partitioned tables: https://cloud.google.com/bigquery/docs/querying-partitioned-tables
- Dataset locations: https://cloud.google.com/bigquery/docs/locations
- Dry runs: https://cloud.google.com/bigquery/docs/running-queries#dry-run
