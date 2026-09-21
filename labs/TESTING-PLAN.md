# Pre-delivery test plan

**Status as of 21 Sep 2026: nothing in this repo has been run against a real Google Cloud project.**
Every command was written from the docs, not from a terminal. Google Cloud CLI is not installed on
the authoring machine. Content deadline is **25 Sep**, delivery from **1 Oct** — so this is the
critical path.

This file is the order to test in. The detail is in each day's `TESTING.md`; this is what to do
first, what can slip, and how long it takes.

## What you need before you start

- [ ] Google Cloud CLI installed locally (or just use **Cloud Shell** — it has `gcloud`, `bq` and
      `jq` already, and it is what the students use. Cloud Shell is the honest test environment)
- [ ] The class project created and billed, with a budget (`00-setup/trainer-setup.md` §1)
- [ ] **Two test accounts**, neither of them an Owner:
      one `track=de`, one `track=ml`, both run through `grant-access.sh`
- [ ] Several hours. See the estimates below

> ⚠️ **Test as a student, never as Owner.** An Owner account silently passes every permission check
> that a student will fail. Half the point of this exercise is finding those.

## The order

### Phase 0 — Provisioning (~2 hours, blocks everything)

`00-setup/trainer-setup.md` §1–§6, end to end, plus the two test accounts.

Stop at the first thing that does not work; nothing downstream is meaningful until the project, the
shared data and the roles exist. Watch for the paths: everything reads
`gs://upes-de-shared/bhooklagi/…`.

### Phase 1 — Day 1 (~2 hours, highest blast radius)

`day1/TESTING.md` — **19 VERIFY items.** Every student's first hour, and the one session where a
failure hits 130 people at once. Test it twice: once on the DE account, once on the ML account.

If you only have time for one phase, this is it.

### Phase 2 — The two riskiest labs of the week (~2 hours)

Out of order on purpose, because both have a long lead time and a real chance of not working:

1. **DE 3.4 — Quality gates (Dataform).** Repository + workspace + `dataform-runner` service account,
   with strict act-as possibly in the way. Know whether Plan B (scheduled queries) is the real path
   before you stand in front of the room.
2. **ML 3.3 + ML 3.2 — AutoML and Experiments.** The AutoML model must be trained in advance, and the
   Experiments metadata store must be warmed up in `asia-south1`. Both have to be done days early
   anyway, so finding out now costs nothing extra.

### Phase 3 — Track days in delivery order (~2 hours each)

| Order | File | VERIFY items | Notes |
|---|---|---|---|
| 3a | `de/day2/TESTING.md` | 1 | Mostly `bq load` and SQL — lowest risk of the week |
| 3b | `ml/day2/TESTING.md` | 2 | BigQuery ML only, no infrastructure |
| 3c | `de/day3/TESTING.md` | 2 | Dataform already covered in Phase 2 |
| 3d | `ml/day3/TESTING.md` | 5 | Free Colab sign-in, Vision + Translate |
| 3e | `de/day4/TESTING.md` | 2 | **Needs the quota increase already granted** |
| 3f | `ml/day4/TESTING.md` | 9 | Cloud Run source deploys, service agents, pipelines |
| 3g | `de/day5/TESTING.md` | 3 | Budget 3 hours: the Airflow install alone is ~10 min |
| 3h | `ml/day5/TESTING.md` | 28 | **Most unverified day in the repo** — Gemini in `asia-south1` is the open question |

### Phase 4 — The capstones (~1 hour)

Both `5.4` labs, tested as a **team of two accounts**, not solo. Most capstone failures are sharing
failures: the team dataset, the Pub/Sub service agent on it, and teammates' access to each other's
tables. Also run each `solution/reference-*.sh` on a clean team dataset — that script is the
"stuck at minute 40" escape hatch and it must work.

## Things with a lead time — start these today, whatever else slips

| Lead time | What | Where |
|---|---|---|
| **3+ working days** | Dataflow / Compute CPU quota increase in `asia-south1`, and in-use IPs. Quota requests are not instant, and DE Day 4 does not work without it | `trainer-setup.md` §7 |
| 1 evening | AutoML model trained once for the class | `ml/day3/TESTING.md` Part B |
| 1 evening | Experiments metadata store warm-up | `ml/day3/TESTING.md` A4 |
| 25–40 min | Managed Airflow environment, **if** you are demoing it | `trainer-setup.md` §7 |
| Minutes | `payouts-workflow.yaml` staged to `gs://upes-de-shared/day5/` — DE 5.1 Path B dies without it | `trainer-setup.md` §3 |
| Minutes | `gemini_conn` BigQuery connection + its service account role | `ml/day5/TESTING.md` A3 |

## The open questions most likely to change a guide

These are not typos — each one would change what a lab *does*:

1. **Gemini model availability for BigQuery remote models in `asia-south1`** (ML 5.5). The US
   fallback is written up, but it changes the dataset location for that lab.
2. **`PHONE_NUMBER` detection on a bare 10-digit Indian mobile** with no `+91` (DE 5.2 step 2). If it
   does not fire, the sample rows in the guide need changing.
3. **Whether 1,212 actual orders at 20:00 really falls outside ARIMA's 90% band** (DE 5.5 step 5).
   That is the punchline of the lab.
4. **Airflow 3.1.0 installing cleanly in Cloud Shell** within the session, with a constraints file for
   Cloud Shell's Python (DE 5.1 step 1). If not, Path B becomes the main path for everyone.
5. **Dataform repository creation by a student-level account** (DE 3.4).
6. **`gcloud monitoring policies create`: GA or still alpha** in 2026 (DE 5.3 step 6).

## As you test

- Fix the guide **immediately** when reality disagrees — do not collect a list to apply later.
- Replace every paraphrased error message in the "😵 When it breaks" tables with the **real text** you
  see. Those tables are the students' first line of support.
- Record real timings (installs, training, job runs) and put them in the guide. "This takes about 4
  minutes" prevents a hundred raised hands.
- Delete the `⚠️ VERIFY-ON-GCP` marker once you have verified the thing. A stale marker is worse than
  none — it makes the whole file look unchecked.
- Note anything that cost more than you expected. The budget is small.
