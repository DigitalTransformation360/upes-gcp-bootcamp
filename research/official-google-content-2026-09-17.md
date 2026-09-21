# What Google's official GCP data engineering training covers (map for the UPES workshop)

**All pages retrieved 17 Sep 2026** unless another date is given. "Google Skills" (skills.google) is the new name of Google Cloud Skills Boost, announced 9 Oct 2025 ([Google Cloud blog](https://cloud.google.com/blog/topics/training-certifications/google-skills-new-home-AI-learning)).

Notation for labs: **GSPxxx** = lab ID. **est / timer** = Google's estimated completion time / the hard lab timer. **cr** = Google Skills credits. One credit costs "approximately $1 USD" ([help page](https://support.google.com/qwiklabs/answer/11361424)). Lab facts come from each public lab page, `https://www.skills.google/focuses/<id>?parent=catalog`. **course-only** means the lab exists only inside a course and has no public page, so its duration, credits and dataset could not be checked (**UNVERIFIED**).

---

## 0. Product renames your slides must use (2026)

| Old name | Current name | Source |
|---|---|---|
| Dataplex Universal Catalog | **Knowledge Catalog** (renamed 10 Apr 2026) | [docs](https://cloud.google.com/dataplex/docs/introduction) |
| Data Catalog | Deprecated. Docs say it "will be discontinued on June 1, 2026" | [docs](https://cloud.google.com/data-catalog/docs) |
| BigLake | **Lakehouse** (renamed 20 Apr 2026); the APIs still say BigLake | [docs](https://cloud.google.com/lakehouse/docs/introduction) |
| Cloud Composer | **Managed Service for Apache Airflow** | [docs](https://cloud.google.com/composer/docs) |
| Dataproc on Compute Engine and Serverless for Apache Spark | **Managed Service for Apache Spark** | [docs](https://cloud.google.com/dataproc/docs/concepts/overview) |
| Vertex AI | **Gemini Enterprise Agent Platform** (course text says "Agent Platform") | [docs](https://docs.cloud.google.com/gemini-enterprise-agent-platform/vertex-ai-name-changes) |
| Looker Studio | **Data Studio** | [blog](https://cloud.google.com/blog/products/data-analytics/looker-studio-is-data-studio) |
| Analytics Hub | **BigQuery sharing** | [docs](https://cloud.google.com/dataplex/docs/introduction) |
| Cloud Functions / Cloud DLP | **Cloud Run functions** / **Sensitive Data Protection** | [functions docs](https://cloud.google.com/functions/docs), [SDP docs](https://cloud.google.com/sensitive-data-protection/docs) |

---

## 1. The instructor-led "Data Engineering on Google Cloud" course

**Status:** Authorized partners still sell it under the same name as a **4-day** course. [ROI Training](https://www.roitraining.com/courses/course-listing/course-data-engineering-on-google-cloud), [QA (GCPDEGP)](https://www.qa.com/course-catalogue/courses/data-engineering-on-google-cloud-gcpdegp/), [Global Knowledge (vendor code GCP-DE)](https://www.globalknowledge.com/us-en/course/162106/data-engineering-on-google-cloud/) and [TD SYNNEX (GC-DEGC)](https://academy.tdsynnex.com/it/training/course/gc-degc/) all list it; TD SYNNEX shows a 24–27 Nov 2026 session.

**The content has been rebuilt.** ROI's 19-module outline is exactly the four on-demand Google Skills courses joined together:
- Introduction to Data Engineering (modules 1–6)
- Build Data Lakes and Data Warehouses (7–11)
- Build Batch Data Pipelines (12–15)
- Build Streaming Data Pipelines (16–19)

Partner pages don't agree with each other. QA and Global Knowledge show a halfway version. TD SYNNEX still shows the old 18-module outline (Dataproc, Kubeflow, AutoML). Ask your partner which version they teach.

- The introduction course is also sold on its own as a **1-day** class ([Jellyfish](https://www.jellyfish.com/en-us/training/courses/introduction-to-data-engineering-on-google-cloud)).
- Google's [class-schedule page](https://cloud.google.com/learn/training/class-schedule) showed no data engineering classes.
- Google's [training page](https://cloud.google.com/learn/training/data-engineering-and-analytics) still uses the old course names ("Modernizing Data Lakes and Data Warehouses…", "Building Resilient Streaming Analytics Systems…").
- Whether "Serverless Data Processing with Dataflow" is still sold as an instructor-led course: **UNVERIFIED**.

### 1a. Introduction to Data Engineering on Google Cloud — Introductory, 9 h 30 min ([course](https://www.skills.google/course_templates/1157))

| Module | Topics | Lab (est / timer, credits, services, data, what you do) |
|---|---|---|
| 1 Data Engineering Tasks and Components | Data engineer role; sources vs sinks; data formats; storage options; metadata management; Analytics Hub sharing | **Loading data into BigQuery**: course-only; "ingest data into tables inside of BigQuery" |
| 2 Data Replication and Migration | Migration architecture; gcloud; Storage Transfer Service / Transfer Appliance; Datastream | **Datastream: PostgreSQL Replication to BigQuery** (GSP1052; 45 / 60 min; 1 cr). Cloud SQL for PostgreSQL, Datastream, BigQuery. Uses a tiny made-up table, `test.example_table`. You create the database, create the stream, then insert, update and delete rows and watch the changes appear in BigQuery. |
| 3 Extract and Load pattern | EL architecture; bq CLI; BigQuery Data Transfer Service; BigLake/Lakehouse | **Lakehouse: Qwik Start** (GSP1040; 20 / 45 min; 1 cr). Connection resource, a CSV file in Cloud Storage, a Lakehouse table, row- and column-level access policies, and upgrading external tables. |
| 4 ELT pattern | ELT architecture; SQL scripting and scheduling in BigQuery; Dataform | **Create and execute a SQL workflow in Dataform** (OCBL431; 1 h; 1 cr). Create a repository and workspace, write SQLX view and table files (literal sample values), grant access, run, read the logs. |
| 5 ETL pattern | ETL architecture; GUI tools; Dataproc batch; Serverless for Apache Spark; streaming options; Bigtable | **Use Serverless for Apache Spark to Load BigQuery** (45 / 45 min; 5 cr). Runs a Spark template that loads `campaigns.avro` into BigQuery. **Creating a Streaming Data Pipeline for a Real-Time Dashboard with Dataflow**: course-only (1 h in the old Big Data & ML course); Pub/Sub → Dataflow → BigQuery → dashboard; dataset UNVERIFIED. |
| 6 Automation Techniques | Automation patterns; Cloud Scheduler and Workflows; Composer; Cloud Run functions; Eventarc | **Use Cloud Run Functions to Load BigQuery** (45 / 45 min; 5 cr). Enable APIs, set IAM, write and deploy a function that loads `campaigns.avro` into BigQuery when the file lands in a bucket, then check the logs. |

### 1b. Build Data Lakes and Data Warehouses on Google Cloud — Intermediate, 5 h, reading-based ([course](https://www.skills.google/course_templates/54))

| Module | Topics | Labs |
|---|---|---|
| 1 Modern data engineering | Data lakes vs warehouses; lakehouse; choosing an architecture | — |
| 2 Lakehouse with Cloud Storage, open formats, BigQuery | Data lake foundation; Apache Iceberg; BigQuery as engine; AlloyDB; federated queries | **Federated query with BigQuery**: course-only; BigQuery connection and query over AlloyDB |
| 3 Modernizing data warehouses | BigQuery fundamentals; partitioning and clustering; Lakehouse and external tables | **Querying external data and Iceberg tables**: course-only |
| 4 Advanced lakehouse patterns and governance | Governance and security; DLP demo; analytics/ML on the lakehouse; migration | — |
| 5 Labs and best practices | Review | **Getting Started with BigQuery ML** (GSP247; 20 / 45 min; **no cost**). Uses `bigquery-public-data.google_analytics_sample` (Google Merchandise Store). Build, evaluate and use a model that predicts whether a visitor buys. **Vector search with BigQuery**: course-only; embeddings plus `VECTOR_SEARCH`. |

### 1c. Build Batch Data Pipelines on Google Cloud — Intermediate, 9 h 15 min ([course](https://www.skills.google/course_templates/53))

| Module | Topics | Labs |
|---|---|---|
| 1 When to choose batch | Use cases; common challenges | — |
| 2 Design and build | Large-scale transforms; Dataflow vs Serverless for Apache Spark; connections and orchestration; performance tuning | **Use Serverless for Apache Spark to Load BigQuery** (see 1a). **Build a Simple Batch Pipeline with Dataflow Job Builder UI**: course-only. |
| 3 Data quality | Validation and cleansing; error logging; schema evolution; deduplication in Spark and Dataflow | **Validate Data Quality for a Batch Data Pipeline using Serverless for Apache Spark**: course-only |
| 4 Orchestrate and monitor | Orchestration; Cloud Composer; observability; alerts; visual pipeline management | **Building Batch Pipelines in Cloud Data Fusion** (OCBL162; 1 h 30 min; 5 cr). Pipeline Studio and Wrangler on `titanic.csv`, output to BigQuery, then query the result. |

### 1d. Build Streaming Data Pipelines on Google Cloud — Intermediate, 4 h 15 min ([course](https://www.skills.google/course_templates/52))

Every lab uses **fake data from Python generator scripts** for a made-up e-sports game ("Cymbal Gaming – Galactic Grand Prix").

- **Module 1:** reference architectures: streaming ETL, streaming AI/ML, streaming apps, reverse ETL.
- **Module 2:** product deep dives: Pub/Sub and Managed Service for Apache Kafka, Dataflow, BigQuery (continuous queries), Bigtable.

| Lab | ID; est / timer; credits | What you do |
|---|---|---|
| Stream data with pipelines – Esports Use case | GSP1298; 55 / 90 min; 1 cr | Create a topic, subscription and dataset; edit Python; run the generator; run a Dataflow pipeline into BigQuery |
| Use Apache Beam and Bigtable to Enrich esports DLC Data | GSP1345; 1 h 30 / 90 min; 1 cr | In a Workbench notebook: train a PyTorch model, enrich Pub/Sub purchase messages from Bigtable, run inference in a Dataflow pipeline |
| Stream E-sports Data with Pub/Sub and BigQuery | GSP1342; 35 / 60 min; 1 cr | Pub/Sub → BigQuery subscription, IAM, leaderboard views |
| Monitor E-sports Chat with Streamlit | GSP1343; 50 / 90 min; 1 cr | BigQuery ML remote model (Gemini) plus a continuous query that flags unsportsmanlike chat messages; a Streamlit moderator app; Bigtable |

### 1e. Serverless Data Processing with Dataflow — the 3-course series in the Data Engineer path

- **Foundations** ([course 218](https://www.skills.google/course_templates/218); Intermediate; 3 h)
  - Topics: Beam portability (Runner v2, containers, cross-language); Shuffle, Streaming Engine and FlexRS; IAM and quotas; security (data locality, Shared VPC, private IPs, CMEK).
  - Lab: *Setup IAM and Networking for your Dataflow Jobs* (course-only).
- **Develop Pipelines** ([course 229](https://www.skills.google/course_templates/229); Advanced; 21 h)
  - Topics: Beam basics and DoFn lifecycle; windows, watermarks and triggers; sources and sinks (TextIO, FileIO, BigQueryIO, PubsubIO, KafkaIO, BigtableIO, AvroIO); schemas; state and timers; best practices; Beam SQL and DataFrames; Beam notebooks.
  - Labs (Java and Python versions): *Writing an ETL pipeline*, *Batch Analytics Pipelines*, *Using Dataflow for Streaming Analytics*, *Branching Pipelines*, *Advanced Streaming Analytics*.
  - Public examples: ETL pipeline Python (5 cr; 1 h 30), which uses **made-up web-server logs** moved from Cloud Storage to BigQuery plus a template with a JavaScript function (UDF); Advanced Streaming Java (7 cr; 1 h 30), which covers late data, triggers and a dead-letter output for bad records.
- **Operations** ([course 264](https://www.skills.google/course_templates/264); Advanced; 14 h 45 min)
  - Topics: job monitoring and Metrics Explorer alerts; logging and Error Reporting; troubleshooting; performance; testing and CI/CD; reliability; Flex Templates.
  - Labs: *Monitoring, Logging and Error Reporting for Dataflow Jobs*; *Testing with Apache Beam* (Java: 7 cr; weather-sensor records; TestStream); *Custom Dataflow Flex Templates*.

---

## 2. Google Skills learning paths

### 2a. Professional Data Engineer Certification path — [paths/16](https://www.skills.google/paths/16), 13 activities, "last updated 4 months ago"

In order:
1. A Tour of Google Cloud Hands-on Labs (lab)
2. Build a Certification Study Guide: PDE Exam Prep (1 h; uses Gemini Notebook)
3. Introduction to Data Engineering (9 h 30)
4. Build Data Lakes and Data Warehouses (5 h)
5. Build Batch Data Pipelines (9 h 15)
6. Build Streaming Data Pipelines (4 h 15)
7. Serverless Data Processing with Dataflow: Foundations (3 h)
8. Serverless Data Processing with Dataflow: Develop Pipelines (21 h)
9. Serverless Data Processing with Dataflow: Operations (14 h 45)
10. **Skill badge** Build a Data Warehouse with BigQuery (1 h 15)
11. **Skill badge** Build a Data Mesh with Knowledge Catalog (1 h)
12. Boost Productivity with Gemini in BigQuery (4 h)
13. Work with Gemini Models in BigQuery (3 h)

That totals roughly 78 hours.

| Badge / course | Labs (ID; est / timer; credits) | Services / data / what you do |
|---|---|---|
| Build a Data Warehouse with BigQuery ([624](https://www.skills.google/course_templates/624)) | Creating a Data Warehouse Through Joins and Unions (GSP413; 15/60; 5). Creating Date-Partitioned Tables (GSP414; 15/60; 5). Troubleshooting and Solving Data Join Pitfalls (GSP412; 15/60; 5). Working with JSON, Arrays, and Structs (GSP416; 25/75; 5). **Challenge Lab** (GSP340; 20/90; 5). | BigQuery only. Data: `data-to-insights.ecommerce` (Google Merchandise Store), NOAA GSOD weather, a `fruit_store` table. You practise JOIN and UNION, date partitions and expiring partitions, fixing duplicate keys, and ARRAY_AGG / STRUCT / UNNEST. The challenge lab uses a COVID-19 table scenario. |
| Build a Data Mesh with Knowledge Catalog ([681](https://www.skills.google/course_templates/681)) | Qwik Start – Console (GSP1143; 15/30; 1). Create and Add Aspects (GSP1145; 25/45; 1). Implementing Security (GSP1157; 25/60; 1). Assessing Data Quality (GSP1158; 35/90; 1). **Challenge Lab** (GSP514; 45/90; 1). | Build lakes, zones and assets; add aspect types; grant Data Reader / Data Writer roles to a second user; write a data-quality spec file and run a quality job. Uses pre-built customer datasets. |
| Boost Productivity with Gemini in BigQuery ([1169](https://www.skills.google/course_templates/1169)) | GSP1257 (30/90), GSP1258 (20/90), GSP1259 (40/90); 1 cr each | Made-up "Data Beans" coffee-truck dataset (`coffee_on_wheels`). Data insights, table explorer, plain-English-to-SQL, code explain and fix, Data Canvas charts. |
| Work with Gemini Models in BigQuery ([1133](https://www.skills.google/course_templates/1133)) | GSP1246 (SQL; 30/90; 5). GSP1249 (Colab Enterprise notebook; 40/90; 5). | Remote Gemini models on customer reviews (text, images, audio): keywords, sentiment, auto-replies. |
| A Tour of Google Cloud Hands-on Labs | GSP282; 20/45; **no cost** | Console, projects, IAM roles, enabling APIs |

### 2b. Associate Data Practitioner path — [paths/1336](https://www.skills.google/paths/1336), 7 activities, "updated about 2 months ago"

In order:
1. Introduction to Data Engineering (9 h 30)
2. **Skill badge** Derive Insights from BigQuery Data (listed as 45 min)
3. **Skill badge** Prepare Data for Looker Dashboards and Reports (1 h 15)
4. Introduction to AI and Machine Learning on Google Cloud (8 h)
5. Baseline: Infrastructure (3 h)
6. Lab: Optimizing Cost with Google Cloud Storage
7. **Skill badge** Implement Cloud Security Fundamentals (1 h 45)

| Activity | Labs (ID; est / timer; credits) | Data / what you do |
|---|---|---|
| Derive Insights from BigQuery Data ([623](https://www.skills.google/course_templates/623)) | Intro to SQL for BigQuery and Cloud SQL (GSP281; 35/75; 1). BigQuery Qwik Start – Console (GSP072; 15/30; **no cost**). BigQuery Qwik Start – Command Line (GSP071; 15/30; **no cost**). Explore an Ecommerce Dataset (GSP407; 15/30; **no cost**). Troubleshooting Common SQL Errors (GSP408; 20/50; **no cost**). Explore and Create Reports with Data Studio (GSP409; 15/40; **no cost**). **Challenge** (GSP787; 30/90; 5). | London bike hires moved into Cloud SQL; `samples.natality`; `samples.shakespeare`; Merchandise Store data; the challenge is 9 COVID-19 analysis tasks on `covid19_open_data` plus a Data Studio report |
| Prepare Data for Looker Dashboards ([628](https://www.skills.google/course_templates/628)) | GSP718, GSP855, GSP856, GSP857, **challenge** GSP346; 15–40 min each; all **no cost** | FAA airports and flights data: filters, merged results, table calculations, dashboards |
| Intro to AI and ML ([593](https://www.skills.google/course_templates/593)) | Predict Visitor Purchases with BigQuery ML (course-only). Get Started with Agent Studio (GSP1154; 50/60; 1). Entity and Sentiment Analysis with the Natural Language API (GSP038; 15/45; 5). Agent Platform: Predicting Loan Risk with AutoML (course-only). | BigQuery ML, prompts, NL API, AutoML on tables |
| Baseline: Infrastructure ([620](https://www.skills.google/course_templates/620)) | Cloud Storage console / CLI (GSP073, GSP074). Cloud IAM (GSP064). Cloud Monitoring (GSP089). Cloud Run functions console / CLI (GSP081, GSP080): 1 cr each, 10–20 min. Pub/Sub console / CLI (GSP096, GSP095): **no cost**. Pub/Sub Python (GSP094): 1 cr. | No real datasets: image uploads, hello-world messages, VM uptime checks and alerts |
| Optimizing Cost with Google Cloud Storage ([lab](https://www.skills.google/focuses/7830?parent=catalog)) | GSP649; 20/60; 5 | Buckets, Monitoring dashboard, load testing, and a Cloud Run function that moves an idle bucket to Nearline |
| Implement Cloud Security Fundamentals ([645](https://www.skills.google/course_templates/645)) | GSP064, GSP190, GSP199, GSP499, GSP079: 1 cr each. GSP193 VPC peering, GSP178 private GKE, **challenge** GSP342: 5 cr each. | IAM, custom roles, service accounts, VPC peering, IAP, Cloud KMS, private GKE |

### 2c. Other beginner data skill badges in the catalog (not in either path; from each course page)

| Skill badge | Labs (credits) | Total |
|---|---|---|
| Store, Process, and Manage Data on Google Cloud – Console ([658](https://www.skills.google/course_templates/658)) / – Command Line ([659](https://www.skills.google/course_templates/659)) | Cloud Storage (1), Cloud Run functions (1), Pub/Sub (0), challenge ARC100 / ARC102 (1); the challenge is a thumbnail function triggered by an upload | 3 cr |
| Create a Streaming Data Lake on Cloud Storage ([705](https://www.skills.google/course_templates/705)) | Pub/Sub CLI (0); Dataflow Qwik Start Python GSP207 (1); Stream Processing with Pub/Sub and Dataflow GSP903 (1); challenge ARC110 (1): Scheduler → Pub/Sub → Dataflow → Cloud Storage | 3 cr |
| Streaming Analytics into BigQuery ([752](https://www.skills.google/course_templates/752)) | Pub/Sub (0); BigQuery (0); Dataflow Templates GSP192, Pub/Sub-to-BigQuery template (1); challenge ARC106 (1) | 2 cr |
| Implement Event-Driven Messaging and Automation Workflows ([728](https://www.skills.google/course_templates/728)) | Pub/Sub (0); Cloud Scheduler GSP401 (1); challenge ARC113 (1) | 2 cr |
| Create ML Models with BigQuery ML ([626](https://www.skills.google/course_templates/626)) | GSP247 (0); GSP229 visitor purchases (0); GSP246 NYC taxi fares (1); GSP461 NCAA March Madness (5); challenge GSP341 (5) | 11 cr |
| Engineer Data for Predictive Modeling with BigQuery ML ([627](https://www.skills.google/course_templates/627)) | Dataprep GSP430 (5); ETL with Dataflow and BigQuery (Python) GSP290, `usa_names.csv` (5); GSP229 (0); challenge GSP327, "TaxiCab Inc." (5) | 15 cr |
| Implement Sensitive Data Protection ([750](https://www.skills.google/course_templates/750)) | DLP API Qwik Start GSP107; Redacting GSP864; De-identified copy GSP1073; challenge ARC116 (1 each) | 4 cr |
| Organize and Govern Data with Knowledge Catalog ([726](https://www.skills.google/course_templates/726)); Create a Secure Data Lake on Cloud Storage ([704](https://www.skills.google/course_templates/704)) | 1 cr labs each | 4 cr each |
| Monitor and Log with Google Cloud Observability ([749](https://www.skills.google/course_templates/749)) | GSP089, GSP090, GSP092, GSP091 (1 each); challenge GSP338 (5) | 9 cr |
| Create and Manage Cloud SQL for PostgreSQL ([652](https://www.skills.google/course_templates/652)) / Bigtable ([650](https://www.skills.google/course_templates/650)) / Spanner ([643](https://www.skills.google/course_templates/643)) Instances | 5 labs × 1 cr each (includes migration, replication/PITR, schema design, streaming to Bigtable, backups) | 5 cr each |

---

## 3. "Google Cloud Big Data and Machine Learning Fundamentals"

**Status: gone from the public catalog.** On 17 Sep 2026, [course_templates/3](https://www.skills.google/course_templates/3) redirected to the Google Skills home page, both on the public site and on partner.skills.google, and catalog search did not return it. Why it was pulled is **UNVERIFIED**. ROI still lists it as a prerequisite.

**Last archived version** ([Wayback, 16 Apr 2026](https://web.archive.org/web/20260416140741/https://www.skills.google/course_templates/3)):

| Module | Topics | Lab (length) |
|---|---|---|
| Big Data and ML on Google Cloud | Infrastructure; compute; storage; history of Google's big data and ML products; product categories; Gojek example | Exploring a BigQuery Public Dataset (1 h; dataset UNVERIFIED) |
| Data Engineering for Streaming Data | Big data challenges; message-oriented architecture; Beam; Dataflow; Looker; Looker Studio | Creating a Streaming Data Pipeline for a Real-Time Dashboard with Dataflow (1 h) |
| Big Data with BigQuery | Storage and analytics; querying terabytes demo; BigQuery ML; predicting customer lifetime value; project phases; key commands | Predict Visitor Purchases with BigQuery ML (1 h). Closest public lab: GSP229, no cost, `data-to-insights.ecommerce.web_analytics` |
| ML Options on Google Cloud | Pre-built APIs; AutoML; custom training; Vertex AI; AI solutions | — |
| ML Workflow with Vertex AI | Data prep; training; evaluation; deployment and monitoring | Vertex AI: Predicting Loan Risk with AutoML (70 min in the module data) |

---

## 4. Certification exam guides (section headings only)

**Associate Data Practitioner** ([exam page](https://cloud.google.com/learn/certification/data-practitioner); [guide v1.0](https://services.google.com/fh/files/misc/v1.0_associate_data_practitioner_exam_guide_english.pdf)). 2 h; 50–60 questions; $125. The page says the exam "will soon be updated to reflect recent branding changes."

1. **Data Preparation and Ingestion (~30%)**
   - 1.1 Prepare and process data
   - 1.2 Extract and load data into appropriate Google Cloud storage systems
2. **Data Analysis and Presentation (~27%)**
   - 2.1 Identify trends and insights using BigQuery and Jupyter notebooks
   - 2.2 Visualize data and create dashboards in Looker
   - 2.3 Define, train, evaluate, and use ML models
3. **Data Pipeline Orchestration (~18%)**
   - 3.1 Design and implement simple data pipelines
   - 3.2 Schedule, automate, and monitor basic data processing tasks
4. **Data Management (~25%)**
   - 4.1 Configure access control and governance
   - 4.2 Configure lifecycle management
   - 4.3 High availability and disaster recovery for Cloud Storage and Cloud SQL
   - 4.4 Security and privacy compliance

**Professional Data Engineer** ([exam page](https://cloud.google.com/learn/certification/data-engineer); [guide](https://services.google.com/fh/files/misc/professional_data_engineer_exam_guide_english.pdf)). 2 h; 40–50 questions; $200. Renewal exam: 1 h, 20 questions, $100.

1. **Designing data processing systems (~22%)**
   - 1.1 Security and compliance
   - 1.2 Reliability and fidelity
   - 1.3 Flexibility and portability
   - 1.4 Data migrations
2. **Ingesting and processing the data (~25%)**
   - 2.1 Planning pipelines
   - 2.2 Building pipelines
   - 2.3 Deploying and operationalizing pipelines
3. **Storing the data (~20%)**
   - 3.1 Selecting storage systems
   - 3.2 Planning for a data warehouse
   - 3.3 Using a data lake
   - 3.4 Designing for a data platform
4. **Preparing and using data for analysis (~15%)**
   - 4.1 Preparing data for visualization
   - 4.2 Preparing data for AI and ML
   - 4.3 Sharing data
5. **Maintaining and automating data workloads (~18%)**
   - 5.1 Optimizing resources
   - 5.2 Automation and repeatability
   - 5.3 Organizing workloads
   - 5.4 Monitoring and troubleshooting
   - 5.5 Awareness of failures and mitigating impact

---

## 5. What students can use without a credit card (Sep 2026)

**BigQuery sandbox** ([docs, last updated 15 Sep 2026](https://cloud.google.com/bigquery/docs/sandbox)). No card and no billing account needed.
- **Storage:** a *lifetime* limit of 10 GiB. Google says it "is not refunded upon data deletion."
- **Queries:** 1 TiB of processed data per month.
- **Expiry:** every table, view and partition expires after **60 days**.
- **Not supported:** the doc lists these and says the list is not complete ("including"):
  - streaming data
  - DML (INSERT/UPDATE/DELETE statements)
  - BigQuery Data Transfer Service
- **Scheduled queries: not available.** They run on the Data Transfer Service ([docs](https://cloud.google.com/bigquery/docs/scheduling-queries)).
- **Batch loading works.** The load quickstart says its steps work in the sandbox ([docs](https://cloud.google.com/bigquery/docs/quickstarts/load-data-console)).
- **BigQuery ML: UNVERIFIED.** The sandbox page does not list it as unsupported, but the [BigQuery ML tutorial](https://cloud.google.com/bigquery/docs/create-machine-learning-model) says "Verify that billing is enabled." Test it before the workshop.
- **College accounts:** "Managed accounts, such as those associated with academic institutions, must select an organization." Check this with UPES Google accounts.

**Other options that need no card:**
- **Cloud Shell:** "free for users with a Google Cloud account" ([pricing](https://cloud.google.com/shell/pricing)). 5 GB home directory; 50 hours a week; sessions end after 12 hours; the home directory is deleted after 120 days without use ([limits](https://cloud.google.com/shell/docs/quotas-limits)).
- **Bigtable free trial instance:** 10 days, and "A billing account isn't required." Up to 500 GB. It extends to 90 days if billing is enabled ([docs](https://cloud.google.com/bigtable/docs/free-trial-instance)). Note that the **Spanner** free trial (90 days) *does* require an active billing account ([docs](https://cloud.google.com/spanner/docs/free-trial-instance)).
- **Firestore through Firebase's no-cost Spark plan:** no-cost usage limits without linking a billing account ([docs](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)).

**Always Free tier** ([docs, updated 15 Sep 2026](https://cloud.google.com/free/docs/free-cloud-features)). The page says "A Google Cloud billing account is required," so students need a card or education credits.

| Product | Free every month |
|---|---|
| Cloud Storage | 5 GB-months, **US regions only** (us-east1, us-west1, us-central1); 5,000 Class A and 50,000 Class B operations; 100 GB egress |
| Pub/Sub | 10 GiB of messages |
| Cloud Run functions | 2M invocations; 400,000 GB-s; 200,000 GHz-s; 5 GB egress |
| Firestore | 1 GiB storage; 50,000 reads, 20,000 writes and 20,000 deletes per day |
| Compute Engine | 1 e2-micro VM (us-west1 / us-central1 / us-east1); 30 GB-months of standard disk |
| BigQuery | 1 TiB of queries; 10 GiB storage |
| Workflows | 5,000 internal steps; 2,000 external HTTP calls |
| Logging | 50 GiB of logs per project |
| Cloud Scheduler | 3 jobs per billing account ([pricing](https://cloud.google.com/scheduler/pricing)) |

Dataflow, Managed Airflow (Composer), Managed Spark (Dataproc) and Cloud SQL are **not** in the free tier table.

**$300 Free Trial.** Signing up "must provide a credit card or other payment method"; depending on the country you may also need to verify a bank account. Google places a temporary hold of $0–$1. It lasts 90 days and charges nothing unless you upgrade ([docs](https://cloud.google.com/free/docs/free-cloud-features); [FAQ](https://cloud.google.com/signup-faqs)). Google's faculty page says the Free Trial "requires them to use a credit card."

**India specifics:**
- UPI is only for "qualified organizations in India" paying in INR, after a prepayment of "typically 500 to 1000 INR" ([UPI docs](https://cloud.google.com/billing/docs/resources/upi-payment-india)).
- Under RBI rules, banks may decline automatic card charges above ₹15,000 ([payment methods](https://cloud.google.com/billing/docs/how-to/payment-methods)).
- Whether students can start the Free Trial with UPI or an Indian debit card: **UNVERIFIED**.

**Education and learning credits:**
- **Faculty teaching credits:** up to **$100 per teaching staff member and $50 per student** ([faculty page](https://cloud.google.com/edu/faculty)). Faculty-only application; **India is on the eligible-country list**. Coupons can be redeemed for 16 weeks after the course starts and last up to 1 year ([application](https://edu.google.com/programs/credits/teaching/)). Asked whether a card is needed, Google answers **"No. If you are prompted for credit card information, you are likely using the Free Trial"** ([FAQ](https://support.google.com/google-cloud-higher-ed/answer/10322773)). This is the realistic no-card path for Pub/Sub, Dataflow and Composer.
- **Students:** can request **200 Google Skills credits**, valid 1 year ([student page](https://cloud.google.com/edu/students); [form](https://services.google.com/fb/forms/googlecloudskillsbooststudenttrainingcreditsapplication/)).
- **Google Skills plans:** the free Starter plan gives **35 credits a month**; Pro costs $29/month for unlimited labs; 7-day trials ([subscriptions](https://www.skills.google/subscriptions)).
- **GEAR membership:** free; 35 Google Skills credits a month ([GEAR](https://developers.google.com/program/gear)).
- **Google Skills Arcade:** "There is no cost to participate." The 2026 season is running (tracker refreshed 14 Sep 2026) and includes data badges such as *Create a Streaming Data Lake on Cloud Storage* ([Arcade](https://go.cloudskillsboost.google/arcade)).
- **Credit-free labs** (marked "No cost"): GSP072, GSP071, GSP247, GSP229, GSP407, GSP408, GSP409, GSP095, GSP096, GSP282, and all the Looker badge labs.
- **Key point:** Google Skills labs run on temporary accounts that Google provides, so students never need their own billing account.

---

## 6. Common complaints about the official labs

- **Copy-paste, click-through learning.**
  - Google's own Datastream lab (GSP1052) says: "Although you can easily copy and paste commands… students should type the commands themselves."
  - A Medium reader comment is titled "Qwiklabs is no much help… its just copy paste with no actual explanation" ([link](https://medium.com/@nileshk611/i-agree-qwiklabs-is-no-much-help-in-terms-of-labs-as-its-just-copy-paste-with-no-actual-explanation-cd45dc7f98a0); undated).
  - Public GitHub repos share automation scripts that finish challenge labs to collect Arcade points ([codewithgarry](https://github.com/codewithgarry/Google-Cloud-Challenge-Lab-Solutions-Latest), [AyanMemon296](https://github.com/AyanMemon296/GoogleCloud-SkillBadges-QuickGuide)).
  - The Arcade FAQ itself tells players to "avoid shortcuts."
- **Timers.** "Labs are timed and you cannot pause them" (every lab page). Ending a lab after the grace period (under 3 minutes) means "you will lose all your work, your credits will expire" ([help](https://support.google.com/qwiklabs/answer/10702647)). Estimated times and timers don't match, e.g. GSP649 is estimated at 20 minutes but has a 60-minute timer.
- **Broken or glitchy labs.** qwiklabs.com rates **1.5/5 on Trustpilot (26 reviews)**. Complaints (2022–2024) include labs "ended prematurely," "just about every lab… has been glitchy," and a lab bug "preventing me from finishing a whole GCP course" ([Trustpilot](https://www.trustpilot.com/review/qwiklabs.com)).
- **Artificial datasets** (from the lab pages themselves):
  - the tiny `test.example_table` (Datastream lab)
  - literal SQL values (Dataform lab)
  - fake web-server logs (Dataflow labs)
  - fake e-sports events (streaming course)
  - one Google Merchandise Store sample reused in at least 10 labs (GSP229, 247, 407, 408, 409, 412, 413, 414, 416, 430)
- **Reddit threads:** reddit.com blocked automated fetching, so no Reddit quotes are included (**UNVERIFIED**).

---

## 7. Coverage checklist: what every beginner GCP data engineering workshop must hit

1. **Cloud basics:** projects, IAM (basic vs predefined roles, least privilege), service accounts, enabling APIs, regions and location types, and the console / Cloud Shell / `gcloud` / `bq` / `gcloud storage` tools.
2. **Pipeline vocabulary:** sources vs sinks; file formats (CSV, JSON, Avro, Parquet, Iceberg); EL vs ELT vs ETL; batch vs streaming; data lake vs warehouse vs lakehouse.
3. **Cloud Storage as the data lake:** buckets, storage classes, location types, lifecycle and deletion rules, public vs uniform access, cost optimization.
4. **Picking the right store:** BigQuery vs Cloud SQL / AlloyDB vs Spanner vs Bigtable vs Firestore. Moving data in with Datastream, Storage Transfer Service, the BigQuery Data Transfer Service and Database Migration Service.
5. **BigQuery as the warehouse:** loading data, SQL, partitioning and clustering, nested and JSON data (ARRAY / STRUCT / UNNEST), external and Lakehouse tables, federated queries, cost by bytes scanned.
6. **Transforming and analysing inside BigQuery:** SQL scripting, scheduled queries, Dataform workflows, dashboards in Data Studio or Looker, BigQuery ML (including remote Gemini models).
7. **Streaming:** Pub/Sub topics and subscriptions (including BigQuery subscriptions), Dataflow (Apache Beam) pipelines and templates, windows / watermarks / late data, Bigtable for low-latency serving, continuous queries.
8. **Batch processing:** Dataflow batch jobs, Serverless for Apache Spark, Data Fusion visual ETL, data-quality checks, deduplication, schema changes.
9. **Automation and orchestration:** Cloud Scheduler, Workflows, Cloud Run functions plus Eventarc triggers, Managed Service for Apache Airflow (Composer) DAGs.
10. **Governance, security, operations and cost:** Knowledge Catalog (lakes, zones, aspects, data quality), Sensitive Data Protection, encryption (Google-managed, customer-managed and customer-supplied keys; Cloud KMS), BigQuery sharing, Monitoring / Logging / alerts, the Dataflow job UI, quotas and billing.
