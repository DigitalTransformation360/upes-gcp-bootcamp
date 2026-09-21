# Run of show — Data Engineering track

For Siddarth sir and Vikas sir. One page per day. Day 1 is shared with the ML track and is in
[`run-of-show-ml.md`](run-of-show-ml.md) too — same room, same deck.

**The shape of every day**

| Time | Block |
|---|---|
| 9:00 – 10:30 | Session 1 — ~45 min teach, ~40 min lab |
| 10:30 – 10:45 | Chai |
| 10:45 – 12:15 | Session 2 |
| 12:15 – 1:15 | Lunch |
| 1:15 – 2:45 | Session 3 |
| 2:45 – 3:00 | Chai |
| 3:00 – 4:30 | Session 4 |
| 4:30 – 5:00 | Quiz, recap, exam corner, bonus lab for whoever is flying |

**Every morning, before the room fills (10 minutes)**

- [ ] Deck open in **Presenter View** — the speaker notes carry the timing and the "ask them this first" line
- [ ] Today's `TESTING.md` open in a second window, at the "When it breaks" items
- [ ] Your own Cloud Shell signed in as the **test student**, not as Owner
- [ ] Yesterday's evening checklist actually run (`trainer-setup.md` §8) — no jobs left running
- [ ] Write on the board: today's four labs, the handle format, and where to find the repo

---

## Day 1 (shared) — Cloud, data and AI

Both tracks in one room. It must feel equally useful to a future data engineer and a future ML
engineer, and it ends with "pick your track".

| Time | Teach | Lab |
|---|---|---|
| 9:00 | Why cloud, why data. Projects, IAM, service accounts, regions, APIs, Console, Cloud Shell, billing and free tier. How our shared project works | **1.1 Hello Cloud** · 35 |
| 10:45 | Where data lives: Cloud Storage, Cloud SQL, AlloyDB, Spanner, Bigtable, Firestore, BigQuery. Lake vs warehouse vs lakehouse | **1.2 First queries in BigQuery** · 40 |
| 1:15 | What a pipeline is. Batch vs streaming in one picture. Dashboards. The BhookLagi story and both tracks' maps | **1.3 Your first dashboard** · 40 |
| 3:00 | AI on Google Cloud: pre-trained APIs, BigQuery ML, AutoML, custom training, the ML workflow | **1.4 Predict late deliveries** · 45 |
| 4:30 | Quiz, recap, "pick your track" | **1.5 ⭐ What is India searching for?** |

**Watch out**

- Lab 1.1 is where every access problem surfaces. Have the roster open; a student signed in with the
  wrong Google account is the number-one cause. Fix by re-running `grant-access.sh` for that row.
- Slide 46's quiz (81% accuracy) is the best moment of the day. Let them vote before you reveal.
- 130 people starting Cloud Shell at once is fine, but the *first* start takes a minute. Say so.

---

## DE Day 2 — Build the lake, load the warehouse

| Time | Teach | Lab |
|---|---|---|
| 9:00 | The data engineer's job. Sources and sinks. CSV, JSON, Avro, Parquet, Iceberg. EL vs ELT vs ETL | **DE 2.1 Build the data lake** · 40 |
| 10:45 | Cloud Storage: classes, locations, lifecycle, uniform access, `gcloud storage`. Load jobs, autodetect vs explicit schema | **DE 2.2 Load it up** · 40 |
| 1:15 | Nested and repeated fields: `UNNEST`, `STRUCT`, why an order holds an array of items | **DE 2.3 Unpack the orders** · 40 |
| 3:00 | External tables, Lakehouse (BigLake) and Iceberg in one picture, Datastream and Data Transfer Service | **DE 2.4 Query the lake without loading it** · 40 |
| 4:30 | Quiz, recap, exam corner | **DE 2.5 ⭐ 117 years of Uttarakhand rain** |

**Watch out**

- DE 2.2's whole point is autodetect vs explicit schema. Do not rescue people too fast — the wrong
  types are the lesson.
- The CSV-vs-Parquet poll (slide 22ish) wants hands in the air. Count them out loud.

---

## DE Day 3 — Make it fast, clean and cheap

| Time | Teach | Lab |
|---|---|---|
| 9:00 | How BigQuery bills: bytes scanned, `SELECT *`, partitioning, clustering, dry runs | **DE 3.1 The bill saver** · 40 |
| 10:45 | Materialised views, the query cache, approximate functions, BI-friendly tables | **DE 3.2 Make the dashboard instant** · 35 |
| 1:15 | ELT inside BigQuery: bronze → silver → gold, cleaning dirty data, MERGE | **DE 3.3 Raw to gold** · 45 |
| 3:00 | Data quality and SQL workflows: assertions, Dataform, scheduled queries, quality scans | **DE 3.4 Quality gates** · 45 |
| 4:30 | Quiz, recap, exam corner | **DE 3.5 ⭐ Share it safely** |

**Watch out**

- 🚩 **DE 3.4 is the riskiest lab of the week.** Dataform needs the repository, the workspace and the
  `dataform-runner` service account all working. Test it on a student account *days* before, and know
  the Plan B (`solution/plan-b.sh`, scheduled queries) cold.
- DE 3.5 needs pairs and two accounts. Arrange the pairing before the session, not during it.
- Keep the before/after byte numbers from DE 3.1 on the board — Day 5's cost lab calls back to them.

---

## DE Day 4 — Real time: DPL final night

| Time | Teach | Lab |
|---|---|---|
| 9:00 | Events, not tables. Pub/Sub: topics, subscriptions, pull vs push, retention, ordering, dead-letter | **DE 4.1 Ball-by-ball on Pub/Sub** · 35 |
| 10:45 | Streaming into BigQuery with no pipeline code: BigQuery subscriptions, schemas, live dashboards | **DE 4.2 Live orders into BigQuery** · 40 |
| 1:15 | Beam and Dataflow: transforms, windows, watermarks, late data, triggers, templates | **DE 4.3 Orders per over with Beam** · 50 |
| 3:00 | Event-driven loading: Cloud Run functions + Eventarc. Duplicates, late data, poison messages | **DE 4.4 The auto-loader** · 40 |
| 4:30 | Quiz, recap, exam corner, **the six-then-order-spike reveal** 🏏 | **DE 4.5 ⭐ Live Wikipedia edits** |

**Watch out**

- 💸 **Dataflow is the day's money.** Every student runs Beam locally (DirectRunner, free). **You** run
  ONE Dataflow job for the class and everyone queries its output. Captain jobs only if quota and
  budget allow — never more than 3 at once.
- Start your class Dataflow job **before** Session 3 starts; it takes minutes to spin up.
- Check the Compute CPU and in-use IP quotas days in advance (`trainer-setup.md` §7).
- End the day with the six-then-spike reveal. It is the emotional payoff of the whole week.

---

## DE Day 5 — Automate it, protect it, ship it

| Time | Teach | Lab |
|---|---|---|
| 9:00 | Orchestration: dependencies, retries, backfills. Scheduler, Workflows, Managed Airflow. Which tool when | **DE 5.1 The nightly payout DAG** · 45 |
| 10:45 | Protecting data: Sensitive Data Protection, custom infoTypes, Knowledge Catalog, IAM, authorised views, row/column security | **DE 5.2 Hide the phone numbers** · 40 |
| 1:15 | Running it for real: Monitoring, Logging, alerts, INFORMATION_SCHEMA cost, budgets, quotas. Certification map | **DE 5.3 Who burned the budget?** · 35 |
| 3:00 | **Capstone: the DPL War Room** — teams of 4–5 | **DE 5.4 Capstone** · 90 |
| 4:30 | Team demos, judging, feedback, what next | **DE 5.5 ⭐ Forecast tomorrow's rush** |

**Watch out**

- ⏱ **Start the Airflow install at 9:02.** DE 5.1 Step 1 is a ~10-minute `pip install`; everyone kicks
  it off, then you teach orchestration while it runs. Do not teach first and install after.
- Confirm `gs://upes-de-shared/day5/payouts-workflow.yaml` is staged, or Path B dies at step 9.
- Capstone clock: **feature freeze at minute 75**, demos are 3 minutes each, and the clean-up
  deduction is real. Score sheet: `labs/de/day5/lab-5.4-capstone-dpl-war-room/solution/judge-score-sheet.md`.
- Leave 10 minutes at the very end for the feedback form. It goes to the Google-side ATP contact.

---

## If a lab falls over for the whole room

1. Say so out loud, immediately. "This is broken, give me three minutes" buys more goodwill than
   silence.
2. Switch to the **Plan B** in that lab's `solution/` folder, or demo it from your own screen and let
   them watch.
3. Move the lab to the bonus slot and carry on teaching — never burn a teach block on one student's
   permission error.
4. Write it in the day's `TESTING.md` the same evening, so the next cohort does not hit it.

## After every day

- [ ] Run the evening checklist in `trainer-setup.md` §8
- [ ] Note which labs ran long or short, in this file, for the next cohort
- [ ] Glance at the budget
