// ML DAY 4 — "From notebook to a live model"  (Machine Learning track, taught by Bipeen)
// PROGRAM.md §5 ML Day 4 · PMLE exam guide (1 Jun 2026) §3.2, §3.3, §4.1, §4.2, §5.1, §5.2.
// Numbers: labs/data/DATA-FACTS.json and DATA-FACTS-ML.json only. No prices, quotas or limits are quoted.
// Product facts checked on docs.cloud.google.com on 18 Sep 2026: Model Registry versions + aliases,
// prebuilt containers (sklearn-cpu.1-6, model.joblib), AIP_MODEL_DIR, hyperparameter tuning (Bayesian by
// default), endpoint --traffic-split, batch inference (same region, no autoscaling), Feature Store on
// BigQuery, Pipelines (KFP, YAML, schedules, continuous-training tutorial), Cloud Run (scale to zero,
// --no-traffic, --tag, update-traffic, --source, identity token), Cloud Build → Cloud Run, BigQuery UTC default.
// Real-company slides — every source opened and read on 18 Sep 2026:
//   S1 Uber Michelangelo (uber.com/blog/michelangelo-machine-learning-platform, 5 Sep 2017)
//   S2 Uber Michelangelo again, the serving half (offline/online deployment, side-by-side A/B) — same post
//      (DoorDash Sibyl was planned but its blog returned 403, so it is not used)
//   S3 Google Rules of ML #29–#37 (developers.google.com/machine-learning/guides/rules-of-ml)
//   S4 Wayfair on the Google Cloud Blog, 5 Aug 2022, Christian Rehm —
//      cloud.google.com/blog/products/ai-machine-learning/how-wayfair-is-reaching-mlops-excellence-with-vertex-ai
module.exports = {
  meta: {
    day: 4,
    file: 'ML-Day4-Notebook-to-Live-Model',
    title: 'From notebook to a live model',
    footer: 'Google Cloud ML Engineering Track · UPES Dehradun × 360 Digital Transformation',
    brandLine: 'UPES Dehradun × 360 Digital Transformation · October 2026',
    subject: 'Google Cloud Machine Learning Engineering',
  },
  slides: [
    // ---------------------------------------------------------------- opening
    {
      type: 'cover',
      pill: 'DAY 4',
      pill2: 'ML ENGINEERING',
      title: 'Ship it.\nYour model leaves\nthe notebook.',
      subtitle: 'Training jobs, Model Registry, a live API on Cloud Run, batch prediction and a pipeline that retrains itself',
      icons: ['agentplatform', 'docker', 'cloudrun', 'bigquery', 'build', 'gpu'],
      stickers: ['🚀 Ship day', '🧪 4 labs + bonus'],
      notes: 'Open with one line: yesterday you built a good model, today you make it useful to somebody who is not you. Everything today is about the journey from a notebook cell to something the BhookLagi app, Tanya and a nightly schedule can call without you in the room. Say that this is the day most ML courses skip, and that it is where most real ML jobs actually live. Ninety seconds, then the chat.',
    },
    {
      type: 'chat',
      kicker: 'Day 4 · The problem',
      title: '9:02 AM — “but it works on my laptop” 💻',
      group: 'BhookLagi · founders',
      members: 'Kabir (CEO), Riya (CTO), Tanya (city ops), you (ML intern)',
      messages: [
        { from: 'Kabir', text: 'Your delivery-time model looks great. When do customers actually see it in the app? 🙏', time: '9:02 AM' },
        { from: 'Riya', text: 'Right now it lives in one notebook. Close that tab and BhookLagi’s entire AI is gone.', time: '9:03 AM' },
        { from: 'Tanya', text: 'I don’t need an app. I need an ETA for every order tonight, in a table, before the toss.', time: '9:04 AM' },
        { from: 'Riya', text: 'And when you retrain it, I want to know exactly which version is live. No more model_final_v3.', time: '9:05 AM' },
        { from: 'you', side: 'right', text: 'Today: register it, put it behind a URL, run it in batch, and build a pipeline that retrains it.', time: '9:07 AM' },
      ],
      side: { emoji: '🎯', title: 'By 5 PM today', text: 'A versioned model, a live API, a batch table and a pipeline with a quality gate. All built by you.' },
      notes: 'Read it in character — Kabir excited, Riya flat, Tanya practical. Then map each message to a session out loud: Kabir is Session 2 (online serving), Tanya is Session 3 (batch), Riya’s versions are Session 1 and her retraining worry is Session 4. Ask the room: whose laptop has a file called final_v3 right now? Come back to this slide after every lab. Three minutes.',
    },
    {
      type: 'agenda',
      kicker: 'Day 4 · Plan',
      title: 'Four sessions, four labs, one bonus if you are fast',
      items: [
        { time: '9:00', title: 'Train it like a pro', sub: 'Training jobs, containers, CPU/GPU/TPU, Model Registry', lab: 'ML 4.1 · 35 min' },
        { time: '10:30', kind: 'break', title: 'Chai break' },
        { time: '10:45', title: 'Put it live', sub: 'Endpoints, Cloud Run, A/B tests and canary rollouts', lab: 'ML 4.2 · 45 min' },
        { time: '12:15', kind: 'lunch', title: 'Lunch' },
        { time: '1:15', title: 'Predict in bulk', sub: 'Batch prediction from BigQuery, pre/post-processing, skew', lab: 'ML 4.3 · 35 min' },
        { time: '2:45', kind: 'break', title: 'Chai break' },
        { time: '3:00', title: 'Make it retrain itself', sub: 'Pipelines, a retraining policy, CI/CD/CT with Cloud Build', lab: 'ML 4.4 · 50 min' },
        { time: '4:30', title: 'Quiz, recap and bonus lab', sub: 'Canary release: 10% of traffic to version 2', lab: 'ML 4.5 · bonus', kind: 'optional' },
      ],
      notes: 'Keep to the clock: labs start on time even if the theory is not finished, because today every lab builds on the one before — the model you register in 4.1 is the one you serve in 4.2 and retrain in 4.4. Tell them that if they fall behind, the solution folder of each lab has a ready model so nobody is stuck for the rest of the day. One minute.',
    },
    {
      type: 'table',
      kicker: 'Day 4 · Read this first',
      title: 'Same products, older names in your code 📸',
      columns: ['On our slides', 'Older name you will see', 'In your code or terminal'],
      rows: [
        ['Gemini Enterprise Agent Platform', 'Vertex AI', 'from google.cloud import aiplatform'],
        ['Model Registry', 'Vertex AI Model Registry', 'aiplatform.Model.upload · gcloud ai models'],
        ['Custom training job', 'Vertex AI Training', 'aiplatform.CustomJob · gcloud ai custom-jobs'],
        ['Endpoint (online inference)', 'Vertex AI Prediction', 'aiplatform.Endpoint · gcloud ai endpoints'],
        ['Agent Platform Pipelines', 'Vertex AI Pipelines', 'kfp + aiplatform.PipelineJob'],
        ['Managed Service for Apache Airflow', 'Cloud Composer', 'gcloud composer'],
        ['Cloud Run · Cloud Build', 'unchanged', 'gcloud run deploy · gcloud builds submit'],
      ],
      note: '📸 The pip package is still google-cloud-aiplatform. Old name in the code, same product — nothing is wrong.',
      notes: 'Say it the long way once: Gemini Enterprise Agent Platform, formerly Vertex AI — every tutorial, Stack Overflow answer and most courses still say Vertex AI. The third column is the point of the slide: the SDK is still imported as aiplatform and the CLI is still gcloud ai, so when they see the old name in today’s code, it is correct. Tell them to photograph it. Two minutes.',
    },

    // ---------------------------------------------------------------- SESSION 1
    {
      type: 'section',
      num: '01',
      title: 'Train it like a pro',
      subtitle: 'Notebooks train while you watch. Jobs train while you sleep, and a registry remembers every version.',
      time: '9:00 – 10:30',
      emoji: '🏋️',
      icons: ['agentplatform', 'docker', 'gpu'],
      notes: 'Session 1 opener. Promise: by the chai break your Day 3 model has a proper home, a version number and a name tag, and you can say which version is live in one word. Thirty seconds.',
    },
    {
      type: 'meme',
      variant: 'pov',
      text: 'Kabir asks which model is live. Your folder: model.pkl, model_new.pkl, model_FINAL_v3.pkl',
      emoji: '🫠',
      punchline: 'By the chai break that question has a one-word answer: “champion”.',
      notes: 'Pause on it and let the room laugh — everybody has this folder. Then ask the real question: if the model misbehaves at 9 PM on final night, how would you know which file produced that prediction? Nobody can answer, and that is the hook for Model Registry. One minute.',
    },
    {
      type: 'compare',
      kicker: 'Session 1 · Concept',
      title: 'A notebook trains while you watch. A job trains while you sleep.',
      reveal: true,
      cols: [
        {
          emoji: '📓', title: 'Training in a notebook', sub: 'what you did on Day 3', color: 'ink', mark: '•',
          points: [
            'You babysit it; close the tab and it stops',
            'Runs on whatever runtime you happened to open',
            'Libraries are whatever you installed today',
            'Perfect for exploring, painful to repeat',
          ],
        },
        {
          emoji: '🏗️', title: 'Custom training job', sub: 'on Agent Platform', color: 'red', mark: '•',
          points: [
            'Runs on its own machine; close your laptop',
            'You choose the machine, and accelerators if needed',
            'Your code runs in a container, identical every time',
            'Logs, arguments and the model file are kept',
          ],
        },
      ],
      verdict: '🏆 Explore in a notebook, train in a job. Same Python, a much more reliable home.',
      notes: 'Reveal the left column and ask who has lost a training run because Colab disconnected — hands go up. The right column is not a new skill, it is the same train.py moved somewhere repeatable. Say plainly that this is exam §3.2: model training with Agent Platform custom training. Our cost rule: students do not submit custom jobs today; team captains may, on a small CPU machine, in the Boss level of Lab 4.1. Four minutes.',
    },
    {
      type: 'flow',
      kicker: 'Session 1 · Picture',
      title: 'The anatomy of a custom training job',
      reveal: true,
      nodes: [
        { icon: 'python', label: 'train.py', sub: 'your code + args' },
        { icon: 'docker', label: 'Container', sub: 'prebuilt or your own' },
        { icon: 'agentplatform', label: 'Training job', sub: 'a CPU machine, logs', hot: true },
        { icon: 'storage', label: 'model.joblib', sub: 'saved to Cloud Storage' },
        { icon: 'agentplatform', label: 'Model Registry', sub: 'version 1, 2, 3…' },
      ],
      edges: [{ label: 'packaged' }, { label: 'submitted' }, { label: 'writes', hot: true }, { label: 'upload' }],
      caption: '🎯 Prebuilt containers cover scikit-learn, XGBoost, TensorFlow and PyTorch. Build your own only if you must.',
      source: 'docs.cloud.google.com/gemini-enterprise-agent-platform/machine-learning/training/pre-built-containers',
      notes: 'Build it left to right. The container is the idea to slow down on: it freezes your Python version and libraries, so the job runs the same today and in six months. The hot arrow is where beginners fail — the job must write the model to Cloud Storage (Agent Platform hands it a folder in AIP_MODEL_DIR), because the machine’s own disk disappears when the job ends. Four minutes.',
    },
    {
      type: 'compare',
      kicker: 'Session 1 · Hardware',
      title: 'CPU, GPU or TPU? Match the chip to the maths.',
      reveal: true,
      cols: [
        {
          emoji: '🧮', title: 'CPU', sub: 'the all-rounder', color: 'ink', mark: '•',
          points: ['Tabular data, trees, scikit-learn, XGBoost', 'Small models, and most serving', 'Simplest to start: no drivers, no waiting', 'Our ETA model lives here'],
        },
        {
          emoji: '🎮', title: 'GPU', sub: 'thousands of small cores', color: 'green', mark: '•',
          points: ['Deep learning on images, audio and text', 'Lots of matrix maths done in parallel', 'Fine-tuning open models from Model Garden', 'Only helps if your library actually uses it'],
        },
        {
          emoji: '⚡', title: 'TPU', sub: 'Google’s own AI chip', color: 'blue', mark: '•',
          points: ['Built for very large tensor maths', 'Big models, big batches, long runs', 'Works with JAX, TensorFlow, PyTorch/XLA', 'Overkill for 78,764 rows of orders'],
        },
      ],
      verdict: '🏆 Huge data? Copy the model to many chips (data parallel). Huge model? Split it across chips (model parallel).',
      notes: 'Ask before revealing: which chip for our boosted-tree ETA model? Most say GPU because it sounds faster. The honest answer is CPU — tree libraries mostly run on CPUs and a GPU would sit idle. Then land the verdict line, which is exam §3.3: data parallelism means every chip holds the whole model and eats a different slice of data; model parallelism means one model too big for one chip is cut into pieces. Our cost rule for the week: no GPUs or TPUs for students. Four minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 1 · Tuning',
      title: 'Hyperparameter tuning: let the cloud turn the knobs 🎛️',
      reveal: true,
      cards: [
        { emoji: '🎛️', color: 'blue', title: 'The knob', text: 'A hyperparameter is a knob you set before training: max_depth, learning_rate, n_estimators. The model never learns it from the data.' },
        { emoji: '🧪', color: 'red', title: 'Trial', text: 'One full training run with one set of knob values. A tuning job runs many trials, some of them in parallel.' },
        { emoji: '🧭', color: 'green', title: 'Smart search', text: 'Grid and random search are options. By default it uses Bayesian optimisation: each result steers the next guess.' },
        { emoji: '🏆', color: 'yellow', title: 'One metric', text: 'You name the goal, e.g. lowest MAE on held-out days. The job reports the best trial and its knob values.' },
      ],
      bottomNote: '🧠 Parameters are learned from data. Hyperparameters are chosen by you — or by a tuning job.',
      source: 'docs.cloud.google.com/gemini-enterprise-agent-platform/machine-learning/training/hyperparameter-tuning-overview',
      notes: 'Connect it to Day 3: they already ran three experiments by hand and picked a winner, and a tuning job is that, automated. Ask for an example of a parameter versus a hyperparameter; a tree’s split thresholds versus max_depth is the cleanest. Warn about the trap: more parallel trials finish sooner, but the smart search learns less between them. We do not run a tuning job in the lab — it is a concept for the exam (§3.2). Four minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 1 · Model Registry',
      title: 'One model, many versions, a few movable name tags',
      groups: [{ x: 0.75, y: 2.05, w: 3.35, h: 4.5, label: 'Model Registry · $ME-eta-sklearn', fill: 'FBFAF8' }],
      nodes: [
        { id: 'v1', x: 2.42, y: 2.95, w: 2.7, h: 1.15, emoji: '1️⃣', label: 'Version 1', sub: 'linear regression' },
        { id: 'v2', x: 2.42, y: 4.3, w: 2.7, h: 1.15, emoji: '2️⃣', label: 'Version 2', sub: 'boosted tree', hot: true, badge: 'champion' },
        { id: 'v3', x: 2.42, y: 5.65, w: 2.7, h: 1.15, emoji: '3️⃣', label: 'Version 3', sub: '+ restaurant prep time', badge: 'challenger' },
        { id: 'ep', x: 10.6, y: 2.95, w: 2.6, h: 1.15, icon: 'agentplatform', label: 'Endpoint', sub: 'online, for the app' },
        { id: 'bp', x: 10.6, y: 4.3, w: 2.6, h: 1.15, emoji: '📦', label: 'Batch job', sub: 'tonight’s orders' },
        { id: 'cr', x: 10.6, y: 5.65, w: 2.6, h: 1.15, icon: 'cloudrun', label: 'Cloud Run', sub: 'same model file' },
      ],
      edges: [
        { from: 'v2', to: 'ep', label: 'champion', hot: true },
        { from: 'v2', to: 'bp', label: 'champion' },
        { from: 'v2', to: 'cr', label: 'artefact' },
      ],
      notes2: [
        { x: 4.6, y: 5.95, w: 4.5, h: 0.65, text: 'Every version keeps its artefact in Cloud Storage, its serving container, metrics, labels and a description.', fontSize: 11, italic: true },
      ],
      stickers: [{ x: 4.9, y: 2.0, w: 3.7, text: 'Move the alias and every consumer gets the new version. No code change.', fontSize: 11, rotate: -2 }],
      source: 'Aliases: docs.cloud.google.com/gemini-enterprise-agent-platform/machine-learning/model-registry/model-alias',
      notes: 'This is the answer to the meme. One model, $ME-eta-sklearn, with numbered versions, and aliases that work like Git branch names: champion, challenger, and the built-in default that every model must always have exactly one of. Promoting version 3 means moving the champion tag — rollback means moving it back. Ask: what would you have to change in the app if the batch job asked for “champion” instead of “version 2”? Nothing. Five minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 1 · Hands on',
      title: 'Register version 1, then version 2',
      lang: 'python',
      file: 'Colab Enterprise · register_model.py',
      code: `from google.cloud import aiplatform     # old Vertex AI name, same product

aiplatform.init(project=PROJECT_ID, location="asia-south1")
SKLEARN = "asia-docker.pkg.dev/vertex-ai/prediction/sklearn-cpu.1-6:latest"
BUCKET = f"gs://upes-de-{ME}-clean/models/eta"

# version 1: a brand-new model in the registry
v1 = aiplatform.Model.upload(
    display_name=f"{ME}-eta-sklearn",
    artifact_uri=f"{BUCKET}/v1/",           # folder holding model.joblib
    serving_container_image_uri=SKLEARN,
    version_aliases=["champion"],
)

# version 2: SAME model, new version, not promoted yet
v2 = aiplatform.Model.upload(
    display_name=f"{ME}-eta-sklearn",
    parent_model=v1.resource_name,
    artifact_uri=f"{BUCKET}/v2/",
    serving_container_image_uri=SKLEARN,
    version_aliases=["challenger"],
    is_default_version=False,
)`,
      callouts: [
        'The SDK and CLI still say aiplatform and gcloud ai. Same product as on the slides.',
        'artifact_uri is a folder. For the prebuilt scikit-learn container it must hold a file named exactly model.joblib.',
        'parent_model makes this version 2 of the same model, instead of a new model with a confusing name.',
        'sklearn-cpu.1-6 serves scikit-learn 1.6. Train with the same version, or loading fails later.',
        'Aliases are movable tags. Promote v2 later by moving “champion” onto it.',
      ],
      notes: 'Walk it top to bottom; do not type it live, the lab has it. Stop on callout 2 — model.joblib is not a suggestion, the prebuilt container only looks for that exact file name. Stop again on callout 4: a model pickled with one scikit-learn version and served with another is the most common failure of the whole day. ME and PROJECT_ID are set in the first cell of the lab notebook. Five minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 1 · Real company',
      title: 'How Uber kept track of its models (and their name tags)',
      cards: [
        { emoji: '🍔', color: 'blue', title: 'The problem', text: 'Uber Eats predicted end-to-end delivery time — prep, pickup and travel — with gradient boosted tree regression. One of many models, retrained again and again.' },
        { emoji: '🗂️', color: 'red', title: 'What they did', text: 'In their ML platform, Michelangelo, every trained model became a versioned record: who trained it, its configuration, training data and accuracy.' },
        { icon: 'agentplatform', color: 'green', title: 'The idea you learned', text: 'A model is found by its ID or an optional tag. Deploy a new model to the same tag and clients use it at once: versions plus an alias.' },
      ],
      bottomNote: '🧠 Same family as our ETA model: a boosted tree predicting delivery minutes. They just had many more of them.',
      source: 'Uber Engineering, “Meet Michelangelo: Uber’s Machine Learning Platform”, 5 Sep 2017 — uber.com/blog/michelangelo-machine-learning-platform',
      notes: 'Everything on this slide is from Uber’s own 2017 engineering blog post, which is linked at the bottom. It predates Google’s Model Registry and does not run on Google Cloud — the point is that a company at huge scale arrived at the same idea: a versioned record per model and a tag the clients ask for. Their post says clients send the model ID or a tag, and deploying a new model to the same tag switches clients over immediately. Ask: what is our tag called? Champion. Three minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 1 · How it breaks',
      title: 'Four ways a training job fails, and the fix for each 💥',
      reveal: true,
      items: [
        { emoji: '📦', bold: 'Saved to the wrong place.', text: 'The job wrote model.joblib to its own disk, which vanishes when it ends. Write to AIP_MODEL_DIR in Cloud Storage.' },
        { emoji: '🐍', bold: 'Works in the notebook, fails in the job.', text: 'The job installed newer libraries than your notebook. Pin exact versions in requirements.txt.' },
        { emoji: '🔐', bold: 'Permission denied.', text: 'The job runs as a service account, not as you. That account needs access to the bucket and the dataset.' },
        { emoji: '🧠', bold: 'Out of memory.', text: 'Pick a bigger machine or read the data in chunks. Do not jump to a GPU — trees will not use it.' },
      ],
      side: { dark: true, emoji: '🧯', title: 'Read the logs first', text: 'Every job writes logs. The real error is usually in the last few lines, not in your model code.' },
      notes: 'Exam §3.2 literally lists “troubleshooting ML model training failures”, and these four cover most of them. Ask which one they will hit first; the honest answer is the second, because Colab Enterprise upgrades libraries quietly. The service-account bullet links back to Day 1’s IAM session. Three minutes.',
    },
    {
      type: 'quiz',
      kicker: '⚡ Quick quiz · Session 1',
      question: 'You retrain with one new feature and it beats the old model on held-out days. What do you do in Model Registry?',
      options: [
        'Upload it as a new model called eta-v2-final',
        'Upload it as version 2, then move “champion”',
        'Overwrite model.joblib in the old folder',
        'Delete version 1 so nobody uses it by mistake',
      ],
      answer: 1,
      explain: 'A new version of the same model keeps the history. Moving the alias promotes it, and moving it back is your rollback. Overwriting or deleting destroys the evidence.',
      notes: 'Hands up for each option before the reveal. Option C gets votes because it is what people do on their laptops — ask what happens to yesterday’s predictions when nobody can reload the model that made them. One more exam habit: “same model, new version” beats “new model” whenever the question mentions comparing or rolling back. Two minutes.',
    },
    {
      type: 'lab',
      id: 'ML 4.1',
      title: 'Register your model: two versions and a champion',
      minutes: 35,
      level: 'Core',
      build: [
        { emoji: '📓', label: 'Day 3 model' },
        { icon: 'storage', label: 'model.joblib' },
        { icon: 'agentplatform', label: 'Registry' },
        { emoji: '🏷️', label: 'Aliases' },
      ],
      steps: [
        'Save your Day 3 scikit-learn pipeline as model.joblib',
        'Copy it to upes-de-$ME-clean/models/eta/v1/',
        'Upload it to Model Registry as $ME-eta-sklearn',
        'Train v2 with one new feature; upload as version 2',
        'Tag v1 champion and v2 challenger; compare MAE',
        'Move champion to the winner, and say why',
      ],
      done: 'Model Registry shows $ME-eta-sklearn with two versions, and you can say which is champion and why.',
      guide: 'labs/ml/day4/lab-4.1-register-your-model',
      notes: 'The first ten minutes decide the lab: the scikit-learn version pinned in the notebook must match the container (1.6), and the file name must be model.joblib. Anyone whose Day 3 notebook is missing takes the model from the solution folder — do not let them rebuild Day 3. Boss level for team captains only: the same training as a custom job on a small CPU machine, per our cost rule. Call time at 30 minutes. 35 minutes.',
    },

    // ---------------------------------------------------------------- SESSION 2
    {
      type: 'section',
      num: '02',
      title: 'Put it live',
      subtitle: 'A model nobody can call is a hobby. One URL, many callers, and a safe way to swap versions.',
      time: '10:45 – 12:15',
      emoji: '🚀',
      icons: ['cloudrun', 'docker', 'agentplatform'],
      notes: 'Session 2 opener. Promise: by lunch, your model answers from a URL that only you can call, and it costs close to nothing while nobody is calling it. This is Kabir’s message from the morning chat. Thirty seconds.',
    },
    {
      type: 'meme',
      variant: 'drake',
      no: 'Running the notebook every morning and emailing Kabir a CSV of predictions',
      yes: 'A URL the app calls, one order in, one ETA out, even while you sleep',
      notes: 'Quick laugh, then the serious point: the left panel is how many real teams start, and it breaks the first day the intern is sick. Ask: what does the app actually need from us? A URL, a request format and an answer format — that is all serving is. One minute.',
    },
    {
      type: 'compare',
      kicker: 'Session 2 · Concept',
      title: 'Batch or online? Ask who is waiting.',
      reveal: true,
      cols: [
        {
          emoji: '📦', title: 'Batch inference', sub: 'many rows, on a schedule', color: 'blue', mark: '•',
          points: [
            'Scores a whole table at once: tonight’s orders',
            'Nobody waits for a single row; minutes are fine',
            'Results land in BigQuery or Cloud Storage',
            'Machines exist only while the job runs',
            'Tanya’s ask, and Session 3 after lunch',
          ],
        },
        {
          emoji: '⚡', title: 'Online inference', sub: 'one request, right now', color: 'red', mark: '•',
          points: [
            'One order in, one ETA out, while a customer waits',
            'Latency matters: milliseconds, not minutes',
            'Something must always be ready to answer',
            'An endpoint or Cloud Run, behind an HTTPS URL',
            'Kabir’s ask, and this session',
          ],
        },
      ],
      verdict: '🏆 One question decides it: is a person waiting for this answer? Yes → online. No → batch.',
      notes: 'Reveal batch first and ask for three BhookLagi examples of each before showing the right column. Good ones: nightly ETA table, weekly restaurant risk scores (batch); checkout ETA, fraud check on a payment (online). Exam §4.1 starts with exactly this choice, and a surprising number of questions are solved by noticing that nobody is waiting, so batch is cheaper and simpler. Three minutes.',
    },
    {
      type: 'compare',
      kicker: 'Session 2 · Where it lives',
      title: 'Three homes for an online model',
      reveal: true,
      cols: [
        {
          emoji: '🎯', title: 'Agent Platform endpoint', sub: 'managed online inference', color: 'blue', mark: '•',
          points: [
            'Deploy a Model Registry version to an endpoint',
            'Traffic split between versions is built in',
            'Autoscaling nodes, and GPUs if you need them',
            'Public, or private inside your VPC network',
            'Nodes run while deployed: undeploy after demos',
          ],
        },
        {
          emoji: '🏃', title: 'Cloud Run', sub: 'your container, serverless', color: 'red', mark: '•',
          points: [
            'Any container that answers HTTP: FastAPI + model',
            'Scales to zero when nobody is calling',
            'Revisions and tags make canaries easy',
            'A good fit for small models like our ETA trees',
            'What you deploy in Lab 4.2',
          ],
        },
        {
          emoji: '☸️', title: 'GKE', sub: 'Kubernetes, full control', color: 'ink', mark: '•',
          points: [
            'Your own cluster, your own serving stack',
            'For teams already running Kubernetes',
            'Most control, and the most work',
            'Where Kubeflow was born',
            'Slides only this week',
          ],
        },
      ],
      verdict: '🏆 Small model, spiky traffic → Cloud Run. Built-in MLOps → endpoint. Already on Kubernetes → GKE.',
      notes: 'These three are named in exam §4.1 and §4.2, so give each a one-line identity. Our cost rule decides the lab: an endpoint keeps its nodes running while a model is deployed, so there are no per-student endpoints — the trainer deploys ONE shared endpoint for the canary bonus and undeploys it straight after. Cloud Run scales to zero, so 65 students can each have a service. Mention that private endpoints are the exam answer whenever a question says traffic must not leave the company network. Four minutes.',
    },
    {
      type: 'flow',
      kicker: 'Session 2 · Picture',
      title: 'One order’s journey through your Cloud Run service',
      reveal: true,
      nodes: [
        { emoji: '📱', label: 'BhookLagi app', sub: 'order as JSON' },
        { icon: 'cloudrun', label: 'eta-api-$ME', sub: 'HTTPS URL + IAM', hot: true },
        { icon: 'fastapi', label: 'FastAPI', sub: 'checks the input' },
        { icon: 'sklearn', label: 'model.joblib', sub: 'loaded once at start' },
        { emoji: '⏱️', label: 'ETA reply', sub: 'eta_min + revision' },
      ],
      edges: [{ label: 'POST' }, { label: 'routes' }, { label: 'predict', hot: true }, { label: 'JSON' }],
      caption: '🎯 No requests? Zero containers running. The first request after a quiet spell waits for a cold start.',
      notes: 'Build it node by node. Cloud Run only cares that your container answers HTTP on a port — it does not know or care that there is a model inside, which is exactly why it is so flexible. FastAPI is the small Python web framework we use; it validates the request for free. Pause on scale to zero: brilliant for our budget, and the reason the first call after lunch is slow. Three minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 2 · Hands on',
      title: 'The whole API is about 20 lines of Python',
      lang: 'python',
      file: 'Cloud Shell · eta-api/main.py',
      code: `import os
import joblib
import pandas as pd
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()
model = joblib.load("model.joblib")    # once, when the container starts

class Order(BaseModel):                # the contract: Day 3's columns
    area: str
    item_count: int
    amount: float
    avg_prep_min: float
    order_hour: int                    # IST hour, 0 to 23

@app.post("/predict")
def predict(order: Order):
    X = pd.DataFrame([order.model_dump()])
    minutes = float(model.predict(X)[0])
    return {"eta_min": round(minutes, 1),
            "revision": os.getenv("K_REVISION")}`,
      callouts: [
        'Load the model once at start-up, never inside predict(), or every request pays to load it again.',
        'The Pydantic class is the contract. A missing or wrong-typed field gets a clear 422 error, not a wrong ETA.',
        'Same five columns and names as training. The saved scikit-learn pipeline does its own encoding.',
        'Cloud Run sets K_REVISION. Returning it tells you which version answered — you need that for canaries.',
      ],
      notes: 'Read it top to bottom; the lab has the file ready. Ask what would happen if joblib.load sat inside predict — every order would reload the model, and latency goes through the roof. The order_hour comment is a callback to Day 3: the hour must be the IST hour, exactly as in training. Four minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 2 · Hands on',
      title: 'Container it, deploy it, call it',
      lang: 'bash',
      file: 'Cloud Shell · eta-api/',
      code: `# Dockerfile: the recipe Cloud Build turns into an image
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY main.py model.joblib ./
CMD exec uvicorn main:app --host 0.0.0.0 --port $PORT

# build -> Artifact Registry -> Cloud Run, in one command
gcloud run deploy eta-api-$ME --source . \\
  --region asia-south1 --no-allow-unauthenticated

# call it as yourself
URL=$(gcloud run services describe eta-api-$ME \\
  --region asia-south1 --format 'value(status.url)')
curl -s -X POST "$URL/predict" \\
  -H "Authorization: Bearer $(gcloud auth print-identity-token)" \\
  -H "Content-Type: application/json" \\
  -d '{"area":"Bidholi","item_count":3,"amount":450,
       "avg_prep_min":14,"order_hour":20}'`,
      callouts: [
        'requirements.txt pins scikit-learn to the version you trained with. Same trap as this morning.',
        'Cloud Run tells your container which port in $PORT. Listen on it at 0.0.0.0 or the deploy fails.',
        '--source hands the folder to Cloud Build, which builds the image and stores it in Artifact Registry.',
        '--no-allow-unauthenticated means only people with permission can call it. Never leave a model URL open.',
      ],
      notes: 'Nobody needs Docker installed: --source sends the folder to Cloud Build, which builds the image and pushes it to Artifact Registry, and Cloud Run runs it. The two errors you will see in the lab are “container failed to start and listen on the port” (callout 2) and a model that will not unpickle (callout 1). The identity token proves who you are; without it you get a 403, which is the correct behaviour. The request values are just an example order. Four minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 2 · A/B and canary',
      title: 'Canary: 10% tries version 2 first, 90% stays safe',
      nodes: [
        { id: 'app', x: 1.9, y: 3.7, w: 2.3, h: 1.35, emoji: '📱', label: 'BhookLagi app', sub: 'every order' },
        { id: 'run', x: 5.9, y: 3.7, w: 2.6, h: 1.45, icon: 'cloudrun', label: 'eta-api-$ME', sub: 'one URL, split traffic', hot: true },
        { id: 'v1', x: 10.7, y: 2.75, w: 2.8, h: 1.25, emoji: '1️⃣', label: 'Revision v1', sub: 'champion · 90%' },
        { id: 'v2', x: 10.7, y: 4.75, w: 2.8, h: 1.25, emoji: '2️⃣', label: 'Revision v2', sub: 'canary · 10%', hot: true, badge: 'tag: v2' },
      ],
      edges: [
        { from: 'app', to: 'run', label: 'orders' },
        { from: 'run', to: 'v1', label: '90%' },
        { from: 'run', to: 'v2', label: '10%', hot: true },
      ],
      notes2: [
        { x: 0.75, y: 5.2, w: 6.6, h: 1.1, text: 'Canary: a small slice goes to the new version to catch breakage, then you ramp up. A/B test: hold a fixed split long enough to compare a business metric.', fontSize: 12.5 },
      ],
      stickers: [{ x: 8.4, y: 5.95, w: 4.1, text: 'Errors going up? One command sends 100% back to v1.', fontSize: 12, rotate: -2 }],
      source: 'docs.cloud.google.com/run/docs/rollouts-rollbacks-traffic-migration',
      notes: 'Canary comes from coal mines: a small bird went in first. Here 10% of orders meet version 2 first; if its errors or latency go up, you move the traffic back and 90% of customers never noticed. An A/B test is different in purpose: a fixed split held for days to compare something like late deliveries, not just “does it crash”. On Cloud Run you deploy v2 with --no-traffic and a tag, then update-traffic; on an Agent Platform endpoint the traffic split lives on the endpoint. Exam §4.1 names both. Four minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 2 · Real company',
      title: 'How Uber served models: batch, online and side by side',
      cards: [
        { emoji: '🧾', color: 'blue', title: 'The problem', text: 'Some Uber models score big tables on a schedule, others answer app requests instantly, and new versions keep arriving.' },
        { emoji: '⚙️', color: 'red', title: 'What they did', text: 'Michelangelo deploys a model offline, as a batch Spark job, or online, behind a load balancer. Several models can share one serving container.' },
        { icon: 'agentplatform', color: 'green', title: 'The idea you learned', text: 'Batch or online is a deployment choice, not a new model. Old and new side by side means safe switch-overs and A/B tests.' },
      ],
      bottomNote: '🧠 Their post says it plainly: more than one model at once allows safe transitions and side-by-side A/B testing.',
      source: 'Uber Engineering blog, “Meet Michelangelo”, 5 Sep 2017 — uber.com/blog/michelangelo-machine-learning-platform',
      notes: 'Same Uber post as this morning, now the serving half — re-read on 18 Sep 2026. It describes offline deployment (a Spark job that makes batch predictions on demand or on a schedule) and online deployment (a prediction cluster, generally hundreds of machines behind a load balancer). The bottom line is almost a direct quote. Ask: which of today’s labs is their offline mode? Lab 4.3. Which is online? The one you are about to do. Three minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 2 · How it breaks',
      title: 'Four ways a live model embarrasses you 💥',
      reveal: true,
      items: [
        { emoji: '🥶', bold: 'Cold start.', text: 'After a quiet spell, the first request waits for a container to start and the model to load. Keep the image and model small.' },
        { emoji: '🔓', bold: 'An open URL.', text: 'With public access, anyone can call your model and run up the bill. Require IAM and an identity token.' },
        { emoji: '🧩', bold: 'Contract drift.', text: 'The app forgets amount or sends item_count as text. Validate the input and return a clear error, not a wrong ETA.' },
        { emoji: '🐍', bold: 'Version mismatch.', text: 'Trained on one scikit-learn version, served on another: the model will not load. Pin it in requirements.txt.' },
      ],
      side: { dark: true, emoji: '🔎', title: 'Test it like a user', text: 'Call the URL with one good order and one broken order before you tell Kabir it is live.' },
      notes: 'Exam §4.2 is about scaling serving; the first bullet is the trade-off in one line — scale to zero saves money and costs a cold start, and setting minimum instances removes the cold start but bills while idle, which is why we do not do it this week. Ask the room which of the four they would catch before launch and which only in production. Three minutes.',
    },
    {
      type: 'picker',
      kicker: 'Session 2 · Your turn',
      title: 'Batch, online or canary? You decide 🤔',
      rows: [
        { emoji: '🛒', scenario: 'Show an ETA on the checkout screen while the customer is about to tap Pay', answer: 'Online · Cloud Run', icon: 'cloudrun', why: 'Someone is waiting' },
        { emoji: '📋', scenario: 'Tanya wants an ETA for every order placed tonight, in a table by 7 PM', answer: 'Batch prediction', icon: 'bigquery', why: 'Nobody waits per row' },
        { emoji: '🚦', scenario: 'Try a new model on a few real customers before everyone gets it', answer: 'Canary: a 10% split', icon: '🐤', why: 'Small blast radius' },
        { emoji: '🔒', scenario: 'Riya says the model may only be called from inside BhookLagi’s own network', answer: 'Private endpoint', icon: 'agentplatform', why: 'Traffic stays private' },
        { emoji: '📊', scenario: 'Kabir asks whether the new model really cuts late deliveries over two weeks', answer: 'A/B test', icon: '⚖️', why: 'Compare a metric' },
      ],
      notes: 'Read the scenario, let them shout, then reveal. The pair to slow down on is canary versus A/B: canary answers “is it safe?”, A/B answers “is it better?”. Row four is the exam’s public versus private endpoints. Four minutes, then straight into the lab.',
    },
    {
      type: 'lab',
      id: 'ML 4.2',
      title: 'Put your model live on Cloud Run',
      minutes: 45,
      level: 'Core',
      cost: 'Scales to zero',
      build: [
        { icon: 'fastapi', label: 'FastAPI' },
        { icon: 'docker', label: 'Dockerfile' },
        { icon: 'build', label: 'Cloud Build' },
        { icon: 'cloudrun', label: 'Cloud Run' },
        { emoji: '📱', label: 'curl test' },
      ],
      steps: [
        'Copy your champion model.joblib from Lab 4.1',
        'Write main.py, requirements.txt and the Dockerfile',
        'Test locally in Cloud Shell with uvicorn and curl',
        'Deploy eta-api-$ME with gcloud run deploy --source',
        'Call it with a token: one good order, one broken order',
        'Read the logs and revision; keep it for the bonus',
      ],
      done: 'Your own URL returns an ETA for a good order, and a broken order gets a clear error, not a number.',
      guide: 'labs/ml/day4/lab-4.2-put-your-model-live-on-cloud-run',
      notes: 'Step 3 saves the most time: if it does not work with uvicorn in Cloud Shell, it will not work on Cloud Run, and the local error is far easier to read. The first deploy takes a few minutes because Cloud Build is building the image — tell them that is normal. The service stays for the bonus canary lab; the cleanup at 5 PM deletes the service and the images in the cloud-run-source-deploy repository. Boss level: a /health route and a second test request with a missing field. 45 minutes.',
    },

    // ---------------------------------------------------------------- SESSION 3
    {
      type: 'section',
      num: '03',
      title: 'Predict in bulk',
      subtitle: 'Tanya does not need one ETA in milliseconds. She needs thousands of them, in a table, all at once.',
      time: '1:15 – 2:45',
      emoji: '📦',
      icons: ['bigquery', 'agentplatform', 'sklearn'],
      notes: 'Session 3 opener, straight after lunch, so keep the energy up. Promise: by the chai break you have a BigQuery table with an ETA next to every order from the DPL final, and you know exactly how wrong the model was that night. Thirty seconds.',
    },
    {
      type: 'statement',
      kicker: 'Session 3 · Hook',
      text: 'DPL final night had 5,200 orders. Tanya wants an ETA next to every single one.',
      highlight: '5,200 orders',
      sub: 'Nobody is waiting on any one row. That is a batch job, not an API call.',
      emoji: '🏏',
      notes: 'Read it, then ask: would you call the Cloud Run URL 5,200 times? Some will say yes — it works, but it is slow, noisy and pays for web requests nobody needs. Batch means read the whole table once, score it once, write it once. Tanya wants to put the ETA next to the real delivery time to see where the city broke. One minute.',
    },
    {
      type: 'flow',
      kicker: 'Session 3 · Picture',
      title: 'Batch prediction: a table goes in, a table comes out',
      reveal: true,
      nodes: [
        { icon: 'bigquery', label: 'orders', sub: 'final-night rows' },
        { emoji: '🧹', label: 'Pre-process', sub: 'IST hour, prep time' },
        { icon: 'agentplatform', label: 'Champion model', sub: 'by alias, from registry', hot: true },
        { emoji: '🧾', label: 'Post-process', sub: 'round, flag late risk' },
        { icon: 'bigquery', label: 'eta_final_night', sub: 'one row per order' },
      ],
      edges: [{ label: 'SELECT' }, { label: 'features' }, { label: 'predict', hot: true }, { label: 'write' }],
      caption: '🎯 Pre-processing builds the exact columns the model trained on. Post-processing turns a number into a decision.',
      notes: 'Exam §4.1 names “inference preprocessing and postprocessing” — here they are as boxes. Pre-processing is everything between a raw row and the model’s input; post-processing is everything between the model’s number and something a human uses, like rounding and a late-risk flag. The hot box asks for “champion”, so Tanya’s table always uses the promoted version. Three minutes.',
    },
    {
      type: 'compare',
      kicker: 'Session 3 · Two ways',
      title: 'Two ways to score a whole table',
      reveal: true,
      cols: [
        {
          emoji: '🏭', title: 'Batch prediction job', sub: 'managed, on Agent Platform', color: 'blue', mark: '•',
          points: [
            'Point it at a BigQuery table and a registered model',
            'It writes predictions to a new BigQuery table',
            'No endpoint needed; machines only while it runs',
            'Runs the model’s own serving container',
            'Trainer demo today: one job for the class',
          ],
        },
        {
          emoji: '📓', title: 'Scoring in Colab', sub: 'what you do in Lab 4.3', color: 'red', mark: '•',
          points: [
            'Load model.joblib, read rows, predict, write back',
            'Free Colab: no machines billed to the project',
            'Fine for thousands of rows, not billions',
            'You own the chunking and the retries',
            'Same model file, same answers',
          ],
        },
      ],
      verdict: '🏆 Same model, same rows, same answers. Choose by data size, schedule and who has to maintain it.',
      notes: 'The trainer runs one managed batch prediction job from BigQuery on the shared project while students score in Colab — per our cost rule, not 65 jobs. Point out a third way they already know from Day 2: a BigQuery ML model scores with ML.PREDICT inside BigQuery and never leaves the warehouse. Exam habit: “millions of rows every night, no latency need” points to a batch prediction job, never an online endpoint. Three minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 3 · Hands on',
      title: 'Score final night in one go',
      lang: 'python',
      file: 'Colab · batch_eta.ipynb',
      code: `from google.cloud import aiplatform, bigquery
import joblib

aiplatform.init(project=PROJECT_ID, location="asia-south1")
champ = aiplatform.Model(MODEL_ID, version="champion")  # by alias
!gsutil cp {champ.uri}/model.joblib .
model = joblib.load("model.joblib")

bq = bigquery.Client(project=PROJECT_ID)
df = bq.query(f"""
  SELECT o.order_id, o.area, o.item_count, o.amount, r.avg_prep_min,
         EXTRACT(HOUR FROM o.order_ts AT TIME ZONE 'Asia/Kolkata')
           AS order_hour,
         o.promised_min, o.delivered_min
  FROM \`bhooklagi_{ME}.orders\` AS o
  JOIN \`shared.restaurants\` AS r USING (restaurant_id)
  WHERE DATE(o.order_ts, 'Asia/Kolkata') = '2026-05-31'
""").to_dataframe()
df["eta_min"] = model.predict(df[FEATURES]).round(1)   # the batch
df["late_risk"] = df["eta_min"] > df["promised_min"]   # post-process
bq.load_table_from_dataframe(
    df, f"bhooklagi_{ME}.eta_final_night").result()`,
      callouts: [
        'Ask for the alias, not a version number. Promote a new champion and this notebook picks it up unchanged.',
        'The IST hour, exactly as in training. Leave out the time zone and every order moves 5½ hours.',
        'One predict call scores every row at once. That is all “batch” means.',
        'Post-processing turns a number into a decision Tanya can use: will this order miss its promise?',
      ],
      notes: 'MODEL_ID, ME and FEATURES are set in the first cell of the lab notebook; FEATURES is the same five-column list as Day 3. The SQL is copied from Day 3 on purpose — reusing the exact feature query is the whole lesson of this session. The last line writes back to BigQuery, where Tanya can read it without Python. Four minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 3 · Consistency',
      title: 'Train like you serve: one feature recipe, used twice',
      nodes: [
        { id: 'tr', x: 2.1, y: 2.9, w: 2.7, h: 1.25, icon: 'bigquery', label: 'Training rows', sub: '1–24 May' },
        { id: 'sv', x: 2.1, y: 5.3, w: 2.7, h: 1.25, emoji: '🛒', label: 'Serving rows', sub: 'API call or batch' },
        { id: 'fe', x: 6.65, y: 4.1, w: 3.0, h: 1.6, emoji: '🧪', label: 'One feature recipe', sub: 'IST hour · prep-time join · area', hot: true },
        { id: 'fit', x: 11.0, y: 2.9, w: 2.5, h: 1.25, icon: 'sklearn', label: 'fit()', sub: 'learns the pattern' },
        { id: 'pr', x: 11.0, y: 5.3, w: 2.5, h: 1.25, icon: 'sklearn', label: 'predict()', sub: 'same columns' },
      ],
      edges: [
        { from: 'tr', to: 'fe', label: 'same SQL' },
        { from: 'sv', to: 'fe', label: 'same SQL' },
        { from: 'fe', to: 'fit', label: 'train' },
        { from: 'fe', to: 'pr', label: 'serve', hot: true },
      ],
      stickers: [{ x: 4.6, y: 2.0, w: 4.2, text: 'Two copies of the recipe drift apart. That is training-serving skew.', fontSize: 12, rotate: -2 }],
      notes2: [
        { x: 4.9, y: 5.75, w: 3.6, h: 0.8, text: 'At scale, Agent Platform Feature Store serves the same feature values to both sides.', fontSize: 11, italic: true },
      ],
      notes: 'This is exam §5.1 “consistent data preprocessing between training and serving” and it is the most important idea after lunch. Our two tools for it: the scikit-learn Pipeline saved inside model.joblib (encoding travels with the model) and one shared SQL feature query. On Day 2 they met the BigQuery ML version, TRANSFORM. Feature Store, exam §4.2, is the big-company version: features are computed once and read by training and by online serving from the same place, and on Agent Platform it sits on BigQuery. Four minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 3 · Real company',
      title: 'Google’s own rules for training like you serve',
      cards: [
        { emoji: '🧾', color: 'blue', title: 'The problem', text: 'Google’s guide names it training-serving skew: a model does worse live than in training because the data is handled differently in the two places.' },
        { emoji: '📼', color: 'red', title: 'What they did', text: 'Rule 29: log the features used at serving time and train on those. YouTube Home did this and saw significant quality gains and simpler code.' },
        { icon: 'agentplatform', color: 'green', title: 'The idea you learned', text: 'Rule 32: re-use code between the training and serving pipelines. Our saved Pipeline and one shared SQL recipe do exactly that.' },
      ],
      bottomNote: '🧠 Rule 33 is Day 3’s date split: train on data up to one day, test on the days after it.',
      source: 'Google for Developers, “Rules of Machine Learning” #29–#37 — developers.google.com/machine-learning/guides/rules-of-ml',
      notes: 'This is Google’s published guide to ML engineering, re-read on 18 Sep 2026. Rule 29 says the best way to train like you serve is to save the features used at serving time and pipe them to a log for training; the guide says YouTube Home switched to this with “significant quality improvements and a reduction in code complexity”. Rule 31 warns that a table you join can change between training and serving, and Rule 37 says to measure the skew. Ask: which of these do we already do? 32 and 33. Three minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 3 · How it breaks',
      title: 'Four ways a batch table quietly lies to Tanya 💥',
      reveal: true,
      items: [
        { emoji: '🕐', bold: 'The time-zone trap.', text: 'Training used the IST hour, the batch SQL used UTC. The 7 PM rush arrives looking like a quiet 1 PM order.' },
        { emoji: '🔮', bold: 'Leaking the future.', text: 'delivered_min or is_late slips into the features. Perfect in training, impossible live: nobody knows them yet.' },
        { emoji: '🗺️', bold: 'An area never seen.', text: 'handle_unknown="ignore" keeps it running, but the ETA for that row is a guess. Flag those rows.' },
        { emoji: '🔁', bold: 'A table that moved.', text: 'Joining restaurants today gives today’s prep times, not the ones the model learned from.' },
      ],
      side: { dark: true, emoji: '✅', title: 'Check against the truth', text: 'Final night already happened. Put eta_min next to delivered_min and compute the MAE.' },
      notes: 'Every bullet is a form of training-serving skew, which is why the exam cares so much. The leak is the one that fools strong students: a model with an impossibly good MAE almost always has a leak. The last bullet is Rule 31 from the previous slide. Three minutes.',
    },
    {
      type: 'quiz',
      kicker: '⚡ Quick quiz · Session 3',
      question: 'MAE looked fine in the notebook, but in the batch table every final-night ETA looks like a quiet afternoon order. Most likely cause?',
      options: [
        'The model is overfitted to afternoon orders',
        'The batch SQL takes the hour in UTC, not IST',
        'Batch prediction is less accurate than online',
        'BigQuery rounds timestamps inside batch jobs',
      ],
      answer: 1,
      explain: 'BigQuery timestamps are UTC unless you ask for Asia/Kolkata. Training and serving computed order_hour differently: skew in one line of SQL.',
      notes: 'Vote first. Option C is the misconception to kill: batch and online use the same model, so the answers are identical when the inputs are. This is exactly the bug from Day 3’s callout, now in production clothes. Two minutes, then the lab.',
    },
    {
      type: 'lab',
      id: 'ML 4.3',
      title: 'Predict tonight’s orders in batch',
      minutes: 35,
      level: 'Core',
      cost: 'Free Colab',
      build: [
        { icon: 'bigquery', label: 'orders' },
        { icon: 'agentplatform', label: 'Champion' },
        { icon: 'sklearn', label: 'predict' },
        { emoji: '🧾', label: 'Late risk' },
        { icon: 'bigquery', label: 'Result table' },
      ],
      steps: [
        'Load the champion by alias from Model Registry',
        'Query final-night orders with the IST hour',
        'Score every row in one predict call',
        'Add late_risk: eta_min above promised_min',
        'Write eta_final_night into bhooklagi_$ME',
        'Compare with delivered_min: MAE and missed late orders',
      ],
      done: 'eta_final_night holds one ETA per final-night order, and you know its MAE against the real delivery times.',
      guide: 'labs/ml/day4/lab-4.3-predict-tonights-orders-in-batch',
      notes: 'Expect around 5,200 rows — that is final night in our data. Final night is harder than a normal day: 29.2% of its orders were late against 19.2% across May, so an MAE worse than their Day 3 test number is expected, and it is tomorrow’s drift story; do not let anyone “fix” it by training on final night. While they work, run the one managed batch prediction job as a demo and show its output table. Cleanup: delete model.joblib from the runtime and keep eta_final_night for Day 5. Boss level: a per-area MAE, sorted worst first. 35 minutes.',
    },

    // ---------------------------------------------------------------- SESSION 4
    {
      type: 'section',
      num: '04',
      title: 'Make it retrain itself',
      subtitle: 'Data changes every week. A pipeline retrains, tests and registers the model, and ships it only if it wins.',
      time: '3:00 – 4:30',
      emoji: '🔁',
      icons: ['kubeflow', 'build', 'agentplatform'],
      notes: 'Session 4 opener, and Riya’s worry from the morning chat. Promise: by 4:30 you have a pipeline that does in one click what you did by hand all day, and a gate that refuses to ship a worse model. Thirty seconds.',
    },
    {
      type: 'meme',
      variant: 'expectation',
      expectation: 'Train once, deploy, done forever',
      reality: 'New restaurants, a new area, monsoon rain, DPL season two. The model quietly gets worse.',
      e1: '😎',
      e2: '🫠',
      notes: 'Let them laugh, then ask what changed between the left and right panels. Not the model — the world. That is why ML systems need retraining when normal software does not, and it is the setup for Day 5’s drift session. One minute.',
    },
    {
      type: 'cards',
      kicker: 'Session 4 · Concept',
      title: 'What Agent Platform Pipelines gives you',
      reveal: true,
      cards: [
        { emoji: '🧩', color: 'blue', title: 'Components', text: 'Each step is a small Python function or container with typed inputs and outputs: prepare, train, evaluate.' },
        { icon: 'kubeflow', color: 'red', title: 'A graph', text: 'You write the pipeline in Python with the Kubeflow Pipelines SDK and compile it to YAML. Steps run in order, or in parallel.' },
        { emoji: '🧾', color: 'green', title: 'Lineage', text: 'Every run records its parameters, artefacts and metrics, so you can tell which data made which model.' },
        { emoji: '⏰', color: 'yellow', title: 'Runs and schedules', text: 'Start a run by hand, on a schedule or from Cloud Build. Serverless: there is no cluster for you to manage.' },
      ],
      bottomNote: '🧠 Agent Platform Pipelines (formerly Vertex AI Pipelines) runs Kubeflow Pipelines code, the same kfp you would use on GKE.',
      notes: 'Reveal one card at a time. The sentence to land: a pipeline is today’s morning, written down so a machine can repeat it. Lineage is exam §2 as well as §5 — when Riya asks which data trained the live model, the pipeline run answers. Mention the exam also names Managed Service for Apache Airflow (Cloud Composer) and Ray for orchestration; we compare them on the picker slide. Four minutes.',
    },
    {
      type: 'flow',
      kicker: 'Session 4 · Picture',
      title: 'Our three-step pipeline, with a gate at the end',
      reveal: true,
      nodes: [
        { icon: 'bigquery', label: 'prepare', sub: 'training days, SQL' },
        { icon: 'sklearn', label: 'train', sub: 'fit, save model.joblib' },
        { emoji: '🚦', label: 'evaluate + gate', sub: 'beat the champion?', hot: true },
        { icon: 'agentplatform', label: 'Model Registry', sub: 'new challenger' },
        { emoji: '🙋', label: 'You promote', sub: 'move “champion”' },
      ],
      edges: [{ label: 'dataset' }, { label: 'model' }, { label: 'if it wins', hot: true }, { label: 'review' }],
      caption: '🎯 A pipeline that retrains is easy. A pipeline that refuses to ship a worse model is the actual job.',
      notes: 'This is Lab 4.4, and it is Session 1 plus Session 3 in a loop. The gate compares the new model with the current champion on the same held-out days — exam §5.1 calls this validating models. We keep a human on the last step on purpose: the pipeline registers a challenger, a person moves the alias. Fully automatic promotion is fine later, once you trust the gate. Three minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 4 · Hands on',
      title: 'Three components and a pipeline, in plain Python',
      lang: 'python',
      file: 'Colab · eta_pipeline.ipynb',
      code: `from kfp import dsl, compiler

PKGS = ["pandas", "scikit-learn==1.6.*", "google-cloud-bigquery",
        "google-cloud-aiplatform", "db-dtypes"]

@dsl.component(packages_to_install=PKGS)
def prepare(me: str, rows: dsl.Output[dsl.Dataset]):
    ...  # Day 3 feature SQL for 1–24 May, saved to rows.path

@dsl.component(packages_to_install=PKGS)
def train(rows: dsl.Input[dsl.Dataset], model: dsl.Output[dsl.Model]):
    ...  # fit the Pipeline, save model.joblib in model.path

@dsl.component(packages_to_install=PKGS)
def evaluate_and_gate(me: str, model: dsl.Input[dsl.Model]) -> bool:
    ...  # MAE on 25–31 May vs champion; upload only if better

@dsl.pipeline(name="eta-retrain")
def eta_retrain(me: str):
    rows = prepare(me=me)
    trained = train(rows=rows.outputs["rows"])
    evaluate_and_gate(me=me, model=trained.outputs["model"])

compiler.Compiler().compile(eta_retrain, "eta_retrain.yaml")`,
      callouts: [
        'Each @dsl.component becomes its own container step. PKGS pins the libraries, like requirements.txt.',
        'Artefacts pass between steps as typed inputs and outputs, so every run records which data made which model.',
        'The gate scores both models on the same test days and registers a challenger only if the new one wins.',
        'Compile once to YAML. Submit it with aiplatform.PipelineJob, run it on a schedule, or from Cloud Build.',
      ],
      notes: 'The bodies are elided here; the lab has them, and each is code they already wrote today — the Day 3 SQL, the Pipeline fit, the Lab 4.1 upload. Stress callout 2: nobody passes file paths around by hand; kfp does it and records it. Cost rule: everyone runs the pipeline locally in Colab with the kfp local runner, and each team captain submits ONE run to Agent Platform Pipelines on the default small machines (VERIFY-ON-GCP: local runner version in the lab notebook). Five minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 4 · Retraining policy',
      title: 'When should the model retrain? Write it down.',
      reveal: true,
      cards: [
        { emoji: '📅', color: 'blue', title: 'On a schedule', text: 'Every Monday morning, on last week’s delivered orders. Simple and predictable, but it may retrain when nothing changed.' },
        { emoji: '📉', color: 'red', title: 'On a metric drop', text: 'When MAE on recent delivered orders crosses a line you agreed in advance. Needs the true delivery times to arrive.' },
        { emoji: '🌊', color: 'green', title: 'On data drift', text: 'When today’s inputs stop looking like the training data: a new area, many new restaurants. Day 5 goes deep.' },
        { emoji: '🏏', color: 'yellow', title: 'Before a known event', text: 'DPL season two is on the calendar. Retrain with last season’s match nights in the data before it starts.' },
      ],
      bottomNote: '🚦 Whatever the trigger, the new model still has to beat the champion at the gate.',
      notes: 'Exam §5.2 says “determining an appropriate retraining policy”, and exam questions usually hide the answer in the scenario: labels arrive late → schedule or drift trigger; labels arrive fast → metric trigger. Ask the room which policy fits BhookLagi. A good answer combines two: a weekly schedule plus an extra run before DPL season. There is no single right answer; there is a written one. Three minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 4 · CI/CD/CT',
      title: 'Code changes and data changes both ship through a gate',
      nodes: [
        { id: 'git', x: 1.65, y: 2.95, w: 2.1, h: 1.3, icon: 'github', label: 'git push', sub: 'code + pipeline' },
        { id: 'cb', x: 4.75, y: 2.95, w: 2.3, h: 1.3, icon: 'build', label: 'Cloud Build', sub: 'test, build, compile', hot: true },
        { id: 'ar', x: 7.95, y: 2.95, w: 2.4, h: 1.3, icon: 'artifacts', label: 'Artifact Registry', sub: 'image + pipeline YAML' },
        { id: 'run', x: 11.25, y: 2.95, w: 2.3, h: 1.3, icon: 'cloudrun', label: 'eta-api-$ME', sub: 'new revision' },
        { id: 'sch', x: 4.75, y: 5.45, w: 2.3, h: 1.3, emoji: '⏰', label: 'Schedule', sub: 'or a drift trigger' },
        { id: 'pl', x: 7.95, y: 5.45, w: 2.4, h: 1.3, icon: 'kubeflow', label: 'Pipeline run', sub: 'retrain + gate', hot: true },
        { id: 'reg', x: 11.25, y: 5.45, w: 2.3, h: 1.3, icon: 'agentplatform', label: 'Model Registry', sub: 'challenger' },
      ],
      edges: [
        { from: 'git', to: 'cb', label: 'CI' },
        { from: 'cb', to: 'ar', label: 'push' },
        { from: 'ar', to: 'run', label: 'CD', hot: true },
        { from: 'sch', to: 'pl', label: 'CT', hot: true },
        { from: 'pl', to: 'reg', label: 'if it wins' },
        { from: 'ar', to: 'pl', label: 'template', dash: true },
      ],
      notes2: [
        { x: 0.7, y: 4.75, w: 2.85, h: 1.6, text: 'CI: test every code change. CD: deliver it automatically. CT: retrain on new data.', fontSize: 12 },
      ],
      notes: 'Top row is ordinary software engineering: a push triggers Cloud Build, which runs tests, builds the image and compiles the pipeline, stores them in Artifact Registry and deploys the new Cloud Run revision. The bottom row is the ML-only loop: continuous training, triggered by a schedule or by drift, reusing the same pipeline template. Exam §5.2 names Cloud Build for exactly this. We do not wire a Cloud Build trigger in the lab — it is a Boss-level task and a slide. Four minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 4 · Real company',
      title: 'How Wayfair cut model shipping from months to weeks',
      cards: [
        { emoji: '🐢', color: 'blue', title: 'The problem', text: 'Every Wayfair data science team built its own way to productionize models on legacy tools, and workflow orchestration slowed them down.' },
        { emoji: '🏗️', color: 'red', title: 'What they did', text: 'They moved to Vertex AI Pipelines. Every push runs tests and deploys: Docker images to Artifact Registry, compiled Kubeflow templates to Cloud Storage.' },
        { icon: 'build', color: 'green', title: 'The idea you learned', text: 'CI/CD for ML pipelines: test, build and version the pipeline on every push. They used Buildkite; Cloud Build does the same job.' },
      ],
      bottomNote: '📉 Their numbers: model productionization effort went from more than three months to about four weeks.',
      source: 'Google Cloud Blog, 5 Aug 2022 · cloud.google.com/blog/…/how-wayfair-is-reaching-mlops-excellence-with-vertex-ai',
      notes: 'From the Google Cloud Blog post by Christian Rehm of Wayfair, 5 August 2022, re-read on 18 Sep 2026 (full link: cloud.google.com/blog/products/ai-machine-learning/how-wayfair-is-reaching-mlops-excellence-with-vertex-ai). The three-months-to-four-weeks figure is theirs, not ours. Two more details if there is time: they schedule pipelines with a Cloud Function that listens to Pub/Sub, and a documented tuning practice took hyperparameter tuning from two weeks to under an hour — Session 1 again. Be precise that their CI tool was Buildkite, not Cloud Build. Three minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 4 · How it breaks',
      title: 'Four ways an automated pipeline ships a worse model 💥',
      reveal: true,
      items: [
        { emoji: '🙈', bold: 'No gate.', text: 'The pipeline registers whatever it trained. One bad week of data and a worse model is live by Monday.' },
        { emoji: '⚖️', bold: 'An unfair gate.', text: 'Champion and challenger are scored on different days. Always compare on the same held-out rows.' },
        { emoji: '🧪', bold: 'Garbage in, retrained.', text: 'Nobody validated the data, so a day of duplicate orders goes straight into training. Check counts and ranges first.' },
        { emoji: '♻️', bold: 'Retraining for fun.', text: 'Every run costs compute and adds versions. Retrain when the policy says so, not every hour.' },
      ],
      side: { dark: true, emoji: '🚦', title: 'Validate twice', text: 'Validate the data before training, and the model before registering. Exam §5.1 lists both.' },
      notes: 'The third bullet connects to the Data Engineering track: DE Day 3 built quality checks, and orders_dirty.csv is exactly the kind of data that should stop a retraining run. Ask which bullet their Lab 4.4 pipeline already handles — the first two, thanks to the gate — and which is a Boss-level task: a data check step before training. Three minutes.',
    },
    {
      type: 'picker',
      kicker: 'Session 4 · Your turn',
      title: 'Which tool runs this job? 🤔',
      rows: [
        { emoji: '🔁', scenario: 'Retrain the ETA model: prepare, train, evaluate, with lineage for every run', answer: 'Agent Platform Pipelines', icon: 'kubeflow', why: 'ML steps + lineage' },
        { emoji: '🌐', scenario: 'Every night: load files, run SQL across systems, then call a model', answer: 'Managed Airflow', icon: 'airflow', why: 'General orchestration' },
        { emoji: '🧪', scenario: 'On every git push: run tests, build the container, deploy to Cloud Run', answer: 'Cloud Build', icon: 'build', why: 'CI/CD' },
        { emoji: '🧮', scenario: 'Refresh a BigQuery ML model once a week with a single SQL statement', answer: 'A scheduled query', icon: 'bigquery', why: 'SQL is enough' },
        { emoji: '⏰', scenario: 'Start the retraining pipeline every Monday at 6 AM', answer: 'A pipeline schedule', icon: '📅', why: 'Built into Pipelines' },
      ],
      notes: 'Exam §5.1 asks you to pick between managed orchestrators. Say the full name for row two once: Managed Service for Apache Airflow, formerly Cloud Composer — the DE track uses it on Day 5. The rule of thumb: ML steps with artefacts and lineage → Pipelines; many systems and non-ML tasks → Airflow; code changes → Cloud Build; one SQL statement → a scheduled query. Four minutes, then the lab.',
    },
    {
      type: 'lab',
      id: 'ML 4.4',
      title: 'A three-step ML pipeline',
      minutes: 50,
      level: 'Core',
      cost: 'Runs in Colab',
      build: [
        { icon: 'kubeflow', label: 'kfp' },
        { icon: 'bigquery', label: 'prepare' },
        { icon: 'sklearn', label: 'train' },
        { emoji: '🚦', label: 'gate' },
        { icon: 'agentplatform', label: 'Pipelines' },
      ],
      steps: [
        'Write the prepare, train and evaluate_and_gate steps',
        'Wire them into eta_retrain and compile it to YAML',
        'Run it locally in Colab and read each step’s output',
        'Make the gate refuse: train on fewer days, run again',
        'Team captain: submit one run to Agent Platform Pipelines',
        'Clean up: delete test versions the gate registered',
      ],
      done: 'Your pipeline runs end to end, and you have seen the gate both pass a model and refuse one.',
      guide: 'labs/ml/day4/lab-4.4-a-three-step-ml-pipeline',
      notes: 'The longest lab of the day, and the one where people copy-paste component code into the wrong function — have them run each component alone first. Step 4 is the point: a gate you have never seen refuse is a gate you do not trust. Only team captains submit to Agent Platform Pipelines, one run each, so the budget stays small; everyone else watches the captain’s run graph on the projector. Boss level: a Cloud Build config that compiles and submits the pipeline, or a data-check step before train. 50 minutes.',
    },

    // ---------------------------------------------------------------- WRAP
    {
      type: 'quiz',
      kicker: '⚡ End of day quiz',
      question: 'Version 2 is live on Cloud Run with 10% of traffic. Its error rate doubles in the first hour. What is the fastest safe move?',
      options: [
        'Delete the service and redeploy version 1',
        'Send 100% of traffic back to version 1',
        'Retrain version 2 on more data right now',
        'Raise it to 50% to collect data faster',
      ],
      answer: 1,
      explain: 'Rollback is a traffic change, not a rebuild. Version 1 is still deployed, so one update-traffic command moves everyone back while you debug.',
      notes: 'This ties Sessions 1, 2 and 4 together: versions, traffic splits and the idea that nothing is ever overwritten. Vote first. Option A works but takes minutes and drops requests; option D gets a laugh. Then point at the bonus lab, which is exactly this, hands on. Two minutes.',
    },
    {
      type: 'lab',
      id: 'ML 4.5',
      title: 'Canary release',
      minutes: 30,
      level: 'Bonus',
      optional: true,
      build: [
        { icon: 'cloudrun', label: 'Cloud Run' },
        { emoji: '🏷️', label: 'Tag v2' },
        { emoji: '🐤', label: '10% canary' },
        { icon: 'agentplatform', label: 'Shared endpoint' },
        { emoji: '↩️', label: 'Rollback' },
      ],
      steps: [
        'Deploy v2 with zero traffic and the tag v2',
        'Call the v2 tag URL directly and check its answer',
        'Send 10% of traffic to v2, keep 90% on v1',
        'Send 50 requests; count the answers per revision',
        'On the trainer’s endpoint: count deployedModelId',
        'Roll back to 100% v1, then delete your service',
      ],
      done: 'You can show roughly one answer in ten coming from v2, and the one command that sends everyone back.',
      guide: 'labs/ml/day4/lab-4.5-canary-release',
      notes: 'For fast finishers; everyone else can take it home. Students do the canary on their own Cloud Run service, which scales to zero, so it costs close to nothing. The trainer deploys ONE shared Agent Platform endpoint with version 1 and version 2 of the trainer’s model at 90/10 before the wrap, students count which deployed model answered, and the trainer undeploys it straight after — our cost rule. Expect “roughly 10%”, not exactly 5 of 50. Cleanup: delete eta-api-$ME and its images. 30 minutes.',
    },
    {
      type: 'recap',
      title: 'Day 4 done. Your model left the notebook. 🎉',
      reveal: true,
      points: [
        'Register versions in Model Registry; move a champion alias to promote or roll back',
        'Choose batch or online, and CPU, GPU or TPU, for the job in front of you',
        'Serve a scikit-learn model with FastAPI on Cloud Run, locked behind IAM',
        'Score a whole table in batch with the same feature recipe as training',
        'Build a prepare → train → gate pipeline, a retraining policy and CI/CD/CT',
      ],
      exam: [
        '§3.2 Training · §3.3 Hardware',
        '§4.1 Serving · §4.2 Scaling online serving',
        '§5.1 Pipelines and consistent preprocessing',
        '§5.2 Retraining policy and CI/CD/CT',
      ],
      examName: 'Google Cloud Professional Machine Learning Engineer',
      next: 'Day 5 — customers want answers, and the model broke on match night: Gemini, guardrails and drift.',
      notes: 'Reveal the five points one by one; this was the densest day of the week and they should feel it. The exam corner lists real section numbers from the PMLE guide dated 1 June 2026 — sections 3, 4 and 5 together are well over half the exam, so point them at the official guide and never promise a result. Finish on tomorrow’s hook: the eta_final_night table they built today shows the model struggling on final night, and Day 5 finds out why. Three minutes.',
    },
  ],
};
