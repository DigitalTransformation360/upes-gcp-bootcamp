// ML DAY 3 — "Notebooks, AutoML and ready-made AI"   (Machine Learning track, trainer: Bipeen)
// PMLE guide (1 Jun 2026) sections covered: 1.1 (AutoML), 1.2 (AI APIs, Model Garden), 2.1 (data types),
// 2.2 (notebooks), 2.3 (experiments), 3.1 (choosing model type and product).
// Numbers: labs/data/DATA-FACTS.json and DATA-FACTS-ML.json only. No prices, quotas or limits are quoted.
// Product facts checked on docs.cloud.google.com on 18 Sep 2026:
//   notebooks/workbench/notebook-solution (Colab Enterprise vs Workbench) · colab/docs/introduction
//   machine-learning/experiments/log-data + autolog-data (aiplatform.init/start_run/log_params/log_metrics)
//   models/model-garden/explore-models · vision/docs/ocr + /handwriting + /languages (Hindi supported)
//   translate/docs/api-overview + /languages (Hindi supported) · natural-language/docs/basics + /languages
//   (sentiment analysis does NOT list Hindi) · document-ai/docs/overview
// Real companies (one per session, every source opened and read on 18 Sep 2026):
//   S1 Klöckner  — cloud.google.com/blog/products/ai-machine-learning/how-steel-distributor-reinvents-its-data-science-ml-workflows-vertex-ai
//   S2 Wayfair   — cloud.google.com/blog/products/ai-machine-learning/how-wayfair-data-scientists-learned-vertex-ai
//   S3 Coop      — cloud.google.com/blog/products/ai-machine-learning/coop-reduces-food-waste-with-google-cloud-ai-and-data-cloud
//   S4 Hi Translate — cloud.google.com/customers/hi-translate
module.exports = {
  meta: {
    day: 3,
    file: 'ML-Day3-Notebooks-AutoML-Ready-AI',
    title: 'Notebooks, AutoML and ready-made AI',
    subject: 'Google Cloud Machine Learning Engineering',
    footer: 'Google Cloud ML Engineering Track · UPES Dehradun × 360 Digital Transformation',
    brandLine: 'UPES Dehradun × 360 Digital Transformation · October 2026',
  },
  slides: [
    // ---------------------------------------------------------------- opening
    {
      type: 'cover',
      pill: 'DAY 3',
      pill2: 'ML ENGINEERING',
      title: 'SQL got us here.\nNow open\na notebook.',
      subtitle: 'Notebooks, honest experiments, AutoML as a rival, and ready-made AI that reads a Hindi menu card',
      icons: ['agentplatform', 'python', 'automl', 'vision', 'translate', 'naturallanguage'],
      stickers: ['📓 Notebook day', '🧪 5 labs'],
      notes: 'Open with yesterday: they built four models without leaving BigQuery. Today’s question is Riya’s — can we do better than SQL, and when is it not worth trying? Promise three things by 5 PM: a model tuned in a notebook, a fair fight against AutoML, and six menu cards read by an API. Ninety seconds, then the chat.',
    },
    {
      type: 'chat',
      kicker: 'Day 3 · The problem',
      title: '9:05 AM — “can we do better than SQL?” 🤔',
      group: 'BhookLagi · ML squad',
      members: 'Kabir (CEO), Riya (CTO), Tanya (city ops), Sameer (analyst), you',
      messages: [
        { from: 'Riya', text: 'Yesterday’s BigQuery ML models work. Can a Python notebook beat them, or is that just hype?', time: '9:05 AM' },
        { from: 'Kabir', text: 'Someone on LinkedIn says AutoML replaces data scientists. Do I still need you? 😅', time: '9:06 AM' },
        { from: 'Tanya', text: 'Six new restaurants sent their menus as photos. Two are in Hindi. My team is typing them in by hand.', time: '9:08 AM' },
        { from: 'Sameer', text: 'Also 4,000 written reviews that nobody has read. Are people happy or not?', time: '9:09 AM' },
        { from: 'you', side: 'right', text: 'A notebook to beat SQL, AutoML as the rival, and ready-made APIs for the menus and the reviews.', time: '9:12 AM' },
      ],
      side: { emoji: '🎯', title: 'By 5 PM today', text: 'A model you tuned honestly, a fair fight with AutoML, and six menu cards read by an API.' },
      notes: 'Read it in character — Kabir’s LinkedIn panic always gets a laugh, so let it. Then ask the room: which of these four messages needs a model trained by us, and which needs no training at all? Leave the question open; Session 4 answers it. Every message maps to a session today. Three minutes.',
    },
    {
      type: 'stats',
      kicker: 'Day 3 · What you have',
      title: 'Three kinds of data today: tables, text and images',
      stats: [
        { emoji: '📦', value: '78,764', label: 'Orders, with times', sub: 'May 2026, 19.2% of them late. The table your notebook model and AutoML both learn from.', color: 'red' },
        { emoji: '💬', value: '4,000', label: 'Written reviews', sub: '34.4% in Hinglish, and only 250 two-star ones. Unhappy customers are rare in this data.' },
        { emoji: '🖼️', value: '6', label: 'Menu card images', sub: 'Menus from fictional partner restaurants. Four in English, two in Hindi. Nobody has typed them in.', color: 'green' },
      ],
      source: 'BhookLagi is fictional; all of this data is generated, not real. Facts: labs/data/DATA-FACTS.json and DATA-FACTS-ML.json',
      notes: 'The exam guide’s section 2.1 talks about organising tabular, text and image data — this slide is exactly that, in BhookLagi form. Ask: which of the three would you even know how to load into BigQuery? Most say only the first. By the end of the day they will have turned all three into rows. Flag the 250 two-star reviews now; it comes back in the bonus lab as a class-imbalance problem. Two minutes.',
    },
    {
      type: 'agenda',
      kicker: 'Day 3 · Plan',
      title: 'Four sessions, four labs, one bonus if you are fast',
      items: [
        { time: '9:00', title: 'Notebooks on Google Cloud', sub: 'Colab Enterprise vs Workbench · pandas · scikit-learn', lab: 'ML 3.1 · 45 min' },
        { time: '10:30', kind: 'break', title: 'Chai break' },
        { time: '10:45', title: 'Experiments, not vibes', sub: 'Tracking runs · overfitting · picking a winner honestly', lab: 'ML 3.2 · 40 min' },
        { time: '12:15', kind: 'lunch', title: 'Lunch' },
        { time: '1:15', title: 'AutoML vs you', sub: 'Low-code · Model Garden · choosing the model type', lab: 'ML 3.3 · 35 min' },
        { time: '2:45', kind: 'break', title: 'Chai break' },
        { time: '3:00', title: 'Ready-made AI', sub: 'Vision OCR · Translation · Natural Language · Document AI', lab: 'ML 3.4 · 40 min' },
        { time: '4:30', title: 'Quiz, recap and bonus lab', sub: 'What are customers saying? Sentiment on the reviews', lab: 'ML 3.5 · bonus', kind: 'optional' },
      ],
      notes: 'Keep to the clock — the labs start on time even if the theory runs short, because the lab is what they remember. Point out the arc: morning is about building a model yourself, afternoon is about when you should not. Lab 3.3 is short on purpose, because the trainer trained the AutoML model last night. One minute.',
    },

    // ---------------------------------------------------------------- SESSION 1
    {
      type: 'section',
      num: '01',
      title: 'Notebooks on Google Cloud',
      subtitle: 'The same Jupyter you know, except it lives in the project, reads BigQuery directly and switches itself off.',
      time: '9:00 – 10:30',
      emoji: '📓',
      icons: ['agentplatform', 'bigquery', 'python'],
      notes: 'Session 1 opener. Most of the room has used Jupyter or free Colab for a college project, so do not teach notebooks from zero — teach what changes when the notebook lives in a company’s cloud project. Thirty seconds.',
    },
    {
      type: 'meme',
      variant: 'pov',
      text: 'Your whole ML project lives in final_v7_REAL.ipynb on one laptop. The laptop just died.',
      emoji: '💀',
      punchline: 'A cloud notebook lives in the project: shared, saved, and right next to the data.',
      notes: 'Hook. Ask for hands: who has lost a notebook, or could not re-run a friend’s notebook the night before a submission? Almost everyone. That pain is the whole reason companies put notebooks in the cloud project: the notebook is saved there, shared by permission, and the data never has to be downloaded. One minute.',
    },
    {
      type: 'compare',
      kicker: 'Session 1 · Two notebooks',
      title: 'Colab Enterprise or Workbench? Same Jupyter, different deal',
      reveal: true,
      cols: [
        {
          emoji: '⚡', title: 'Colab Enterprise', sub: 'managed, nothing to set up', color: 'red', mark: '•',
          points: [
            'A runtime appears when you need one',
            'Shuts down when idle (you can change that)',
            'Share by IAM: a person, a group, a domain',
            'Opens inside BigQuery and Agent Platform',
            'Gemini helps write and fix your code',
          ],
        },
        {
          emoji: '🛠️', title: 'Agent Platform Workbench', sub: 'your own JupyterLab machine', color: 'blue', mark: '•',
          points: [
            'A VM instance with JupyterLab preinstalled',
            'You choose and manage the machine',
            'Custom containers for unusual setups',
            'Run a notebook on a recurring schedule',
            'Idle shutdown is optional: turn it on',
          ],
        },
      ],
      verdict: '🏆 In a company: Colab Enterprise when you want nothing to manage, Workbench when you need control. In this room today: free Colab, so no runtime is billed to our shared project.',
      source: 'docs.cloud.google.com/gemini-enterprise-agent-platform/notebooks/workbench/notebook-solution (checked 18 Sep 2026)',
      notes: 'Google’s own advice, in one line: Colab Enterprise when you want to avoid managing infrastructure, Workbench when control and customisation matter. Both are part of Gemini Enterprise Agent Platform (formerly Vertex AI) and both sync with GitHub. Both are exam topics (PMLE section 2.2) — teach them properly. Then be honest about today: 130 students × a managed runtime each is real money on a shared budget, so your labs run in FREE Colab (colab.research.google.com), signed in with your own Google account and pointed at our project. Same Jupyter, same code, no runtime bill. The trainer demos Colab Enterprise on screen so everyone has seen it. Four minutes.',
    },
    {
      type: 'table',
      kicker: 'Session 1 · Names 📸',
      title: 'Vertex AI got a new name. Your code did not.',
      columns: ['Say this in 2026', 'Most tutorials say', 'Code and CLI still say'],
      rows: [
        ['Gemini Enterprise Agent Platform', 'Vertex AI', 'google-cloud-aiplatform · gcloud ai'],
        ['Agent Platform Workbench', 'Vertex AI Workbench', 'notebooks.googleapis.com'],
        ['Experiments on Agent Platform', 'Vertex AI Experiments', 'aiplatform.start_run(…)'],
        ['Agent Platform AutoML', 'Vertex AI AutoML', 'aiplatform.AutoMLTabularTrainingJob'],
        ['Model Garden', 'Vertex AI Model Garden', 'import vertexai'],
      ],
      note: '📸 Google’s own docs still say “Vertex AI SDK” in places. Old names in code are correct, not a mistake.',
      notes: 'Photograph slide. Say the long name once, properly: Gemini Enterprise Agent Platform, formerly Vertex AI. Then the punchline — the pip package is still google-cloud-aiplatform, the import is still aiplatform or vertexai, and the CLI is still gcloud ai. Every blog post and Stack Overflow answer they find will say Vertex AI; that is fine. The exam guide uses the new names, so learn both. Two minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 1 · The picture',
      title: 'Your notebook sits next to the data, not on your laptop',
      groups: [{ x: 2.75, y: 2.05, w: 9.95, h: 4.4, label: 'Project upes-de-lab-2026 · asia-south1', fill: 'FBFAF8' }],
      nodes: [
        { id: 'you', x: 1.45, y: 4.6, w: 1.55, h: 1.4, emoji: '🧑‍💻', label: 'You', sub: 'a browser tab' },
        { id: 'nb', x: 4.15, y: 4.6, w: 2.05, h: 1.55, emoji: '📓', label: 'Free Colab', sub: 'your Google account', hot: true },
        { id: 'bq', x: 6.8, y: 2.9, w: 2.2, h: 1.1, icon: 'bigquery', label: 'BigQuery', sub: 'bhooklagi_$ME.orders' },
        { id: 'pd', x: 6.8, y: 4.6, w: 1.8, h: 1.35, emoji: '🐼', label: 'pandas', sub: 'explore, clean' },
        { id: 'sk', x: 9.25, y: 4.6, w: 1.8, h: 1.35, emoji: '🧠', label: 'scikit-learn', sub: 'pipeline + model' },
        { id: 'exp', x: 11.55, y: 4.6, w: 1.7, h: 1.35, icon: 'agentplatform', label: 'Experiments', sub: 'after the break' },
      ],
      edges: [
        { from: 'you', to: 'nb', label: 'browser' },
        { from: 'nb', to: 'pd', label: 'Python' },
        { from: 'bq', to: 'pd', label: 'query', labelDx: 0.75, labelDy: 0 },
        { from: 'pd', to: 'sk', label: 'features', hot: true },
        { from: 'sk', to: 'exp', label: 'log run', dash: true },
      ],
      notes2: [
        { x: 3.0, y: 5.6, w: 9.5, h: 0.5, text: 'The data never leaves the project, and the notebook is saved in the project too. Nothing important lives on a laptop.', fontSize: 12, italic: true },
      ],
      stickers: [{ x: 0.7, y: 2.3, w: 1.95, text: 'Idle runtime? It switches itself off 💤', fontSize: 11, rotate: -3 }],
      notes: 'Walk it left to right. You only ever hold a browser tab; the runtime is a machine in the project, in Mumbai, next to BigQuery. pandas pulls the query result into memory, scikit-learn trains on it, and after the break the runs get logged to Experiments. Ask: why does it matter that the data is never downloaded? Get to privacy and to size — 78,764 rows is fine in memory, 78 million is not, and that is when you push work back into BigQuery. Four minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 1 · Hands on',
      title: 'From BigQuery to pandas — then look before you model',
      lang: 'python',
      file: 'Free Colab notebook',
      code: `from google.cloud import bigquery
ME = "r0000001"                  # your roll number, lowercase
bq = bigquery.Client(project="upes-de-lab-2026")

df = bq.query(f"""
  SELECT o.area, o.item_count, o.amount, r.avg_prep_min,
         EXTRACT(HOUR FROM o.order_ts AT TIME ZONE 'Asia/Kolkata')
           AS order_hour,
         CAST(DATE(o.order_ts, 'Asia/Kolkata') AS STRING) AS order_date,
         o.delivered_min
  FROM \`bhooklagi_{ME}.orders\` AS o
  JOIN \`shared.restaurants\` AS r USING (restaurant_id)
""").to_dataframe()

df.shape         # rows and columns: does it match your table?
df.describe()    # min, max, mean: anything impossible?
df.groupby("area")["delivered_min"].mean().sort_values()
df.groupby("order_hour")["delivered_min"].mean().plot()`,
      callouts: [
        'One client, one query, one DataFrame. The rows come into the runtime’s memory, not onto your laptop.',
        'BigQuery stores timestamps in UTC. Ask for the hour in Asia/Kolkata, or the 7 PM dinner rush shows up as 1 PM.',
        'describe() is your smoke alarm: a negative delivery time is a data bug, not a feature.',
        'Plot before you model. The dinner-hour bump you see here is exactly the pattern your model has to learn.',
      ],
      notes: 'Type it live and run each line. The time-zone callout is the one that bites people in real jobs: EXTRACT on a TIMESTAMP gives the UTC hour unless you say AT TIME ZONE. Ask what shape they expect before running df.shape — it should be one row per order in their table. Table names follow STORY.md; if the lab guide names a different table, the guide wins. Five minutes.',
    },
    {
      type: 'flow',
      kicker: 'Session 1 · scikit-learn',
      title: 'A pipeline: the same steps, in the same order, every time',
      reveal: true,
      nodes: [
        { emoji: '📋', label: 'Raw columns', sub: 'area, items, hour…' },
        { emoji: '🧩', label: 'Encode text', sub: 'OneHotEncoder on area' },
        { emoji: '🔢', label: 'Numbers pass', sub: 'items, amount, prep' },
        { emoji: '🌳', label: 'Model', sub: 'gradient-boosted trees', hot: true },
        { emoji: '⏱️', label: 'Prediction', sub: 'minutes to deliver' },
      ],
      edges: [{ label: 'fit' }, { label: 'columns' }, { label: 'features', hot: true }, { label: 'predict' }],
      caption: '🎯 Fit the whole pipeline on training rows only. At prediction time the exact same steps run again.',
      notes: 'Reveal box by box. The idea to land: preparation is part of the model. If you one-hot encode areas by hand in training and forget to do it the same way when serving, the model gets garbage — the exam calls this consistent preprocessing between training and serving (section 5.1), and a Pipeline object is the cheapest way to get it. Ask why trees do not need the numbers scaled. Three minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 1 · Hands on',
      title: 'Split by date, build the pipeline, measure the MAE',
      lang: 'python',
      file: 'Free Colab notebook · same DataFrame',
      code: `from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error

features = ["area", "item_count", "amount", "avg_prep_min", "order_hour"]
train = df[df.order_date <= "2026-05-24"]    # 1–24 May: learn
test  = df[df.order_date >  "2026-05-24"]    # 25–31 May: never seen

enc = OneHotEncoder(handle_unknown="ignore", sparse_output=False)
prep = ColumnTransformer([("area", enc, ["area"])],
                         remainder="passthrough")
model = Pipeline([("prep", prep),
                  ("model", HistGradientBoostingRegressor(max_depth=4))])

model.fit(train[features], train["delivered_min"])
mae = mean_absolute_error(test["delivered_min"],
                          model.predict(test[features]))
print(f"MAE on the test week: {mae:.1f} minutes")`,
      callouts: [
        'Split by date, never at random. A random split lets the model peek at the last week — the same rule as Day 1.',
        'handle_unknown="ignore": an area the model never saw will not crash it at prediction time.',
        'One Pipeline object holds the preparation and the model, so training and prediction always use the same steps.',
        'MAE is in minutes. The number to beat is your Day 2 BigQuery ML eta_model. Write both on the board.',
      ],
      notes: 'The date split is the most important line on the slide; ask what happens with a random split (the model learns from final-night orders and then gets tested on their neighbours). delivered_min is the label, so it must never appear in the features list. When MAEs come in, collect three or four on the whiteboard next to their Day 2 BigQuery ML numbers — do not promise the notebook wins; sometimes SQL is just as good, and that is a fine lesson too. Five minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 1 · A real company',
      title: 'Klöckner: notebooks that live for one task, then vanish',
      cols: 3,
      cards: [
        { emoji: '😵', color: 'red', title: 'The problem', text: 'A steel distributor’s data scientists worked on hand-managed VMs: out of date, insecure, and no two set up the same way.' },
        { icon: 'agentplatform', color: 'blue', title: 'What they did', text: 'Short-lived JupyterLab instances on Workbench, one per ticket or task. Google manages the images. Anything bound for production goes through Git.' },
        { emoji: '🧠', color: 'green', title: 'The idea you just met', text: 'A notebook is a scratchpad, not a server. Keep it short-lived, let it switch off, and put everything that matters in Git.' },
      ],
      source: 'Google Cloud Blog, 14 Dec 2022 · cloud.google.com/blog/products/ai-machine-learning/how-steel-distributor-reinvents-its-data-science-ml-workflows-vertex-ai',
      notes: 'Klöckner is a German steel and metal distributor; the post is co-written by their DevOps engineer. The line worth reading aloud: by convention the lifetime of a JupyterLab instance is limited to one ticket or task, and everything that goes to production has to go via Git, otherwise it will not be deployed. The post was written when Workbench was still called Vertex AI Workbench. Ask the room how long their longest-running college notebook lived. Three minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 1 · How it breaks',
      title: 'Four ways a notebook lies to you 🤥',
      reveal: true,
      items: [
        { emoji: '🔀', bold: 'Out-of-order cells.', text: 'You ran cell 9, edited cell 3, ran cell 7. The number on screen came from code that no longer exists.' },
        { emoji: '💸', bold: 'The runtime you forgot.', text: 'A machine left running all weekend. Keep idle shutdown on, and stop the runtime when you leave.' },
        { emoji: '🔑', bold: 'Keys in cells.', text: 'Your notebook already runs as you. There is never a reason to paste a key or password into a cell.' },
        { emoji: '📥', bold: 'Data on a laptop.', text: 'Downloading the customers table “just to look” copies phone numbers and emails somewhere nobody controls.' },
      ],
      side: { dark: true, emoji: '🔁', title: 'Before you trust any number', text: 'Restart the runtime and run every cell from top to bottom. If the number changes, it was never real.' },
      notes: 'The first bullet is the one that ruins projects, so act it out: run a cell, change a variable further up without running it, and show that the output no longer matches the code. The fourth ties to section 2.1 of the exam — handling sensitive information — and to Day 5, where the support bot must never see PII. Three minutes.',
    },
    {
      type: 'quiz',
      kicker: '⚡ Quick quiz · Session 1',
      question: 'Your notebook shows a brilliant MAE. After “Restart and run all” it gets worse. Which number do you report?',
      options: [
        'The brilliant one — it really happened',
        'The one after Restart and run all',
        'The average of the two',
        'Neither — retrain until it is brilliant again',
      ],
      answer: 1,
      explain: 'Only a clean top-to-bottom run is reproducible. The brilliant number came from hidden state: cells run out of order, or a variable left over from an earlier attempt.',
      notes: 'Vote with hands before revealing. Option D gets a laugh and deserves a serious answer too — retraining until the number looks good is how people overfit to their own test set, which is exactly Session 2. Two minutes, then straight into the lab.',
    },
    {
      type: 'lab',
      id: 'ML 3.1',
      title: 'Explore and model in a notebook',
      minutes: 45,
      level: 'Core',
      build: [
        { icon: 'agentplatform', label: 'Notebook' },
        { icon: 'bigquery', label: 'Query' },
        { emoji: '🐼', label: 'pandas' },
        { emoji: '🧠', label: 'Pipeline' },
        { emoji: '📏', label: 'MAE' },
      ],
      steps: [
        'Open colab.research.google.com and sign in, then authenticate to our project',
        'Pull orders plus prep time from BigQuery into pandas',
        'Check shape, describe() and the dinner-hour curve',
        'Split by date: 1–24 May train, 25–31 May test',
        'Fit the scikit-learn pipeline, print the test MAE',
        'Compare with your Day 2 eta_model, then Restart and run all',
      ],
      done: 'a clean top-to-bottom run prints your test MAE next to your BigQuery ML model’s MAE.',
      guide: 'labs/ml/day3/lab-3.1-explore-and-model-in-a-notebook',
      notes: 'The first ten minutes are the risky part: the runtime takes a moment to start, and a missing permission or wrong region shows up here. Insist on the default runtime — no custom machines, no GPUs, that is the track’s cost rule. Fast finishers: add a match-night flag from the matches table as a feature and see whether the MAE moves. Five minutes before the end, everyone does Restart and run all. 45 minutes.',
    },

    // ---------------------------------------------------------------- SESSION 2
    {
      type: 'section',
      num: '02',
      title: 'Experiments, not vibes',
      subtitle: 'Three settings, three runs, one table that remembers all of them — and a winner you picked honestly.',
      time: '10:45 – 12:15',
      emoji: '🧪',
      icons: ['agentplatform', 'python', 'bigquery'],
      notes: 'Session 2 opener, straight after chai. The promise: by lunch they will have deliberately built a model that cheats, caught it cheating, and picked a better one with evidence. Thirty seconds.',
    },
    {
      type: 'meme',
      variant: 'expectation',
      kicker: '😂 Meme break · experiment tracking',
      title: 'How most people track their experiments',
      expectation: 'I will remember exactly which settings gave that great MAE.',
      reality: 'model_final_2.pkl, three screenshots, and a sticky note that says “depth 6??”',
      e1: '😇',
      e2: '💀',
      notes: 'Hook. Ask: after your last college ML project, could you say which settings produced the number in your report? Honest answers are funny and mostly no. That is the job Experiments does — it writes the settings and the scores down for you, in the project, where a teammate can see them. One minute.',
    },
    {
      type: 'cards',
      kicker: 'Session 2 · Vocabulary',
      title: 'Four words and experiment tracking makes sense',
      reveal: true,
      cards: [
        { emoji: '📁', color: 'blue', title: 'Experiment', text: 'One question you are trying to answer. Ours: which tree depth predicts delivery time best?' },
        { emoji: '▶️', color: 'red', title: 'Run', text: 'One attempt at the answer: one set of settings, trained once, scored once. Three settings, three runs.' },
        { emoji: '🎛️', color: 'green', title: 'Parameters', text: 'What you chose before training: tree depth, learning rate, which features. Logged with log_params.' },
        { emoji: '📏', color: 'purple', title: 'Metrics', text: 'What you measured after training: train MAE and validation MAE. Logged with log_metrics.' },
      ],
      bottomNote: '🧠 Experiments on Agent Platform keeps all four in the project, so a teammate can see which run won, and why.',
      notes: 'Reveal one card at a time with a BhookLagi example for each. The distinction students mix up is parameters versus metrics — ask a student to sort "max_depth", "val_mae" and "features used" into the two boxes. Mention that the exam guide (section 2.3) also names ML Metadata and lineage: which data and code produced which model. Three minutes.',
    },
    {
      type: 'compare',
      kicker: 'Session 2 · Overfitting',
      title: 'Too simple, just right, or memorised May?',
      reveal: true,
      cols: [
        { emoji: '😴', title: 'Underfit', sub: 'too simple', color: 'blue', mark: '•', points: ['Guesses about the same time for every order', 'Bad on training days, bad on new days', 'Fix: better features, a richer model'] },
        { emoji: '🎯', title: 'Just right', sub: 'learned the pattern', color: 'green', mark: '•', points: ['Knows dinner hour and busy areas are slower', 'Training and validation errors stay close', 'This is the one you ship'] },
        { emoji: '🤓', title: 'Overfit', sub: 'memorised the answers', color: 'red', mark: '•', points: ['Treats one rider’s bad Tuesday as a rule', 'Tiny error on training days, worse on new ones', 'Fix: simpler model, more data, stop earlier'] },
      ],
      verdict: '🏆 The gap between training error and validation error is the overfitting alarm. Watch the gap, not just the score.',
      notes: 'Use the exam analogy: the overfit student memorised last year’s paper and panics when the questions change. Reveal left to right and ask the room to guess the fix before you show it. The verdict line is what the lab measures, so repeat it: watch the gap. Four minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 2 · Three slices',
      title: 'Train, validate, test — sliced by date, never shuffled',
      nodes: [
        { id: 'train', x: 2.55, y: 3.15, w: 3.6, h: 1.55, emoji: '📚', label: 'Train · 1–17 May', sub: 'the model learns here' },
        { id: 'val', x: 6.75, y: 3.15, w: 3.1, h: 1.55, emoji: '🔧', label: 'Validate · 18–24 May', sub: 'you compare runs here', hot: true },
        { id: 'test', x: 10.75, y: 3.15, w: 3.1, h: 1.55, emoji: '🔒', label: 'Test · 25–31 May', sub: 'opened once, at the end' },
      ],
      edges: [
        { from: 'train', to: 'val', label: 'tune' },
        { from: 'val', to: 'test', label: 'final exam', hot: true },
      ],
      notes2: [
        { x: 0.75, y: 4.15, w: 3.6, h: 0.75, text: 'Every run is fitted on these rows only.', fontSize: 12.5, align: 'center' },
        { x: 5.2, y: 4.15, w: 3.1, h: 0.75, text: 'The winner is picked by its score here.', fontSize: 12.5, align: 'center' },
        { x: 9.2, y: 4.15, w: 3.1, h: 0.75, text: 'Includes DPL final night. Report this score, once.', fontSize: 12.5, align: 'center' },
      ],
      stickers: [{ x: 3.6, y: 5.35, w: 6.1, text: 'Check the test week after every run and it quietly becomes a second validation set 🙈', fontSize: 13, rotate: -2 }],
      notes: 'This is the same date split as Lab 3.1, with the training days cut once more. Ask: why not shuffle and take a random 20%? Because orders from the same evening look alike, so a random split grades the model on near-copies of what it learned. Point out that the test week contains the DPL final — it is a hard exam on purpose, and on Day 5 it becomes the drift story. Three minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 2 · Hands on',
      title: 'Three runs, logged to Experiments on Agent Platform',
      lang: 'python',
      file: 'Free Colab notebook · same DataFrame as ML 3.1',
      code: `from google.cloud import aiplatform   # SDK keeps the Vertex-era name
from sklearn.tree import DecisionTreeRegressor

aiplatform.init(project="upes-de-lab-2026", location="asia-south1",
                experiment=f"{ME}-eta-depth", experiment_tensorboard=False)

fit = train[train.order_date <= "2026-05-17"]      # 1–17 May: learn
val = train[train.order_date >  "2026-05-17"]      # 18–24 May: compare

def mae(rows):
    return mean_absolute_error(rows["delivered_min"],
                               model.predict(rows[features]))

for depth in [3, 8, None]:            # None = grow until it memorises
    aiplatform.start_run(run=f"{ME}-depth-{depth or 'max'}")
    model.set_params(model=DecisionTreeRegressor(max_depth=depth))
    model.fit(fit[features], fit["delivered_min"])
    aiplatform.log_params({"max_depth": str(depth)})
    aiplatform.log_metrics({"train_mae": mae(fit), "val_mae": mae(val)})
    aiplatform.end_run()`,
      callouts: [
        'The package is google-cloud-aiplatform and the import is aiplatform. Old name, current SDK.',
        'Always set location, or the SDK uses its own default region. experiment_tensorboard=False skips a TensorBoard we do not need.',
        'Validation rows pick the winner. The test week stays locked until the very end.',
        'depth None grows the tree until it memorises May. Watch the gap between train_mae and val_mae.',
      ],
      notes: 'The two init arguments that matter in a shared project: location, because the SDK reference says it otherwise defaults to us-central1, and experiment_tensorboard=False, because otherwise the SDK creates a default backing TensorBoard instance per experiment and we only log summary metrics. Run it live and open the Experiments page in the console to show three rows side by side. If the deepest tree does not show a big gap on your data, say so — the honest reading of the table is the lesson, not a scripted result. Five minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 2 · A real company',
      title: 'Wayfair: delivery-time models, proven offline first',
      cols: 3,
      cards: [
        { emoji: '📦', color: 'red', title: 'The problem', text: 'Wayfair’s Supply Chain Science team predicts delivery times. Testing one idea means replaying training and prediction over a long stretch of history.' },
        { icon: 'agentplatform', color: 'blue', title: 'What they did', text: 'They log parameters and metrics from their pipelines to Vertex AI Experiments, then compare runs in the console or in a Workbench notebook.' },
        { emoji: '🧠', color: 'green', title: 'The idea you just met', text: 'Hyperparameters first, then one final evaluation on the test set. Exactly the order you follow in Lab 3.2.' },
      ],
      source: 'Google Cloud Blog, Sep 2023 · cloud.google.com/blog/products/ai-machine-learning/how-wayfair-data-scientists-learned-vertex-ai',
      notes: 'Written by two of Wayfair’s own senior data scientists, and the use case is delivery-time prediction — the same problem as ours, for furniture instead of food. The sentence worth reading aloud: once they have selected their hyperparameters, they run the final evaluation on the test dataset. The post also says they retrain the live model weekly, which is a teaser for Day 4. Three minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 2 · How it breaks',
      title: 'Four ways to pick the wrong winner 🏆❌',
      reveal: true,
      items: [
        { emoji: '🙈', bold: 'Peeking at the test week.', text: 'Check it after every run and you are tuning on it. Its score stops being an honest exam.' },
        { emoji: '🔀', bold: 'Random splits on time data.', text: 'Shuffle May and the model learns from 31 May to predict 30 May. Real life never allows that.' },
        { emoji: '🎲', bold: 'One lucky run.', text: 'A run can win by chance. If two runs are close, call it a tie and ship the simpler one.' },
        { emoji: '🍎', bold: 'Apples vs oranges.', text: 'Runs scored on different rows or different metrics cannot be compared. Same rows, same MAE.' },
      ],
      side: { emoji: '⚖️', title: 'Pick a winner honestly', text: 'Choose the metric and the validation rows before the first run. Pick on validation, test once, report that.' },
      notes: 'Each bullet is a real way good teams fool themselves. The first one is the subtle one: nobody decides to cheat, they just look at the test score "one more time". Ask who has re-run a model with a different random seed until the number looked better. Tie it back to Riya on Day 1: show me how wrong it is before anybody promises a customer anything. Three minutes.',
    },
    {
      type: 'poll',
      kicker: '🙋 This or that?',
      title: 'Which run do you ship to Tanya?',
      left: { emoji: '🤓', title: 'Run A', text: 'Almost zero error on the days it trained on. Clearly worse than B on the validation week.' },
      right: { emoji: '🎯', title: 'Run B', text: 'A little worse on the training days. Better than A on the validation week it never saw.' },
      answer: '🏆 Run B. The validation week is what tomorrow looks like. A training score is a memory test, not a skill test.',
      notes: 'Hands up for each side before revealing. Somebody usually defends Run A because "almost zero error" sounds amazing — thank them, because that instinct is exactly what the lab will cure. Ask what Run A’s tiny training error actually tells you: that it memorised. Two minutes, then the lab.',
    },
    {
      type: 'lab',
      id: 'ML 3.2',
      title: 'Three experiments, one winner',
      minutes: 40,
      level: 'Core',
      build: [
        { icon: 'agentplatform', label: 'Experiment' },
        { emoji: '🌱', label: 'Depth 3' },
        { emoji: '🌳', label: 'Depth 8' },
        { emoji: '🌲', label: 'Depth max' },
        { emoji: '🏆', label: 'Winner' },
      ],
      steps: [
        'Create experiment $ME-eta-depth in asia-south1',
        'Cut 1–24 May into fit (1–17) and validate (18–24)',
        'Log three runs: tree depth 3, 8 and unlimited',
        'Compare train_mae and val_mae in the console',
        'Pick the winner on validation and write down why',
        'Score only the winner on the test week, once',
      ],
      done: 'the Experiments page shows your three runs, and you can say which one overfits and why.',
      guide: 'labs/ml/day3/lab-3.2-three-experiments-one-winner',
      notes: 'Most problems here are names: experiment and run names must be unique, so the $ME prefix matters, and a re-run with the same run name fails — tell them to add a suffix rather than delete things. Walk the room and ask each pair to point at their overfitting run. Fast finishers: add a fourth run with the Lab 3.1 gradient-boosted pipeline and see where it lands. Cleanup: the experiment can stay until Day 4, nothing is left running. 40 minutes.',
    },

    // ---------------------------------------------------------------- SESSION 3
    {
      type: 'section',
      num: '03',
      title: 'AutoML vs you',
      subtitle: 'You bring clean data and a target column. Google searches for the model. Then you check who really won.',
      time: '1:15 – 2:45',
      emoji: '🥊',
      icons: ['automl', 'agentplatform', 'bigquery'],
      notes: 'Session 3 opener, right after lunch, so start loud: this session is a fight, and they are one of the fighters. Thirty seconds.',
    },
    {
      type: 'chat',
      kicker: 'Session 3 · The challenge',
      title: '1:20 PM — Kabir has read another LinkedIn post 📱',
      group: 'BhookLagi · ML squad',
      members: 'Kabir (CEO), Riya (CTO), your trainer, you',
      messages: [
        { from: 'Kabir', text: 'AutoML trains the model for you. So why did we spend the whole morning writing Python? 🤔', time: '1:20 PM' },
        { from: 'Riya', text: 'Fair question. Same data, same test week, and we see who wins.', time: '1:21 PM' },
        { from: 'Trainer', text: 'I trained one AutoML model last night on 1–24 May. It is waiting in Model Registry.', time: '1:22 PM' },
        { from: 'you', side: 'right', text: 'Challenge accepted. My notebook model against the robot, on the same test week.', time: '1:23 PM' },
        { from: 'Riya', text: 'And whoever wins, tell me what it cost in time and effort before we switch anything.', time: '1:24 PM' },
      ],
      side: { emoji: '🥊', title: 'Rules of the fight', text: 'Same training days, same test week, same metric. Anything else is not a comparison.' },
      notes: 'Read it in character and play yourself as the trainer. Make the stakes friendly: nobody loses face if AutoML wins — that is useful information for Riya. Ask the room to predict the winner with a show of hands and write the count on the board; you will revisit it at the end of Lab 3.3. Two minutes.',
    },
    {
      type: 'flow',
      kicker: 'Session 3 · What AutoML does',
      title: 'AutoML: you bring the table, it searches for the model',
      reveal: true,
      nodes: [
        { icon: 'bigquery', label: 'Your table', sub: 'features + target' },
        { emoji: '🗂️', label: 'Dataset', sub: 'tabular, in the platform' },
        { icon: 'automl', label: 'AutoML search', sub: 'models + tuning', hot: true },
        { emoji: '📊', label: 'Evaluation', sub: 'MAE on the test set' },
        { icon: 'agentplatform', label: 'Model Registry', sub: 'versioned, ready' },
      ],
      edges: [{ label: 'import' }, { label: 'train' }, { label: 'score', hot: true }, { label: 'register' }],
      caption: '🎯 You still own the hard parts: the target, the features, the split, and deciding if it is good enough.',
      notes: 'Agent Platform AutoML handles tabular classification, regression and forecasting, plus image classification and object detection. Reveal box by box; the hot box is the only part it does for you. The evaluation page shows MAE and RMSE computed on the test set, plus feature attributions — which features mattered. The caption is the key line: AutoML automates the search, not the thinking. This is PMLE section 1.1. Three minutes.',
    },
    {
      type: 'compare',
      kicker: 'Session 3 · When low-code wins',
      title: 'AutoML or your own notebook? It depends on the job',
      reveal: true,
      cols: [
        {
          emoji: '🤖', title: 'AutoML wins when', sub: 'you need good, fast', color: 'green', mark: '•',
          points: [
            'The data is a clean table with a clear target',
            'You need a strong baseline this week',
            'Nobody on the team has time to tune models',
            'The job is classification, regression or forecasting',
          ],
        },
        {
          emoji: '🧑‍💻', title: 'Your notebook wins when', sub: 'you need control', color: 'blue', mark: '•',
          points: [
            'You need an unusual model or a custom loss',
            'You want full control of training time and cost',
            'Every step must be explained to someone else',
            'The problem does not fit a standard template',
          ],
        },
      ],
      verdict: '🏆 Use AutoML as the bar to beat. If your own model cannot beat it, ship AutoML and spend your time elsewhere.',
      notes: 'This is PMLE section 3.1, choosing the product. The honest message for engineers: AutoML is not a threat, it is a baseline that costs you almost no thinking time. The skill is knowing when your extra effort is worth it. Ask for one example from their own college projects where they needed a custom model. Four minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 3 · A real company',
      title: 'Coop: two hand-built models vs AutoML forecasting',
      cols: 3,
      cards: [
        { emoji: '🥬', color: 'red', title: 'The problem', text: 'Coop, a retailer in Switzerland, needed accurate forecasts of fresh produce for its distribution centres: too little and shelves empty, too much and food is wasted.' },
        { emoji: '🥊', color: 'blue', title: 'What they did', text: 'In a proof of concept, a gradient-boosting model and a Temporal Fusion Transformer competed against AutoML-powered Vertex AI Forecast.' },
        { emoji: '🏆', color: 'green', title: 'What happened', text: 'AutoML was faster and more accurate than their models on a custom VM: a 43% improvement on the test set. They took it forward to a pilot.' },
      ],
      bottomNote: '🧠 The idea you just met: AutoML is a serious rival. Same test set, one metric, then decide.',
      source: 'Google Cloud Blog, 17 Mar 2023 · cloud.google.com/blog/products/ai-machine-learning/coop-reduces-food-waste-with-google-cloud-ai-and-data-cloud',
      notes: 'Co-written by a Coop data scientist, so this is the team’s own account. The exact words: Vertex AI Forecast provided a 43% performance improvement relative to models trained in-house on a custom VM, measured as WAPE on the test set of the proof of concept. Stress the fairness point — both sides were scored on the same test set, which is exactly what Lab 3.3 makes you check. Do not turn it into "AutoML always wins"; it won for this team, on this problem. Three minutes.',
    },
    {
      type: 'table',
      kicker: 'Session 3 · Choosing the model type',
      title: 'Match the model to the question, not to the hype',
      columns: ['The question', 'Model type', 'Where on Google Cloud'],
      rows: [
        ['How many orders tonight, hour by hour?', 'Time series (ARIMA)', 'BigQuery ML ARIMA_PLUS · AutoML forecasting'],
        ['How many minutes will this order take?', 'Regression · boosted trees', 'BigQuery ML · AutoML · scikit-learn'],
        ['Will this order be late, yes or no?', 'Classification', 'BigQuery ML · AutoML · scikit-learn'],
        ['Which customers behave alike?', 'Clustering (k-means)', 'BigQuery ML'],
        ['Is this food photo veg or non-veg?', 'Deep neural network', 'AutoML image · custom training'],
        ['Summarise 4,000 reviews for Kabir', 'Large language model', 'Gemini, from Model Garden'],
      ],
      note: '💡 Start with the simplest type that answers the question. An LLM is not a faster way to predict minutes.',
      notes: 'Photograph slide, and the heart of PMLE section 3.1: the guide literally says "choosing the model type (e.g., ARIMA, DNN, and LLM)". Rows one to four are things they built yesterday in BigQuery ML, so read those fast. Spend the time on the last two: images need a deep network, and language needs an LLM — nobody hand-writes features for a photo. Three minutes.',
    },
    {
      type: 'picker',
      kicker: 'Session 3 · Your turn',
      title: 'Cost, speed or explainability? Pick the model 🤔',
      rows: [
        { emoji: '🧾', scenario: 'A restaurant partner asks why its ETA was so long, and needs a reason it can read', answer: 'A simple, explainable model', icon: 'bigquery', why: 'Interpretability first' },
        { emoji: '⚡', scenario: 'The app needs an ETA instantly for every cart, all night, on DPL final night', answer: 'Small trees, not an LLM', icon: '🌳', why: 'Latency and cost' },
        { emoji: '📈', scenario: 'Kabir wants order forecasts for the next two weeks, hour by hour', answer: 'Time series: ARIMA_PLUS', icon: 'bigquery', why: 'It is a sequence' },
        { emoji: '💬', scenario: 'Group 4,000 reviews into themes and write Kabir a short summary', answer: 'An LLM: Gemini', icon: 'agentplatform', why: 'Language in, language out' },
        { emoji: '🗓️', scenario: 'A strong delivery-time baseline by Friday, and nobody has time to tune', answer: 'AutoML', icon: 'automl', why: 'Good, fast, hands-off' },
      ],
      notes: 'Let them shout before each reveal. The trap is row two: several will say "deep learning" because it sounds better — ask what happens to latency when a heavy model has to answer for every cart during the final. Row one is the exam’s "modelling techniques given interpretability requirements". Four minutes.',
    },
    {
      type: 'grid',
      kicker: 'Session 3 · Model Garden',
      title: 'Model Garden: a shop of ready-made models',
      cols: 4,
      items: [
        { icon: 'agentplatform', name: 'Gemini', text: 'Google’s models for text, images, code and more' },
        { emoji: '🖼️', name: 'Imagen', text: 'Google’s image generation model' },
        { emoji: '🎬', name: 'Veo', text: 'Google’s video generation model' },
        { emoji: '💎', name: 'Gemma', text: 'Open models you can deploy and tune yourself' },
        { emoji: '🦙', name: 'Llama', text: 'Open models from the wider community' },
        { emoji: '🤝', name: 'Partner models', text: 'Third-party models such as Claude and Mistral AI' },
        { emoji: '🧬', name: 'Task-specific', text: 'Specialists, e.g. AlphaFold 3 for proteins' },
        { emoji: '🃏', name: 'Every model card', text: 'Try it in a notebook, tune it, or deploy it', highlight: true },
      ],
      notes: 'Model Garden is part of Gemini Enterprise Agent Platform; the categories here are the ones in Google’s docs. PMLE section 1.2 asks you to evaluate and select the right model from Model Garden for a task — which is the table two slides back applied to ready-made models. No lab today uses it directly; on Day 5 the support bot uses Gemini. Ask: when would a smaller open model like Gemma beat Gemini for BhookLagi? Steer to cost, latency and keeping data in your own deployment. Three minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 3 · How it breaks',
      title: 'Four ways low-code still goes wrong 🧯',
      reveal: true,
      items: [
        { emoji: '🕳️', bold: 'Leakage still leaks.', text: 'Leave rating or is_late in the table and AutoML will happily use them. Both are known only after delivery.' },
        { emoji: '🔀', bold: 'The default split.', text: 'For regression the default split is random. For time data, choose a split by date yourself.' },
        { emoji: '💸', bold: 'Training is not free.', text: 'AutoML trains many candidates. That is why one model was trained once, by the trainer, for the whole class.' },
        { emoji: '🔨', bold: 'Everything looks like an LLM.', text: 'Predicting minutes from a table is a job for trees. An LLM here is slower and much harder to check.' },
      ],
      side: { dark: true, emoji: '🧭', title: 'Same rules as yesterday', text: 'Features known at order time, a split by date, one honest test week. Low-code does not change the rules.' },
      notes: 'The docs say it plainly: for classification and regression the default split is random, 80/10/10; there are chronological and manual splits for exactly our case. Rating is the sneaky leak — customers rate after the food arrives, so it quietly carries the answer. Prices are deliberately not on the slide; the trainer can show the AutoML pricing page if asked. Three minutes.',
    },
    {
      type: 'quiz',
      kicker: '⚡ Quick quiz · Session 3',
      question: 'AutoML reports an MAE. Your notebook reports an MAE. What must be true before you compare the two?',
      options: [
        'Both models used the same algorithm',
        'Both were scored on the same test rows',
        'Both trained for the same number of minutes',
        'Both were built by the same person',
      ],
      answer: 1,
      explain: 'A metric only means something on identical rows. Score both on 25–31 May with the same MAE, or the comparison tells you nothing.',
      notes: 'Most of the room gets this; the value is in saying why. If AutoML used its default random split, its test rows are scattered across May and include easy days — its MAE would not be comparable with yours at all. That is why the trainer’s model was trained with a manual split that puts 25–31 May in the test set. Two minutes.',
    },
    {
      type: 'lab',
      id: 'ML 3.3',
      title: 'AutoML vs you',
      minutes: 35,
      level: 'Core',
      build: [
        { icon: 'automl', label: 'AutoML' },
        { emoji: '📊', label: 'Evaluate' },
        { emoji: '🧑‍💻', label: 'Your MAE' },
        { emoji: '⚖️', label: 'Compare' },
        { emoji: '📝', label: 'Verdict' },
      ],
      steps: [
        'Open the trainer’s AutoML model in Model Registry',
        'Read its test MAE and its most important features',
        'Check its test rows are 25–31 May, like yours',
        'Put your Lab 3.1 and 3.2 MAEs next to it',
        'Note what AutoML leaned on that you did not use',
        'Write Riya a three-line verdict: switch or not?',
      ],
      done: 'Riya has a three-line verdict: which model wins, by how much, and at what cost in effort.',
      guide: 'labs/ml/day3/lab-3.3-automl-vs-you',
      notes: 'Trainer prep the night before (cost rule for this track): train ONE AutoML regression model on delivered_min with a manual split column — 1–17 May train, 18–24 May validation, 25–31 May test — using only features known at order time, and share it read-only. Students train nothing here. Expect questions about how long AutoML trained; answer from the job page, not from memory. Revisit the morning show of hands at the end. 35 minutes.',
    },

    // ---------------------------------------------------------------- SESSION 4
    {
      type: 'section',
      num: '04',
      title: 'Ready-made AI',
      subtitle: 'Some models are already trained by Google, on more data than you will ever see. Often the best model is an API call.',
      time: '3:00 – 4:30',
      emoji: '🎁',
      icons: ['vision', 'translate', 'naturallanguage'],
      notes: 'Session 4 opener. After a day of building models, the twist: the smartest move is sometimes to train nothing at all. Thirty seconds.',
    },
    {
      type: 'chat',
      kicker: 'Session 4 · The problem',
      title: '3:05 PM — Tanya’s team is typing menus by hand ⌨️',
      group: 'BhookLagi · partners',
      members: 'Tanya (city ops), Sameer (analyst), Riya (CTO), you',
      messages: [
        { from: 'Tanya', text: 'Six new partner menus arrived as images. Two are in Hindi. My team types every dish and price by hand.', time: '3:05 PM' },
        { from: 'Sameer', text: 'Last month someone typed an ₹18 roti as ₹180. Customers noticed before we did. 🙃', time: '3:06 PM' },
        { from: 'Riya', text: 'Please do not train a model for this. Reading text in images is a solved problem.', time: '3:08 PM' },
        { from: 'you', side: 'right', text: 'Vision reads the cards, Translation handles the Hindi ones, and we check every price against menu_items.', time: '3:10 PM' },
      ],
      side: { emoji: '🎯', title: 'By 4:30', text: 'Six menu cards turned into dish-and-price rows, the Hindi ones in English, checked against the real menu.' },
      notes: 'Sameer’s roti story is the point of the whole session: the goal is not "AI reads menus", it is "correct prices, checked". The ₹18 tandoori roti is really on the Hindi card from Basmati Dhaba Station, so students will meet it in the lab. Ask the room what Riya means by "a solved problem". Two minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 4 · The line-up',
      title: 'Four ready-made models, one API call each',
      reveal: true,
      cards: [
        { icon: 'vision', color: 'blue', title: 'Vision API', text: 'Reads text in images (OCR) and labels what is in a picture. Hindi is on its supported OCR language list.' },
        { icon: 'translate', color: 'green', title: 'Translation', text: '100+ languages, Hindi included. It can detect the source language when you do not name it.' },
        { icon: 'naturallanguage', color: 'yellow', title: 'Natural Language', text: 'Sentiment, entities and categories in text. Sentiment is a score from −1 to +1, plus a magnitude.' },
        { icon: 'documentai', color: 'purple', title: 'Document AI', text: 'Turns documents into structured data: key-value pairs, tables and entities, via processors.' },
      ],
      bottomNote: '🧠 No training data, no training time: you send a request and get an answer. That is PMLE section 1.2.',
      notes: 'Reveal one at a time and ask for a BhookLagi use for each before you show the card: menus, a Hindi help page, reviews, supplier invoices. The exam guide names Document AI, Vision and Translate explicitly under "industry-specific APIs". Magnitude trips people up — it is how strongly emotional the text is, positive or negative, so a mixed review can have a score near zero and a high magnitude. Four minutes.',
    },
    {
      type: 'flow',
      kicker: 'Session 4 · The picture',
      title: 'From a photo of a menu to rows you can query',
      reveal: true,
      nodes: [
        { emoji: '🖼️', label: 'Menu card', sub: 'PNG in the bucket' },
        { icon: 'vision', label: 'Vision OCR', sub: 'document text', hot: true },
        { icon: 'translate', label: 'Translation', sub: 'Hindi → English' },
        { icon: 'python', label: 'Parse', sub: 'dish + price per line' },
        { icon: 'bigquery', label: 'BigQuery', sub: 'one row per dish' },
        { emoji: '✅', label: 'Check', sub: 'vs menu_items' },
      ],
      edges: [{ label: 'gs:// URI' }, { label: 'text', hot: true }, { label: 'English' }, { label: 'rows' }, { label: 'JOIN' }],
      caption: '🎯 Two API calls do the clever part. Your code does the boring, important part: parsing and checking.',
      notes: 'Reveal left to right. The trap to name early: students think the pipeline ends at the OCR box. In a real company it ends at the check box — a JOIN against the prices you already trust, and a count of how many matched. This is the exact shape of Lab 3.4. Three minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 4 · Hands on',
      title: 'Read a Hindi menu card, then translate it',
      lang: 'python',
      file: 'Free Colab notebook',
      code: `from google.cloud import vision
from google.cloud import translate_v2 as translate

card = "gs://upes-de-shared/bhooklagi/menu-cards/menu-05-hi-R0041.png"

ocr = vision.ImageAnnotatorClient()
image = vision.Image()
image.source.image_uri = card
resp = ocr.document_text_detection(image=image)
text = resp.full_text_annotation.text
print(text)                   # dish names in Hindi, prices in rupees

tr = translate.Client()
lines = [l for l in text.splitlines() if l.strip()]
for r in tr.translate(lines, target_language="en"):
    print(r["detectedSourceLanguage"], r["input"], "→", r["translatedText"])`,
      callouts: [
        'document_text_detection is tuned for dense text like a menu. text_detection is for text in a photo, like a street sign.',
        'No language hint: Google’s docs say an empty hint usually works best, because the API detects the language itself.',
        'full_text_annotation.text is the whole card as one string. Pages, blocks, words and confidences are in there too.',
        'Translation Basic (v2) detects each line’s source language and tells you what it found.',
      ],
      notes: 'Run it live on the Hindi card first — the moment the Hindi text prints is the wow moment of the afternoon. Both calls are straight from Google’s own Python samples. The menu cards live in the shared bucket; the trainer uploads labs/data/menu-cards there before the day, and the lab guide has the exact path. If a student gets a permission error on the gs:// URI, it is the shared-bucket read role, not the API. Five minutes.',
    },
    {
      type: 'compare',
      kicker: 'Session 4 · OCR or Document AI?',
      title: 'Plain text, or structured data? Two different jobs',
      reveal: true,
      cols: [
        {
          emoji: '👁️', title: 'Vision OCR', sub: 'what does it say?', color: 'blue', mark: '•',
          points: [
            'Text from any image: menus, signs, labels',
            'Pages, blocks and words, with confidence',
            'You write the code that pairs dish and price',
            'Perfect for six menu cards today',
          ],
        },
        {
          emoji: '📄', title: 'Document AI', sub: 'what does it mean?', color: 'purple', mark: '•',
          points: [
            'Processors built for documents and forms',
            'Key-value pairs, tables and entities out',
            'Specialised processors, e.g. for invoices',
            'Custom extractors for your own layouts',
          ],
        },
      ],
      verdict: '🏆 A few images with a simple layout: Vision OCR plus a little Python. Thousands of forms or invoices: Document AI.',
      notes: 'Google describes Document AI as turning unstructured documents into structured data; all processors extract text and layout, and some go further to key-value pairs and entities. Ask: if BhookLagi gets 3,000 supplier invoices a month, which one? Document AI, because you want the total and the GST number as fields, not a wall of text. Three minutes.',
    },
    {
      type: 'picker',
      kicker: 'Session 4 · API or train?',
      title: 'Call an API, or train your own? Shout it out 🙋',
      rows: [
        { emoji: '📋', scenario: 'Read the text on every new partner’s menu card', answer: 'Vision API (OCR)', icon: 'vision', why: 'Already solved' },
        { emoji: '🌐', scenario: 'Show the help centre in Hindi as well as English', answer: 'Translation API', icon: 'translate', why: 'Already solved' },
        { emoji: '⏱️', scenario: 'Predict delivery minutes from BhookLagi’s own orders', answer: 'Train your own', icon: 'agentplatform', why: 'Only you have this data' },
        { emoji: '🧾', scenario: 'Pull the total, date and GST number from supplier invoices', answer: 'Document AI', icon: 'documentai', why: 'Structured fields' },
        { emoji: '🛵', scenario: 'Spot BhookLagi’s own delivery bag in rider photos', answer: 'Train: AutoML image', icon: 'automl', why: 'Your own labels' },
      ],
      notes: 'The rule to teach: if the task is generic — reading, translating, detecting sentiment — somebody has already trained a better model than you could. If the labels or the data are yours alone, you train. Row five is the fun argument: a generic API can find "a bag", but only your labelled photos teach it "our bag". Four minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 4 · A real company',
      title: 'Hi Translate: OCR plus translation, at app scale',
      cols: 3,
      cards: [
        { emoji: '🌏', color: 'red', title: 'The problem', text: 'A startup whose apps translate text, voice and images, popular in multilingual countries including India, Bangladesh and Nigeria.' },
        { icon: 'vision', color: 'blue', title: 'What they did', text: 'Translation API as the backbone, Speech-to-Text for voice, and Cloud Vision OCR so a photo of a document can be translated.' },
        { emoji: '📈', color: 'green', title: 'What happened', text: 'After moving to Google Cloud, the languages in their apps went from 66 to 108, including 80% of minor languages in India.' },
      ],
      bottomNote: '🧠 The idea you just met: for a generic task, calling an API beats training. Same shape as Lab 3.4.',
      source: 'Google Cloud customer story · cloud.google.com/customers/hi-translate',
      notes: 'All three facts are from Google’s published customer story; the numbers are the company’s own claims, quoted exactly. The link to Lab 3.4 is direct: they use Vision OCR to pull text out of a photo and Translation to turn it into another language, which is what students do with the Hindi menu cards. Ask: why would a small startup not train its own translation models? Three minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 4 · How it breaks',
      title: 'Four ways ready-made AI trips you up 🪤',
      reveal: true,
      items: [
        { emoji: '🗣️', bold: 'Hinglish is not Hindi.', text: 'Natural Language sentiment does not list Hindi, and Hinglish is Hindi in Latin letters. Test before you trust it.' },
        { emoji: '📐', bold: 'Layout scrambles the order.', text: 'OCR may read every dish name first and every price after. Your parser has to pair them up.' },
        { emoji: '🍛', bold: 'Literal translations.', text: 'A dish name can come back translated word by word. A glossary in the Advanced edition pins your terms.' },
        { emoji: '🔒', bold: 'Sending what you should not.', text: 'Every call sends data to another service. Never send phone numbers or UPI IDs because it is convenient.' },
      ],
      side: { dark: true, emoji: '✅', title: 'Check against the truth', text: 'For menus, the truth is menu_items.csv. Count how many prices match before you call it done.' },
      notes: 'The first bullet sets up the bonus lab. On Google’s Natural Language language page (checked 18 Sep 2026) Hindi appears only under text moderation, not sentiment — so Hinglish reviews are a genuine open question, and students find out for themselves. Glossaries are an Advanced (v3) feature: a custom dictionary so a term is translated the way you want. Three minutes.',
    },
    {
      type: 'poll',
      kicker: '🙋 This or that?',
      title: 'The Hindi card says Shahi Paneer. What will Translate return?',
      left: { emoji: '🧀', title: 'Royal cottage cheese', text: 'It translates the words, because that is its job. Technically correct, and nobody would order it.' },
      right: { emoji: '🍛', title: 'Shahi Paneer', text: 'It keeps the dish name, because that is what people call it. What a customer expects to see.' },
      answer: '🏆 Run it and see. The lab checks every row against menu_items.csv, and if names come back literal, a glossary fixes it.',
      notes: 'Hands up for each side. Be honest that you do not know which one they will get — machine translation of food names varies, and that is exactly why the lab checks every row instead of trusting the output. Whatever comes back, it becomes a good discussion of glossaries and of why the check step exists. Two minutes, then the lab.',
    },
    {
      type: 'lab',
      id: 'ML 3.4',
      title: 'Read the menu card',
      minutes: 40,
      level: 'Core',
      build: [
        { emoji: '🖼️', label: '6 cards' },
        { icon: 'vision', label: 'OCR' },
        { icon: 'translate', label: 'Translate' },
        { icon: 'bigquery', label: 'Rows' },
        { emoji: '✅', label: 'Check' },
      ],
      steps: [
        'List the six menu cards in the shared bucket',
        'OCR every card with document_text_detection',
        'Translate the two Hindi cards into English',
        'Parse each card into dish name and price',
        'Load the rows into bhooklagi_$ME, JOIN to menu_items',
        'Count the prices that match, then fix the misses',
      ],
      done: 'your table has one row per dish from all six cards, and you know how many prices match menu_items.',
      guide: 'labs/ml/day3/lab-3.4-read-the-menu-card',
      notes: 'The APIs are enabled once by the trainer before the day, so nobody should see "API not enabled" — if they do, it is the project, not the student. The slow part is parsing, not the API calls; the solution folder has a parser, and mentors should point at it after ten minutes of struggle. Keep the loops bounded: six images and two translations, no more. Fast finishers: try text_detection instead and compare. 40 minutes.',
    },

    // ---------------------------------------------------------------- WRAP
    {
      type: 'quiz',
      kicker: '⚡ End of day quiz',
      question: 'Your model beats AutoML on the validation week but loses on the test week. What do you tell Riya?',
      options: [
        'Mine wins — validation is what I tuned on',
        'AutoML wins on the honest test. Say so.',
        'Re-split the data until mine wins',
        'Report the average of both weeks',
      ],
      answer: 1,
      explain: 'The test week is the honest exam, so report it as it is. Then ask why yours dropped — it may have overfitted to the validation week.',
      notes: 'This one pulls Sessions 2 and 3 together. Vote before revealing; option C gets laughs, and it is worth saying that people do it in real jobs without noticing. The lesson is professional honesty: Riya trusts the engineer who reports the losing number. Two minutes.',
    },
    {
      type: 'grid',
      kicker: 'Day 3 · Toolbox',
      title: 'Everything you touched today',
      items: [
        { icon: 'agentplatform', name: 'Colab Enterprise', text: 'Managed notebooks that switch themselves off (we used free Colab)' },
        { emoji: '🐼', name: 'pandas', text: 'Query to DataFrame, describe, group, plot' },
        { emoji: '🧠', name: 'scikit-learn', text: 'Pipelines, trees, a date split, MAE' },
        { icon: 'agentplatform', name: 'Experiments', text: 'Runs, parameters and metrics, compared' },
        { icon: 'automl', name: 'AutoML', text: 'A strong baseline nobody had to tune', highlight: true },
        { icon: 'vision', name: 'Vision OCR', text: 'Text out of menu card images' },
        { icon: 'translate', name: 'Translation', text: 'Hindi into English, source detected' },
        { icon: 'naturallanguage', name: 'Natural Language', text: 'Sentiment scores, in the bonus lab' },
      ],
      notes: 'Rapid recall: point at a tile, a student gives one sentence about when to use it. Do all eight in ninety seconds. Mention that Google Skills (formerly Cloud Skills Boost) has free self-paced labs for most of these if they want to keep going tonight. Two minutes.',
    },
    {
      type: 'lab',
      id: 'ML 3.5',
      title: 'What are customers saying?',
      minutes: 30,
      level: 'Bonus',
      optional: true,
      build: [
        { emoji: '💬', label: 'Reviews' },
        { icon: 'naturallanguage', label: 'Sentiment' },
        { emoji: '⭐', label: 'vs stars' },
        { emoji: '🗣️', label: 'Hinglish' },
      ],
      steps: [
        'Load reviews.csv from the shared bucket into pandas',
        'Score a small sample of English reviews for sentiment',
        'Plot the sentiment score against the star rating',
        'Try the same on Hinglish reviews. What happens?',
        'Find reviews where the stars and the score disagree',
      ],
      done: 'you can show where sentiment agrees with the stars, where it does not, and what Hinglish does to it.',
      guide: 'labs/ml/day3/lab-3.5-what-are-customers-saying',
      notes: 'For fast finishers; everyone else can take it home. Keep the loop bounded to a small sample — never all 4,000 reviews in a loop on the shared project. 34.4% of the reviews are Hinglish and Hindi is not on the Natural Language sentiment list, so the Hinglish results are the experiment: let students discover what happens rather than telling them. Remind them that two-star reviews are rare (250 of 4,000), so "negative" is a small class. 30 minutes.',
    },
    {
      type: 'recap',
      title: 'Day 3 done. You know when to build, and when not to. 🎉',
      reveal: true,
      points: [
        'Explore BigQuery data in a Colab notebook and fit a scikit-learn pipeline',
        'Log runs to Experiments and spot overfitting from the train–validation gap',
        'Compare your model with AutoML fairly: same test rows, same metric',
        'Pick a model type — ARIMA, trees, DNN or LLM — for the question in front of you',
        'Read a Hindi menu card with Vision OCR and Translation, and check it against the truth',
      ],
      exam: [
        '§1.1 AutoML on Agent Platform',
        '§1.2 AI APIs and Model Garden',
        '§2.2 Notebooks · §2.3 Experiments',
        '§3.1 Choosing model type and product',
      ],
      examName: 'Google Cloud Professional Machine Learning Engineer',
      next: 'Day 4 — ship it: register your model, put it live on Cloud Run, and build a pipeline that retrains it.',
      notes: 'Reveal the five points one by one and let them feel how much ground they covered. The exam corner lists real section numbers from the PMLE guide dated 1 June 2026 — point them at the official guide and never promise an exam result. Finish on tomorrow’s hook: Kabir wants the model in the app, not in a notebook. Three minutes.',
    },
  ],
};
