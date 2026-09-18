# Lab 2.1 — Build the data lake

> ⏱ **40 min** · 👤 Solo · 💸 about ₹2 · 📶 Beginner · Day 2 · Session 1

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real.

## The story

Riya (CTO) has 31 days of BhookLagi order files sitting on someone's laptop. Before anything clever
can happen, the files need a home that the whole company can trust. Tonight you give them one.

**By the end you will have** a three-zone data lake in Cloud Storage with the season's orders in it,
a lifecycle rule that moves old raw files to cheaper storage, and the exact cost of keeping it.

## You will build

```mermaid
flowchart LR
  A[orders CSV files] --> B[upes-de-$ME-raw<br/>raw zone]
  B --> C[upes-de-$ME-clean<br/>clean zone]
  C --> D[(BigQuery<br/>tomorrow)]
  B -. lifecycle rule .-> E[Nearline after 30 days]
```

## Before you start

- [ ] Cloud Shell is open and `echo $ME` prints your roll number
- [ ] `gcloud config get-value project` prints the lab project
- [ ] You finished Lab 1.1

## Steps

### 1. Make your raw zone

```bash
gcloud storage buckets create gs://upes-de-$ME-raw \
  --location=$REGION \
  --uniform-bucket-level-access
```

✅ **Check:** `gcloud storage buckets list --filter="name:upes-de-$ME"` lists your bucket.

### 2. …

## 🧠 Why this matters

Three or four lines on the concept: why zones, what "uniform bucket-level access" saves you from,
when a lake beats a database.

## 🔥 Boss level

One harder, optional task. No hand-holding, just the goal and a hint.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `AccessDeniedException: 403` | Your account is not yet in the project's IAM | Tell a mentor your roll number |
| `ServiceException: 409 Bucket already exists` | Bucket names are global; someone used yours | Add your roll number, it must be unique |

## 🧹 Clean up

```bash
# nothing to delete today — tomorrow's lab uses this bucket
```

## 📌 You can now say

"I built a zoned data lake on Cloud Storage with lifecycle management."
Maps to: *Professional Data Engineer — Storing the data → Using a data lake*.

## Docs

- Create buckets: https://cloud.google.com/storage/docs/creating-buckets
- Lifecycle: https://cloud.google.com/storage/docs/lifecycle
