# Run of show — Machine Learning track

For Bipeen. One page per day. Mapped to the **Professional Machine Learning Engineer** exam guide
(June 2026): §1 low-code AI 13% · §2 data and models across teams 16% · §3 scaling prototypes 21% ·
§4 serving and scaling 20% · §5 pipelines 18% · §6 monitoring 13%.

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
| 4:30 – 5:00 | Quiz, recap, exam corner, bonus lab |

**Every morning, before the room fills (10 minutes)**

- [ ] Deck open in **Presenter View** — speaker notes carry the timing and the framing question
- [ ] Today's `TESTING.md` open at the "When it breaks" items
- [ ] A **test student account** signed in to free Colab *and* the Console — never demo as Owner
- [ ] Yesterday's evening checklist run (`trainer-setup.md` §8): **no endpoints, no training jobs left up**
- [ ] On the board: today's labs, the handle format, and the number to beat (yesterday's MAE)

> 💸 **The one rule that keeps this track cheap:** notebooks run in **free Colab**, not on a managed
> runtime. Colab Enterprise and Workbench are taught on slides and demoed by you, because they are
> exam topics — but no student starts one. Same for endpoints: one shared endpoint, yours, for the
> ML 4.5 canary demo only, undeployed the same afternoon.

---

## Day 1 (shared) — Cloud, data and AI

Shared room with the DE track; the DE run of show has the grid. Your job on Day 1 is the last
session: AI on Google Cloud, and making Lab 1.4 (a model in SQL) feel like magic that they
understand. The day ends with "pick your track" — that is your recruiting moment.

---

## ML Day 2 — Machine learning with just SQL · PMLE §1.1, §2.1

| Time | Teach | Lab |
|---|---|---|
| 9:00 | What ML really is, with food examples. Supervised vs unsupervised. The BigQuery ML model menu. Features from SQL | **ML 2.1 Predict delivery time** · 40 |
| 10:45 | Evaluating models: MAE/RMSE; precision, recall and thresholds as "false alarm vs missed late order"; confusion matrix; class imbalance | **ML 2.2 Will it be late? Pick your threshold** · 45 |
| 1:15 | Unsupervised: k-means, naming clusters, using segments for promos | **ML 2.3 The customer tribes of Doon** · 40 |
| 3:00 | Time series: ARIMA_PLUS, daily and weekly seasonality, events, forecast intervals | **ML 2.4 Forecast match night** · 40 |
| 4:30 | Quiz, recap, exam corner | **ML 2.5 ⭐ Why did the model say that?** |

**Watch out**

- Objects built today and reused all week: the view `order_features`, and the models
  `eta_model_linear` (linear) and **`eta_model`** (boosted tree). Tell them not to delete these.
- The boosted tree takes the longest to train — have them start it, then read the linear model's
  evaluation while it runs.
- Write both MAEs on the board and photograph it. Day 3 tries to beat them in a notebook, and Day 5
  breaks them on final night.

---

## ML Day 3 — Notebooks, AutoML and ready-made AI · PMLE §1.2, §2.2, §2.3, §3.1

| Time | Teach | Lab |
|---|---|---|
| 9:00 | Notebooks on Google Cloud: Colab Enterprise vs Workbench (exam topic). pandas, a scikit-learn pipeline | **ML 3.1 Explore and model in a notebook** · 45 |
| 10:45 | Experiments: tracking runs, hyperparameters, overfitting, picking a winner honestly | **ML 3.2 Three experiments, one winner** · 40 |
| 1:15 | AutoML and when low-code wins. Model Garden. Choosing the model type | **ML 3.3 AutoML vs you** · 35 |
| 3:00 | Ready-made AI: Vision (OCR), Translate, Natural Language, Document AI — and when an API beats training | **ML 3.4 Read the menu card** · 40 |
| 4:30 | Quiz, recap, exam corner | **ML 3.5 ⭐ What are customers saying?** |

**Watch out**

- 🚩 **The AutoML model is trained by you the evening before** (`ml/day3/TESTING.md` Part B). It is the
  only AutoML training of the whole bootcamp. Students only compare against it.
- The Colab slide is the one place where "what the exam asks" and "what we do today" differ. Teach
  both honestly: Colab Enterprise/Workbench for the exam, free Colab for this room, and say why
  (cost). The deck says exactly this — do not improvise a different answer.
- Blocked pop-ups on `colab.research.google.com` are the most common failure of the day. Say it
  before the lab, not after.
- ML 3.4's wow moment is the Hindi menu card printing as text. Run it live on the Hindi card first.

---

## ML Day 4 — From notebook to a live model · PMLE §3.2, §4, §5

| Time | Teach | Lab |
|---|---|---|
| 9:00 | Training at scale: custom jobs, containers, CPU vs GPU vs TPU (concept), tuning (concept). Model Registry and versions | **ML 4.1 Register your model** · 35 |
| 10:45 | Serving: batch vs online, endpoints, containers, Cloud Run for small models, A/B and canary | **ML 4.2 Put your model live on Cloud Run** · 45 |
| 1:15 | Batch prediction from BigQuery; pre/post-processing; consistent features between training and serving | **ML 4.3 Predict tonight's orders in batch** · 35 |
| 3:00 | MLOps: Agent Platform Pipelines, a retraining policy, CI/CD/CT with Cloud Build | **ML 4.4 A three-step ML pipeline** · 50 |
| 4:30 | Quiz, recap, exam corner | **ML 4.5 ⭐ Canary release** (on your shared endpoint) |

**Watch out**

- 💸 The expensive day. **No student deploys an Agent Platform endpoint.** Cloud Run scales to zero,
  which is why ML 4.2 uses it. Custom training jobs: smallest CPU machine, captains only.
- Deploy the **one shared endpoint** for ML 4.5 in the morning and **undeploy it before you leave**.
  Put a phone alarm on it.
- Today's feature artefact is `eta_training_set` (a table with `split` and `area_idx`) — deliberately
  a different name and shape from Day 2's `order_features` and Day 5's `eta_features` view. ML 4.1
  explains why; expect the question.
- ML 4.2's first `gcloud run deploy --source` triggers a Cloud Build. The first one in the project is
  the slowest — warm it up on your test account beforehand.

---

## ML Day 5 — Generative AI, safety and monitoring · PMLE §1.2, §2.3, §6

| Time | Teach | Lab |
|---|---|---|
| 9:00 | Gemini for real apps: prompt and context engineering, grounding answers in your own documents, Model Garden, cost and latency | **ML 5.1 The BhookLagi support bot** · 45 |
| 10:45 | Evaluating and guarding gen AI: LLM-as-a-judge, safety filters, Model Armor (concept), never sending PII to a model | **ML 5.2 Judge and guard your bot** · 40 |
| 1:15 | Monitoring: training-serving skew, data drift, concept drift, bias across areas, explainability, Model Monitoring. **The delivery-time model meets DPL final night** | **ML 5.3 The model that forgot match night** · 35 |
| 3:00 | **Capstone: BhookLagi AI** — teams of 4–5 | **ML 5.4 Capstone** · 90 |
| 4:30 | Team demos, judging, feedback, what next | **ML 5.5 ⭐ Auto-reply to reviews** |

**Watch out**

- The shared BigQuery connection `gemini_conn` must exist before ML 5.5, with `aiplatform.user` on
  its service account (`ml/day5/TESTING.md` A3). Check the model endpoint is supported in
  `asia-south1`; the US fallback is written up there.
- ML 5.3 checks whether the student still has `eta_model` with the six expected inputs, and rebuilds
  it if not. Most students will take the rebuild path — that is normal, it takes 3 minutes, say so.
- Keep Gemini calls short and bounded: a flash-class model, small prompts, no loops over the whole
  reviews file. The guides already do this; watch for improvisers.
- Capstone: **feature freeze at minute 75**, 3-minute demos, clean-up deduction is real. Score sheet:
  `labs/ml/day5/lab-5.4-capstone-bhooklagi-ai/solution/judge-score-sheet.md`.
- Leave 10 minutes for the feedback form. It reaches the Google-side ATP contact.

---

## Interaction beats

PROGRAM.md asks for something interactive roughly every 10 minutes. The decks carry **29 quizzes and
9 polls** (`quiz-answers.md`), but they are not evenly spread: **ML Day 4 has 3 quizzes and no poll,
ML Day 5 has 2 quizzes and no poll.** On those two afternoons, plan your own beats — a show of hands
("who has lost a training run to a disconnect?"), a predict-the-number before you run a cell, or a
"tell your neighbour in one sentence" — and keep the room awake through the heaviest material of the
week.

## If a lab falls over for the whole room

1. Say so out loud immediately.
2. Fall back to the `solution/` notebook and run it from your screen.
3. Move the lab to the bonus slot; never burn a teach block on one student's permission error.
4. Write it up in that day's `TESTING.md` the same evening.

## After every day

- [ ] `gcloud ai endpoints list` — empty? `gcloud ai custom-jobs list --filter="state=JOB_STATE_RUNNING"` — empty?
- [ ] Note labs that ran long or short, here, for the next cohort
- [ ] Glance at the budget
