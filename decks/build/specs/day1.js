// DAY 1 — "Cloud, data and AI: the big picture"  (shared by the Data Engineering and ML tracks)
// v2 (18 Sep 2026): 5-day, two-track program. Day 1 is shared; Days 2–5 split into DE and ML (PROGRAM.md §3–5).
// Baseline: Google's Big Data and Machine Learning Fundamentals, rebuilt our way.
// Numbers: labs/data/DATA-FACTS.json only. Product names: PROGRAM.md §7 (see the rename table in Session 1).
// Exam corner: PDE section names from research/official-google-content-2026-09-17.md §4;
// PMLE section numbers from research/pmle-exam-guide-2026-09-18.txt (guide as of 1 Jun 2026).
// Free-tier and price figures are deliberately NOT quoted — the slides point at cloud.google.com/free.
// Real-company slides: one per session, each from a page actually opened on 18 Sep 2026 (URL in `source`).
module.exports = {
  meta: {
    day: 1,
    file: 'Day1-Cloud-Data-and-AI',
    title: 'Cloud, data and AI: the big picture',
    footer: 'Google Cloud Bootcamp · UPES Dehradun × 360 Digital Transformation',
    brandLine: 'UPES Dehradun × 360 Digital Transformation · October 2026',
  },
  slides: [
    // ---------------------------------------------------------------- opening
    {
      type: 'cover',
      pill: 'DAY 1',
      pill2: 'SHARED · DE + ML',
      title: 'Data everywhere.\nNobody knows\nwhat it says.',
      subtitle: 'One shared day for both tracks: cloud basics, where data lives, pipelines, and a model in plain SQL',
      icons: ['shell', 'iam', 'storage', 'bigquery', 'datastudio', 'agentplatform'],
      stickers: ['🥡 BhookLagi', '🧪 5 labs'],
      notes: 'Do not start with a definition of cloud computing. Start with the job: from this morning every one of you is one of BhookLagi’s first interns, and by 5 PM you will have a bucket, a table, a dashboard and a prediction. Say clearly that today is shared — from tomorrow the room splits into the Data Engineering track and the Machine Learning track for four days, and everything today is the floor both tracks stand on. Ninety seconds, then straight into the chat slide.',
    },
    {
      type: 'chat',
      kicker: 'Session 1 · The problem',
      title: '9:12 AM — your first morning at BhookLagi 😅',
      group: 'BhookLagi · founders',
      members: '',
      messages: [
        { from: 'Kabir', text: 'Welcome! Investor call on Friday: which area makes us money, which one loses it? Also, can we do AI? 🙏', time: '9:12 AM' },
        { from: 'Tanya', text: 'My riders say Bidholi goes mad on match nights. I have no proof. Only WhatsApp screenshots.', time: '9:14 AM' },
        { from: 'Riya', text: 'Menu is a spreadsheet. Orders are 31 CSV files. Riders are on someone’s laptop. Nobody can query any of it.', time: '9:15 AM' },
        { from: 'you', side: 'right', text: 'Give me today. One bucket, one table, one dashboard, and one model that predicts late deliveries.', time: '9:21 AM' },
      ],
      side: { emoji: '🎯', title: 'By 5 PM today', text: 'Every ask in this chat gets answered today, with things you built yourself.' },
      notes: 'Read it out loud in character — Kabir (CEO) panicking, Riya (CTO) flat and technical, Tanya (city ops) practical; "you" is the new intern, i.e. every student in the room. Then ask: aapke ghar pe bhi koi Kabir hai? Laughter, then the point: every ask in that chat is a real job in a real company — a bucket, a table, a dashboard, a model — and those are today’s four labs. Keep coming back to this slide after each lab. Three minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Day 1 · Ground rules',
      title: 'Before anything else: this story is made up 🎭',
      reveal: true,
      items: [
        { emoji: '🎭', bold: 'It is fiction.', text: 'BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is generated, not real.' },
        { emoji: '📄', bold: 'Real data is credited.', text: 'Where we use real public data, it is credited on the slide. Today that is Google Trends, in the bonus lab.' },
        { emoji: '🧪', bold: 'Generated on purpose.', text: 'A fixed seed means every number in every lab guide is exactly what you will see on your own screen.' },
        { emoji: '🔒', bold: 'Treat it as real anyway.', text: 'The phone numbers and UPI IDs are fake, but on Day 5 both tracks protect them as if they were not.' },
      ],
      side: { dark: true, emoji: '🏏', title: 'One more thing', text: 'The DPL is our invented league. Six Uttarakhand teams, no real players, no real ball-by-ball data.' },
      notes: 'Thirty seconds, but do not skip it — it is the honesty slide and it also teaches a habit. Say plainly: generated data, fixed seed, so your screen matches the guide; real public data always gets a credit line. The Day 5 line is true for both tracks: the DE track masks phone numbers (DE 5.2) and the ML track keeps personal data out of the Gemini bot (ML 5.2). Ask them to notice the credit line on the Google Trends lab later. One minute.',
    },
    {
      type: 'stats',
      kicker: 'Day 1 · What you inherit',
      title: 'The data already sitting on your plate',
      stats: [
        { emoji: '📦', value: '78,764', label: 'Orders in May 2026', sub: '31 daily CSV files, 1–31 May, including 8 DPL match days and the final on 31 May.', color: 'red' },
        { emoji: '💰', value: '₹3.96 cr', label: 'Order value that month', sub: 'This is the number Kabir wants split by area and by restaurant before Friday.' },
        { emoji: '🐌', value: '19.2%', label: 'Deliveries that ran late', sub: 'Almost one in five. By 4 PM today you will have a model that guesses which ones.', color: 'green' },
      ],
      source: 'BhookLagi and the DPL are made up for this workshop; the order data is generated, not real. Measured facts: labs/data/DATA-FACTS.json',
      notes: 'Say all three numbers out loud — they come back in every lab today. Ask: with 78,764 rows, would you open this in Excel? Somebody will say yes; ask what happens at 78 million. That gap is the whole reason this bootcamp exists. Two minutes.',
    },
    {
      type: 'agenda',
      kicker: 'Day 1 · Plan',
      title: 'Four sessions, four labs, one bonus if you are fast',
      items: [
        { time: '9:00', title: 'Why cloud, why data', sub: 'Projects, IAM, regions, APIs, Cloud Shell, billing', lab: 'Lab 1.1 · 35 min' },
        { time: '10:30', kind: 'break', title: 'Chai break' },
        { time: '10:45', title: 'Where data lives', sub: 'Seven stores · lake, warehouse, lakehouse · BigQuery', lab: 'Lab 1.2 · 40 min' },
        { time: '12:15', kind: 'lunch', title: 'Lunch' },
        { time: '1:15', title: 'From data to decisions', sub: 'Pipelines, batch vs streaming, both tracks’ maps', lab: 'Lab 1.3 · 40 min' },
        { time: '2:45', kind: 'break', title: 'Chai break' },
        { time: '3:00', title: 'AI on Google Cloud', sub: 'Pre-trained APIs, BigQuery ML, AutoML, the workflow', lab: 'Lab 1.4 · 45 min' },
        { time: '4:30', title: 'Quiz, recap, pick your track', sub: 'Bonus: what is India searching for? (Google Trends)', lab: 'Lab 1.5 · bonus', kind: 'optional' },
      ],
      notes: 'Keep to the clock: labs start on time even if the theory is not finished, because the lab is the part they remember. Point out that every session ends with something running on their own screen. Tell the future ML engineers that Sessions 1–3 are the plumbing every model sits on — training data lives in these exact buckets and tables — and Session 4 is a preview of their track. Tell the future data engineers that Session 4 is who their tables are for. One minute.',
    },

    // ---------------------------------------------------------------- SESSION 1
    {
      type: 'section',
      num: '01',
      title: 'Why cloud, why data',
      subtitle: 'Six words, one shared project, and your first commands. By the break you will own a bucket in Mumbai.',
      time: '9:00 – 10:30',
      emoji: '☁️',
      icons: ['shell', 'iam', 'storage'],
      notes: 'Session 1 opener. Set the promise: no slides about virtualisation history, just the six words that unlock everything else. Thirty seconds, then move.',
    },
    {
      type: 'compare',
      kicker: 'Session 1 · Why cloud',
      title: 'Why cloud? Because Riya refuses to buy a server.',
      reveal: true,
      cols: [
        {
          emoji: '🏢', title: 'Your own server', sub: 'in the office cupboard', color: 'ink', mark: '•',
          points: [
            'Pay up front, and guess the size now',
            'Order it, wait weeks, rack it, cable it',
            'Final night? Too small. Tuesday? Too big',
            'Somebody has to patch it at 2 AM',
            'It dies with the building',
          ],
        },
        {
          emoji: '☁️', title: 'Somebody else’s', sub: 'rented by the second', color: 'red', mark: '•',
          points: [
            'Pay for what you actually used',
            'Create it now, delete it when you are done',
            'Grows for final night, shrinks on Tuesday',
            'Google patches it while you sleep',
            'Lives in Mumbai, or Delhi, or Iowa',
          ],
        },
      ],
      verdict: '🏆 Cloud is not magic. It is somebody else’s computer, rented by the second, with an API in front of it.',
      notes: 'Reveal the left column first and let them feel how painful it is. Ask who has waited for a college lab machine to be free — same problem, smaller. The one line that matters is the verdict: an API in front of it. Everything today is that API. Four minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 1 · Vocabulary',
      title: 'Six words and Google Cloud stops being scary',
      reveal: true,
      cards: [
        { emoji: '📦', color: 'blue', title: 'Project', text: 'A box with a name, an ID and a bill. Every resource you create lives in exactly one project.' },
        { icon: 'billing', color: 'green', title: 'Billing account', text: 'The thing that pays. It is attached to the project — which is why a project with no billing does nothing.' },
        { icon: 'iam', color: 'red', title: 'IAM role', text: 'A bundle of permissions. You grant a role to somebody on a resource. Never permission by permission.' },
        { emoji: '🤖', color: 'purple', title: 'Service account', text: 'A login for code, not for a human. Your pipeline is a user too, and it needs the smallest role.' },
        { emoji: '🌏', color: 'yellow', title: 'Region', text: 'Where the bytes physically sit. Ours is asia-south1, Mumbai. Data does not teleport between regions.' },
        { emoji: '🔌', color: 'ink', title: 'API', text: 'Every service is off until you enable its API. Half of all “it does not work” is a disabled API.' },
      ],
      bottomNote: '🧠 Everything else today is one of these six words wearing a costume.',
      notes: 'Reveal one card at a time and give a one-line BhookLagi example for each: the project is upes-de-lab-2026, the region is Mumbai because our customers are in Doon. Ask them to guess what a service account is before you reveal it — most say "a Google account", which is close enough to build on. Six minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 1 · One door',
      title: 'Console, Cloud Shell, your code — all the same API',
      groups: [{ x: 9.05, y: 1.88, w: 2.5, h: 4.67, label: 'Your project', fill: 'FBFAF8' }],
      nodes: [
        { id: 'console', x: 1.9, y: 2.4, w: 2.0, h: 1.3, emoji: '🖥️', label: 'Console', sub: 'you click' },
        { id: 'shell', x: 1.9, y: 4.15, w: 2.0, h: 1.3, icon: 'shell', label: 'Cloud Shell', sub: 'gcloud, bq' },
        { id: 'code', x: 1.9, y: 5.9, w: 2.0, h: 1.3, icon: 'python', label: 'Your code', sub: 'client library' },
        { id: 'api', x: 5.9, y: 4.15, w: 2.3, h: 1.9, emoji: '🔌', label: 'The API', sub: 'one way in', hot: true },
        { id: 'bq', x: 10.3, y: 2.55, w: 1.9, h: 1.3, icon: 'bigquery', label: 'BigQuery', sub: 'datasets' },
        { id: 'gcs', x: 10.3, y: 4.15, w: 1.9, h: 1.3, icon: 'storage', label: 'Cloud Storage', sub: 'buckets' },
        { id: 'iam', x: 10.3, y: 5.75, w: 1.9, h: 1.3, icon: 'iam', label: 'IAM', sub: 'who may do what' },
      ],
      edges: [
        { from: 'console', to: 'api', label: 'clicks' },
        { from: 'shell', to: 'api', label: 'gcloud', hot: true },
        { from: 'code', to: 'api', label: 'REST' },
        { from: 'api', to: 'bq' },
        { from: 'api', to: 'gcs' },
        { from: 'api', to: 'iam' },
      ],
      stickers: [{ x: 4.7, y: 5.75, w: 3.1, text: 'Learn the API once. The Console is a nice hat on top.', fontSize: 11, rotate: -3 }],
      notes: 'This is the slide that stops the Console feeling like magic. Say it plainly: when you click "Create bucket", the Console calls the same API your Python calls. That is why we teach gcloud — it is the shortest path to the real thing, and it is what you can put in a script. Ask which of the three doors is easiest to repeat tomorrow. Four minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 1 · Real company',
      title: 'Real company: the game that got 50× the players 🎮',
      cards: [
        { emoji: '😬', color: 'red', title: 'The problem', text: 'For the Pokémon GO launch, Niantic planned for 1× player traffic, with 5× as the worst case. Players brought 50× — ten times the worst case.' },
        { emoji: '🛠️', color: 'blue', title: 'What they did', text: 'The game ran on Google Kubernetes Engine (GKE). Google’s reliability engineers added capacity on Niantic’s behalf to stay ahead of the growth.' },
        { emoji: '💡', color: 'green', title: 'The idea you just met', text: 'Nobody guesses the size right. Rent capacity when the crowd arrives, hand it back when it leaves. A cupboard server cannot do that.' },
      ],
      bottomNote: '🥡 BhookLagi’s version: a normal evening peaks at 254 orders/hour. DPL final night hits 1,212.',
      source: 'Google Cloud blog, 2016 · cloud.google.com/blog/products/containers-kubernetes/bringing-pokemon-go-to-life-on-google-cloud',
      notes: 'Source: the Google Cloud blog post "Bringing Pokémon GO to life on Google Cloud" by Luke Stone, 30 Sep 2016 — read it once before class. Ask first: who played it in 2016? Then read the numbers slowly — planned 1×, feared 5×, got 50×. Ask the room what would have happened with servers bought in advance. Stick to what the post says: GKE ran the game logic and Google added capacity; do not add details it does not contain. Link back to the bottom line — our final night is the same problem at Dehradun size. Three minutes.',
    },
    {
      type: 'picker',
      kicker: 'Session 1 · Least privilege',
      title: 'Who gets what? Shout before the arrow moves 🙋',
      rows: [
        { emoji: '👨‍💻', scenario: 'Sameer only needs to read the orders table and run queries', answer: 'BigQuery Data Viewer', icon: 'bigquery', why: 'Read, plus Job User' },
        { emoji: '🤖', scenario: 'A nightly script loads CSV files into your dataset', answer: 'A service account', icon: 'iam', why: 'Code gets its own login' },
        { emoji: '🪣', scenario: 'Your loader writes only into upes-de-$ME-raw, nowhere else', answer: 'Storage Object Admin', icon: 'storage', why: 'On one bucket only' },
        { emoji: '📊', scenario: 'Tanya wants to open one dashboard, and nothing else', answer: 'Access to the report', icon: 'datastudio', why: 'No project role at all' },
        { emoji: '😬', scenario: 'A teammate says “just make me Owner, it will be faster”', answer: 'No. Ask what they do', icon: 'iam', why: 'Then grant that' },
      ],
      notes: 'Let them shout answers before each reveal — the last row always gets a laugh, and it is the one that matters. Teach the phrase: least privilege means the smallest role, on the smallest resource, for the shortest time. Mention that roles are granted on a resource, not globally, which is why row three is a bucket and not the project. Five minutes.',
    },
    {
      type: 'meme',
      variant: 'flags',
      kicker: '😂 Meme break · IAM edition',
      title: 'Rate your future employer’s cloud project',
      red: [
        'Everyone is Owner “just for now”',
        'A service account key sitting in the repo',
        'One project for prod, staging and demos',
        'Nobody knows who pays the bill',
      ],
      green: [
        'Roles granted per dataset and per bucket',
        'Service accounts with one job each',
        'A budget alert that emails a real human',
        'A cleanup step at the end of every job',
      ],
      notes: 'Ten seconds of fun, then one serious line: you will see every red flag on this slide in your first job, and now you know they are red. Ask if anyone has seen a key committed to GitHub — usually one honest hand. Ninety seconds.',
    },
    {
      type: 'table',
      kicker: 'Session 1 · Reference',
      title: 'Half of these products were renamed in 2026 📸',
      columns: ['What Google calls it now', 'What the tutorials say', 'What the CLI still says'],
      rows: [
        ['Managed Service for Apache Airflow', 'Cloud Composer', 'gcloud composer'],
        ['Managed Service for Apache Spark', 'Dataproc', 'gcloud dataproc'],
        ['Knowledge Catalog', 'Dataplex', 'gcloud dataplex'],
        ['Data Studio', 'Looker Studio', 'lookerstudio.google.com'],
        ['Gemini Enterprise Agent Platform', 'Vertex AI', 'gcloud ai · google-cloud-aiplatform'],
        ['Cloud Run functions', 'Cloud Functions', 'gcloud functions deploy'],
        ['Sensitive Data Protection', 'Cloud DLP', 'gcloud dlp · dlp.googleapis.com'],
      ],
      note: '📸 Also renamed: Lakehouse (BigLake) · BigQuery sharing (Analytics Hub) · Google Skills (Cloud Skills Boost). Data Catalog shut down 1 Jun 2026.',
      notes: 'Tell them to photograph this one — it is the slide that stops them thinking our material is wrong. Say each one the long way once: "Managed Service for Apache Airflow, which every tutorial on the internet calls Cloud Composer". The third column is the punchline: the command line has not caught up, so gcloud composer is still correct — and for the ML track, the Python package is still google-cloud-aiplatform, code still says import vertexai, and the CLI is gcloud ai. Say that once here so nobody thinks the material is wrong later. Three minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 1 · Our lab setup',
      title: 'Our one shared project, and who pays for it 💳',
      items: [
        { emoji: '1️⃣', bold: 'One project.', text: 'upes-de-lab-2026, owned and paid for by 360DT. You need no credit card all week.' },
        { emoji: '🏷️', bold: 'Your handle, $ME.', text: 'Your lowercase roll number, in every name you create — or you collide with a classmate.' },
        { emoji: '📚', bold: 'Shared, read-only.', text: 'The shared dataset and the upes-de-shared bucket already hold all the BhookLagi data.' },
        { emoji: '🔔', bold: 'A budget is an alarm, not a brake.', text: 'It emails a human when spend crosses a line. Only quotas and limits stop anything.' },
        { emoji: '🧹', bold: 'Cleanup, always.', text: 'Resources keep charging while you sleep. Every lab ends by deleting what it made.' },
      ],
      side: { emoji: '🎁', title: 'There is a free tier', text: 'Enough to keep learning on your own account later. Check today’s limits at cloud.google.com/free — never trust a price on a slide.' },
      notes: 'Make them write their own $ME on paper now, in lowercase, before Lab 1.1 — this saves ten minutes of confusion later. Their names follow one pattern: dataset bhooklagi_$ME, buckets upes-de-$ME-raw and upes-de-$ME-clean. Say why bucket names are global and dataset names are not, and that the shared dataset is read-only on purpose so nobody can break the class. The ML track uses the same handle and the same two buckets, so nobody learns a second scheme. Be honest that we deliberately put no prices on slides, because they change and a wrong price is worse than none; the line that lands is "a budget is a letter, not a brake". Four minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 1 · Hands on',
      title: 'Your first four commands, in the browser',
      lang: 'bash',
      file: 'Cloud Shell',
      code: `# 1. who am I, and where am I working?
gcloud auth list
gcloud config set project upes-de-lab-2026
gcloud config set compute/region asia-south1

# 2. your own bucket (bucket names are global, so $ME matters)
gcloud storage buckets create gs://upes-de-$ME-raw \\
  --location=asia-south1 --uniform-bucket-level-access

# 3. put the BhookLagi menu into it
gcloud storage cp menu_items.csv gs://upes-de-$ME-raw/menu/

# 4. your dataset, then look at what you are allowed to see
bq --location=asia-south1 mk -d bhooklagi_$ME
bq ls`,
      callouts: [
        'Cloud Shell is a free Linux machine in the browser with gcloud and bq already installed. Nothing to set up.',
        '$ME is your lowercase roll number. Bucket names are unique across the whole planet, not just our project.',
        'Uniform bucket-level access means permissions live on the bucket, not on every single file. Always use it.',
        'bq is a separate command from gcloud, and it needs its own --location. This trips up everybody once.',
      ],
      notes: 'Type these live, slowly, and let them follow along — do not paste. The two errors you will see in the room are a missing region and a bucket name that someone else already took; both are in the guide. Ask what happens if they forget --location on bq: the dataset lands in the US and every later join against the Mumbai data fails — in both tracks. Six minutes.',
    },
    {
      type: 'lab',
      id: '1.1',
      title: 'Hello Cloud: your project, your bucket, your first query',
      minutes: 35,
      level: 'Beginner',
      build: [
        { icon: 'shell', label: 'Cloud Shell' },
        { icon: 'storage', label: 'Bucket' },
        { icon: 'iam', label: 'IAM' },
        { icon: 'bigquery', label: 'First bq' },
      ],
      steps: [
        'Open Cloud Shell and check which account you are',
        'Set project upes-de-lab-2026 and region asia-south1',
        'Create gs://upes-de-$ME-raw with uniform access',
        'Upload the BhookLagi menu file into menu/',
        'Open IAM and find the role that let you do that',
        'Run bq ls, then query one row from shared',
      ],
      done: 'gcloud storage ls shows your menu file, and bq ls lists a dataset with your name on it.',
      guide: 'labs/day1/lab-1.1-hello-cloud',
      notes: 'Walk the room in the first five minutes — that is when the region and bucket-name errors appear. Mentors should refuse to type for students; point at the guide instead. Fast finishers: ask them to find their own role in the IAM page and explain what it does not let them do. Call time at 30 minutes so everybody reaches the last step. 35 minutes.',
    },

    // ---------------------------------------------------------------- SESSION 2
    {
      type: 'section',
      num: '02',
      title: 'Where data lives',
      subtitle: 'Seven places to put data, three words for the big containers, and one engine that made “scan it all” affordable.',
      time: '10:45 – 12:15',
      emoji: '🗄️',
      icons: ['storage', 'cloudsql', 'bigquery'],
      notes: 'Session 2 opener. Warn them this session has the most new product names of the whole week, and that nobody is expected to memorise all seven — only to know which question each one answers. Thirty seconds.',
    },
    {
      type: 'chat',
      kicker: 'Session 2 · The problem',
      title: '10:50 AM — so where is our data, actually? 🤷',
      group: 'BhookLagi · eng',
      members: '',
      messages: [
        { from: 'Sameer', text: 'Menu prices? A Google Sheet three people edit. Last month’s orders? A Drive folder called FINAL_v3.', time: '10:50 AM' },
        { from: 'Riya', text: 'Live orders sit in the app database. Query that and checkout slows down, and then Kabir calls me.', time: '10:51 AM' },
        { from: 'Tanya', text: 'Rider locations are in Firebase. I do not know what Firebase is.', time: '10:52 AM' },
        { from: 'you', side: 'right', text: 'So: one copy of everything in Cloud Storage, one queryable copy in BigQuery. Nobody touches the app database again.', time: '10:56 AM' },
      ],
      side: { emoji: '🧭', title: 'The rule', text: 'Never run analytics on the database that takes the orders. Copy it somewhere built for questions.' },
      notes: 'Every student has lived the FINAL_v3 folder, so let them laugh at it. Then ask the serious question: why does querying the app database slow down checkout? Get them to the idea that one machine cannot serve customers and answer Kabir at the same time. That single idea is why warehouses exist. Three minutes.',
    },
    {
      type: 'grid',
      kicker: 'Session 2 · The line-up',
      title: 'Seven places to put data. Pick on purpose, not by habit.',
      cols: 3,
      sticker: { x: 5.4, y: 5.62, w: 6.9, h: 0.85, text: '🎯 This week you live in two of these: Cloud Storage and BigQuery. Know the other five on sight.', rotate: -2, fontSize: 15 },
      items: [
        { icon: 'storage', name: 'Cloud Storage', text: 'Any file, any size. The lake. Cheap and gloriously dumb.' },
        { icon: 'cloudsql', name: 'Cloud SQL', text: 'Managed MySQL or Postgres. Your app’s own database.' },
        { emoji: '🐘', name: 'AlloyDB', text: 'Postgres, tuned hard. Heavy transactions, some analytics.' },
        { icon: 'spanner', name: 'Spanner', text: 'SQL that scales worldwide and does not go down.' },
        { icon: 'bigtable', name: 'Bigtable', text: 'Enormous key-value writes. Sensors, clicks, GPS pings.' },
        { icon: 'firestore', name: 'Firestore', text: 'Documents that sync to phones. Rider app state.' },
        { icon: 'bigquery', name: 'BigQuery', text: 'Questions over billions of rows. The warehouse.', highlight: true },
      ],
      notes: 'Do not lecture all seven. Give one sentence each and spend your time on the two they will actually use this week: Cloud Storage and BigQuery. Tell the future ML engineers that their training data will come out of exactly these boxes, and that a feature table is just a BigQuery table with a boring name. Mention that Spanner and Bigtable are slides-only this week — we never spin them up on a shared project. Five minutes.',
    },
    {
      type: 'picker',
      kicker: 'Session 2 · Your turn',
      title: 'Which one would you pick? Shout it out 🙋',
      rows: [
        { emoji: '🧾', scenario: 'Checkout must write an order and never, ever lose it', answer: 'Cloud SQL', icon: 'cloudsql', why: 'Transactions' },
        { emoji: '📈', scenario: 'Kabir wants May revenue by area across 78,764 orders', answer: 'BigQuery', icon: 'bigquery', why: 'Scan a lot, fast' },
        { emoji: '📍', scenario: 'Every rider’s GPS ping, all day, for the next five years', answer: 'Bigtable', icon: 'bigtable', why: 'Write-heavy keys' },
        { emoji: '📱', scenario: 'The rider app must work in a basement and sync later', answer: 'Firestore', icon: 'firestore', why: 'Offline sync' },
        { emoji: '🎬', scenario: 'A huge promo video the marketing intern just exported', answer: 'Cloud Storage', icon: 'storage', why: 'It is a file' },
      ],
      notes: 'This is the exam skill in miniature: read the sentence, spot the giveaway word. Teach them the giveaways — "never lose it" means transactions, "by area across all orders" means analytics, "every ping forever" means a key-value store. If somebody argues for BigQuery on row one, let them, then ask what happens when the customer refreshes the page. Five minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 2 · Real company',
      title: 'Real company: ShareChat picks a store for each job 🗂️',
      cards: [
        { emoji: '😬', color: 'red', title: 'The problem', text: 'An Indian social app with 160M+ monthly users in 15 languages. Like many startups, it over-provisioned servers and storage for unpredictable traffic.' },
        { emoji: '🛠️', color: 'blue', title: 'What they did', text: 'Moved to Google Cloud and split the work: Pub/Sub for data pipelines, BigQuery for analytics, Spanner for real-time app serving, Bigtable for less-indexed data.' },
        { emoji: '💡', color: 'green', title: 'The idea you just met', text: 'No single database does everything. Pick each store for the question it answers. Google’s story reports 30% lower cost with Spanner.' },
      ],
      bottomNote: '🧠 Same move as the picker you just did — just with 160 million users watching.',
      source: 'Google Cloud customer story · cloud.google.com/customers/sharechat',
      notes: 'Source: the ShareChat customer story on cloud.google.com/customers/sharechat — open it on the projector if the wifi allows. The four product-to-job pairs are quoted from the story, so read them exactly: Pub/Sub for data pipelines, BigQuery for analytics of read-only data, Spanner for real-time app serving, Bigtable for less-indexed databases. Ask: which of these did you just pick in the previous slide for BhookLagi? Future ML engineers: the analytics box is where their training data comes from. Do not claim anything the story does not say. Three minutes.',
    },
    {
      type: 'compare',
      kicker: 'Session 2 · Three words',
      title: 'Lake, warehouse, lakehouse — in plain language',
      reveal: true,
      cols: [
        {
          emoji: '🏞️', title: 'Data lake', sub: 'files, as they arrived', color: 'blue', mark: '•',
          points: ['Anything: CSV, JSON, images, logs', 'You decide the schema when you read it', 'Cheapest place to keep the raw truth', 'Nothing stops it becoming a swamp'],
        },
        {
          emoji: '🏛️', title: 'Warehouse', sub: 'tables, cleaned', color: 'red', mark: '•',
          points: ['Columns and types everyone agreed on', 'Built for questions and dashboards', 'Costs more per GB than a plain file', 'Somebody had to load it first'],
        },
        {
          emoji: '🏗️', title: 'Lakehouse', sub: 'query files in place', color: 'green', mark: '•',
          points: ['One engine reading the lake’s files', 'Called Lakehouse (BigLake) here', 'Open formats: Parquet, Iceberg', 'DE track builds one on Day 2'],
        },
      ],
      verdict: '🏆 Raw files in the lake, questions in the warehouse. DE builds both on Day 2; ML trains models on them.',
      notes: 'The trap to defuse: students think lakehouse is newer and therefore better. Say the honest version — it is a trade-off, you give up some speed to avoid copying data twice. Ask which one their college project was: almost always a lake with no schema, i.e. a swamp. For the ML side: images and text for training usually sit in the lake, labels and features in the warehouse. Four minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 2 · Under the hood',
      title: 'How BigQuery is built, and why that matters to your bill',
      groups: [{ x: 3.0, y: 2.3, w: 9.2, h: 2.7, label: 'Serverless: Google owns both halves', fill: 'FBFAF8' }],
      nodes: [
        { id: 'sql', x: 1.5, y: 3.4, w: 1.8, h: 1.4, emoji: '⌨️', label: 'Your SQL', sub: 'one query' },
        { id: 'slots', x: 4.4, y: 3.4, w: 2.0, h: 1.6, emoji: '🧠', label: 'Compute', sub: 'slots, borrowed', hot: true },
        { id: 'net', x: 7.3, y: 3.4, w: 1.8, h: 1.4, emoji: '🕸️', label: 'Network', sub: 'petabit fabric' },
        { id: 'store', x: 10.4, y: 3.4, w: 2.1, h: 1.6, emoji: '🗄️', label: 'Storage', sub: 'columnar, separate' },
      ],
      edges: [
        { from: 'sql', to: 'slots', label: 'submit' },
        { from: 'slots', to: 'net' },
        { from: 'net', to: 'store', label: 'read bytes', hot: true },
      ],
      notes2: [
        { x: 0.7, y: 5.25, w: 3.5, h: 0.9, text: 'No server to choose, size, patch or turn off. You submit SQL and go home.', fontSize: 12 },
        { x: 4.4, y: 5.25, w: 3.7, h: 0.9, text: 'Storage and compute are separate, so a huge table costs nothing until you query it.', fontSize: 12 },
        { x: 8.5, y: 5.25, w: 3.9, h: 0.9, text: 'Columnar: each column is stored apart, so a query reads only the columns you name.', fontSize: 12 },
      ],
      stickers: [{ x: 4.6, y: 6.15, w: 4.1, text: '💸 Your bill = the bytes your query touched', fontSize: 13, rotate: -2 }],
      notes: 'Draw this on the whiteboard as four boxes while you talk. The two ideas worth repeating: storage separate from compute, and columnar storage. Then connect them to money — a 2 TB table costs storage, but a query over two of its columns costs almost nothing. This is the single most useful mental model for the whole week and for the exam. Five minutes.',
    },
    {
      type: 'quiz',
      kicker: '⚡ Quick quiz · Session 2',
      question: 'Your orders table has 15 columns. You need area and amount. Which query costs less, and why?',
      options: [
        'SELECT * … LIMIT 10 — LIMIT makes it cheap',
        'SELECT area, amount — it reads two columns',
        'Both the same, it is the same table',
        'Whichever runs second, because of the cache',
      ],
      answer: 1,
      explain: 'BigQuery stores each column separately, so it reads only the columns you name. LIMIT throws rows away after reading them, so it does not reduce bytes scanned.',
      notes: 'Hands up for each option before you reveal — option A always gets votes, because LIMIT feels cheap in every other database. Google says it in writing: applying LIMIT to a SELECT * query does not affect the amount of data read (cloud.google.com/bigquery/docs/best-practices-performance-compute). The DE track measures it with --dry_run on Day 3 (DE 3.1); the ML track meets the same bill every time it builds a training table. Three minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 2 · How it breaks',
      title: 'Three ways people set money on fire in here 🔥',
      reveal: true,
      items: [
        { emoji: '⭐', bold: 'SELECT * on a wide table.', text: 'Fifteen columns read to show two. Your bill is the bytes you touched, so name your columns.' },
        { emoji: '🏃', bold: 'Analytics on the app database.', text: 'One big GROUP BY on Cloud SQL and real customers watch a spinner at checkout.' },
        { emoji: '🗃️', bold: 'The wrong tool, on purpose.', text: 'BigQuery is not for single-row updates and Bigtable is not for GROUP BY. Fighting the tool always loses.' },
      ],
      side: { emoji: '🧾', title: 'Before you hit run', text: 'Name your columns, filter by date, and do a dry run. Lab 1.2 ends with you checking the bytes yourself.' },
      notes: 'Ask if anyone has ever written SELECT * in a college project — every hand goes up, so make the point kindly. The real lesson is the third bullet: choosing the wrong store is a design mistake no amount of tuning fixes. Three minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 2 · Hands on',
      title: 'Five questions Kabir will ask, in SQL',
      lang: 'sql',
      file: 'BigQuery · bhooklagi_$ME.orders',
      code: `-- Q1. Which area orders the most, and spends the most?
SELECT area, COUNT(*) AS orders, ROUND(SUM(amount)) AS rupees
FROM \`bhooklagi_$ME.orders\`
GROUP BY area
ORDER BY orders DESC
LIMIT 5;

-- Q2. How often do we run late, by area?
SELECT area, ROUND(100 * AVG(IF(is_late, 1, 0)), 1) AS late_pct
FROM \`bhooklagi_$ME.orders\`
GROUP BY area
HAVING COUNT(*) > 500
ORDER BY late_pct DESC;

-- Q3. How do people pay?
SELECT payment_method, COUNT(*) AS orders
FROM \`bhooklagi_$ME.orders\`
GROUP BY payment_method
ORDER BY orders DESC;`,
      callouts: [
        'Name every column. SELECT * here would read all 15 and cost you seven times as much.',
        'AVG over a boolean is the cheapest way to get a percentage. Round it, or Kabir sees 19.16382.',
        'HAVING COUNT(*) > 500 stops a tiny area with four orders winning the leaderboard.',
        'Questions 4 and 5 are in the lab guide: top restaurant, and match day versus normal day.',
      ],
      notes: 'Run Q1 and Q2 live and read the answers out — Rajpur Road tops Q1 with 13,235 orders, which they will see again in their own dashboard after lunch. Point at the HAVING line and explain why tiny samples make fake winners; Kabir will read the top row aloud in an investor call. Then let them start. Six minutes.',
    },
    {
      type: 'lab',
      id: '1.2',
      title: 'First queries in BigQuery: five answers for Kabir',
      minutes: 40,
      level: 'Beginner',
      build: [
        { icon: 'bigquery', label: 'Public data' },
        { icon: 'storage', label: 'Your CSV' },
        { emoji: '🧱', label: 'Table' },
        { emoji: '❓', label: '5 answers' },
      ],
      steps: [
        'Query a public dataset before you own any data',
        'Load orders_2026-05-31.csv from your bucket',
        'Then load all 31 days with one wildcard load',
        'Answer: busiest area, top restaurant, payment mix',
        'Answer: late rate, and how match days differ',
        'Check the bytes scanned on your worst query',
      ],
      done: 'your dataset holds 78,764 orders and you can read all five answers off your screen.',
      guide: 'labs/day1/lab-1.2-first-queries-in-bigquery',
      notes: 'The public-dataset step first is deliberate: it gets a result on screen in ninety seconds, before any loading can go wrong. The two things that go wrong are a dataset in the wrong location and a header row loaded as data. Fast finishers should try the same question with SELECT * and compare bytes scanned. 40 minutes.',
    },

    // ---------------------------------------------------------------- SESSION 3
    {
      type: 'section',
      num: '03',
      title: 'From data to decisions',
      subtitle: 'A pipeline is “move it, shape it, show it” on a schedule. Add “right now” and it becomes streaming.',
      time: '1:15 – 2:45',
      emoji: '🔁',
      icons: ['pubsub', 'bigquery', 'datastudio'],
      notes: 'Session 3 opener, right after lunch, so start loud. Promise them that by the chai break Tanya could use their dashboard without asking them anything. Thirty seconds.',
    },
    {
      type: 'meme',
      variant: 'expectation',
      kicker: '😂 Meme break · after lunch',
      title: 'Every company’s “single source of truth”',
      expectation: 'One dashboard. Everybody trusts it. The numbers match.',
      reality: 'Nine spreadsheets called final_v3, and three different revenue numbers in one meeting.',
      e1: '😇',
      e2: '💀',
      notes: 'Ninety seconds. Then land the point: the reason those three numbers differ is that nobody agreed what revenue means. A pipeline is mostly an agreement, written in SQL. That is the bridge into the next slide.',
    },
    {
      type: 'flow',
      kicker: 'Session 3 · Concept',
      title: 'What a pipeline actually is',
      reveal: true,
      nodes: [
        { emoji: '🏪', label: 'Source', sub: 'app, POS, partner', note: 'BhookLagi’s app and 31 daily order files' },
        { emoji: '🚚', label: 'Ingest', sub: 'load or stream', note: 'Lab 1.2: one load job, all 31 days' },
        { icon: 'storage', label: 'Store', sub: 'lake + warehouse', note: 'Lab 1.1: your bucket and your dataset' },
        { icon: 'bigquery', label: 'Transform', sub: 'SQL into gold', note: 'Lab 1.2: five answers in SQL' },
        { icon: 'datastudio', label: 'Serve', sub: 'dashboard or model', note: 'Lab 1.3 dashboard · Lab 1.4 model' },
      ],
      edges: [{ label: 'raw' }, { label: 'land', hot: true }, { label: 'SQL' }, { label: 'answers' }],
      caption: '🎯 Learn this shape once and you can read any architecture diagram, in any company, on any cloud.',
      notes: 'Reveal node by node and ask the room to name today’s labs against each box: Lab 1.1 is Store, Lab 1.2 is Ingest and Transform, Lab 1.3 is Serve. Tell the future ML engineers that "Serve" is where their model sits, fed by the same gold tables as the dashboard — on ML Day 4 they build a pipeline that retrains the model from exactly those tables. Four minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 3 · One picture',
      title: 'Batch and streaming, on the same warehouse',
      groups: [
        { x: 0.62, y: 1.92, w: 5.4, h: 1.8, label: 'Batch · DE Day 2 · ML Day 4', fill: 'FBFAF8' },
        { x: 0.62, y: 4.7, w: 5.4, h: 1.8, label: 'Streaming · DE Day 4 (final night)', fill: 'FBFAF8' },
      ],
      nodes: [
        { id: 'files', x: 1.7, y: 2.6, w: 1.9, h: 1.35, emoji: '📄', label: 'Files', sub: '31 daily CSVs' },
        { id: 'load', x: 4.9, y: 2.6, w: 1.9, h: 1.35, emoji: '🌙', label: 'Load job', sub: 'once a night' },
        { id: 'app', x: 1.7, y: 5.6, w: 1.9, h: 1.35, emoji: '📱', label: 'App events', sub: 'every single tap' },
        { id: 'ps', x: 4.9, y: 5.6, w: 1.9, h: 1.35, icon: 'pubsub', label: 'Pub/Sub', sub: 'seconds old' },
        { id: 'bq', x: 8.6, y: 4.1, w: 2.1, h: 1.7, icon: 'bigquery', label: 'BigQuery', sub: 'one warehouse', hot: true },
        { id: 'dash', x: 11.5, y: 4.1, w: 1.6, h: 1.5, icon: 'datastudio', label: 'Data Studio', sub: 'was Looker Studio' },
      ],
      edges: [
        { from: 'files', to: 'load', label: 'upload' },
        { from: 'load', to: 'bq', label: 'batch' },
        { from: 'app', to: 'ps', label: 'publish' },
        { from: 'ps', to: 'bq', label: 'stream', hot: true },
        { from: 'bq', to: 'dash', label: 'refresh' },
      ],
      stickers: [{ x: 10.2, y: 2.05, w: 2.5, text: 'Same table. Same SQL. Different arrival time.', fontSize: 11, rotate: 4 }],
      notes: 'This is the one picture PROGRAM asks for, so spend time on it. Point out that the right half never changes — only the arrow on the left. Say the first full name once: Data Studio (Looker Studio) is the dashboard tool in Lab 1.3. Ask which half answers "what happened yesterday" and which answers "what is happening now". The labels are real: the DE track builds the batch half on Day 2 and the streaming half on Day 4; the ML track runs batch predictions over these same tables on Day 4 (ML 4.3). Five minutes.',
    },
    {
      type: 'poll',
      kicker: '🙋 This or that?',
      title: 'Tanya must move riders during the final. Which pipeline?',
      left: { emoji: '🌙', title: 'Batch, at midnight', text: 'Cheap, simple, easy to re-run. Answers “what happened yesterday”.' },
      right: { emoji: '⚡', title: 'Streaming, now', text: 'Costs more, needs windows and care. Answers “what is happening this minute”.' },
      answer: '🏆 Streaming tonight, batch for tomorrow’s payouts. A normal evening peaks at 254 orders/hour; final night hits 1,212.',
      notes: 'Hands up for each side, count them out loud, then reveal. The trap to name: streaming is not the upgrade, it is a different tool with a different bill. Nobody streams monthly payroll. Both numbers on the reveal are measured from our generated data. DE Day 4 is entirely about the right-hand side; ML Day 5 shows what that same spike does to a model trained on normal nights. Three minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 3 · Real company',
      title: 'Real company: how Spotify moves every tap 🎧',
      cards: [
        { emoji: '😬', color: 'red', title: 'The problem', text: 'Every play or search in the app becomes an event. The old system shipped hourly log files, and many failures needed a human to fix them.' },
        { emoji: '🛠️', color: 'blue', title: 'What they did', text: 'Rebuilt event delivery on Cloud Pub/Sub, with a job that de-duplicates events and exports them into hourly buckets. Peak load then: about 700K events a second.' },
        { emoji: '💡', color: 'green', title: 'The idea you just met', text: 'Put a queue between the app and the pipeline. Events stream in, hourly batches come out: batch and streaming in one design.' },
      ],
      bottomNote: '🥡 BhookLagi’s version: final-night orders flow into Pub/Sub. The DE track builds it on Day 4.',
      source: 'Spotify Engineering, 2016 · engineering.atspotify.com/2016/03/spotifys-event-delivery-the-road-to-the-cloud-part-ii',
      notes: 'Source: Spotify Engineering, "Spotify’s Event Delivery – The Road to the Cloud (Part II)", Igor Maravić, 3 Mar 2016. Two lines from it are worth reading aloud: the old system "requires manual intervention for many failure modes", and with Pub/Sub "operational responsibility was handled by someone else". Say that this is a 2016 design and the series continues in later posts — we quote only Part II. Ask: which box of our pipeline shape is Pub/Sub? (Ingest.) Three minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 3 · The map 📸',
      title: 'One company, two tracks: your Day 2–5 build map',
      groups: [
        { x: 2.4, y: 1.98, w: 10.3, h: 2.12, label: '🛠️ Data Engineering track · Professional Data Engineer', fill: 'FBFAF8' },
        { x: 2.4, y: 4.45, w: 10.3, h: 2.12, label: '🧠 Machine Learning track · Professional ML Engineer', fill: 'FBFAF8' },
      ],
      nodes: [
        { id: 'd1', x: 1.4, y: 4.28, w: 1.55, h: 2.1, emoji: '🥡', label: 'Day 1', sub: 'everyone, today', hot: true },
        { id: 'de2', x: 3.65, y: 3.08, w: 2.1, h: 1.75, icon: 'storage', label: 'Day 2 · Lake', sub: 'lake + warehouse' },
        { id: 'de3', x: 6.25, y: 3.08, w: 2.1, h: 1.75, icon: 'bigquery', label: 'Day 3 · Cheap', sub: 'fast, clean, tested' },
        { id: 'de4', x: 8.85, y: 3.08, w: 2.1, h: 1.75, icon: 'pubsub', label: 'Day 4 · Live', sub: 'DPL final night' },
        { id: 'de5', x: 11.45, y: 3.08, w: 2.1, h: 1.75, icon: 'airflow', label: 'Day 5 · Ship', sub: 'War Room capstone' },
        { id: 'ml2', x: 3.65, y: 5.55, w: 2.1, h: 1.75, icon: 'bigquery', label: 'Day 2 · SQL ML', sub: 'four models in SQL' },
        { id: 'ml3', x: 6.25, y: 5.55, w: 2.1, h: 1.75, icon: 'automl', label: 'Day 3 · Notebooks', sub: 'AutoML + ready AI' },
        { id: 'ml4', x: 8.85, y: 5.55, w: 2.1, h: 1.75, icon: 'cloudrun', label: 'Day 4 · Go live', sub: 'model on Cloud Run' },
        { id: 'ml5', x: 11.45, y: 5.55, w: 2.1, h: 1.75, icon: 'agentplatform', label: 'Day 5 · Gen AI', sub: 'bot, drift, capstone' },
      ],
      edges: [
        { from: 'd1', to: 'de2', hot: true },
        { from: 'd1', to: 'ml2', hot: true },
        { from: 'de2', to: 'de3' },
        { from: 'de3', to: 'de4' },
        { from: 'de4', to: 'de5' },
        { from: 'ml2', to: 'ml3' },
        { from: 'ml3', to: 'ml4' },
        { from: 'ml4', to: 'ml5' },
      ],
      notes: 'Photograph slide — give them ten seconds with phones up. Walk the top lane, then the bottom lane, with one sentence per day. DE: build the lake and load the warehouse; make it fast, clean and cheap; real time on DPL final night with Pub/Sub and Beam; then automate it with Managed Service for Apache Airflow (Cloud Composer), protect the PII and run the War Room capstone. ML: four models in plain SQL; notebooks, experiments, AutoML and ready-made AI; register the model and put it live on Cloud Run; then a Gemini support bot, guardrails, drift, and the BhookLagi AI capstone. Say clearly that the split is by interest, not by ability, and that both lanes use the same BhookLagi data. Three minutes.',
    },
    {
      type: 'chart',
      kicker: 'Session 3 · Read the data',
      title: 'Where BhookLagi’s orders actually come from 📍',
      chartType: 'bar',
      labels: ['Rajpur Road', 'Bidholi', 'Clock Tower', 'Prem Nagar'],
      series: [{ name: 'Orders in May 2026', values: [13235, 10786, 9279, 7313] }],
      showValue: true,
      insight: { emoji: '🎓', title: 'Bidholi is the campus, and it wakes up', text: 'Bidholi is 13.3% of orders on a normal day and 19.9% on final night. Tanya can only act on that if she sees it.' },
      source: 'Generated BhookLagi data, top four areas only. Measured facts: labs/data/DATA-FACTS.json',
      notes: 'Back to today’s lab. Ask them where Bidholi is before you say it — it is their own campus side, which always gets a reaction. Then the teaching point: the bar chart tells you where, the share on final night tells you when, and only the second one changes what Tanya does tonight. For the future ML engineers: a feature like "is it match night" exists because of charts like this. This chart is literally chart one of Lab 1.3. Three minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 3 · How it breaks',
      title: 'Why most dashboards are dead within three weeks 💀',
      reveal: true,
      items: [
        { emoji: '🥶', bold: 'Stale.', text: 'It reads a table nobody refreshes. One wrong number and people stop trusting all the others too.' },
        { emoji: '🙈', bold: 'Forty charts, no question.', text: 'A dashboard answers one question for one person. Tanya wants riders per area, not a wall of pies.' },
        { emoji: '💸', bold: 'Pointed at the raw table.', text: 'Every viewer rescans everything. Point dashboards at a small aggregated table instead.' },
        { emoji: '🫥', bold: 'No owner.', text: 'If nobody’s name is on it, nobody fixes it. Put yours on it, and say when it refreshes.' },
      ],
      side: { dark: true, emoji: '🎯', title: 'Write the question on it', text: 'Put the question at the top of the dashboard. If a chart does not help answer it, delete the chart.' },
      notes: 'Ask how many charts a good dashboard has; let them guess high, then say three. The cost bullet is the one that surprises people — a dashboard on a raw table is a query every time somebody opens it, ten people, ten scans. Tell them to build Lab 1.3 on a small summary table for exactly that reason. Three minutes.',
    },
    {
      type: 'lab',
      id: '1.3',
      title: 'Your first dashboard: match night vs a normal night',
      minutes: 40,
      level: 'Beginner',
      build: [
        { icon: 'bigquery', label: 'Table' },
        { icon: 'datastudio', label: 'Data Studio' },
        { emoji: '📊', label: '3 charts' },
        { emoji: '🔗', label: 'Share' },
      ],
      steps: [
        'Connect Data Studio to your BigQuery orders table',
        'Chart 1: orders by area, sorted, top 10',
        'Chart 2: orders per hour, match day vs normal day',
        'Chart 3: late percentage by area',
        'Add a date control so Tanya can pick a night',
        'Share it read-only, then open it on your phone',
      ],
      done: 'Tanya could use your dashboard tonight without asking you a single question.',
      guide: 'labs/day1/lab-1.3-your-first-dashboard',
      notes: 'The connector step is where the room gets stuck: the account must be the same one that owns the dataset. Insist on the date control, because that is what turns a picture into a tool. Fast finishers: build the chart on a summary table and compare how it feels. Show two or three dashboards on the projector at the end — the phone step makes people proud. 40 minutes.',
    },

    // ---------------------------------------------------------------- SESSION 4
    {
      type: 'section',
      num: '04',
      title: 'AI on Google Cloud',
      subtitle: 'Four ways to get a prediction, and the only one you need before dinner is written in plain SQL.',
      time: '3:00 – 4:30',
      emoji: '🤖',
      icons: ['bigquery', 'agentplatform', 'shell'],
      notes: 'Session 4 opener — a preview of the ML track, and the reason the DE track’s clean tables matter. Set expectations honestly: today is not deep learning, it is the workflow and the cheapest useful model. Promise them a trained, evaluated model on their own data before the quiz. Thirty seconds.',
    },
    {
      type: 'chat',
      kicker: 'Session 4 · The ask',
      title: '3:05 PM — “so, can we do AI?” 🤖',
      group: 'BhookLagi · founders',
      members: '',
      messages: [
        { from: 'Kabir', text: 'Other apps say “arriving in 24 min” and they are right. Ours says 30 and prays. Do we need an ML team? 😰', time: '3:05 PM' },
        { from: 'Riya', text: 'We already store promised_min, delivered_min and is_late for 78,764 orders. That is a training set.', time: '3:07 PM' },
        { from: 'you', side: 'right', text: 'Not for version one. Nine lines of SQL inside BigQuery and we can flag the orders that will run late.', time: '3:11 PM' },
        { from: 'Riya', text: 'Then show me how wrong it is before anybody promises a customer anything.', time: '3:12 PM' },
      ],
      side: { emoji: '🎯', title: 'Before 5 PM', text: 'A trained model, an honest evaluation, and a probability attached to every order for tonight.' },
      notes: 'Riya’s last message is the whole session. Ask the room what "show me how wrong it is" means in practice — steer them to a held-back week of data. Future ML engineers will want to talk about architectures; park that politely — the ML track goes much further from tomorrow (ML Day 2 improves this exact model), and today is about the workflow around the model. Three minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 4 · Four options',
      title: 'Four ways to do AI here. Pick the laziest one that works.',
      reveal: true,
      cards: [
        { emoji: '🎁', color: 'blue', title: 'Pre-trained APIs', text: 'Somebody else’s model, called over HTTP: translate a review, read text off a bill, transcribe a call. No training data needed.' },
        { icon: 'bigquery', color: 'red', title: 'BigQuery ML', text: 'CREATE MODEL in SQL, right where the data already sits. Nothing to export, no notebook, no GPU. This is your Lab 1.4.' },
        { emoji: '🎛️', color: 'green', title: 'AutoML', text: 'You bring labelled data and Google searches for the model. Good when you have data but no time to tune.' },
        { icon: 'agentplatform', color: 'purple', title: 'Custom training', text: 'Your own code on Gemini Enterprise Agent Platform (Vertex AI): full control, and full responsibility for the result.' },
      ],
      bottomNote: '🧠 Effort rises from left to right. So does the number of things that can quietly go wrong.',
      notes: 'Reveal left to right and ask which one a two-person startup should try first. Answer: always the leftmost one that solves the problem. Say the long name once here — Gemini Enterprise Agent Platform, which every tutorial and every course still calls Vertex AI. Four minutes.',
    },
    {
      type: 'picker',
      kicker: 'Session 4 · Your turn',
      title: 'Which option would you reach for? 🤔',
      rows: [
        { emoji: '📝', scenario: 'Translate 4,000 customer reviews from Hindi into English', answer: 'Pre-trained API', icon: '🎁', why: 'Already solved' },
        { emoji: '⏰', scenario: 'Predict whether tonight’s order will be delivered late', answer: 'BigQuery ML', icon: 'bigquery', why: 'Data is already there' },
        { emoji: '🍽️', scenario: 'Tag the food photos partners upload, 40 cuisine labels', answer: 'AutoML', icon: '🎛️', why: 'Labelled images' },
        { emoji: '🧬', scenario: 'A recommender nobody has published a paper about yet', answer: 'Custom training', icon: 'agentplatform', why: 'You write the code' },
        { emoji: '🗣️', scenario: 'Sameer wants to ask the orders table a question in English', answer: 'Gemini in BigQuery', icon: 'bigquery', why: 'English into SQL' },
      ],
      notes: 'Let them argue row three — several will say custom training, which is a fair answer and a good moment to ask what it costs in time. The giveaway phrases to teach: "already solved" means a pre-trained API, "the data is already in the warehouse" means BigQuery ML, "nobody has published a paper" means you are on your own. Four minutes.',
    },
    {
      type: 'steps',
      kicker: 'Session 4 · The workflow',
      title: 'The ML workflow: five steps, and four are not modelling',
      reveal: true,
      steps: [
        { emoji: '❓', title: 'Frame it', text: 'What are we predicting, and which decision changes because of it? One sentence.' },
        { emoji: '🧹', title: 'Prepare data', text: 'Features and one label. Split by time, never at random, or you learn from the future.' },
        { emoji: '🏋️', title: 'Train', text: 'One CREATE MODEL statement. The shortest step, and the one everyone talks about.' },
        { emoji: '🔍', title: 'Evaluate', text: 'Precision, recall, ROC AUC — always against the dumbest possible guess.' },
        { emoji: '🚀', title: 'Serve & watch', text: 'Predict, put it where somebody acts on it, then watch it drift as the city changes.' },
      ],
      caption: '🎯 Step 3 is the shortest one. Steps 1, 2 and 4 are where models actually succeed or die.',
      notes: 'Reveal one at a time and ask which step they expected to be the biggest. Most say training. Tell them honestly that in a real job step 2 eats most of the week and step 1 gets skipped, which is why so many models predict something nobody uses. This slide is also the exam’s ML section in miniature. Four minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 4 · How it learns',
      title: 'What the late-delivery model actually sees',
      groups: [{ x: 0.7, y: 2.15, w: 3.6, h: 4.2, label: 'Rows from 1–24 May = training', fill: 'FBFAF8' }],
      nodes: [
        { id: 'feats', x: 2.2, y: 3.1, w: 2.6, h: 1.5, emoji: '🧮', label: 'Features', sub: 'area, hour, amount…' },
        { id: 'label', x: 2.2, y: 5.3, w: 2.6, h: 1.4, emoji: '🏷️', label: 'Label', sub: 'is_late: true / false' },
        { id: 'model', x: 6.3, y: 4.2, w: 2.4, h: 1.9, emoji: '🧠', label: 'LOGISTIC_REG', sub: 'BigQuery ML', hot: true },
        { id: 'prob', x: 10.6, y: 3.2, w: 2.0, h: 1.4, emoji: '📈', label: 'Probability', sub: '0.00 → 1.00' },
        { id: 'act', x: 10.6, y: 5.5, w: 2.0, h: 1.4, emoji: '🛵', label: 'Decision', sub: 'send a rider early' },
      ],
      edges: [
        { from: 'feats', to: 'model', label: 'train' },
        { from: 'label', to: 'model', label: 'the answer' },
        { from: 'model', to: 'prob', label: 'predict', hot: true },
        { from: 'prob', to: 'act', label: 'threshold' },
      ],
      notes2: [
        { x: 4.9, y: 6.3, w: 7.6, h: 0.4, text: 'Held back for the test: 25–31 May, including final night. The model never sees it while training.', fontSize: 11, align: 'center', italic: true },
      ],
      stickers: [{ x: 4.9, y: 1.95, w: 3.0, text: 'delivered_min is banned: you only know it after delivery', fontSize: 11, rotate: -3 }],
      notes: 'Walk it right to left instead: the decision is "send a rider early", so the thing we need is a probability, so the label must be is_late. Then ask why delivered_min is banned — somebody will get it, and that is the leakage lesson landing for free. Stress the time-based split; a random split lets the model peek at final night. Five minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 4 · Real company',
      title: 'Real company: how Zomato predicts when food is ready 🍛',
      cards: [
        { emoji: '😬', color: 'red', title: 'The problem', text: 'Delivery time = food prep + rider pickup + drop. Guess too high and people do not order; guess too low and customer support gets flooded.' },
        { emoji: '🛠️', color: 'blue', title: 'What they did', text: 'A model on dishes, restaurant and recent kitchen orders. Then they fixed the label: “prep time” had included rider delays, so restaurants got a “food ready” button.' },
        { emoji: '💡', color: 'green', title: 'The idea you just met', text: 'Steps 1 and 2 of the workflow: frame it, fix the data. First result, in their words: “a 9 percent improvement within 5 minutes accuracy”.' },
      ],
      bottomNote: '🥡 BhookLagi’s version: is_late is only as honest as the delivered_min it is built from.',
      source: 'Zomato blog, Feb 2020 · zomato.com/blog/food-preparation-time',
      notes: 'Source: Zomato blog, "The Deep Tech Behind Estimating Food Preparation Time", Deepankar Pal, 4 Feb 2020. The best part for this room: they used to compute prep time as order-accepted to rider-pickup, which mixed the rider’s behaviour into a kitchen number — a wrong label — and fixed it with a Food Order Ready button in the restaurant app. The post also describes embeddings, XGBoost and LSTM layers; mention them only if the ML crowd asks, and say ML Day 2–3 builds up to that kind of thinking. Do not say which cloud Zomato uses — the post does not say. Three minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 4 · Hands on',
      title: 'A trained, evaluated model in nine lines of SQL',
      lang: 'sql',
      file: 'BigQuery · bhooklagi_$ME',
      code: `-- 1. train it. No Python, no notebook, no GPU.
CREATE OR REPLACE MODEL \`bhooklagi_$ME.late_model\`
OPTIONS(model_type = 'LOGISTIC_REG',
        input_label_cols = ['is_late']) AS
SELECT area, item_count, amount, payment_method, promised_min,
       EXTRACT(HOUR FROM order_ts) AS order_hour, channel, is_late
FROM \`bhooklagi_$ME.orders\`
WHERE DATE(order_ts) <= '2026-05-24';

-- 2. how wrong is it, on the week it never saw?
SELECT * FROM ML.EVALUATE(MODEL \`bhooklagi_$ME.late_model\`,
  (SELECT * FROM \`bhooklagi_$ME.orders\`
   WHERE DATE(order_ts) > '2026-05-24'));

-- 3. tonight's orders, with a probability attached
SELECT order_id, area, predicted_is_late_probs[OFFSET(0)].prob AS risk
FROM ML.PREDICT(MODEL \`bhooklagi_$ME.late_model\`,
  (SELECT * FROM \`bhooklagi_$ME.orders\`
   WHERE DATE(order_ts) = '2026-05-31'))
ORDER BY risk DESC
LIMIT 20;`,
      callouts: [
        'input_label_cols is the answer you want. Every other column in the SELECT is a feature.',
        'delivered_min is deliberately missing. It is only known after delivery — including it is leakage.',
        'ML.EVALUATE on a later date range is the honest test. Same query on training rows would flatter you.',
        'ML.PREDICT is just a table function, so you can join it, filter it, or chart it in Data Studio.',
      ],
      notes: 'Type the OPTIONS block live and let them see how short it is; the gasp is the point. Then slow down on the WHERE clauses — the date split is the difference between a model and a lie. Say that BigQuery ML supports many model types and the exam only expects you to pick a sensible one, not to derive it. Seven minutes.',
    },
    {
      type: 'quiz',
      kicker: '⚡ Quick quiz · Session 4',
      question: 'Your late-delivery model is right about 81% of the time on the test week. Riya asks: is that good?',
      options: [
        'Yes, 81% is a strong model',
        'No — always guessing “on time” scores 80.8%',
        'Cannot tell without the training time',
        'Yes, as long as the dataset is big enough',
      ],
      answer: 1,
      explain: 'Late deliveries are 19.2% of all orders, so a model that always says “on time” is right 80.8% of the time. Accuracy on an unbalanced label is a trap — read precision, recall and ROC AUC.',
      notes: 'Let them vote before you reveal; option A wins the vote almost every time. Then do the arithmetic on the whiteboard: 100 minus 19.2 equals 80.8. This is the single most useful idea in the session and it comes up in interviews. Ask what the model would have to catch to be worth deploying. Four minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 4 · How it breaks',
      title: 'Five ways your first AI project lies to you 🤥',
      reveal: true,
      items: [
        { emoji: '🕳️', bold: 'Leakage.', text: 'Put delivered_min in the features and you score 99%. You are predicting lateness from lateness.' },
        { emoji: '🎯', bold: 'Accuracy theatre.', text: 'Late orders are 19.2% of the total, so “always on time” scores 80.8%. Beat the dumb guess, not zero.' },
        { emoji: '🏏', bold: 'Trained on the wrong night.', text: 'Final night is 29.2% late. Train only on that and every quiet Tuesday looks like an emergency.' },
        { emoji: '📉', bold: 'Drift.', text: 'A new area opens, a partner leaves, the monsoon arrives. Yesterday’s model quietly gets worse.' },
        { emoji: '🤖', bold: 'Unread robot SQL.', text: 'Gemini in BigQuery drafts SQL from English. It cannot know if it picked the right table or dates.' },
      ],
      side: { dark: true, emoji: '🧪', title: 'The honest test', text: 'Split by time, hold back the last week, compare with the dumbest guess — and read the SQL before you run it.' },
      notes: 'These five are the difference between a demo and something a company can use. Ask for a real-world example of drift — food delivery in exam season is a good one they will supply themselves; the ML track spends Day 5 on exactly this. If the project has Gemini in BigQuery enabled, demo the last bullet live: ask in English for orders per area last week, read the generated SQL aloud, and ask the room what is wrong with it — usually a missing date filter, which is a correctness bug and a cost bug. All three percentages here are measured from our generated data. Five minutes.',
    },
    {
      type: 'lab',
      id: '1.4',
      title: 'Predict late deliveries with nine lines of SQL',
      minutes: 45,
      level: 'Core',
      build: [
        { icon: 'bigquery', label: 'CREATE MODEL' },
        { emoji: '🔍', label: 'Evaluate' },
        { emoji: '🔮', label: 'Predict' },
        { icon: 'datastudio', label: 'Show it' },
      ],
      steps: [
        'Build a training view: features only, no delivered_min',
        'CREATE MODEL with LOGISTIC_REG on 1–24 May',
        'ML.EVALUATE on 25–31 May, the week it never saw',
        'Compare it with “always on time” as the baseline',
        'ML.PREDICT tonight’s orders, sorted by probability',
        'Hand Tanya the top 20 orders to watch',
      ],
      done: 'you can say your model’s recall out loud, and hand Tanya a list she would actually use.',
      guide: 'labs/day1/lab-1.4-predict-late-deliveries',
      notes: 'Training takes a couple of minutes, so warn them not to re-run it in a panic. The step people skip is the baseline comparison; make it non-negotiable, because it is the step that teaches judgement. Fast finishers can add promo_code as a feature and see whether it helps or hurts. Keep five minutes at the end to read two or three students’ recall numbers aloud. 45 minutes.',
    },

    // ---------------------------------------------------------------- WRAP
    {
      type: 'quiz',
      kicker: '⚡ End of day quiz',
      question: 'You get one week to make BhookLagi’s data useful. What do you build first?',
      options: [
        'A machine learning model',
        'One place data lands that you can query',
        'A dashboard with forty charts',
        'A streaming pipeline for live orders',
      ],
      answer: 1,
      explain: 'Nothing works until the data is in one queryable place. Lake, then warehouse, then dashboards, then models — the order of today’s four labs, and why both tracks start from the same tables.',
      notes: 'Ask for a show of hands on each before revealing; the future ML engineers usually vote for option A and that is a fun, gentle moment. Land it kindly: the best model in the world cannot fix data you cannot query — which is why the ML track trains on BigQuery tables from Day 2. Two minutes.',
    },
    {
      type: 'lab',
      id: '1.5',
      title: 'What is India searching for? Google Trends, free',
      minutes: 30,
      level: 'Bonus',
      optional: true,
      build: [
        { icon: 'bigquery', label: 'Public data' },
        { emoji: '🔎', label: 'Trends' },
        { emoji: '🏔️', label: 'Uttarakhand' },
        { emoji: '📈', label: 'Rising' },
      ],
      steps: [
        'Query google_trends.international_top_rising_terms',
        'Filter to India, then to the Uttarakhand region',
        'Find this week’s fastest rising search terms',
        'Rank terms by week and spot one that repeats',
        'Put the credit line under your result',
      ],
      done: 'you have a ranked list of rising Uttarakhand search terms, with “Data source: Google Trends” on it.',
      guide: 'labs/day1/lab-1.5-what-is-india-searching-for',
      notes: 'For whoever finished Lab 1.4 early; everyone else can take it home. It costs almost nothing because the public dataset is already in BigQuery — no loading, no bucket. Insist on the credit line "Data source: Google Trends", because crediting real data is a habit, not a formality. Ten minutes of setup, twenty of playing.',
    },
    {
      type: 'compare',
      kicker: 'Wrap · Pick your track',
      title: 'Tomorrow the room splits. Which lane is yours? 🛣️',
      reveal: true,
      cols: [
        {
          emoji: '🛠️', title: 'Data Engineering', sub: 'you build the platform', color: 'blue', mark: '•',
          points: [
            'Trainers: Siddarth sir and Vikas sir',
            'For you if you love making data move, fast and cheap',
            'Lake, warehouse, live streams, Airflow, PII masking',
            'Final boss: the DPL War Room capstone',
            'Mapped to the Professional Data Engineer guide',
          ],
        },
        {
          emoji: '🧠', title: 'Machine Learning', sub: 'you build the brains', color: 'red', mark: '•',
          points: [
            'Trainer: Bipeen',
            'For you if you love asking data to predict things',
            'SQL models, notebooks, AutoML, Cloud Run, Gemini',
            'Final boss: the BhookLagi AI capstone',
            'Mapped to the Professional ML Engineer guide',
          ],
        },
      ],
      verdict: '🏆 No wrong lane: same company, same data. And on Day 5 both tracks face DPL final night again.',
      notes: 'This is the send-off, so give it energy. Introduce the trainers by role: Siddarth sir and Vikas sir run the Data Engineering track, Bipeen runs the Machine Learning track — if the allocation changes, update the two sub-lines before class. Reveal DE first, then ML, then the verdict. Say it plainly: the split is by interest, not by ability; both lanes are real jobs; and both use the exact buckets, tables and model they built today. Tell them where to go tomorrow morning (room numbers from the run of show). Two minutes.',
    },
    {
      type: 'recap',
      title: 'Day 1 done. You built a data platform in a day. 🎉',
      reveal: true,
      points: [
        'Explain a project, a role, a service account and a region without notes',
        'Pick the right home for data: a file, a database, or a warehouse',
        'Say why BigQuery bills you for bytes, and how to touch fewer of them',
        'Turn one table into a dashboard somebody else can actually use',
        'Train, evaluate and doubt a model written entirely in SQL',
      ],
      exam: [
        'PDE 3.1 · Selecting storage systems',
        'PDE 2.1 · Planning pipelines',
        'PMLE 1.1 · Models in BigQuery ML',
        'PMLE 1.2 · Google Cloud AI APIs',
      ],
      examName: 'Data Engineer (PDE) · ML Engineer (PMLE)',
      next: 'Tomorrow: DE builds the lake and loads the warehouse. ML predicts delivery times with just SQL.',
      notes: 'Reveal the five points one at a time and let the room feel how much they did in six hours. The exam corner names real sections: PDE from the official guide (cloud.google.com/learn/certification/data-engineer), PMLE from the guide dated 1 Jun 2026 (cloud.google.com/learn/certification/machine-learning-engineer) — say clearly that we point at the guides and never promise a result. Finish with both hooks: for DE, Kabir’s files are still a mess; for ML, Kabir still wants to know when the food will arrive. Three minutes.',
    },
  ],
};
