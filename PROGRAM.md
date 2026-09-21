# UPES Dehradun × 360DT — Google Cloud Bootcamp
## Master plan (the contract every deck and lab must follow)

Version 2.0 · 18 Sep 2026 · owner: Kartik · reviewers: Siddarth sir, Vikas sir (Data Engineering), Bipeen (Machine Learning)

---

## 1. The engagement

| | |
|---|---|
| **Client** | UPES Dehradun (confirmed 16 Sep 2026) |
| **Students** | About **130** B.Tech 4th-year students, CGPA ~8.5–9. Basic Python and SQL, comfortable with GitHub. |
| **Length** | **5 days.** Day 1 is shared by everyone. Days 2–5 run as two separate tracks in parallel. |
| **Track A — Data Engineering** | Taught by Siddarth sir and Vikas sir. Aligned to Google Cloud **Professional Data Engineer**. |
| **Track B — Machine Learning** | Taught by Bipeen. Aligned to Google Cloud **Professional Machine Learning Engineer** (exam guide as of 1 Jun 2026, saved in `research/pmle-exam-guide-2026-09-18.txt`). |
| **Content deadline** | Thu 25 Sep 2026, both tracks (progress review Wed 23 Sep). Delivery from 1 Oct 2026. |
| **Level** | **Easy to medium-easy.** Google's official material (gcptrainerprep.qwiklabs.com) is the *coverage baseline only* — it is too hard for this room. |
| **Why quality matters** | Feedback goes to the Google-side ATP contact. Students must enjoy it and feel capable. |

**Teaching stance.** Keep it simple. Real-life examples, including how real companies do it. Interactive
every 10 minutes (quiz, poll, picker, meme, a live demo). Every session ends with something the student
built running on their own screen. Gen Z tone: warm, quick, a bit funny, never condescending.

---

## 2. Shape of every day

| Time | Block |
|---|---|
| 9:00 – 10:30 | Session 1 (≈45 min teach + ≈40 min lab) |
| 10:30 – 10:45 | Chai break |
| 10:45 – 12:15 | Session 2 |
| 12:15 – 1:15 | Lunch |
| 1:15 – 2:45 | Session 3 |
| 2:45 – 3:00 | Chai break |
| 3:00 – 4:30 | Session 4 |
| 4:30 – 5:00 | Quiz, recap, and the **bonus lab** for whoever finished early |

**Every day, both tracks: 4 core labs + 1 bonus lab.** Every lab guide also ends with a harder "Boss level"
task. So a fast student always has a next thing to do, at two levels.

**A "real company" moment in every session:** one slide on how a real company solves this exact problem,
taken only from something the company or Google has published, with the link on the slide. Company names
in text, no company logos. If a claim cannot be traced to a public source, it does not go on the slide.

---

## 3. DAY 1 (shared) — "Cloud, data and AI: the big picture"

Baseline: Google's *Big Data and Machine Learning Fundamentals*. Both batches in one room. It must feel
equally useful to a future data engineer and a future ML engineer, and end by showing both tracks' journeys.

| Session | Teach | Lab (ID · title · minutes) |
|---|---|---|
| S1 9:00 | Why cloud, why data. Projects, IAM and least privilege, service accounts, regions and zones, APIs, Console, Cloud Shell, billing and free tier. How our shared lab project works. | **1.1 · Hello Cloud · 35** |
| S2 10:45 | Where data lives: Cloud Storage, Cloud SQL, AlloyDB, Spanner, Bigtable, Firestore, BigQuery. Lake vs warehouse vs lakehouse. How BigQuery is built. | **1.2 · First queries in BigQuery · 40** |
| S3 1:15 | What a pipeline is, batch vs streaming in one picture, dashboards. The BhookLagi story and **both** tracks' four-day maps. | **1.3 · Your first dashboard · 40** |
| S4 3:00 | AI on Google Cloud: pre-trained APIs, BigQuery ML, AutoML, custom training on Gemini Enterprise Agent Platform, the ML workflow, Gemini in BigQuery. | **1.4 · Predict late deliveries with SQL · 45** |
| Wrap | Quiz, recap, "pick your track" send-off. | **1.5 · Bonus: What is India searching for?** (Google Trends public dataset) |

Deck: `specs/day1.js` → `Day1-Cloud-Data-and-AI.pptx` · Labs: `labs/day1/`

---

## 4. TRACK A — Data Engineering (Days 2–5)

Baseline: *Data Engineering on Google Cloud* (Introduction to Data Engineering, Build Data Lakes and Data
Warehouses, Build Batch Data Pipelines, Build Streaming Data Pipelines). Exam corner maps to the
**Professional Data Engineer** guide.

### DE Day 2 — "Build the lake, load the warehouse"
| Session | Teach | Lab |
|---|---|---|
| S1 | The data engineer's job. Sources and sinks. CSV, JSON, Avro, Parquet, Iceberg. EL vs ELT vs ETL. | **DE 2.1 · Build the data lake · 40** — buckets, zones, 31 days of order files, lifecycle rule |
| S2 | Cloud Storage deep dive: classes, locations, lifecycle, uniform access, `gcloud storage`. Loading BigQuery: load jobs, autodetect vs explicit schema. | **DE 2.2 · Load it up · 40** — `bq load` with autodetect, then an explicit schema, and why explicit wins |
| S3 | Nested and repeated fields: why an order holds an array of items, `UNNEST`, `STRUCT`. | **DE 2.3 · Unpack the orders · 40** — `orders_nested.ndjson`, UNNEST, top dishes per area |
| S4 | External tables over Cloud Storage, Lakehouse (BigLake) and Iceberg in one picture, Datastream and the Data Transfer Service as "no-code ingestion". | **DE 2.4 · Query the lake without loading it · 40** — external table vs native table, speed and cost compared |
| Wrap | Quiz, recap, exam corner. | **DE 2.5 · Bonus: 117 years of Uttarakhand rain** (real data.gov.in data) |

### DE Day 3 — "Make it fast, clean and cheap"
| Session | Teach | Lab |
|---|---|---|
| S1 | How BigQuery bills: bytes scanned, `SELECT *`, partitioning, clustering, dry runs. | **DE 3.1 · The bill saver · 40** — same query, partitioned vs not, bytes measured |
| S2 | Speed tricks: materialised views, the query cache, approximate functions, BI-friendly tables. | **DE 3.2 · Make the dashboard instant · 35** — a materialised view behind a Data Studio chart |
| S3 | ELT inside BigQuery: bronze → silver → gold, cleaning dirty data, MERGE for duplicates and late updates. | **DE 3.3 · Raw to gold · 45** — `orders_dirty.csv` cleaned, MERGE, gold tables |
| S4 | Data quality and SQL workflows: assertions, Dataform, scheduled queries, data-quality scans in Knowledge Catalog. | **DE 3.4 · Quality gates · 45** — a Dataform workflow with assertions, scheduled |
| Wrap | Quiz, recap, exam corner. | **DE 3.5 · Bonus: Share it safely** — an authorised view for Sameer the analyst |

### DE Day 4 — "Real time: DPL final night"
| Session | Teach | Lab |
|---|---|---|
| S1 | Events, not tables. Pub/Sub: topics, subscriptions, pull vs push, retention, ordering, at-least-once, dead-letter, fan-out. | **DE 4.1 · Ball-by-ball on Pub/Sub · 35** |
| S2 | Streaming into BigQuery with no pipeline code: BigQuery subscriptions, schemas, live dashboards, continuous queries (concept). | **DE 4.2 · Live orders into BigQuery · 40** |
| S3 | Apache Beam and Dataflow: transforms, fixed/sliding/session windows, watermarks, late data, triggers, templates. Dataflow vs Managed Service for Apache Spark. | **DE 4.3 · Orders per over with Beam · 50** — local DirectRunner for all, Dataflow for team captains |
| S4 | Event-driven loading: Cloud Run functions + Eventarc. Duplicates, late data, poison messages. | **DE 4.4 · The auto-loader · 40** |
| Wrap | Quiz, recap, exam corner. **The six-then-order-spike reveal.** | **DE 4.5 · Bonus: Live Wikipedia edits** (real Wikimedia stream) |

### DE Day 5 — "Automate it, protect it, ship it"
| Session | Teach | Lab |
|---|---|---|
| S1 | Orchestration: dependencies, retries, backfills. Cloud Scheduler, Workflows, Managed Service for Apache Airflow (Cloud Composer). Which tool when. | **DE 5.1 · The nightly payout DAG · 45** (shared Airflow env; Scheduler + Workflows fallback) |
| S2 | Protecting data: Sensitive Data Protection, custom infoType for a UPI ID, Knowledge Catalog, IAM, authorised views, column and row-level security. | **DE 5.2 · Hide the phone numbers · 40** |
| S3 | Running it for real: Monitoring, Logging, alerts, INFORMATION_SCHEMA cost, budgets, quotas. Certification map and honest next steps. | **DE 5.3 · Who burned the budget? · 35** |
| S4 | **Capstone: the DPL War Room** (teams of 4–5, 90 min). | **DE 5.4 · Capstone · 90** |
| Wrap | Team demos, judging, feedback, what next. | **DE 5.5 · Bonus: Forecast tomorrow's rush** (BigQuery ML ARIMA_PLUS) |

Decks: `specs/de-day2.js … de-day5.js` → `DE-Day2-…pptx … DE-Day5-…pptx` · Labs: `labs/de/day2 … day5/`

---

## 5. TRACK B — Professional Machine Learning Engineer (Days 2–5)

Mapped to the PMLE exam guide (June 2026): §1 low-code AI (13%), §2 data and models across teams (16%),
§3 scaling prototypes (21%), §4 serving and scaling (20%), §5 pipelines (18%), §6 monitoring AI (13%).
Same BhookLagi world and data as the DE track, so Day 1 flows straight in.

### ML Day 2 — "Machine learning with just SQL" (PMLE §1.1, §2.1)
| Session | Teach | Lab |
|---|---|---|
| S1 | What ML really is, with food examples. Supervised vs unsupervised. The BigQuery ML model menu. Features from SQL (hour, area, match day, items, prep time). | **ML 2.1 · Predict delivery time · 40** — linear regression, then boosted tree, MAE compared |
| S2 | Evaluating models: MAE/RMSE; precision, recall and thresholds explained as "false alarm vs missed late order"; confusion matrix; class imbalance. | **ML 2.2 · Will it be late? Pick your threshold · 45** — the Day 1 model made good |
| S3 | Unsupervised learning: k-means, naming clusters, using segments for promos. | **ML 2.3 · The customer tribes of Doon · 40** |
| S4 | Time series: ARIMA_PLUS, daily and weekly seasonality, events, forecast intervals. | **ML 2.4 · Forecast match night · 40** |
| Wrap | Quiz, recap, exam corner (PMLE). | **ML 2.5 · Bonus: Why did the model say that?** — `ML.EXPLAIN_PREDICT`, feature importance, and `TRANSFORM` for consistent features |

### ML Day 3 — "Notebooks, AutoML and ready-made AI" (PMLE §1.2, §2.2, §2.3, §3.1)
| Session | Teach | Lab |
|---|---|---|
| S1 | Notebooks on Google Cloud: Colab Enterprise vs Workbench. pandas exploration, a scikit-learn pipeline. | **ML 3.1 · Explore and model in a notebook · 45** |
| S2 | Experiments: tracking runs, hyperparameters, overfitting, picking a winner honestly. | **ML 3.2 · Three experiments, one winner · 40** — Experiments on Gemini Enterprise Agent Platform |
| S3 | AutoML and when low-code wins. Model Garden. Choosing the model type (ARIMA vs trees vs DNN vs LLM). | **ML 3.3 · AutoML vs you · 35** — trainer trains ONE AutoML model in advance; students compare it with theirs |
| S4 | Ready-made AI: Vision (OCR), Translate, Natural Language, Document AI — and when an API beats training. | **ML 3.4 · Read the menu card · 40** — OCR the menu-card images (two in Hindi), translate them |
| Wrap | Quiz, recap, exam corner. | **ML 3.5 · Bonus: What are customers saying?** — sentiment on `reviews.csv` (English + Hinglish) |

### ML Day 4 — "From notebook to a live model" (PMLE §3.2, §4, §5)
| Session | Teach | Lab |
|---|---|---|
| S1 | Training at scale: custom training jobs, containers, CPU vs GPU vs TPU (concept), hyperparameter tuning (concept). Model Registry and versions. | **ML 4.1 · Register your model · 35** |
| S2 | Serving: batch vs online, endpoints, containers, Cloud Run for small models, A/B and canary rollouts. | **ML 4.2 · Put your model live on Cloud Run · 45** — scales to zero, costs almost nothing |
| S3 | Batch prediction from BigQuery; pre- and post-processing; consistent features between training and serving. | **ML 4.3 · Predict tonight's orders in batch · 35** |
| S4 | MLOps: Agent Platform Pipelines, a retraining policy, CI/CD/CT with Cloud Build. | **ML 4.4 · A three-step ML pipeline · 50** — prepare → train → evaluate-and-gate |
| Wrap | Quiz, recap, exam corner. | **ML 4.5 · Bonus: Canary release** — shift 10% of traffic to version 2 on the trainer's shared endpoint |

### ML Day 5 — "Generative AI, safety and monitoring" (PMLE §1.2, §2.3, §6)
| Session | Teach | Lab |
|---|---|---|
| S1 | Gemini for real apps: prompt and context engineering, grounding answers in your own documents, Model Garden, cost and latency. | **ML 5.1 · The BhookLagi support bot · 45** — Gemini answering from the help-centre articles |
| S2 | Evaluating and guarding gen AI: LLM-as-a-judge, safety filters, Model Armor (concept), never sending PII to a model. | **ML 5.2 · Judge and guard your bot · 40** |
| S3 | Monitoring predictive models: training-serving skew, data drift, concept drift, bias across areas, explainability, Model Monitoring. **The story: the delivery-time model trained on normal days meets DPL final night.** | **ML 5.3 · The model that forgot match night · 35** — measure the error jump, detect the drift in SQL |
| S4 | **Capstone: BhookLagi AI** (teams of 4–5, 90 min): an ETA model, the support bot, and a monitoring plan, demoed. | **ML 5.4 · Capstone · 90** |
| Wrap | Team demos, judging, feedback, what next. | **ML 5.5 · Bonus: Auto-reply to reviews** — Gemini in BigQuery writing replies to `reviews.csv` |

Decks: `specs/ml-day2.js … ml-day5.js` → `ML-Day2-…pptx … ML-Day5-…pptx` · Labs: `labs/ml/day2 … day5/`

---

## 6. Lab environment (design every lab for this)

- **One shared Google Cloud project** owned by 360DT, billing enabled, budget-capped. Students are added by
  email from a CSV. Students never need a credit card.
- **Region `asia-south1`** (Mumbai) for every regional resource. Where a model or API is not offered there
  (some Gemini models), use the `global` endpoint or the nearest supported region and say why in the guide.
- **Everything is namespaced** with the student handle `$ME` (lowercase roll number). DE and ML use the same
  convention: dataset `bhooklagi_$ME`, buckets `upes-de-$ME-raw` / `upes-de-$ME-clean` (the ML track uses the
  same two buckets — the name is historical, keep it), topics `orders-live-$ME`, and so on (`STORY.md` §7).
- **Shared, read-only:** the `shared` BigQuery dataset and the `upes-de-shared` bucket hold all generated data.
- **The project is a LOW-BUDGET paid account** (decided 18 Sep: "paid, but less resources"). Assume a small
  budget and the low default quotas of a new billing account. Anything that bills per hour while idle, or needs
  quota raised, is a trainer demo — not 65 copies.
- **Cost rules — Data Engineering:** queries under ~1 GB scanned, `--dry_run` first. **Dataflow:** every student
  runs Beam locally (DirectRunner, free); the **trainer runs ONE Dataflow job** for the whole class and everyone
  queries its output — team-captain jobs only if the quota and budget allow, never more than 3 at once.
  **Airflow (DE 5.1):** students run their own Airflow for free inside Cloud Shell (`airflow standalone`, web
  preview on port 8080) and write their DAG there (VERIFY-ON-GCP: install time and Cloud Shell credentials);
  the trainer shows Managed Service for Apache Airflow as a demo only if the budget allows; Cloud Scheduler +
  Workflows is the fallback path. Spanner, Bigtable, Dataproc clusters, Data Fusion are slides or demo only.
- **Cost rules — Machine Learning:** **notebooks run in free Google Colab** (colab.research.google.com),
  authenticated to the shared project with the student's own Google account — no per-student notebook runtime
  billed to the project. Colab Enterprise and Workbench are shown by the trainer and taught on slides (they are
  exam topics). No per-student online endpoints: the trainer deploys ONE shared endpoint only for the canary
  demo and undeploys it straight after. No GPUs or TPUs. AutoML is trained ONCE by the trainer, before the day.
  Custom training jobs only on the smallest CPU machine, trainer or team captains only. Gemini calls are fine:
  short prompts, bounded loops, a flash-class model.
- **Every lab ends with a cleanup step.**
- Trainer provisioning is in `labs/00-setup/trainer-setup.md`; it must cover both tracks.

---

## 7. Rules for everything we write

1. **2026 product names** (checked on Google's docs, 17–18 Sep 2026): Managed Service for Apache Airflow
   (was Cloud Composer) · Managed Service for Apache Spark (was Dataproc) · Knowledge Catalog (was Dataplex;
   Data Catalog shut down 1 Jun 2026) · Data Studio (was Looker Studio) · **Gemini Enterprise Agent Platform**
   (was Vertex AI — the exam guide calls its parts Agent Platform AutoML, Agent Platform Pipelines, Model
   Registry, Feature Store, Model Garden, Experiments, Workbench) · Cloud Run functions (was Cloud Functions)
   · Sensitive Data Protection (was Cloud DLP) · Lakehouse (was BigLake) · BigQuery sharing (was Analytics
   Hub) · Google Skills (was Cloud Skills Boost). On first mention: *Gemini Enterprise Agent Platform
   (formerly Vertex AI)*. SDKs and CLIs may still use old names (`google-cloud-aiplatform`, `gcloud ai`,
   `vertexai` imports, `gcloud composer`) — say so once, so nobody thinks the material is wrong.
2. **No invented numbers.** Prices, quotas, limits: cite the Google page you fetched, or leave it out. Data
   numbers only from `labs/data/DATA-FACTS.json` and `labs/data/DATA-FACTS-ML.json`.
3. **Real companies:** only what the company or Google has published, with the link. Names in text, no logos.
4. **Real data is credited.** Everything BhookLagi is marked fictional/synthetic.
5. **Nothing copyrighted:** no meme images, stock photos, film stills, real IPL data, teams or players.
6. **No promises** about jobs, salaries or exam results. The exam corner points at official guide sections.
7. Slides carry no Hinglish; speaker notes may. Body text never below 11 pt.

---

## 8. What gets delivered

```
decks/out/Day1-Cloud-Data-and-AI.pptx              shared
decks/out/DE-Day2..DE-Day5 *.pptx                  Data Engineering track
decks/out/ML-Day2..ML-Day5 *.pptx                  Machine Learning track
decks/previews/                                    PNG of every slide
labs/  (GitHub: DT-CultureTech/upes-gcp-bootcamp-labs, private)
  README.md                                        student portal
  00-setup/                                        student pre-work, trainer setup (both tracks), access script
  day1/  de/day2..day5/  ml/day2..day5/            45 lab guides, each with a solution folder, plus TESTING.md per day
  data/  generators/                               generated data, stream generators
trainer/                                           run of show per track, quiz answers, score sheets, feedback form
toc/                                               outline PDF for UPES (both tracks)
```
