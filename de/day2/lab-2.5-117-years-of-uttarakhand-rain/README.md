# DE 2.5 — Bonus: 117 years of Uttarakhand rain

> ⏱ **30 min** · 👤 Solo · 💸 near zero (one small CSV) · 📶 Beginner → Medium · DE Day 2 · Wrap-up bonus

> **This lab uses real public data**, not BhookLagi's made-up world: India Meteorological Department
> (IMD) sub-divisional monthly rainfall, 1901–2017.
> **Source: data.gov.in · Government Open Data Licence – India**

## The story

All day you have worked with made-up orders. Now take the same skills — lake, load, SQL — to a real
dataset about the place you are sitting in. IMD has measured rainfall over Uttarakhand every month
since 1901. That is 117 years, published openly by the Government of India. 🌧️

**By the end you will have** `bhooklagi_$ME.imd_rainfall` in your warehouse, the average June for
Uttarakhand, the wettest Junes on record, and a decade-by-decade view — plus one row you will not
forget.

## You will build

```mermaid
flowchart LR
  P[data.gov.in<br/>IMD rainfall CSV] -->|trainer pre-staged| S[gs://upes-de-shared<br/>bhooklagi/rainfall/]
  S -->|gcloud storage cp| R[gs://upes-de-$ME-raw<br/>imd/rainfall/]
  R -->|bq load --autodetect| T[(imd_rainfall)]
  T --> Q1[June average]
  T --> Q2[Wettest Junes]
  T --> Q3[Decades]
```

## Before you start

- [ ] DE 2.1 and DE 2.2 are done (your bucket and dataset exist)
- [ ] `echo "$ME | $PROJECT_ID | $REGION"` prints three values

## Steps

### 1. Get the file 📥

The original lives on **data.gov.in** (search "Sub Divisional Monthly Rainfall 1901 to 2017").
Downloading needs a free portal account, so your trainer has already put a copy in the shared bucket.
If you do have an account, download it later and compare — same file.
⚠️ VERIFY-ON-GCP (dataset title on data.gov.in; file name in the shared bucket)

```bash
gcloud storage ls gs://upes-de-shared/bhooklagi/rainfall/
gcloud storage cp "gs://upes-de-shared/bhooklagi/rainfall/*.csv" gs://upes-de-$ME-raw/imd/rainfall/
```

✅ **Check:** the first command lists one `.csv` file. `gcloud storage ls gs://upes-de-$ME-raw/imd/rainfall/`
now shows the same file in **your** raw zone. Real data follows the same lake rules as fake data.

### 2. Read the header before you trust anything 🔍

```bash
gcloud storage cat "gs://upes-de-$ME-raw/imd/rainfall/*.csv" | head -3
```

✅ **Check:** a header with a sub-division column, a year column, twelve month columns (`JAN` …
`DEC`), an annual total and a few seasonal totals. Rows start with names like `Andaman & Nicobar
Islands` — the file covers **every** IMD sub-division in India, not only ours.
⚠️ VERIFY-ON-GCP (exact header names — the queries below assume `SUBDIVISION`, `YEAR`, `JUN`, `ANNUAL`)

### 3. Load it — autodetect is fine here 🎲

In DE 2.2 we said explicit schemas win. That is for **pipelines** that run every night. This is a
one-off exploration of a file we do not own, so autodetect is the right tool — we look first, and
pin a schema only if it becomes a pipeline.

```bash
bq --location=$REGION load \
  --source_format=CSV \
  --autodetect \
  --skip_leading_rows=1 \
  --replace \
  bhooklagi_$ME.imd_rainfall \
  "gs://upes-de-$ME-raw/imd/rainfall/*.csv"
bq show --schema --format=prettyjson bhooklagi_$ME.imd_rainfall | head -30
```

✅ **Check:** the load says `DONE`, and the schema shows `SUBDIVISION` as `STRING`, `YEAR` as
`INTEGER` and month columns as `FLOAT` — or `STRING`, if some cells say `NA`. Our queries use
`SAFE_CAST(... AS FLOAT64)` so they work either way. 🛡️

### 4. Find Uttarakhand ⛰️

```bash
SQL="SELECT COUNT(*) AS years, MIN(YEAR) AS first_year, MAX(YEAR) AS last_year
FROM bhooklagi_$ME.imd_rainfall
WHERE UPPER(TRIM(SUBDIVISION)) = 'UTTARAKHAND'"
bq query --use_legacy_sql=false --dry_run "$SQL"
bq query --use_legacy_sql=false "$SQL"
```

✅ **Check:** the dry run is tiny (well under 1 MB). The result: **117** years, **1901** to **2017**.
`UPPER(TRIM(...))` protects you from `Uttarakhand` vs `UTTARAKHAND` vs a stray space — real files are
messy.

### 5. What does a normal June look like? ☔

June is when the monsoon arrives in the hills.

```bash
SQL="SELECT ROUND(AVG(SAFE_CAST(JUN AS FLOAT64)), 1) AS avg_june_mm,
       ROUND(MIN(SAFE_CAST(JUN AS FLOAT64)), 1) AS driest_june_mm,
       ROUND(MAX(SAFE_CAST(JUN AS FLOAT64)), 1) AS wettest_june_mm
FROM bhooklagi_$ME.imd_rainfall
WHERE UPPER(TRIM(SUBDIVISION)) = 'UTTARAKHAND'"
bq query --use_legacy_sql=false "$SQL"
```

✅ **Check:** one row. Note the average. The wettest June is **488.9** mm — about **three times**
the average. That is not a normal wet year. Something happened.

### 6. The wettest Junes on record

```bash
SQL="WITH uk AS (
  SELECT YEAR AS year, SAFE_CAST(JUN AS FLOAT64) AS june_mm
  FROM bhooklagi_$ME.imd_rainfall
  WHERE UPPER(TRIM(SUBDIVISION)) = 'UTTARAKHAND'
)
SELECT year, ROUND(june_mm, 1) AS june_mm,
       ROUND(june_mm / AVG(june_mm) OVER (), 1) AS times_average
FROM uk
ORDER BY june_mm DESC
LIMIT 5"
bq query --use_legacy_sql=false "$SQL"
```

✅ **Check:** the top row is **2013**, **488.9** mm, about **3.0** times the average June. The
next row is far below it.

**June 2013 is the month of the Kedarnath disaster.** Extreme rain over Uttarakhand in mid-June
caused flash floods and landslides across the state. Kedarnath and the valleys below it were
devastated, and thousands of people were killed; many were never found. This is a real event, in
the state where you study. Some of you may know families who lived through it.

A monthly total also hides how it happened: much of that rain fell in a few days. The same number
spread over thirty days would have been a very wet month; packed into a few days, it was a
catastrophe. **Granularity matters** — the right time grain can be the difference between seeing a
risk and missing it. Spotting anomalies like this early, in rainfall, river levels and slope data, is
part of how early-warning systems work. It is one of the reasons data engineering matters beyond
dashboards and sales numbers.

✅ **Check:** take a minute. Then write one sentence in your notes on what data at a finer grain
(daily, hourly) would let someone do that a monthly total cannot.

### 7. A century, decade by decade 📈

```bash
SQL="SELECT DIV(YEAR, 10) * 10 AS decade,
       ROUND(AVG(SAFE_CAST(ANNUAL AS FLOAT64)), 0) AS avg_annual_mm,
       ROUND(AVG(SAFE_CAST(JUN AS FLOAT64)), 0) AS avg_june_mm
FROM bhooklagi_$ME.imd_rainfall
WHERE UPPER(TRIM(SUBDIVISION)) = 'UTTARAKHAND'
GROUP BY decade
ORDER BY decade"
bq query --use_legacy_sql=false "$SQL"
```

✅ **Check:** **12** rows, from **1900** to **2010** (the 2010s hold only 2010–2017). Look at the
numbers yourself before drawing any conclusion. One state and 117 yearly values are not enough to
make big claims about climate — say what the data shows, not more.

## 🧠 Why this matters

Everything you did today — a raw zone, a load job, a schema check, dry runs, careful SQL — works the
same on real public data. Open government data is messy (mixed case, `NA` cells, many regions in one
file), so defensive SQL like `TRIM`, `UPPER` and `SAFE_CAST` is a habit, not a hack. And real data
carries real weight: an outlier in a table can be a life-and-death event. Always credit the source.

## 🔥 Boss level

Find the most unusual month in Uttarakhand's whole record, not only June. For each calendar month,
compute its mean and standard deviation over 117 years, then a **z-score** for every year-month
(`(value - mean) / stddev`). List the top 5. Hint: unpivot the twelve month columns with `UNPIVOT`
first. Answer in `solution/boss-zscore.sql`. Does June 2013 make your top 5?

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `One or more URLs matched no objects` | The shared rainfall file is not staged yet | Tell the trainer; `gcloud storage ls gs://upes-de-shared/bhooklagi/rainfall/` must list a CSV |
| `Unrecognized name: SUBDIVISION` (or `JUN`) | The header uses different names | Run `bq show --schema` and change the names in the query to match |
| `No matching signature for function AVG for argument types: STRING` | Months loaded as `STRING` because of `NA` cells | Wrap the column: `SAFE_CAST(JUN AS FLOAT64)` |
| Step 4 returns **0** years | Name spelled differently (`Uttaranchal` in older files?) | `SELECT DISTINCT SUBDIVISION ... ORDER BY 1` and find it |
| `Could not parse 'NA' as DOUBLE` during load | Autodetect chose `FLOAT` from a sample, then met `NA` later | Re-run the load with `--null_marker=NA` |

## 🧹 Clean up

```bash
# Keep bhooklagi_$ME.imd_rainfall if you want to keep exploring — it is tiny.
# To remove it:
bq rm -f -t bhooklagi_$ME.imd_rainfall
```

✅ **Check:** `bq ls bhooklagi_$ME` shows `orders` and `orders_nested` — and `imd_rainfall` only if
you chose to keep it. Leave the CSV in your raw zone; raw data is never deleted casually.

## 📌 You can now say

"I loaded and analysed 117 years of real IMD rainfall data for Uttarakhand in BigQuery, handled messy
open data with defensive SQL, and identified the June 2013 anomaly."
Maps to: *Professional Data Engineer — Section 4: Preparing and using data for analysis → Exploring
and analysing data*. ⚠️ VERIFY-ON-GCP (section wording)

**Source: data.gov.in · Government Open Data Licence – India**

## Docs

- Open Government Data Platform India: https://data.gov.in
- Government Open Data Licence – India: https://data.gov.in/government-open-data-license-india
- Schema auto-detection: https://cloud.google.com/bigquery/docs/schema-detect
- `bq load` flags (incl. `--null_marker`): https://cloud.google.com/bigquery/docs/reference/bq-cli-reference#bq_load
- Conversion functions (`SAFE_CAST`): https://cloud.google.com/bigquery/docs/reference/standard-sql/conversion_functions
- `UNPIVOT`: https://cloud.google.com/bigquery/docs/reference/standard-sql/query-syntax#unpivot_operator
- Window functions: https://cloud.google.com/bigquery/docs/reference/standard-sql/window-function-calls
