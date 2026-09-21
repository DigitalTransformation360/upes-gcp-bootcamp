# DE Day 2 — Testing checklist (DE 2.1 – 2.5)

Run every command below, in order, in **Cloud Shell** on the real lab project, logged in as a
**test student account** (not the owner — permission gaps only show up for students). Tick each
expected result. Anything marked ⚠️ was written without checking the live docs and must be confirmed
or fixed in the guide before delivery.

Numbers quoted as "expected" come from `labs/data/DATA-FACTS.json` (or simple sums of it). Where a
guide shows no number, the expected result here is a shape, not a value.

## 0. Pre-flight (trainer)

| # | Command / check | Expected |
|---|---|---|
| 0.1 | `echo "$ME | $PROJECT_ID | $REGION"` | test handle, `upes-de-lab-2026`, `asia-south1` |
| 0.2 | `gcloud storage ls gs://upes-de-shared/bhooklagi/` | lists `orders/`, `orders_nested.ndjson`, `rainfall/` ⚠️ layout assumed by the guides |
| 0.3 | `gcloud storage ls gs://upes-de-shared/bhooklagi/orders/ \| wc -l` | `31` |
| 0.4 | `gcloud storage ls gs://upes-de-shared/bhooklagi/rainfall/` | exactly one `.csv` (IMD sub-divisional monthly rainfall 1901–2017, from data.gov.in) |
| 0.5 | Trainer script created `gs://upes-de-$ME-raw` and `-clean` in `asia-south1`, uniform access on | yes |
| 0.6 | Student roles let them: write objects in both own buckets, **update bucket config** (lifecycle) on own raw bucket, create tables in `bhooklagi_$ME` (or create the dataset), run jobs, read `upes-de-shared` | all true ⚠️ `storage.buckets.update` is easy to forget |

## DE 2.1 — Build the data lake

| # | Command | Expected |
|---|---|---|
| 1.1 | `gcloud storage buckets list --filter="name~upes-de-$ME" --format="table(name,location,default_storage_class)"` | 2 rows, `ASIA-SOUTH1`, `STANDARD` ⚠️ filter syntax and field names |
| 1.2 | `gcloud storage buckets describe gs://upes-de-$ME-raw --format="yaml(name,location,default_storage_class,uniform_bucket_level_access,public_access_prevention)"` | `uniform_bucket_level_access: true`, `public_access_prevention: enforced` ⚠️ field names; does the trainer script enforce PAP? If not, change the guide's check |
| 2.1 | `gcloud storage ls gs://upes-de-shared/bhooklagi/` | as 0.2 |
| 2.2 | `gcloud storage ls gs://upes-de-shared/bhooklagi/orders/ \| wc -l` | `31` |
| 3.1 | `gcloud storage cp gs://upes-de-shared/bhooklagi/orders/*.csv gs://upes-de-$ME-raw/bhooklagi/orders/` | 31 files copied |
| 3.2 | `gcloud storage cp gs://upes-de-shared/bhooklagi/orders_nested.ndjson gs://upes-de-$ME-raw/bhooklagi/orders_nested/` | 1 file copied (~13 MB) |
| 3.3 | `gcloud storage ls gs://upes-de-$ME-raw/bhooklagi/orders/*.csv \| wc -l` | `31` |
| 3.4 | `gcloud storage ls gs://upes-de-$ME-raw/bhooklagi/orders_nested/` | one line ending `orders_nested.ndjson` |
| 4.1 | `gcloud storage cat gs://upes-de-$ME-raw/bhooklagi/orders/orders_2026-05-31.csv \| head -3` | header `order_id,order_ts,customer_id,restaurant_id,area,item_count,amount,payment_method,promo_code,rider_id,promised_min,delivered_min,is_late,rating,channel` + 2 rows |
| 4.2 | `gcloud storage cat .../orders_2026-05-31.csv \| tail -n +2 \| wc -l` | `5200` |
| 5.1 | the two `echo > ZONE.txt` + three `gcloud storage cp ZONE.txt ...` | 3 objects written |
| 5.2 | `gcloud storage ls gs://upes-de-$ME-clean/**` | 2 × `ZONE.txt`, one under `bhooklagi/orders/` |
| 7.1 | `cat > lifecycle-raw.json <<'EOF' ... EOF` then `python3 -m json.tool lifecycle-raw.json > /dev/null && echo "JSON OK"` | `JSON OK` |
| 8.1 | `gcloud storage buckets update gs://upes-de-$ME-raw --lifecycle-file=lifecycle-raw.json` | success, no error ⚠️ student permission |
| 8.2 | `gcloud storage buckets describe gs://upes-de-$ME-raw --format="yaml(lifecycle_config)"` | rule with `SetStorageClass` / `NEARLINE` / `age: 30` / `matchesPrefix: bhooklagi/` ⚠️ `lifecycle_config` key name |
| 9.1 | `gcloud storage du --summarize --readable-sizes gs://upes-de-$ME-raw` | ~20 MiB (7.4 MB CSVs + 12.7 MB ndjson + ZONE.txt) ⚠️ flag names |
| Boss | apply `solution/lifecycle-boss.json` with 8.1, describe with 8.2 | 3 rules shown; **re-apply `lifecycle-raw.json` afterwards** on the test account |
| Clean | `rm -f ZONE.txt`; `gcloud storage ls .../orders/*.csv \| wc -l` | `31` |

## DE 2.2 — Load it up

| # | Command | Expected |
|---|---|---|
| 1.1 | `bq --location=$REGION mk --dataset --description="BhookLagi warehouse for $ME" $PROJECT_ID:bhooklagi_$ME` | created, or `Already exists` |
| 1.2 | `bq show --format=prettyjson bhooklagi_$ME \| grep '"location"'` | `"location": "asia-south1"` |
| 2.1 | `bq --location=$REGION load --source_format=CSV --autodetect --skip_leading_rows=1 bhooklagi_$ME.orders_autodetect "gs://upes-de-$ME-raw/bhooklagi/orders/*.csv"` | `DONE` |
| 2.2 | `bq query --use_legacy_sql=false "SELECT COUNT(*) AS orders FROM bhooklagi_$ME.orders_autodetect"` | `78764` |
| 3.1 | `bq show --schema --format=prettyjson bhooklagi_$ME.orders_autodetect` | 15 cols; `order_ts` TIMESTAMP, `amount` INTEGER, `is_late` BOOLEAN, `rating` INTEGER, all NULLABLE ⚠️ confirm the autodetected types (all 78,764 amounts in the files are whole numbers, so INTEGER is expected; `promo_code` is blank on most rows — confirm it lands as STRING) |
| 4.1 | `cat > orders_schema.json ...` + `json.tool` | `schema OK` |
| 5.1 | `bq --location=$REGION load --source_format=CSV --skip_leading_rows=1 --replace bhooklagi_$ME.orders "gs://upes-de-$ME-raw/bhooklagi/orders/*.csv" ./orders_schema.json` | `DONE` |
| 5.2 | `bq query --use_legacy_sql=false "SELECT COUNT(*) AS orders, SUM(amount) AS total_rupees FROM bhooklagi_$ME.orders"` | `78764`, `39616354` ⚠️ confirm DATA-FACTS `revenue_total` = `SUM(amount)` |
| 6.1 | `SQL="SELECT DATE(order_ts, 'Asia/Kolkata') AS order_day ..."; bq query --use_legacy_sql=false --dry_run "$SQL"` | validated, well under 1 MB |
| 6.2 | `bq query --use_legacy_sql=false "$SQL"` | top row `2026-05-31`, `5200`; then two rows with `3823` (05-08, 05-16) |
| 6.3 | `bq query --use_legacy_sql=false "SELECT MIN(order_ts) FROM bhooklagi_$ME.orders"` | `2026-04-30 18:34:32 UTC` (first order is 00:04:32 IST on 1 May) |
| 7.1 | `cat > orders_2026-06-01.csv ...`; `gcloud storage cp orders_2026-06-01.csv gs://upes-de-$ME-raw/bhooklagi/incoming/orders_2026-06-01.csv` | 1 file copied |
| 7.2 | `bq --location=$REGION load --source_format=CSV --skip_leading_rows=1 bhooklagi_$ME.orders_autodetect gs://upes-de-$ME-raw/bhooklagi/incoming/orders_2026-06-01.csv` | **FAILS** with `Could not parse '249.50' as INT64 for field amount` ⚠️ exact error text; if the load instead succeeds or widens the type, the step must be rewritten |
| 8.1 | `bq --location=$REGION load ... --replace bhooklagi_$ME.orders_june_test ... ./orders_schema.json` | `DONE` |
| 8.2 | `bq query --use_legacy_sql=false "SELECT order_id, amount FROM bhooklagi_$ME.orders_june_test"` | `O9000001`, `249.5` |
| 9.1 | INFORMATION_SCHEMA.COLUMNS query | 8 rows; `amount` NUMERIC vs INT64; `order_id` is_nullable NO vs YES |
| Extra | payment-mix query in `solution/queries.sql` | UPI 61.95 · CARD 18.15 · WALLET 11.89 · COD 8.01 |
| Boss | `bq query ... "$(sed "s/[$]ME/$ME/g" boss-parquet.sql)"`, then `bq --location=$REGION load --source_format=PARQUET --replace bhooklagi_$ME.final_night "gs://upes-de-$ME-clean/bhooklagi/final_night/*.parquet"`; count | `5200` ⚠️ `EXPORT DATA` to an `asia-south1` bucket from an `asia-south1` dataset; NUMERIC round-trip through Parquet |
| Clean | `bq rm -f -t` ×2, `gcloud storage rm .../incoming/orders_2026-06-01.csv`, `rm -f` | `bq ls bhooklagi_$ME` shows `orders` only |

## DE 2.3 — Unpack the orders

| # | Command | Expected |
|---|---|---|
| 1.1 | `gcloud storage cat gs://upes-de-$ME-raw/bhooklagi/orders_nested/orders_nested.ndjson \| head -1` | order `O0051386`, Jakhan, 4 items with `Chicken Momos (6)` listed twice |
| 2.1 | `cat > orders_nested_schema.json ...` + `json.tool` | `schema OK` |
| 3.1 | `bq --location=$REGION load --source_format=NEWLINE_DELIMITED_JSON --replace bhooklagi_$ME.orders_nested gs://upes-de-$ME-raw/bhooklagi/orders_nested/orders_nested.ndjson ./orders_nested_schema.json` | `DONE` ⚠️ JSON loader must accept `"2026-05-22 18:30:58+05:30"` as TIMESTAMP |
| 3.2 | count / min day / max day query | `27379`, `2026-05-22`, `2026-05-31` (27,379 = sum of DATA-FACTS daily counts for 22–31 May) |
| 4.1 | OFFSET query, LIMIT 5 | 5 rows, `lines` = `item_count` |
| 4.2 | `COUNTIF(item_count != ARRAY_LENGTH(items))` | `0` (checked locally on the file) |
| 5.1 | UNNEST query, LIMIT 6 | repeated `order_id`s, one row per dish line |
| 6.1 | rows_after_unnest vs real_orders | rows > orders; `real_orders` = `27379` |
| 7.1 | top-3 dry run | a few MB at most |
| 7.2 | top-3 query with `--max_rows=100` | 36 rows (12 areas × 3). Checked locally: drinks (Masala Chai, Cold Coffee, Cappuccino) top most areas; **Bidholi** = Egg Roll, Chole Bhature, Golgappa (8); Jakhan = pizza/garlic bread; Dalanwala = Grilled Chicken Bowl, Protein Shake, Greek Salad |
| 8.1 | Bidholi share on 31 May | `19.9` ⚠️ confirm DATA-FACTS `bidholi_final_share` uses the IST date (it matches the nested file's 5,200 final-night rows) |
| Boss | `boss-top3.sql` via `sed` | table created; 12 rows, `ARRAY_LENGTH(top3)` = 3 each |
| Clean | `bq rm -f -t bhooklagi_$ME.area_top_dishes`; `rm -f orders_nested_schema.json` | `bq ls` shows `orders`, `orders_nested` |

## DE 2.4 — Query the lake without loading it

| # | Command | Expected |
|---|---|---|
| 1.1 | `CREATE OR REPLACE EXTERNAL TABLE bhooklagi_$ME.orders_ext (...) OPTIONS (format='CSV', uris=[...], skip_leading_rows=1)` via `bq query` | success; `bq ls` shows `orders_ext` type `EXTERNAL` |
| 2.1 | `SELECT COUNT(*) ... orders_ext` | `78764` |
| 3.1 | dry run on `orders` | small byte estimate (one column) |
| 3.2 | dry run on `orders_ext` | "will process 0 bytes" ⚠️ confirm what the dry run reports for an external CSV table; adjust the guide's wording if it gives an estimate or an error |
| 4.1 | `JOB_N=race_native_${ME}_$(date +%s)`; `JOB_X=...`; two `bq query --nouse_cache --job_id=...` | both: Rajpur Road 13235 · Bidholi 10786 · Clock Tower 9279 · Prem Nagar 7313 |
| 5.1 | `bq --location=$REGION show --format=json -j $J \| jq '{...}'` for both jobs | native bytes ≪ external bytes; external ≈ size of the 31 CSVs (~7.4 MB) ⚠️ `--location` needed for `show -j`; field paths `.statistics.totalBytesProcessed`, `.statistics.startTime/endTime` (ms strings), `.statistics.query.totalSlotMs`; `jq` present in Cloud Shell |
| 5.2 | `gcloud storage du --summarize --readable-sizes gs://upes-de-$ME-raw/bhooklagi/orders/` | ~7.4 MiB |
| 6.1 | copy 31 May file to `...-resent.csv`; the two-count query | `83964` / `78764` (78,764 + 5,200) |
| 6.2 | `gcloud storage rm ...-resent.csv`; count ext | `78764` |
| 7 | read the table | ⚠️ confirm 2026 names: "Lakehouse table (formerly BigLake)", the current name for Iceberg tables in BigQuery, Datastream's current source list, DTS source list |
| Boss | `boss-file-name.sql` via `sed` | top file `.../orders_2026-05-31.csv` = `5200`, then two files at `3823` (05-08, 05-16) |
| Clean | `bq rm -f -t bhooklagi_$ME.orders_ext`; count CSVs | `31` |

## DE 2.5 — 117 years of Uttarakhand rain

| # | Command | Expected |
|---|---|---|
| 1.1 | `gcloud storage ls gs://upes-de-shared/bhooklagi/rainfall/` | one CSV ⚠️ file name; dataset title on data.gov.in ("Sub Divisional Monthly Rainfall from 1901 to 2017") |
| 1.2 | `gcloud storage cp "gs://upes-de-shared/bhooklagi/rainfall/*.csv" gs://upes-de-$ME-raw/imd/rainfall/` | copied |
| 2.1 | `gcloud storage cat "gs://upes-de-$ME-raw/imd/rainfall/*.csv" \| head -3` | header incl. `SUBDIVISION,YEAR,JAN,...,DEC,ANNUAL,...` ⚠️ exact header names (queries assume `SUBDIVISION`, `YEAR`, `JUN`, `ANNUAL`; the seasonal columns may be `Jan-Feb` style or `JF` style); ⚠️ does `gcloud storage cat` accept a wildcard |
| 3.1 | `bq --location=$REGION load --source_format=CSV --autodetect --skip_leading_rows=1 --replace bhooklagi_$ME.imd_rainfall "gs://.../imd/rainfall/*.csv"` | `DONE` ⚠️ if autodetect fails on `NA` cells, add `--null_marker=NA` to the guide's command |
| 3.2 | `bq show --schema ...` | SUBDIVISION STRING, YEAR INTEGER, months FLOAT (or STRING) |
| 4.1 | Uttarakhand count query (dry run, then run) | `117`, `1901`, `2017` ⚠️ exact subdivision spelling in the file |
| 5.1 | June avg/min/max | max = `488.9` |
| 6.1 | wettest Junes | top row `2013`, `488.9`, `times_average` ≈ `3.0` ⚠️ confirm 2013 is the top June and the ratio rounds to about 3 |
| 7.1 | decades query | 12 rows, 1900 … 2010 |
| Boss | `boss-zscore.sql` via `sed` | 5 rows; see whether 2013-JUN is among them (not promised in the guide) |
| Clean | optional `bq rm -f -t bhooklagi_$ME.imd_rainfall` | table gone if chosen |
| Tone | Step 6 text about Kedarnath | plain, no jokes, no emoji in that step; credit line present at top and bottom |

## All ⚠️ VERIFY-ON-GCP items

1. **2.1** `gcloud storage buckets list --filter="name~..."` syntax and `--format` field names `name,location,default_storage_class`.
2. **2.1** `gcloud storage buckets describe` field names `uniform_bucket_level_access`, `public_access_prevention`; whether the trainer script enforces public access prevention.
3. **2.1** Shared bucket layout: `gs://upes-de-shared/bhooklagi/orders/`, `.../orders_nested.ndjson`, `.../rainfall/` (must match `labs/00-setup/trainer-setup.md`).
4. **2.1** `lifecycle_config` as the key shown by `describe`; students hold `storage.buckets.update` on their own raw bucket.
5. **2.1** `gcloud storage du --summarize --readable-sizes` flags.
6. **2.2** Types chosen by autodetect for the order CSVs (esp. `amount` INTEGER, `promo_code` STRING, `order_ts` TIMESTAMP).
7. **2.2** Exact error when appending `249.50` to an INTEGER column; plus the location-mismatch error wording in the "When it breaks" tables of 2.2 and 2.4.
8. **2.2** DATA-FACTS `revenue_total` (39616354) equals `SUM(amount)`.
9. **2.2 boss** `EXPORT DATA` to Parquet and reload with no schema (NUMERIC round-trip).
10. **2.3** JSON load of `"YYYY-MM-DD HH:MM:SS+05:30"` into TIMESTAMP.
11. **2.3** DATA-FACTS `bidholi_final_share` (19.9) reproduces with `DATE(order_ts, 'Asia/Kolkata') = '2026-05-31'`.
12. **2.4** Dry-run output for an external CSV table ("0 bytes").
13. **2.4** `bq --location=$REGION show --format=json -j JOB` and the `jq` field paths; `jq` available in Cloud Shell.
14. **2.4** 2026 product names: Lakehouse (formerly BigLake) tables, Apache Iceberg table naming in BigQuery, Datastream sources, Data Transfer Service sources; doc URLs in the Docs list still resolve.
15. **2.5** data.gov.in dataset title; licence URL `https://data.gov.in/government-open-data-license-india`; CSV file name in the shared bucket.
16. **2.5** CSV header names and `Uttarakhand` spelling; `NA` cells and whether `--null_marker=NA` is needed.
17. **2.5** June 2013 = 488.9 mm is the wettest June and ≈ 3× the 1901–2017 June average.
18. **2.5** `gcloud storage cat` with a wildcard URL.
19. **All labs** Professional Data Engineer exam-guide section names used in "You can now say".
20. **All labs** Every URL under `## Docs` (written from memory, not fetched).
