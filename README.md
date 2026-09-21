# Google Cloud Bootcamp — UPES Dehradun × 360 Digital Transformation

Five days, one shared morning, then two tracks. Everything you build lives in one Google Cloud
project, runs in your browser, and is named after you. **45 labs**, each with a solution folder and a
harder Boss level for whoever finishes early.

> 🍛 The whole week is one story: **BhookLagi**, a 10-minute food delivery startup in Dehradun, and
> the night the DPL final nearly broke it.

## Start here

| | |
|---|---|
| 🧑‍🎓 **New here?** | Read [`00-setup/student-setup.md`](00-setup/student-setup.md) before Day 1 — 15 minutes |
| 🧑‍🏫 **Trainer?** | [`00-setup/trainer-setup.md`](00-setup/trainer-setup.md), then [`00-setup/grant-access.sh`](00-setup/grant-access.sh) and [`TESTING-PLAN.md`](TESTING-PLAN.md) |
| ✍️ **Writing a lab?** | [`CONVENTIONS.md`](CONVENTIONS.md) and [`LAB-TEMPLATE.md`](LAB-TEMPLATE.md) |

**Your three variables**, set once in Lab 1.1 and used by every command after it:
`$ME` (your roll number, lowercase) · `$PROJECT_ID` · `$REGION` (`asia-south1`).

---

## Day 1 — Cloud, data and AI: the big picture (everyone)

| Lab | Title | ⏱ | What you walk out with |
|---|---|---|---|
| 1.1 | [Hello Cloud](day1/lab-1.1-hello-cloud/) | 35 | Cloud Shell, your variables, your own bucket, your first `gcloud` |
| 1.2 | [First queries in BigQuery](day1/lab-1.2-first-queries-in-bigquery/) | 40 | SQL over a month of real-ish orders |
| 1.3 | [Your first dashboard](day1/lab-1.3-your-first-dashboard/) | 40 | A Data Studio report your boss could read |
| 1.4 | [Predict late deliveries](day1/lab-1.4-predict-late-deliveries/) | 45 | A machine-learning model, written in SQL |
| 1.5 ⭐ | [What is India searching for?](day1/lab-1.5-what-is-india-searching-for/) | 20–30 | Bonus: the Google Trends public dataset |

Then you pick a track. 👇

---

## 🛠 Track A — Data Engineering

Building the pipes: lakes, warehouses, streams and the machinery that runs them at 1 AM.
Aligned to the **Professional Data Engineer** certification.

### DE Day 2 — Build the lake, load the warehouse
| Lab | Title | ⏱ |
|---|---|---|
| DE 2.1 | [Build the data lake](de/day2/lab-2.1-build-the-data-lake/) | 40 |
| DE 2.2 | [Load it up](de/day2/lab-2.2-load-it-up/) | 40 |
| DE 2.3 | [Unpack the orders](de/day2/lab-2.3-unpack-the-orders/) | 40 |
| DE 2.4 | [Query the lake without loading it](de/day2/lab-2.4-query-the-lake-without-loading/) | 40 |
| DE 2.5 ⭐ | [117 years of Uttarakhand rain](de/day2/lab-2.5-117-years-of-uttarakhand-rain/) | 30 |

### DE Day 3 — Make it fast, clean and cheap
| Lab | Title | ⏱ |
|---|---|---|
| DE 3.1 | [The bill saver](de/day3/lab-3.1-the-bill-saver/) | 40 |
| DE 3.2 | [Make the dashboard instant](de/day3/lab-3.2-make-the-dashboard-instant/) | 35 |
| DE 3.3 | [Raw to gold](de/day3/lab-3.3-raw-to-gold/) | 45 |
| DE 3.4 | [Quality gates](de/day3/lab-3.4-quality-gates/) | 45 |
| DE 3.5 ⭐ | [Share it safely](de/day3/lab-3.5-share-it-safely/) | 25 |

### DE Day 4 — Real time: DPL final night
| Lab | Title | ⏱ |
|---|---|---|
| DE 4.1 | [Ball-by-ball on Pub/Sub](de/day4/lab-4.1-ball-by-ball-on-pubsub/) | 35 |
| DE 4.2 | [Live orders into BigQuery](de/day4/lab-4.2-live-orders-into-bigquery/) | 40 |
| DE 4.3 | [Orders per over with Beam](de/day4/lab-4.3-orders-per-over-with-beam/) | 50 |
| DE 4.4 | [The auto-loader](de/day4/lab-4.4-the-auto-loader/) | 40 |
| DE 4.5 ⭐ | [Live Wikipedia edits](de/day4/lab-4.5-live-wikipedia-edits/) | 30 |

### DE Day 5 — Automate it, protect it, ship it
| Lab | Title | ⏱ |
|---|---|---|
| DE 5.1 | [The nightly payout DAG](de/day5/lab-5.1-the-nightly-payout-dag/) | 45 |
| DE 5.2 | [Hide the phone numbers](de/day5/lab-5.2-hide-the-phone-numbers/) | 40 |
| DE 5.3 | [Who burned the budget?](de/day5/lab-5.3-who-burned-the-budget/) | 35 |
| DE 5.4 🏆 | [Capstone: the DPL War Room](de/day5/lab-5.4-capstone-dpl-war-room/) | 90 |
| DE 5.5 ⭐ | [Forecast tomorrow's rush](de/day5/lab-5.5-forecast-tomorrows-rush/) | 30 |

---

## 🤖 Track B — Machine Learning

Teaching the machine: models in SQL, notebooks, AutoML, serving, pipelines and generative AI.
Aligned to the **Professional Machine Learning Engineer** certification.

### ML Day 2 — Machine learning with just SQL
| Lab | Title | ⏱ |
|---|---|---|
| ML 2.1 | [Predict delivery time](ml/day2/lab-2.1-predict-delivery-time/) | 40 |
| ML 2.2 | [Will it be late? Pick your threshold](ml/day2/lab-2.2-will-it-be-late/) | 45 |
| ML 2.3 | [The customer tribes of Doon](ml/day2/lab-2.3-customer-tribes-of-doon/) | 40 |
| ML 2.4 | [Forecast match night](ml/day2/lab-2.4-forecast-match-night/) | 40 |
| ML 2.5 ⭐ | [Why did the model say that?](ml/day2/lab-2.5-why-did-the-model-say-that/) | 30 |

### ML Day 3 — Notebooks, AutoML and ready-made AI
| Lab | Title | ⏱ |
|---|---|---|
| ML 3.1 | [Explore and model in a notebook](ml/day3/lab-3.1-explore-and-model-in-a-notebook/) | 45 |
| ML 3.2 | [Three experiments, one winner](ml/day3/lab-3.2-three-experiments-one-winner/) | 40 |
| ML 3.3 | [AutoML vs you](ml/day3/lab-3.3-automl-vs-you/) | 35 |
| ML 3.4 | [Read the menu card](ml/day3/lab-3.4-read-the-menu-card/) | 40 |
| ML 3.5 ⭐ | [What are customers saying?](ml/day3/lab-3.5-what-are-customers-saying/) | 30 |

### ML Day 4 — From notebook to a live model
| Lab | Title | ⏱ |
|---|---|---|
| ML 4.1 | [Register your model](ml/day4/lab-4.1-register-your-model/) | 35 |
| ML 4.2 | [Put your model live on Cloud Run](ml/day4/lab-4.2-put-your-model-live-on-cloud-run/) | 45 |
| ML 4.3 | [Predict tonight's orders in batch](ml/day4/lab-4.3-predict-tonights-orders-in-batch/) | 35 |
| ML 4.4 | [A three-step ML pipeline](ml/day4/lab-4.4-a-three-step-ml-pipeline/) | 50 |
| ML 4.5 ⭐ | [Canary release](ml/day4/lab-4.5-canary-release/) | 25 |

### ML Day 5 — Generative AI, safety and monitoring
| Lab | Title | ⏱ |
|---|---|---|
| ML 5.1 | [The BhookLagi support bot](ml/day5/lab-5.1-the-bhooklagi-support-bot/) | 45 |
| ML 5.2 | [Judge and guard your bot](ml/day5/lab-5.2-judge-and-guard-your-bot/) | 40 |
| ML 5.3 | [The model that forgot match night](ml/day5/lab-5.3-the-model-that-forgot-match-night/) | 35 |
| ML 5.4 🏆 | [Capstone: BhookLagi AI](ml/day5/lab-5.4-capstone-bhooklagi-ai/) | 90 |
| ML 5.5 ⭐ | [Auto-reply to reviews](ml/day5/lab-5.5-auto-reply-to-reviews/) | 25 |

⭐ = bonus lab, for whoever finishes early · 🏆 = team capstone

---

## How to read a lab

Every guide has the same shape, so you always know where you are:

| Section | What it is for |
|---|---|
| The badges at the top | How long it takes, solo or team, roughly what it costs, how hard it is |
| **The story** | Why BhookLagi needs this today |
| **You will build** | One diagram of the thing you are about to make |
| **Before you start** | What must already be true. Check it — it saves 20 minutes |
| **Steps** | Copy-pasteable commands. Every step ends with a ✅ **Check** |
| **🧠 Why this matters** | The idea behind the clicking |
| **🔥 Boss level** | One harder task, if you are flying |
| **😵 When it breaks** | Real errors → why → fix. Look here *before* raising your hand |
| **🧹 Clean up** | Always run it. The project has a budget and 130 people in it |
| **📌 You can now say** | The CV line, and the exam section it maps to |

`solution/` next to each lab holds the finished code. Peek if you are stuck — but type it, do not
paste it blindly. The Boss levels are where the learning sticks.

## Shared data

Everything BhookLagi lives in the read-only `shared` BigQuery dataset and the `upes-de-shared`
bucket: a month of orders (78,764 of them), restaurants, riders, customers, menu items, DPL matches,
ball-by-ball events, reviews and help-centre articles. `data/` in this repo is the source of it all.

Two real public datasets appear in bonus labs and are credited in the guide that uses them:
Uttarakhand rainfall from data.gov.in, and the live Wikimedia edit stream.

## The rules that keep this cheap

The project is shared and budgeted. Three habits do most of the work:
**dry-run before you scan**, **name your columns instead of `SELECT *`**, and **run the clean-up step
at the end of every lab**. The guides tell you when something is expensive.

---

BhookLagi, the DPL, the riders and the customers are **made up** for this workshop and the order data
is generated. Real public datasets are credited in the labs that use them. No real company's data,
logos or branding appear anywhere in this repo.
