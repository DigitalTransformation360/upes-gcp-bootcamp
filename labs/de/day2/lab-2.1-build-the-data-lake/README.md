# DE 2.1 — Build the data lake

> ⏱ **40 min** · 👤 Solo · 💸 near zero (about 20 MB of files) · 📶 Beginner · DE Day 2 · Session 1

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real.

## The story

Riya (CTO) has 31 days of BhookLagi order files for May 2026 sitting in a shared folder that nobody
owns. Last week an intern "cleaned" one of them by hand and a whole day of orders quietly changed.
Never again. Tonight you give the files a proper home: a raw zone nobody edits, a clean zone for
tidy data, and a rule that moves old raw files to cheaper storage on autopilot.

**By the end you will have** your own two-bucket data lake in Mumbai (`asia-south1`), all
**78,764** May orders in the raw zone, the nested orders file ready for DE 2.3, and a lifecycle rule
that sends raw files to Nearline after 30 days.

## You will build

```mermaid
flowchart LR
  S[(gs://upes-de-shared<br/>bhooklagi/)] -->|gcloud storage cp| R[upes-de-$ME-raw<br/>raw zone<br/>bhooklagi/orders/<br/>bhooklagi/orders_nested/]
  R -. tomorrow .-> C[upes-de-$ME-clean<br/>clean zone<br/>bhooklagi/orders/]
  R -->|DE 2.2| BQ[(BigQuery<br/>bhooklagi_$ME)]
  R -. lifecycle rule .-> N[Nearline<br/>after 30 days]
```

## Before you start

- [ ] Cloud Shell is open (console.cloud.google.com → the `>_` icon, top right)
- [ ] `echo "$ME | $PROJECT_ID | $REGION"` prints your roll number, the lab project and `asia-south1`.
      If anything is blank, re-run the setup block from `labs/00-setup/student-setup.md`.
- [ ] You finished the Day 1 labs (so `gcloud` and `bq` already know your project)

## Steps

### 1. Find your two buckets 🪣

The trainer's setup script already created your buckets, so nobody fights over names at 9 am. Bucket
names are **global** across all of Google Cloud — that is why your roll number is in them.

```bash
gcloud storage buckets list --filter="name~upes-de-$ME" --format="table(name,location,default_storage_class)"
```

✅ **Check:** two rows — `upes-de-<your roll>-raw` and `upes-de-<your roll>-clean`, location
`ASIA-SOUTH1`, class `STANDARD`. ⚠️ VERIFY-ON-GCP (field names in `--format`)

Now look closer at the raw one:

```bash
gcloud storage buckets describe gs://upes-de-$ME-raw \
  --format="yaml(name,location,default_storage_class,uniform_bucket_level_access,public_access_prevention)"
```

✅ **Check:** `uniform_bucket_level_access: true` and `public_access_prevention: enforced`. That
means permissions are set once, for the whole bucket, and nothing in it can ever be made public by
accident. ⚠️ VERIFY-ON-GCP (field names; whether the trainer script enforces public access prevention)

### 2. Peek at the shared source 👀

```bash
gcloud storage ls gs://upes-de-shared/bhooklagi/
gcloud storage ls gs://upes-de-shared/bhooklagi/orders/ | wc -l
```

✅ **Check:** the first command shows `orders/`, `orders_nested.ndjson` and `rainfall/` (plus a few
others). The second prints **31** — one file per day of May. ⚠️ VERIFY-ON-GCP (exact shared layout)

### 3. Copy the orders into your raw zone 📦

Cloud Storage has no real folders. A "folder" is only a shared **prefix** in the object name, like
`bhooklagi/orders/`. We use prefixes to make zones inside each bucket.

```bash
gcloud storage cp gs://upes-de-shared/bhooklagi/orders/*.csv gs://upes-de-$ME-raw/bhooklagi/orders/
gcloud storage cp gs://upes-de-shared/bhooklagi/orders_nested.ndjson gs://upes-de-$ME-raw/bhooklagi/orders_nested/
```

This is a bucket-to-bucket copy: the bytes move inside Google's network, not through Cloud Shell.

✅ **Check:**

```bash
gcloud storage ls gs://upes-de-$ME-raw/bhooklagi/orders/*.csv | wc -l
gcloud storage ls gs://upes-de-$ME-raw/bhooklagi/orders_nested/
```

prints **31**, then one line ending in `orders_nested.ndjson`.

### 4. Look inside a file (without downloading it) 🔍

```bash
gcloud storage cat gs://upes-de-$ME-raw/bhooklagi/orders/orders_2026-05-31.csv | head -3
gcloud storage cat gs://upes-de-$ME-raw/bhooklagi/orders/orders_2026-05-31.csv | tail -n +2 | wc -l
```

✅ **Check:** the header starts `order_id,order_ts,customer_id,restaurant_id,area,...` and the
second command prints **5200** — the DPL final night, 31 May. Normal days are around 2,000–2,360.
Hold on to that number, it comes back all week. 🏏

### 5. Label the zones 🏷️

A lake without rules becomes a swamp. Put a short note at the top of each bucket so the next
engineer knows the rules of the zone.

```bash
echo "RAW ZONE - files exactly as they arrived from the source. Never edit, never overwrite. Only add." > ZONE.txt
gcloud storage cp ZONE.txt gs://upes-de-$ME-raw/ZONE.txt

echo "CLEAN ZONE - validated, de-duplicated files written by pipelines. Humans read, pipelines write." > ZONE.txt
gcloud storage cp ZONE.txt gs://upes-de-$ME-clean/ZONE.txt
gcloud storage cp ZONE.txt gs://upes-de-$ME-clean/bhooklagi/orders/ZONE.txt
```

✅ **Check:** `gcloud storage ls gs://upes-de-$ME-clean/**` lists two `ZONE.txt` objects, one of
them under `bhooklagi/orders/`. The clean zone stays nearly empty today — Day 3 fills it.

### 6. Know your storage classes 🧊

Same bucket, same API, different "temperature". Colder = cheaper to store, but you pay to read it
back and there is a **minimum storage duration** (delete early and you are billed as if it stayed).

| Class | Minimum duration | Good for | BhookLagi example |
|---|---|---|---|
| Standard | none | hot data, read often | this week's orders |
| Nearline | 30 days | read about once a month | last month's raw files |
| Coldline | 90 days | read about once a quarter | last season |
| Archive | 365 days | kept for the auditors | GST records for years |

Prices change and depend on region, so we do not quote them here — check the
[pricing page](https://cloud.google.com/storage/pricing) for `asia-south1`. There is also
**Autoclass**, which moves objects between classes for you based on how they are used.

✅ **Check:** answer out loud to your neighbour: "If I put a file in Coldline and delete it after 10
days, am I billed for 10 days or 90?" (Answer: 90.)

### 7. Write the lifecycle rule as JSON 📜

Raw files are read a lot in their first month, then almost never. So: move anything under
`bhooklagi/` that is still in Standard to Nearline once it is 30 days old.

```bash
cat > lifecycle-raw.json <<'EOF'
{
  "rule": [
    {
      "action": { "type": "SetStorageClass", "storageClass": "NEARLINE" },
      "condition": {
        "age": 30,
        "matchesStorageClass": ["STANDARD"],
        "matchesPrefix": ["bhooklagi/"]
      }
    }
  ]
}
EOF
python3 -m json.tool lifecycle-raw.json > /dev/null && echo "JSON OK"
```

✅ **Check:** `JSON OK`. If you see `Expecting ',' delimiter`, a line got lost while pasting — paste
the whole block again.

### 8. Attach the rule to the raw bucket ⚙️

```bash
gcloud storage buckets update gs://upes-de-$ME-raw --lifecycle-file=lifecycle-raw.json
gcloud storage buckets describe gs://upes-de-$ME-raw --format="yaml(lifecycle_config)"
```

✅ **Check:** the output shows a rule with `SetStorageClass`, `NEARLINE`, `age: 30` and the
`bhooklagi/` prefix. ⚠️ VERIFY-ON-GCP (`lifecycle_config` field name; students need
`storage.buckets.update` on their own bucket)

Honest note: `age` counts from when each object was **created** — you copied them today, so nothing
moves for 30 days. And a new rule can take up to 24 hours to start acting. Nothing to watch live.

### 9. Measure your lake 📏

```bash
gcloud storage du --summarize --readable-sizes gs://upes-de-$ME-raw
```

✅ **Check:** one line of about 20 MiB. Tiny — the whole month of a food app fits in a phone photo
album. Real lakes hold terabytes, but the commands are exactly the same. ⚠️ VERIFY-ON-GCP (`du` flags)

## 🧠 Why this matters

A data lake is cheap, durable storage for files **as they are**, in any format (CSV, JSON, Avro,
Parquet, Iceberg). Zones stop the intern problem: raw is append-only, so you can always rebuild
everything downstream from it. Uniform bucket-level access means one IAM policy per bucket instead of
thousands of per-file permissions nobody can audit. Lifecycle rules turn "we should archive old stuff
someday" into something the platform does for you, every day, forever. This is the **E and L** of
ELT: extract and load first, transform later inside BigQuery.

## 🔥 Boss level

Write `lifecycle-boss.json` with **two** rules for the raw bucket: Standard → Nearline at 30 days
(as before) **and** Nearline → Coldline at 90 days. Then add a third that deletes anything under
`tmp/` after 1 day. Apply it and prove it with `describe`.
Hint: each rule is its own object inside the `"rule"` list. Peek at `solution/lifecycle-boss.json`
if stuck.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `The specified bucket does not exist` (404) | `$ME` is blank or has capitals, so the name is wrong — or the trainer script skipped you | `echo $ME` must print your lowercase roll number; if it does, tell a mentor |
| `AccessDeniedException: 403 ... does not have storage.objects.create access` | Your IAM role has not reached the bucket yet (it can take a couple of minutes) | Wait two minutes and retry; still failing → mentor |
| `One or more URLs matched no objects` | Typo in the path, or the shared layout is different | Run `gcloud storage ls gs://upes-de-shared/bhooklagi/` and copy the path from there |
| `ERROR: ... lifecycle ... Invalid JSON` or `Expecting ',' delimiter` | The heredoc was pasted half-way | Paste the whole `cat > ... EOF` block again, re-run `json.tool` |
| `bash: gcloud: command not found` | You are in your laptop's terminal, not Cloud Shell | Open Cloud Shell in the console |
| `403 ... storage.buckets.update` on step 8 | Your role lets you write objects but not change bucket settings | Tell a mentor — the trainer grants it per bucket |

## 🧹 Clean up

```bash
rm -f ZONE.txt
# Keep both buckets and the rule — DE 2.2, 2.3 and 2.4 read from them.
```

✅ **Check:** `gcloud storage ls gs://upes-de-$ME-raw/bhooklagi/orders/*.csv | wc -l` still says 31.

## 📌 You can now say

"I built a zoned data lake on Cloud Storage with uniform access, storage classes and lifecycle
management."
Maps to: *Professional Data Engineer — Section 3: Storing the data → Using a data lake* (and
*Selecting storage systems*). ⚠️ VERIFY-ON-GCP (section wording in the current exam guide)

## Docs

- Buckets and `gcloud storage buckets`: https://cloud.google.com/storage/docs/creating-buckets
- Uniform bucket-level access: https://cloud.google.com/storage/docs/uniform-bucket-level-access
- Public access prevention: https://cloud.google.com/storage/docs/public-access-prevention
- Storage classes: https://cloud.google.com/storage/docs/storage-classes
- Autoclass: https://cloud.google.com/storage/docs/autoclass
- Lifecycle management: https://cloud.google.com/storage/docs/lifecycle
- Lifecycle configurations: https://cloud.google.com/storage/docs/managing-lifecycles
- Folders and prefixes: https://cloud.google.com/storage/docs/objects#simulated-folders
- Pricing: https://cloud.google.com/storage/pricing
- Exam guide: https://cloud.google.com/learn/certification/data-engineer
