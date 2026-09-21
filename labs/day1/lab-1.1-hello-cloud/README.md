# Lab 1.1 — Hello Cloud

> ⏱ **35 min** · 👤 Solo · 💸 near zero (a few KB of storage, one tiny query) · 📶 Easy · Day 1 · Session 1

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

## The story

Welcome to BhookLagi, Dehradun's 10-minute food delivery startup. You are one of its first data interns,
and on your first morning the CTO hands you a laptop and says: "We have data everywhere and no idea what
it says." Before you can fix that, you need a desk in the cloud.

**By the end you will have** a working Cloud Shell with your three variables saved, a clear idea of what
you are and are not allowed to touch, BhookLagi's menu file sitting in your own bucket, and your first
`gcloud` and `bq` commands behind you.

## You will build

```mermaid
flowchart LR
  A[You in Cloud Shell<br/>$ME $PROJECT_ID $REGION] --> B[gs://upes-de-shared/bhooklagi<br/>read-only]
  B -- copy menu_items.csv --> C[gs://upes-de-$ME-raw<br/>your bucket]
  A --> D[(BigQuery<br/>shared dataset)]
  A -. blocked by IAM .-> E[Writing to shared stuff]
```

## Before you start

- [ ] You gave your trainer the Google account you will sign in with, and they said "you're in"
- [ ] You know your roll number (we use it in lowercase, for example `r0000001`)
- [ ] A laptop with Chrome or Edge. A phone works for reading this guide, not for typing commands.

## Steps

### 1. Open Cloud Shell

Go to https://console.cloud.google.com and sign in with the account you gave the trainer. In the top bar,
use the project picker (next to the Google Cloud logo) and pick the lab project, **upes-de-lab-2026**.
Then click the **Activate Cloud Shell** icon, the little `>_` in the top-right corner. A terminal slides up
from the bottom. The first start can take a minute; it is building you a small free Linux machine.

✅ **Check:** you see a prompt ending in `$`. Type `whoami` and press Enter; it prints a username.

### 2. Point `gcloud` at the lab project

```bash
gcloud config set project upes-de-lab-2026
gcloud config list
```

If your trainer wrote a different project ID on the board, use that one instead in the first line.
If Cloud Shell pops up an **Authorize** box, click Authorize; it is asking to use your login.

✅ **Check:** `gcloud config list` shows `account = ` your email and `project = upes-de-lab-2026`.

### 3. Set your three variables (once, forever)

Every command in this bootcamp uses `$ME`, `$PROJECT_ID` and `$REGION`. This block asks for your roll
number, cleans it up and saves all three so they survive a Cloud Shell restart.

```bash
read -p "Your roll number (e.g. r0000001): " ME
export ME=$(echo "$ME" | tr 'A-Z' 'a-z' | tr -cd 'a-z0-9')
export PROJECT_ID=$(gcloud config get-value project 2>/dev/null)
export REGION=asia-south1
cat >> ~/.bashrc <<EOF
export ME=$ME
export PROJECT_ID=$PROJECT_ID
export REGION=$REGION
EOF
echo "ME=$ME  PROJECT_ID=$PROJECT_ID  REGION=$REGION"
```

✅ **Check:** the last line prints your lowercase roll number, `upes-de-lab-2026` and `asia-south1`.
Open a new Cloud Shell tab (the `+` next to the tab name) and run `echo $ME`; it still prints your roll number.

### 4. Who am I, as far as Google Cloud knows?

```bash
gcloud auth list
gcloud config get-value account
```

✅ **Check:** your email appears with a `*` next to it, meaning it is the active account.

### 5. Look at IAM (and get told "no", on purpose)

IAM decides **who** can do **what** on **which** resource. Try to read the whole project's rulebook:

```bash
gcloud projects get-iam-policy $PROJECT_ID --format="table(bindings.role)" | head -20
```

You will most likely see `PERMISSION_DENIED`. Good. You were not given permission to read the project's
policy, only to do your labs. ⚠️ VERIFY-ON-GCP (confirm a student account is denied here). Now read the
rulebook of something you *do* own, your raw bucket:

```bash
gcloud storage buckets get-iam-policy gs://upes-de-$ME-raw
```

✅ **Check:** the output lists `roles/storage.admin` with `user:` followed by your email.

Here is your badge for the week, in plain words:

| Role | On what | Means |
|---|---|---|
| `roles/storage.admin` | your two buckets only | do anything in `upes-de-$ME-raw` and `upes-de-$ME-clean` |
| `roles/storage.objectViewer` | `upes-de-shared` bucket | read the course data, never change it |
| `roles/bigquery.user` + `roles/bigquery.jobUser` | the project | run queries, create your own dataset |
| `roles/bigquery.dataViewer` | the `shared` dataset | read the shared tables |

There are more roles for later days (Pub/Sub, Cloud Run functions and friends). Each one is the smallest
role that does the job. That idea has a name: **least privilege**.

### 6. Meet your pre-created buckets

Your trainer made two buckets for you before today. Look at the raw one:

```bash
gcloud storage buckets describe gs://upes-de-$ME-raw --format="value(name,location)"
gcloud storage ls gs://upes-de-$ME-raw
```

✅ **Check:** the first command prints `upes-de-<your roll number>-raw` and `ASIA-SOUTH1`. The second prints
nothing at all, because the bucket is empty. Empty is correct.

### 7. Peek into the shared bucket

```bash
gcloud storage ls gs://upes-de-shared/bhooklagi/
gcloud storage ls gs://upes-de-shared/bhooklagi/orders/ | head -5
```

✅ **Check:** you see files such as `menu_items.csv`, `restaurants.csv`, `riders.csv` and a folder
`orders/`. The second command lists `orders_2026-05-01.csv` and friends: one file per day of May 2026.

### 8. Copy the menu to your laptop-in-the-cloud, then to your bucket

```bash
gcloud storage cp gs://upes-de-shared/bhooklagi/menu_items.csv ~/menu_items.csv
head -5 ~/menu_items.csv
grep -c "Momos" ~/menu_items.csv
gcloud storage cp ~/menu_items.csv gs://upes-de-$ME-raw/day1/menu_items.csv
gcloud storage ls -l gs://upes-de-$ME-raw/day1/
```

✅ **Check:** `head` shows the header `item_id,restaurant_id,item_name,category,price,is_veg,spice_level`
and rows like `Dal Makhani`. `grep -c` prints a number bigger than zero (this is Dehradun, of course there
are momos). The last command lists `menu_items.csv` with a size and a timestamp.

### 9. Try to break the rules (you will fail, and that's the point)

```bash
gcloud storage cp ~/menu_items.csv gs://upes-de-shared/bhooklagi/prank.csv
```

✅ **Check:** you get a `403` / `AccessDeniedException`. The shared bucket is read-only for everyone,
so one sleepy intern cannot wipe out the data for 130 people.

### 10. Your first `bq` commands

`bq` is the command-line tool for BigQuery, Google's data warehouse. List the datasets, then the shared tables:

```bash
bq ls --project_id=$PROJECT_ID
bq ls $PROJECT_ID:shared
bq show --schema --format=prettyjson $PROJECT_ID:shared.restaurants | head -20
bq head -n 5 $PROJECT_ID:shared.restaurants
```

✅ **Check:** the first list shows `shared` (and, as the day goes on, your classmates' `bhooklagi_...`
datasets; you can see their names but not their data). The second shows `restaurants`, `menu_items`,
`customers`, `riders`, `matches`. `bq head` prints five restaurants, including `Malsi Tandoor House`.

### 11. Your first query, with a price check first

Always ask "how much will this read?" before you run a query:

```bash
bq query --use_legacy_sql=false --dry_run \
  "SELECT area, COUNT(*) AS restaurants FROM shared.restaurants GROUP BY area ORDER BY restaurants DESC"
bq query --use_legacy_sql=false \
  "SELECT area, COUNT(*) AS restaurants FROM shared.restaurants GROUP BY area ORDER BY restaurants DESC"
```

✅ **Check:** the dry run says the query "will process" a small number of bytes (a few KB) and runs
nothing. The real run prints a table of Dehradun areas; **Clock Tower** is at the top.

### 12. The house rules of a shared project

One project, 130 people, one small budget. Read these out loud to your neighbour:

1. **Only touch things with your `$ME` in the name.** Your dataset, your buckets, your jobs.
2. **`--dry_run` before any query on a big table.** Scanning is what costs money in BigQuery.
3. **No VMs, clusters or GPUs.** If a lab does not tell you to create it, do not create it.
4. **Clean up at the end of every lab.** Every guide has a 🧹 section. Do it.
5. **Never create or download service account keys**, and never paste credentials into chat or GitHub.
6. **Stuck for more than 5 minutes?** Raise a hand. Struggling alone is not a bonus mark.

✅ **Check:** your neighbour can repeat rule 2 back to you.

## 🧠 Why this matters

A **project** is a box that holds resources and a bill. **IAM** decides who can do what inside it, and
the safest setting is the smallest one that works: that is why you own two buckets and can only read the
rest. **Regions** (like `asia-south1`, Mumbai) decide where data physically lives, which matters for speed,
cost and Indian data rules. Cloud Shell gives everyone the same tools with no installs, so "works on my
machine" stops being an excuse.

## 🔥 Boss level

Find out **which categories** of dish BhookLagi's menu has the most of, using only the file in Cloud Shell
(no BigQuery). Hint: `cut -d, -f4`, `sort`, `uniq -c`, `sort -nr`. Then answer the same question with one
`bq query` against `shared.menu_items` and check they agree.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `ERROR: (gcloud.config.set) ... project ... not found or permission denied` | Your account is not in the lab project yet, or you signed in with a different Google account | Check the email in the top-right avatar. If it is right, tell a mentor your roll number |
| `echo $ME` prints nothing | You opened a new tab before step 3 finished, or step 3 had a typo | Run `source ~/.bashrc`. If still blank, redo step 3 |
| `AccessDeniedException: 403 ... does not have storage.objects.list access` on your own bucket | `$ME` is wrong (capital letters, a space) or the trainer has not created your bucket yet | Run `echo $ME`; it must be lowercase letters and digits only. Otherwise ask a mentor |
| `BigQuery error in ls operation: Access Denied: Dataset ...:shared` | The trainer's access script has not reached your email yet | Tell a mentor; carry on with steps 6–9 meanwhile |
| `Error in query string: Error processing job ... Syntax error` | You ran a query without `--use_legacy_sql=false` | Add the flag; our SQL is standard GoogleSQL |
| Cloud Shell says "session disconnected" | Idle timeout | Click Reconnect. Your files and `~/.bashrc` are kept |

## 🧹 Clean up

Day 2 starts with an empty lake, so remove today's copy:

```bash
gcloud storage rm gs://upes-de-$ME-raw/day1/menu_items.csv
rm ~/menu_items.csv
```

✅ **Check:** `gcloud storage ls gs://upes-de-$ME-raw` prints nothing. Keep your buckets and your
`~/.bashrc`; you need them all week.

## 📌 You can now say

"I worked in a shared, least-privilege Google Cloud project from Cloud Shell, using gcloud, Cloud Storage
and the bq CLI."
Maps to: *Professional Data Engineer — Designing data processing systems → Designing for security and
compliance (IAM, least privilege)*.

## Docs

- Cloud Shell: https://cloud.google.com/shell/docs
- gcloud config: https://cloud.google.com/sdk/gcloud/reference/config/set
- IAM overview: https://cloud.google.com/iam/docs/overview
- Cloud Storage IAM roles: https://cloud.google.com/storage/docs/access-control/iam-roles
- gcloud storage: https://cloud.google.com/sdk/gcloud/reference/storage
- bq command-line tool: https://cloud.google.com/bigquery/docs/bq-command-line-tool
- Dry runs: https://cloud.google.com/bigquery/docs/running-queries#dry-run
