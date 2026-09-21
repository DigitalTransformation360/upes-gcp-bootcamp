// DE DAY 2 — "Build the lake, load the warehouse"   (Data Engineering track, Siddarth sir + Vikas sir)
// Baseline: Introduction to Data Engineering (modules 1-3) + Build Data Lakes and Data Warehouses.
// Level: easy to medium-easy. Numbers: labs/data/DATA-FACTS.json only. Product names: PROGRAM.md §7.
// Reuses the good slides of specs/_archive/day2-v1-3day-plan.js, re-checked and given room to breathe.
//
// Google facts on the slides were checked on 18 Sep 2026 (pages "last updated 2026-09-16"):
//   docs.cloud.google.com/storage/docs/storage-classes      (Standard none, Nearline 30 d, Coldline 90 d,
//     Archive 365 d; access guidance; default class Standard; early-deletion charges)
//   docs.cloud.google.com/storage/docs/locations            (region / dual-region / multi-region; regional data
//     is redundant across zones)
//   docs.cloud.google.com/storage/docs/uniform-bucket-level-access (ACLs off, IAM only; locked after 90 days; recommended)
//   docs.cloud.google.com/storage/docs/lifecycle            (Delete / SetStorageClass; age, matchesPrefix; changes take
//     up to 24 hours)   ·  /storage/docs/managing-lifecycles (describe --format="default(lifecycle_config)")
//   docs.cloud.google.com/storage/docs/autoclass            (30 days without access -> Nearline, ...)
//   docs.cloud.google.com/sdk/gcloud/reference/storage/du   (--summarize --readable-sizes)
//   docs.cloud.google.com/bigquery/docs/batch-loading-data  (Avro preferred; uncompressed loads faster; ONE wildcard
//     per URI — "gs://b/fed-*/temp/*.csv is invalid"; loads from any storage class)
//   docs.cloud.google.com/bigquery/docs/loading-data-cloud-storage-csv (bucket must be in the dataset's location;
//     CSV cannot hold nested or repeated data)
//   docs.cloud.google.com/bigquery/docs/schema-detect       (random file, up to the first 500 rows; empty column -> STRING)
//   cloud.google.com/bigquery/pricing                       ("Batch Loading — Free using the shared slot pool")
//   docs.cloud.google.com/bigquery/docs/nested-repeated     ("BigQuery performs best when your data is denormalized")
//   docs.cloud.google.com/bigquery/docs/arrays              (UNNEST; INNER JOIN drops empty/NULL arrays, use LEFT JOIN)
//   docs.cloud.google.com/bigquery/docs/external-tables     (no consistency guarantee, slower, no DML, no clustering)
//   docs.cloud.google.com/bigquery/docs/hive-partitioned-queries + DDL reference (WITH PARTITION COLUMNS,
//     hive_partition_uri_prefix, partition pruning)
//   docs.cloud.google.com/bigquery/docs/iceberg-tables      ("Apache Iceberg managed tables", formerly BigLake tables for
//     Apache Iceberg in BigQuery)  ·  cloud.google.com/products/lakehouse ("Lakehouse for Apache Iceberg (formerly BigLake)")
//   docs.cloud.google.com/datastream/docs/overview          (serverless CDC; MySQL, Oracle, PostgreSQL, SQL Server, ...)
//   docs.cloud.google.com/bigquery/docs/dts-introduction    (scheduled; Cloud Storage, S3, Azure, Google Ads, GA4, ...;
//     scheduled queries run on it)  ·  docs.cloud.google.com/storage-transfer/docs/overview
//   services.google.com/fh/files/misc/professional_data_engineer_exam_guide_english.pdf (section titles for the recap)
// Real-company sources, each opened and read on 18 Sep 2026:
//   S1 Uber Engineering blog, 17 Oct 2018 — uber.com/blog/uber-big-data-platform
//   S2 Google Cloud blog, 11 Nov 2023 (Picsart quote) — cloud.google.com/blog/products/storage-data-transfer/
//      autoclass-now-available-for-existing-cloud-storage-buckets
//   S3 Google Analytics Help, [GA4] BigQuery Export schema — support.google.com/analytics/answer/7029846
//   S4 Google Cloud blog, 4 Apr 2023 (Falabella quote) — cloud.google.com/blog/products/databases/
//      serverless-replication-of-operational-data-into-bigquery
// No price appears anywhere in this deck on purpose.
module.exports = {
  meta: {
    day: 2,
    file: 'DE-Day2-Build-the-Lake',
    title: 'Build the lake, load the warehouse',
    footer: 'Google Cloud Data Engineering Track · UPES Dehradun × 360 Digital Transformation',
    brandLine: 'UPES Dehradun × 360 Digital Transformation · October 2026',
  },
  slides: [
    // ---------------------------------------------------------------- opening
    {
      type: 'cover',
      pill: 'DE · DAY 2',
      pill2: 'DATA ENGINEERING',
      title: 'Our files are a mess.\nBuild the lake.\nLoad the warehouse.',
      subtitle: 'File formats, Cloud Storage zones, BigQuery load jobs, nested orders, external tables and the lakehouse',
      icons: ['storage', 'bigquery', 'shell', 'datastream', 'spark', 'catalog'],
      stickers: ['🪣 3 zones', '🧊 Iceberg'],
      notes: 'Welcome the Data Engineering batch — from today you are a smaller room, so learn names fast. Recap Day 1 in one breath: one bucket, one table, one dashboard, one model. Today we build the real foundation under all of that: a lake with zones and a warehouse that is loaded properly. Tell them it is a hands-on day — four labs, lots of gcloud and bq — and nobody needs to memorise anything. 2 minutes.',
    },
    {
      type: 'chat',
      kicker: 'Day 2 · The problem',
      title: '9:02 AM — “our files are a mess” 😩',
      group: 'BhookLagi · data requests',
      members: 'Kabir (CEO), Riya (CTO), Sameer (analyst), Tanya (city ops), you',
      messages: [
        { from: 'Kabir', text: 'Board call on Friday. May revenue by area, and the top dishes. Sameer says “give me a week”. 😩', time: '9:02 AM' },
        { from: 'Sameer', text: 'May is 31 CSV files in a Drive folder. The dishes are inside a JSON dump from the app. I open them one by one.', time: '9:03 AM' },
        { from: 'Tanya', text: 'I only want to know what Bidholi orders on match nights. Is that too much to ask? 🙏', time: '9:04 AM' },
        { from: 'Riya', text: 'Marketing keeps two years of files in their own bucket and will not hand them over. And keep it under ₹500 a day.', time: '9:05 AM' },
        { from: 'you', side: 'right', text: 'Give me today. A lake with zones, a loaded warehouse, and I will query marketing’s files where they sit.', time: '9:08 AM' },
      ],
      side: { emoji: '🎯', title: 'By 5 PM today', text: 'All 31 days in a zoned lake, 78,764 orders in BigQuery, top dishes per area, and a table over files you never loaded.' },
      notes: 'Read it in character: Kabir panicking, Sameer tired, Tanya practical, Riya calm with a budget. Ask the room: kitne logon ne kabhi 31 files ek-ek karke kholi hain? Most hands go up. Every message is one of today’s labs — Sameer’s files are DE 2.1 and 2.2, the JSON dump is DE 2.3, marketing’s bucket is DE 2.4. Come back to this slide after each lab and tick one off. 3 minutes.',
    },
    {
      type: 'agenda',
      kicker: 'Day 2 · Plan',
      title: 'Four sessions, four labs, one bonus if you are fast',
      items: [
        { time: '9:00', title: 'The data engineer’s job', sub: 'Sources, sinks, five formats, EL vs ELT vs ETL', lab: 'DE 2.1 · 40 min' },
        { time: '10:30', kind: 'break', title: 'Chai break' },
        { time: '10:45', title: 'Better buckets, honest loads', sub: 'Storage classes, lifecycle, bq load, schemas', lab: 'DE 2.2 · 40 min' },
        { time: '12:15', kind: 'lunch', title: 'Lunch' },
        { time: '1:15', title: 'One order, many dishes', sub: 'Nested and repeated fields, STRUCT, UNNEST', lab: 'DE 2.3 · 40 min' },
        { time: '2:45', kind: 'break', title: 'Chai break' },
        { time: '3:00', title: 'Query the lake where it lies', sub: 'External tables, Lakehouse, Iceberg, no-code ingestion', lab: 'DE 2.4 · 40 min' },
        { time: '4:30', title: 'Quiz, recap and bonus lab', sub: '117 years of Uttarakhand rain, real IMD data', lab: 'DE 2.5 · bonus', kind: 'optional' },
      ],
      notes: 'Keep to the clock: labs start on time even if the theory is not finished, because the lab is the part they remember. The data today is the same BhookLagi May data as Day 1 — 78,764 orders in 31 daily files, plus a nested copy of the last 10 days. Each lab builds on the one before (the buckets from DE 2.1 feed DE 2.2 and DE 2.4), so warn them not to delete their buckets in the cleanup steps until the guide says so. 1 minute.',
    },

    // ---------------------------------------------------------------- SESSION 1
    {
      type: 'section',
      num: '01',
      title: 'The data engineer’s job',
      subtitle: 'Move data from where it is born to where questions get asked — in the right shape, at the right moment.',
      time: '9:00 – 10:30',
      emoji: '🧑‍🔧',
      icons: ['storage', 'shell', 'bigquery'],
      notes: 'Session 1 opener. Say the subtitle slowly — it is the job description, and everything today is one part of it. 30 seconds, then move.',
    },
    {
      type: 'bullets',
      kicker: 'Session 1 · The job',
      title: 'What a data engineer actually does all day',
      reveal: true,
      items: [
        { emoji: '🚚', bold: 'Move it.', text: 'Files, databases, APIs, streams — from wherever data is born into one place you control.' },
        { emoji: '🧹', bold: 'Shape it.', text: 'Fix types, kill duplicates, agree on names, so nobody argues about what “revenue” means.' },
        { emoji: '💸', bold: 'Make it cheap.', text: 'Pick formats, layouts and schedules so a question costs paise instead of thousands.' },
        { emoji: '🛡️', bold: 'Make it trustworthy.', text: 'Tests, freshness checks, access rules. If the number on Kabir’s slide is wrong, it is your problem.' },
      ],
      side: { dark: true, emoji: '🧑‍🔧', title: 'Not a report writer', text: 'Analysts answer today’s question. You build the thing that can answer tomorrow’s too.' },
      notes: 'Reveal one at a time and ask which one they think takes the most time. The honest answer is "shape it", always. Map the four verbs to the track: today is Move, Day 3 is Shape and Cheap, Day 4 is Move in real time, Day 5 is Trustworthy. 3 minutes.',
    },
    {
      type: 'flow',
      kicker: 'Session 1 · Sources and sinks',
      title: 'Sources and sinks: the shape of every pipeline',
      reveal: true,
      nodes: [
        { emoji: '🏪', label: 'Sources', sub: 'app, partners, sheets' },
        { icon: 'storage', label: 'Cloud Storage', sub: 'the lake: raw files', hot: true },
        { icon: 'bigquery', label: 'BigQuery', sub: 'the warehouse' },
        { emoji: '🥇', label: 'Gold tables', sub: 'top dishes, demand' },
        { icon: 'datastudio', label: 'Data Studio', sub: 'Kabir opens this' },
      ],
      edges: [{ label: 'upload' }, { label: 'bq load', hot: true }, { label: 'SQL' }, { label: 'refresh' }],
      caption: '🎯 A source is where data comes from, a sink is where it lands. The sink of one step is the source of the next.',
      notes: 'Draw this on the whiteboard too — they rebuild it piece by piece today. Ask where their Day 1 work sits on this picture (one bucket plus one table). Point out that Day 4 swaps the first arrow for Pub/Sub and nothing else changes. "Defining data sources and sinks" is literally a line in the exam guide, section 2.1. 3 minutes.',
    },
    {
      type: 'table',
      kicker: 'Session 1 · Formats 📸',
      title: 'Five file formats, and when each one wins',
      columns: ['Format', 'Shape', 'Best at', 'Use it for'],
      rows: [
        ['CSV', 'rows, plain text', 'everyone can open it', 'the partner file that just landed'],
        ['JSON (NDJSON)', 'rows, can nest', 'one order with its dishes', 'app events, API dumps'],
        ['Avro', 'rows, binary', 'the schema travels with the data', 'loading, moving between systems'],
        ['Parquet', 'columns, binary', 'reading 2 of 15 columns', 'big analytics files in the lake'],
        ['Iceberg', 'Parquet + a table log', 'updates, deletes, time travel', 'a lake you query like a warehouse'],
      ],
      note: '💡 CSV and JSON to receive, Avro to move, Parquet to store, Iceberg when the lake must be edited.',
      notes: 'Photograph slide, so no reveal. Do not lecture all five: ask who has used CSV (everyone) and who has never heard of Avro or Iceberg (most). The one idea that must land: row formats are good for moving data, column formats are good for asking questions. BigQuery’s docs call Avro the preferred format for loading, because it can be read in parallel even when compressed. NDJSON means one JSON object per line — it is the JSON BigQuery loads, and it is what orders_nested.ndjson is. 4 minutes.',
    },
    {
      type: 'poll',
      kicker: '🙋 This or that? · Session 1',
      title: 'Kabir wants SUM(amount) over 78,764 orders. Which file?',
      left: { emoji: '📄', title: 'CSV', text: 'Stored row by row. To add up one column, you read every byte of every row.' },
      right: { emoji: '🧱', title: 'Parquet', text: 'Stored column by column. To add up amount, read that column and skip the other 14.' },
      answer: '🏆 Parquet. A column format lets the reader skip the columns a question does not need. BigQuery storage works the same way.',
      notes: 'Hands up for each side, count them out loud, then reveal. Connect it to Day 1: BigQuery bills for bytes read, and its own storage is columnar for exactly this reason. Then the honest trade-off: CSV still wins when a human or a partner has to open the file. 2 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 1 · Patterns',
      title: 'EL, ELT, ETL: where does the T happen?',
      reveal: true,
      cards: [
        { emoji: '📥', color: 'blue', title: 'EL', text: 'Extract and load. Copy the file in, change nothing. Fastest to build — exactly what you do in Labs DE 2.1 and 2.2.' },
        { emoji: '🧪', color: 'red', title: 'ELT', text: 'Load raw first, then transform with SQL inside BigQuery. Cheap, auditable, re-runnable. Our default all week.' },
        { emoji: '🏭', color: 'green', title: 'ETL', text: 'Transform on the way in, with Dataflow or Managed Service for Apache Spark (Dataproc). For data that may not land as-is.' },
      ],
      bottomNote: '🧠 ELT is the usual default on Google Cloud: storage is cheap and SQL is fast. ETL is a decision you justify.',
      notes: 'Reveal one card at a time. Ask: if you transform on the way in and your logic was wrong, what do you do? You cannot fix history, because you never kept the raw data — that is the argument for ELT in one line. Say the full name once: Managed Service for Apache Spark is what used to be called Dataproc, and the command line still says gcloud dataproc, so old tutorials are not wrong. ELT with SQL is Day 3; ETL with Dataflow is Day 4. 4 minutes.',
    },
    {
      type: 'picker',
      kicker: '🕹️ Your turn · Session 1',
      title: 'EL, ELT or ETL? Shout before the arrow moves',
      rows: [
        { emoji: '📄', scenario: 'Copy the 31 order files into BigQuery exactly as they are, for a first look', answer: 'EL', icon: '📥', why: 'No change needed' },
        { emoji: '🧹', scenario: 'Load the messy partner file first, then fix dates and duplicates with SQL', answer: 'ELT', icon: '🧪', why: 'Raw stays re-runnable' },
        { emoji: '🔒', scenario: 'Phone numbers must be masked before they ever reach the warehouse', answer: 'ETL', icon: '🏭', why: 'Raw may not land' },
        { emoji: '⚡', scenario: 'Live orders must be counted per over while the final is still on', answer: 'ETL, streaming', icon: 'dataflow', why: 'Transform in flight' },
      ],
      notes: 'Let them shout before each reveal. Row three is the one that matters: "may not land as-is" is the giveaway phrase for ETL, and personal data is the classic reason. Row four is a teaser for Day 4. If somebody argues ELT for row three, ask who can read the raw table in the meantime. 3 minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 1 · The lake',
      title: 'Your data lake is three zones and one rule',
      groups: [
        { x: 2.9, y: 2.0, w: 3.6, h: 4.3, label: 'upes-de-$ME-raw', fill: 'FBFAF8' },
        { x: 6.9, y: 2.0, w: 3.6, h: 4.3, label: 'upes-de-$ME-clean', fill: 'FBFAF8' },
      ],
      nodes: [
        { id: 'src', x: 1.55, y: 3.1, emoji: '🏪', label: 'Partner files', sub: 'CSV, NDJSON' },
        { id: 'raw', x: 4.7, y: 3.1, icon: 'storage', label: 'raw/', sub: 'never edited' },
        { id: 'life', x: 4.7, y: 5.25, emoji: '⏳', label: 'lifecycle', sub: 'old files go colder' },
        { id: 'clean', x: 8.7, y: 3.1, icon: 'storage', label: 'clean/', sub: 'typed, deduped' },
        { id: 'cur', x: 8.7, y: 5.25, emoji: '🥇', label: 'curated/', sub: 'ready to report' },
        { id: 'bq', x: 11.6, y: 3.1, icon: 'bigquery', label: 'BigQuery', sub: 'native + external' },
      ],
      edges: [
        { from: 'src', to: 'raw', label: 'upload' },
        { from: 'raw', to: 'life', label: 'rule', dash: true },
        { from: 'raw', to: 'clean', label: 'clean', hot: true },
        { from: 'clean', to: 'cur', label: 'aggregate' },
        { from: 'clean', to: 'bq', label: 'bq load' },
      ],
      notes2: [
        { x: 0.6, y: 6.38, w: 12.1, h: 0.35, text: 'The rule: raw is sacred. You never edit it, so you can always rebuild clean and curated from scratch.', fontSize: 12, align: 'center', italic: true },
      ],
      notes: 'Ask before you explain: agar clean table galat nikla, to kya karoge? Answer: rebuild it from raw — which only works if raw was never touched. Zones can be prefixes in one bucket or separate buckets; we use two buckets because permissions are set per bucket, so an analyst can read clean without ever being able to write raw. The lifecycle box is explained properly after the break — in the lab it is copy-paste. 4 minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 1 · Hands on',
      title: 'Build the lake in Cloud Shell',
      lang: 'bash',
      file: 'Cloud Shell · gcloud storage',
      code: `# 1. two buckets, one region, uniform access
gcloud storage buckets create gs://upes-de-$ME-raw \\
  --location=asia-south1 --uniform-bucket-level-access
gcloud storage buckets create gs://upes-de-$ME-clean \\
  --location=asia-south1 --uniform-bucket-level-access

# 2. land all 31 days, one dt= folder per day
for d in $(seq -w 1 31); do
  gcloud storage cp \\
    gs://upes-de-shared/orders/orders_2026-05-$d.csv \\
    gs://upes-de-$ME-raw/raw/orders/dt=2026-05-$d/
done

# 3. what landed, and how big is it?
gcloud storage ls gs://upes-de-$ME-raw/raw/orders/
gcloud storage du --summarize --readable-sizes \\
  gs://upes-de-$ME-raw`,
      callouts: [
        'Bucket names are global across all of Google Cloud. Yours carries your roll number, so it is unique.',
        'One region all day: asia-south1. Later, BigQuery refuses to load from a bucket in another location.',
        'dt=YYYY-MM-DD folders let the date do the talking. In Session 4, BigQuery reads the date from the path.',
        'Uniform access switches off per-file permissions, so IAM on the bucket is the only thing to check.',
      ],
      notes: 'Everyone runs command 1 together before you continue, so region and naming mistakes surface now, not in the lab. The classic error is "bucket name already taken" — the global-namespace lesson landing for free. The loop copies 31 files one by one; it takes a minute or so, and that is fine. dt= style folders are called Hive partitioning, and they pay off in Session 4. If the shared-bucket path differs on the day, the lab guide has the exact one. 6 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 1 · Real company',
      title: 'Real company: Uber stopped transforming on the way in',
      cards: [
        { emoji: '😵', color: 'red', title: 'The problem', text: 'Before 2014, ad hoc ETL jobs copied JSON from many sources into the warehouse. Different users transformed the same data differently, so it got ingested more than once.' },
        { emoji: '🛠️', color: 'blue', title: 'What they did', text: 'Built a Hadoop data lake where all raw data was ingested only once, with no transformation during ingestion, and stored as Apache Parquet.' },
        { icon: 'storage', color: 'green', title: 'The idea you just learned', text: 'EL into a raw zone, transform later with SQL (ELT), and store in a column format. Your raw/ zone is the same move.' },
      ],
      source: 'Uber Engineering blog, “Uber’s Big Data Platform: 100+ Petabytes with Minute Latency”, 17 Oct 2018 — uber.com/blog/uber-big-data-platform',
      notes: 'Tell it as a story: a big company, many teams, everybody cleaning the same data their own way, and backfills that were painful because every ETL job was different. Their fix is exactly today’s lesson: land raw once, untouched, in a column format, and transform afterwards. Then the teaser: the same post says their next problem was that new data showed up only once every 24 hours — which is what Day 4 streaming fixes. Uber did this on Hadoop, not Google Cloud; the idea is what transfers. 3 minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 1 · How it breaks',
      title: 'Four ways a lake turns into a swamp in week one 💥',
      reveal: true,
      items: [
        { emoji: '🌍', bold: 'Wrong location.', text: 'Bucket in a US region, dataset in asia-south1. Later the load job simply refuses.' },
        { emoji: '✍️', bold: 'Someone edits raw.', text: 'Now nobody can rebuild yesterday. Raw is append-only; clean is where you fix things.' },
        { emoji: '🧾', bold: 'No naming convention.', text: 'orders_final_v2_USE_THIS.csv. Use dt=YYYY-MM-DD folders and let the date do the talking.' },
        { emoji: '🤷', bold: 'Nobody knows what is in it.', text: 'A file with no owner and no description is a swamp. Write a README in the bucket on day one.' },
      ],
      side: { emoji: '🧊', title: 'Raw is sacred', text: 'Land it once, never edit it, and every table downstream becomes re-buildable.' },
      notes: 'Ask who has a file called final_v2 on their laptop right now — everybody laughs, everybody has one. The location mistake is the most common failure in today’s labs, so say it twice: everything in asia-south1. The swamp point sets up Day 5, where Knowledge Catalog (formerly Dataplex, still gcloud dataplex on the command line) documents what is in the lake. 3 minutes.',
    },
    {
      type: 'lab',
      id: 'DE 2.1',
      title: 'Build the data lake: raw, clean, curated',
      minutes: 40,
      level: 'Beginner',
      build: [
        { icon: 'storage', label: '2 buckets' },
        { emoji: '🗂️', label: '31 days' },
        { emoji: '🥇', label: 'Zones' },
        { emoji: '⏳', label: 'Lifecycle' },
      ],
      steps: [
        'Create upes-de-$ME-raw and -clean in asia-south1',
        'Land all 31 order files under raw/orders/dt=…/',
        'Copy the menu and restaurant files into raw/ too',
        'Add a lifecycle rule to raw: old files go colder',
        'Check sizes and classes with gcloud storage',
        'Answer: which zone may an analyst never write to?',
      ],
      done: 'all 31 days are listed under raw/orders/, and your lifecycle rule shows up on the bucket.',
      guide: 'labs/de/day2/lab-2.1-build-the-data-lake',
      notes: 'Walk the room in the first five minutes — that is when region and bucket-name errors appear. The lifecycle step is copy-paste from the guide for now; Session 2 explains every field of it, so reassure anyone who feels lost. Boss level: a second rule that deletes anything under tmp/ after 7 days. Call time at 35 minutes so everybody reaches the cleanup step — and remind them the buckets stay, because DE 2.2 loads from them. 40 minutes.',
    },

    // ---------------------------------------------------------------- SESSION 2
    {
      type: 'section',
      num: '02',
      title: 'Better buckets, honest loads',
      subtitle: 'Where your files live, how cold they get, who can touch them — then 78,764 orders into BigQuery, your way.',
      time: '10:45 – 12:15',
      emoji: '🪣',
      icons: ['storage', 'bigquery', 'shell'],
      notes: 'Session 2 opener, straight after chai. Promise: first we explain the bucket settings they just clicked through, then we load BigQuery properly. 30 seconds.',
    },
    {
      type: 'meme',
      variant: 'pov',
      text: 'You kept last year’s order files in Standard class. Nobody opened them. Not once.',
      emoji: '💸',
      punchline: 'A storage class is a bet on how often a file gets read. Place the bet on purpose.',
      notes: 'Ten seconds of laughing, then the point: storage is cheap, but cheap times forever is not. Ask how many photos on their phone they have not opened in a year — same pattern, same fix. That leads straight into the classes table. 1 minute.',
    },
    {
      type: 'table',
      kicker: 'Session 2 · Storage classes 📸',
      title: 'Pay less for the files nobody opens',
      columns: ['Class', 'Minimum duration', 'Google’s guidance', 'BhookLagi example'],
      rows: [
        ['Standard', 'none', 'hot data, or kept only briefly', 'this month’s order files'],
        ['Nearline', '30 days', 'read about once a month or less', 'last quarter’s raw CSVs'],
        ['Coldline', '90 days', 'read at most once a quarter', 'last year’s raw zone'],
        ['Archive', '365 days', 'read less than once a year', 'old orders kept for audit'],
      ],
      highlight: [1],
      note: '📄 docs.cloud.google.com/storage/docs/storage-classes (checked 18 Sep 2026). Delete early and early-deletion charges apply.',
      notes: 'The trap they must remember: a minimum duration means deleting the file early still costs you, so Archive is not automatically cheaper — only if you genuinely leave the file alone. The highlighted row is what our lifecycle rule uses. The docs also list a new class called Rapid, for high-performance zonal buckets — not relevant to a lake, so skip it unless asked. Never quote prices from memory; open the pricing page if they ask. 3 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 2 · Four choices',
      title: 'Four choices every bucket makes, on purpose or by accident',
      reveal: true,
      cards: [
        { emoji: '📍', color: 'blue', title: 'Location', text: 'A region (asia-south1, Mumbai), a dual-region (a pair of regions) or a multi-region (a big area). A region still keeps copies across zones.' },
        { emoji: '🌡️', color: 'green', title: 'Default class', text: 'Standard, unless you say otherwise. Each file can have its own class, and lifecycle rules can change it later.' },
        { emoji: '🔐', color: 'red', title: 'Access', text: 'Uniform bucket-level access: ACLs off, IAM only. Google recommends it. After 90 days on, it can no longer be turned off.' },
        { emoji: '🤖', color: 'purple', title: 'Autoclass', text: 'Optional. Google moves each file by its last access: untouched for 30 days goes to Nearline, and so on down.' },
      ],
      bottomNote: '📄 docs.cloud.google.com/storage/docs — locations · uniform-bucket-level-access · autoclass (checked 18 Sep 2026)',
      notes: 'Reveal one at a time and ask which one they chose in DE 2.1 without thinking — probably all four. Location is the one you cannot fix with a flag later, so it matters most. Lifecycle rules are for when you know the access pattern; Autoclass is for when you do not. We keep Autoclass off in the shared project so everybody sees the same thing. 4 minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 2 · Lifecycle',
      title: 'The lifecycle rule from DE 2.1, line by line',
      lang: 'bash',
      file: 'Cloud Shell · lifecycle.json',
      code: `# a lifecycle rule = an action + conditions
cat > lifecycle.json <<'EOF'
{"rule": [
  {"action": {"type": "SetStorageClass",
              "storageClass": "NEARLINE"},
   "condition": {"age": 30, "matchesPrefix": ["raw/"]}},
  {"action": {"type": "Delete"},
   "condition": {"age": 7, "matchesPrefix": ["tmp/"]}}
]}
EOF

# put it on the bucket, then read it back
gcloud storage buckets update gs://upes-de-$ME-raw \\
  --lifecycle-file=lifecycle.json
gcloud storage buckets describe gs://upes-de-$ME-raw \\
  --format="default(lifecycle_config)"`,
      callouts: [
        'Two rules: move raw files to Nearline after 30 days, delete scratch files in tmp/ after 7.',
        'age counts days since the file was created. Today’s files will not move for 30 days — expected.',
        'matchesPrefix keeps a rule away from files you meant to keep. Test a new Delete rule on a copy.',
        'Changes can take up to 24 hours to take effect. After that it runs by itself, with no code.',
      ],
      notes: 'Walk through the JSON slowly — it is the first config-as-code they meet, and most of the Boss-level answers from DE 2.1 are here. Stress callout 3: a Delete rule on the wrong prefix is the fastest way to lose data in a real job. Ask what would happen with no matchesPrefix on the Delete rule: every file older than 7 days, gone. 4 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 2 · Real company',
      title: 'Real company: Picsart and the photos nobody reopens',
      cards: [
        { emoji: '😵', color: 'red', title: 'The problem', text: 'Picsart’s tools create over two million image files a day, kept for years. But most users do not reopen old photos and stickers every day.' },
        { emoji: '🛠️', color: 'blue', title: 'What they did', text: 'Turned on Autoclass, which moves each file by its last access. In their words: storage costs down around 40% after 90 days.' },
        { icon: 'storage', color: 'green', title: 'The idea you just learned', text: 'Match the storage class to how often a file is read. Write lifecycle rules when you know the pattern; use Autoclass when you do not.' },
      ],
      source: 'Google Cloud blog, 11 Nov 2023 — cloud.google.com/blog/products/storage-data-transfer/autoclass-now-available-for-existing-cloud-storage-buckets',
      notes: 'The quote is from Picsart’s VP of Infrastructure in Google’s own blog post, so we can use it — but say "in their words" when you give the 40%, because it is their measurement, not ours. The lesson is the access pattern: millions of files, most of them never reopened. Ask the room which BhookLagi files look like that — old order files, rider selfies, invoices. 3 minutes.',
    },
    {
      type: 'quiz',
      kicker: '⚡ Quick quiz · Session 2',
      question: 'Old order files must be kept for audit, get read maybe once a year, and Riya wants them cheap. Which class?',
      options: [
        'Standard — keep it simple',
        'Nearline, 30-day minimum',
        'Coldline, 90-day minimum',
        'Archive, 365-day minimum',
      ],
      answer: 3,
      explain: 'Google’s guidance for Archive is data you plan to access less than once a year. It has a 365-day minimum, so delete it early and early-deletion charges apply.',
      notes: 'Hands up for each option before you click. The room usually splits between Coldline and Archive — that is the right argument to have. Make them say the reason out loud: how often is it read, and how long will it definitely stay? 2 minutes.',
    },
    {
      type: 'meme',
      variant: 'expectation',
      kicker: '😂 Meme break · loading',
      title: 'Schema autodetect, the first week',
      expectation: 'Autodetect reads my whole file and picks the perfect type for every column',
      reality: 'It read up to 500 rows of one random file. Next week a file with a blank column breaks the 2 AM load',
      e1: '😇',
      e2: '💀',
      notes: 'Ten seconds of laughing, then the fact: Google’s docs say autodetect picks a random file and scans up to the first 500 rows, and a column that is empty in that sample becomes STRING. On today’s clean files it will mostly guess right — that is exactly why people trust it and get burned later. Ask who has seen a number column turn into text in Excel. 1 minute.',
    },
    {
      type: 'steps',
      kicker: 'Session 2 · Loading',
      title: 'What a load job actually does',
      reveal: true,
      steps: [
        { emoji: '📄', title: 'Read', text: 'BigQuery reads the files straight from your bucket — any storage class. No download, no server, no Python.' },
        { emoji: '🔍', title: 'Decide the schema', text: 'Autodetect samples up to 500 rows of one file, or you hand it a schema file. Explicit wins in production.' },
        { emoji: '🧱', title: 'Write columns', text: 'Rows become compressed, columnar storage in your dataset. The file in the bucket stays untouched.' },
        { emoji: '📋', title: 'Log the job', text: 'Rows loaded, bad records, errors — all kept in the job history you can read later.' },
      ],
      caption: '🎯 Batch loading is free on the shared slot pool. You pay to store the table, not to load it.',
      source: 'docs.cloud.google.com/bigquery/docs/schema-detect · cloud.google.com/bigquery/pricing (checked 18 Sep 2026)',
      notes: 'Stress step 3: this is the moment CSV text becomes columnar storage, which is why queries later are fast. Ask what happens to the file in the bucket — nothing, it stays; somebody always assumes loading moves it. The caption is from Google’s pricing page (batch loading uses a shared pool called default-pipeline); do not add numbers to it. 3 minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 2 · Hands on',
      title: 'Load it two ways: guess first, then tell it',
      lang: 'bash',
      file: 'Cloud Shell · bq load',
      code: `# A. autodetect: fine for a first look
bq load --autodetect --source_format=CSV \\
  --skip_leading_rows=1 \\
  bhooklagi_$ME.orders_auto \\
  "gs://upes-de-$ME-raw/raw/orders/*.csv"

# B. explicit schema: written once, kept in Git
bq load --replace --source_format=CSV \\
  --skip_leading_rows=1 \\
  bhooklagi_$ME.orders \\
  "gs://upes-de-$ME-raw/raw/orders/*.csv" \\
  ./schema/orders.json

# C. prove what landed
bq show --schema --format=prettyjson bhooklagi_$ME.orders
bq query --use_legacy_sql=false \\
  "SELECT COUNT(*) AS orders FROM bhooklagi_$ME.orders"`,
      callouts: [
        'One * picks up all 31 days, dt= subfolders included. Only one * per path is allowed.',
        'Autodetect guesses from a sample. Great for exploring, risky for anything that runs every night.',
        '--replace overwrites. Without it a load appends, and Day 1’s 78,764 rows quietly double.',
        'bq show proves the schema, the count proves the load: it must say 78,764.',
      ],
      notes: 'Run A and B live; the 78,764 at the end is the applause moment. Common breakages: forgetting --skip_leading_rows=1, not quoting the gs:// path, and two asterisks in one path — Google’s docs say multiple wildcards are unsupported, so dt=2026-05-*/*.csv fails. The schema file comes with the lab repo: 15 fields, one line each. If anyone asks, --location is not needed here because the dataset already has one. 6 minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 2 · How it breaks',
      title: 'Five ways a load job ruins your morning 💥',
      reveal: true,
      items: [
        { emoji: '🎲', bold: 'Autodetect guessed.', text: 'A column that is blank in its sample becomes STRING, and every query after that has to CAST.' },
        { emoji: '📰', bold: 'Forgot --skip_leading_rows=1.', text: 'The header is read as data, “amount” is not a number, and the job fails.' },
        { emoji: '🌍', bold: 'Bucket and dataset disagree.', text: 'Google’s rule: the bucket must be in the same location as the dataset. Ours: asia-south1, always.' },
        { emoji: '🔁', bold: 'Ran it twice.', text: 'A load appends by default. Run it twice and every order is there twice. Use --replace on reruns.' },
        { emoji: '🤫', bold: 'The partner added a column.', text: 'An explicit schema fails loudly instead of quietly. Loud is what you want.' },
      ],
      side: { dark: true, emoji: '🧰', title: 'Riya’s load rules', text: 'Schema file in Git · one region · skip the header · --replace on reruns · read the job history first' },
      notes: 'Reveal one at a time and ask who has met each one already. Item four catches half the room in the lab, so say it twice. Item five is the interview answer: you want a loud failure rather than a quiet wrong number. Adding a column later is allowed with the right flags; changing a column’s type is not — mention it only if asked. 3 minutes.',
    },
    {
      type: 'lab',
      id: 'DE 2.2',
      title: 'Load it up: autodetect, then a real schema',
      minutes: 40,
      level: 'Beginner',
      build: [
        { icon: 'storage', label: 'Raw files' },
        { emoji: '🎲', label: 'Autodetect' },
        { emoji: '📐', label: 'Schema file' },
        { icon: 'bigquery', label: 'orders' },
      ],
      steps: [
        'Load all 31 days with --autodetect into orders_auto',
        'Read the guessed schema with bq show --schema',
        'Reload into orders with schema/orders.json, --replace',
        'Compare the two schemas, column by column',
        'Break it: load one file without --skip_leading_rows',
        'Count rows in both tables: each must say 78,764',
      ],
      done: 'orders holds 78,764 rows with your schema, and you can say why explicit beats autodetect.',
      guide: 'labs/de/day2/lab-2.2-load-it-up',
      notes: 'Step 5 is the fun one: they break it on purpose, read the error in the job history, and fix it — that is the real skill. If step 6 says 157,528, they forgot --replace; perfect teaching moment. Boss level: load one file as Avro or Parquet if the guide provides it and see that no schema is needed at all. Keep orders_auto for now; the cleanup step drops it. 40 minutes.',
    },

    // ---------------------------------------------------------------- SESSION 3
    {
      type: 'section',
      num: '03',
      title: 'One order, many dishes',
      subtitle: 'An order is one row with a list inside. BigQuery can store it exactly like that, and SQL can unpack it.',
      time: '1:15 – 2:45',
      emoji: '🍛',
      icons: ['bigquery', 'storage', 'shell'],
      notes: 'Session 3 opener, right after lunch — start loud and use food, because this whole session is about dishes. Promise them that by the chai break they will answer Tanya’s question: what does Bidholi actually order? 30 seconds.',
    },
    {
      type: 'poll',
      kicker: '🙋 This or that? · Session 3',
      title: 'Order O0051386 has four dish lines. How do you store it?',
      left: { emoji: '🗂️', title: 'Two tables', text: 'orders and order_items, joined on order_id in every single query about dishes.' },
      right: { emoji: '📦', title: 'One row, a list inside', text: 'The order row carries its dishes as an array. No join needed.' },
      answer: '🏆 For analytics in BigQuery, usually the list. Google’s docs: denormalize, and use nested and repeated columns.',
      notes: 'Hands up first. Most of the room learnt "two tables, normalise everything" in their DBMS course, and that is still right for the app database that takes orders. The twist: an analytics warehouse reads far more than it writes, so avoiding the join usually wins. "Deciding the degree of data normalization" is a line in the exam guide, section 3.2. 2 minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 3 · The picture',
      title: 'Same order, two shapes',
      groups: [
        { x: 0.65, y: 2.05, w: 5.95, h: 3.75, label: 'App database · 2 tables + a JOIN', fill: 'FBFAF8' },
        { x: 6.95, y: 2.05, w: 5.75, h: 3.75, label: 'BigQuery · 1 row, dishes inside', fill: 'FBFAF8' },
      ],
      nodes: [
        { id: 'ord', x: 1.95, y: 3.55, w: 2.2, h: 1.5, emoji: '🧾', label: 'orders', sub: 'O0051386 · Jakhan' },
        { id: 'i1', x: 4.95, y: 2.7, w: 2.85, h: 0.55, label: 'O0051386 · Cappuccino' },
        { id: 'i2', x: 4.95, y: 3.3, w: 2.85, h: 0.55, label: 'O0051386 · Cold Coffee' },
        { id: 'i3', x: 4.95, y: 3.9, w: 2.85, h: 0.55, label: 'O0051386 · Chicken Momos' },
        { id: 'i4', x: 4.95, y: 4.5, w: 2.85, h: 0.55, label: 'O0051386 · Chicken Momos' },
        { id: 'row', x: 9.82, y: 3.55, w: 5.2, h: 1.9, emoji: '📦', label: 'O0051386 · Jakhan · UPI', sub: 'items: [Cappuccino, Cold Coffee, Chicken Momos, Chicken Momos]', hot: true },
      ],
      edges: [
        { from: 'ord', to: 'i2', label: 'JOIN', hot: true, labelDy: -0.3 },
      ],
      notes2: [
        { x: 0.8, y: 5.05, w: 5.6, h: 0.6, text: '5 rows in 2 tables. Every question about dishes needs a JOIN.', fontSize: 12, align: 'center' },
        { x: 7.1, y: 5.05, w: 5.45, h: 0.6, text: '1 row. The dishes travel with the order, so nothing can get lost.', fontSize: 12, align: 'center' },
      ],
      stickers: [{ x: 4.3, y: 5.95, w: 4.7, text: 'Same data. Only one of them needs a JOIN every time.', fontSize: 12.5, rotate: -2 }],
      notes: 'This is a real order from our generated file — students can find O0051386 themselves in the lab. Point at the left: this is how the app database stores it, and it is correct there. Point at the right: this is how orders_nested.ndjson stores it, one line per order with the dishes inside. Notice momos appear twice as two lines — real data is like that, and it matters when we count. 3 minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 3 · The file',
      title: 'One line of orders_nested.ndjson = one whole order',
      lang: 'bash',
      file: 'Cloud Shell · first line, pretty-printed (some fields trimmed)',
      code: `gcloud storage cat gs://upes-de-shared/orders_nested.ndjson \\
  | head -n 1 | jq .

{
  "order_id": "O0051386",
  "order_ts": "2026-05-22 18:30:58+05:30",
  "area": "Jakhan",
  "item_count": 4,
  "amount": 627,
  "payment_method": "UPI",
  "items": [
    { "item_id": "I00310", "item_name": "Cappuccino",
      "qty": 1, "price": 180 },
    { "item_id": "I00309", "item_name": "Cold Coffee",
      "qty": 1, "price": 144 },
    ...two more lines, both Chicken Momos (6)
  ]
}`,
      callouts: [
        'NDJSON = one complete JSON object per line. That is the JSON flavour BigQuery loads.',
        'items is an array: a list of small records, each with the same four fields.',
        'amount is the order total and includes a delivery fee, so it is not just the sum of the dish prices.',
        'Load it with --source_format=NEWLINE_DELIMITED_JSON. A CSV cannot hold nested data at all.',
      ],
      notes: 'Run the first command live if the wifi allows — jq is already installed in Cloud Shell. Ask what item_count means (number of dish lines, 4 here). Callout 3 matters later: amount includes a delivery fee, so when they add up qty × price the totals will not match, and that is correct, not a bug. The nested file covers the last 10 days of May (22–31); a load should give 27,379 rows, which is the sum of those days in DATA-FACTS.json. 4 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 3 · Concepts',
      title: 'Three shapes and one verb',
      reveal: true,
      cards: [
        { emoji: '📦', color: 'blue', title: 'STRUCT', text: 'A small record inside one cell: {item_name, qty, price}. Read a field with a dot, like i.item_name. The schema calls it RECORD.' },
        { emoji: '📚', color: 'green', title: 'ARRAY', text: 'A list of values of one type, in one cell. The schema shows it as mode REPEATED.' },
        { emoji: '🍱', color: 'yellow', title: 'ARRAY<STRUCT>', text: 'A list of records — exactly what items is. One order, four dish records, still one row.' },
        { emoji: '🔓', color: 'red', title: 'UNNEST', text: 'Turns an array into rows, one per element, so you can GROUP BY a dish. The verb you type all afternoon.' },
      ],
      bottomNote: '📄 docs.cloud.google.com/bigquery/docs/nested-repeated — “BigQuery performs best when your data is denormalized.”',
      notes: 'Reveal one card at a time. Ask them to guess what REPEATED means before you reveal card two. The quote in the bottom note is Google’s own line, so they can use it in an interview. One limit worth knowing for the exam: an array cannot directly contain another array. 4 minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 3 · Hands on',
      title: 'UNNEST: from one row per order to one row per dish',
      lang: 'sql',
      file: 'BigQuery · orders_nested   (r0000001 = your $ME)',
      code: `-- 1. one row per order, dishes still inside
SELECT order_id, area, ARRAY_LENGTH(items) AS lines
FROM \`bhooklagi_r0000001.orders_nested\`
LIMIT 5;

-- 2. unpack: one row per dish line
SELECT o.order_id, o.area, i.item_name, i.qty, i.price
FROM \`bhooklagi_r0000001.orders_nested\` AS o,
     UNNEST(o.items) AS i
WHERE o.area = 'Bidholi'
LIMIT 20;

-- 3. what Tanya asked: top dishes in Bidholi
SELECT i.item_name, SUM(i.qty) AS units
FROM \`bhooklagi_r0000001.orders_nested\` AS o,
     UNNEST(o.items) AS i
WHERE o.area = 'Bidholi'
GROUP BY i.item_name
ORDER BY units DESC
LIMIT 10;`,
      callouts: [
        'ARRAY_LENGTH(items) = dish lines in the order. No join, no second table.',
        'The comma before UNNEST joins each order to its own dishes, and only its own.',
        'i.item_name reads a field inside the STRUCT — dot notation, just like JSON.',
        'Lab DE 2.3 asks this for every area at once: add area to the GROUP BY.',
      ],
      notes: 'The slide they will photograph. Type query 3 with them rather than pasting. The console does not expand $ME, so they type their own roll number where r0000001 is. Ask what ARRAY_LENGTH means in business terms — number of dish lines in the order. Then warn them: the classic mistake is SUM(amount) after UNNEST, which the quiz is about. 7 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 3 · Real company',
      title: 'Real company: Google Analytics exports events as nested rows',
      cards: [
        { emoji: '😵', color: 'red', title: 'The problem', text: 'Every website event — a page view, an add-to-cart, a purchase — comes with its own set of parameters, and a purchase can hold many items.' },
        { emoji: '🛠️', color: 'blue', title: 'What they did', text: 'The GA4 export to BigQuery writes an events_YYYYMMDD table per day. event_params is a repeated RECORD of key and value; items is too.' },
        { icon: 'bigquery', color: 'green', title: 'The idea you just learned', text: 'ARRAY<STRUCT> plus UNNEST. Anyone analysing a GA4 export unnests event_params to read a parameter — your Lab DE 2.3 skill.' },
      ],
      source: 'Google Analytics Help, “[GA4] BigQuery Export schema” — support.google.com/analytics/answer/7029846',
      notes: 'This is the most common nested table in the real world: any website that turns on the GA4 export gets exactly this shape. Google’s schema page even warns that one event may appear as one or many rows depending on whether you unnest its repeated records — the same double-counting trap as our orders. If anyone does marketing analytics in an internship, this slide pays for itself. 3 minutes.',
    },
    {
      type: 'quiz',
      kicker: '⚡ Quick quiz · Session 3',
      question: 'You UNNEST(items), then SUM(o.amount) per area. Revenue comes out far too high. What went wrong?',
      options: [
        'UNNEST repeats the order once per dish line',
        'NDJSON files always load twice',
        'amount is stored per dish, not per order',
        'The query cache served old numbers',
      ],
      answer: 0,
      explain: 'After UNNEST, every dish line carries a copy of the whole order row, amount included. Sum amount before unnesting, or sum qty × price after.',
      notes: 'Let them vote before the reveal; option C gets votes from people who did not look at the file. Then draw it: order O0051386 has four dish lines, so its 627 gets added four times. This mistake has embarrassed real analysts in real board meetings. 2 minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 3 · How it breaks',
      title: 'Four ways nested data bites back 💥',
      reveal: true,
      items: [
        { emoji: '🧮', bold: 'Double counting.', text: 'SUM(amount) after UNNEST adds each order once per dish line. Aggregate orders first, unnest only for dish questions.' },
        { emoji: '🕳️', bold: 'Vanishing orders.', text: 'A comma or INNER JOIN with UNNEST drops rows whose array is empty or NULL. LEFT JOIN UNNEST keeps them.' },
        { emoji: '🧾', bold: 'Dish total ≠ order total.', text: 'amount includes a delivery fee, so SUM(qty × price) never matches SUM(amount). Say which one you mean.' },
        { emoji: '📄', bold: 'Nested data in a CSV.', text: 'CSV cannot hold nested or repeated fields. Keep the NDJSON, or use Avro or Parquet.' },
      ],
      side: { emoji: '🧠', title: 'Unnest late', text: 'Store it nested, and flatten only inside the query that actually needs dishes.' },
      notes: 'Item two is straight from Google’s arrays page: flattening with INNER JOIN excludes rows with empty or NULL arrays. Our data has no empty item lists, but a real app will — a cancelled order, a test order. Item three saves them from a panicked Slack message to Sameer later. 3 minutes.',
    },
    {
      type: 'lab',
      id: 'DE 2.3',
      title: 'Unpack the orders: top dishes per area',
      minutes: 40,
      level: 'Core',
      build: [
        { icon: 'storage', label: 'NDJSON' },
        { icon: 'bigquery', label: 'Nested load' },
        { emoji: '🔓', label: 'UNNEST' },
        { emoji: '🏆', label: 'Top dishes' },
      ],
      steps: [
        'Load orders_nested.ndjson with a nested schema',
        'Find items as RECORD, REPEATED in bq show --schema',
        'Count dish lines per order with ARRAY_LENGTH',
        'UNNEST and list every dish sold in Bidholi',
        'Top 3 dishes for every area, in one query',
        'Show SUM(amount) inflating after UNNEST, then fix it',
      ],
      done: 'one query returns the top dishes for every area, and your revenue check matches SUM(amount) before UNNEST.',
      guide: 'labs/de/day2/lab-2.3-unpack-the-orders',
      notes: 'Step 5 is where people get stuck — "top 3 per area" needs a window function (ROW_NUMBER with QUALIFY); the guide gives the shape but not the answer, so let them struggle for five minutes before hinting. Step 6 makes the double-counting bug visible on their own screen, which is the point. Boss level: add each area’s share of Bidholi-style late-night orders. 40 minutes.',
    },

    // ---------------------------------------------------------------- SESSION 4
    {
      type: 'section',
      num: '04',
      title: 'Query the lake where it lies',
      subtitle: 'Not every file deserves a load job. External tables, the Lakehouse, Iceberg — and pipelines you never have to write.',
      time: '3:00 – 4:30',
      emoji: '🧊',
      icons: ['storage', 'bigquery', 'datastream'],
      notes: 'Session 4 opener. The whole session answers one question: do I have to copy this data to use it? Sometimes yes, sometimes no, and knowing which is the skill. 30 seconds.',
    },
    {
      type: 'chat',
      kicker: 'Session 4 · The problem',
      title: '3:02 PM — “query it, but do not copy it” 🙄',
      group: 'BhookLagi · data requests',
      members: 'Riya (CTO), Sameer (analyst), Kabir (CEO), you',
      messages: [
        { from: 'Sameer', text: 'Marketing says: query our files if you like, but do not copy them into your warehouse. 🙄', time: '3:02 PM' },
        { from: 'Riya', text: 'And the app database has every live order. Nobody runs analytics on it — checkout slows down.', time: '3:03 PM' },
        { from: 'Kabir', text: 'I want ONE dashboard. I do not care where the files live. 😤', time: '3:04 PM' },
        { from: 'you', side: 'right', text: 'External table for marketing’s files. A no-code stream for the app database. One dashboard on top.', time: '3:06 PM' },
      ],
      side: { emoji: '🎯', title: 'By 4:30', text: 'You query files you never loaded, and you know which no-code service keeps a database in sync.' },
      notes: 'Read it in character. Ask who has been told "you can look but you cannot copy" — every group project has that friend. In the lab, your own raw/orders files play the part of marketing’s bucket, so nobody needs extra data. Riya’s line is the Day 1 rule again: never run analytics on the database that takes the orders. 2 minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 4 · The picture',
      title: 'Native table = a copy. External table = a pointer.',
      groups: [
        { x: 0.7, y: 3.05, w: 2.3, h: 2.35, label: 'Cloud Storage', fill: 'FBFAF8' },
        { x: 5.2, y: 2.0, w: 2.9, h: 4.35, label: 'bhooklagi_$ME', fill: 'FBFAF8' },
      ],
      nodes: [
        { id: 'files', x: 1.85, y: 4.25, w: 1.9, h: 1.6, icon: 'storage', label: 'raw/orders/', sub: '31 CSV files' },
        { id: 'native', x: 6.65, y: 3.0, w: 2.3, h: 1.45, icon: 'bigquery', label: 'orders', sub: 'native: a copy' },
        { id: 'ext', x: 6.65, y: 5.35, w: 2.3, h: 1.45, emoji: '🔗', label: 'orders_ext', sub: 'external: a pointer' },
        { id: 'sql', x: 11.2, y: 4.2, w: 2.2, h: 1.6, emoji: '⌨️', label: 'Your SQL', sub: 'same syntax', hot: true },
      ],
      edges: [
        { from: 'files', to: 'native', label: 'bq load' },
        { from: 'ext', to: 'files', label: 'read at query time', dash: true },
        { from: 'sql', to: 'native', label: 'fast' },
        { from: 'sql', to: 'ext', label: 'slower', hot: true },
      ],
      stickers: [{ x: 8.75, y: 5.95, w: 3.95, text: 'Drop orders_ext: files are safe. Delete the files: orders_ext breaks.', fontSize: 11.5, rotate: -2 }],
      notes: 'Say it as a pair: native is a copy BigQuery owns; external is a pointer to files somebody else owns. Ask which one still works if marketing deletes their bucket tonight — only the native copy. Ask which one shows marketing’s newest file the moment it lands — only the pointer. That trade-off is the whole session. 3 minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 4 · Hands on',
      title: 'An external table that reads the date from the folder name',
      lang: 'sql',
      file: 'BigQuery · external table   (r0000001 = your $ME)',
      code: `-- nothing is copied: this table is a pointer to your raw zone
CREATE OR REPLACE EXTERNAL TABLE \`bhooklagi_r0000001.orders_ext\`
WITH PARTITION COLUMNS (dt DATE)
OPTIONS (
  format = 'CSV',
  skip_leading_rows = 1,
  uris = ['gs://upes-de-r0000001-raw/raw/orders/*'],
  hive_partition_uri_prefix = 'gs://upes-de-r0000001-raw/raw/orders'
);

-- the dt= folders became a column you can filter on
SELECT area, COUNT(*) AS orders
FROM \`bhooklagi_r0000001.orders_ext\`
WHERE dt = '2026-05-31'
GROUP BY area
ORDER BY orders DESC
LIMIT 5;`,
      callouts: [
        'Nothing is loaded. The schema is detected from the files, and the files stay where they are.',
        'WITH PARTITION COLUMNS turns the dt= folders from DE 2.1 into a real column. That is why we named them so.',
        'Filter on dt and BigQuery skips the other folders’ files. Google calls this partition pruning.',
        'Same SQL as a native table. In the lab you time both and read bytes processed in Job information.',
      ],
      notes: 'This is the payoff for the boring dt= naming in the morning — say so, it makes people feel clever. The syntax is from Google’s DDL reference. Run the query once with the WHERE and once without and compare the numbers on screen; let the room read them out rather than you predicting them. Expect the question "then why load at all?" and park it for the next slide. 6 minutes.',
    },
    {
      type: 'compare',
      kicker: 'Session 4 · Decide',
      title: 'Native table or external table?',
      reveal: true,
      cols: [
        {
          emoji: '🧱', title: 'Native table', sub: 'data inside BigQuery', color: 'red', mark: '•',
          points: [
            'Columnar and compressed: fastest scans',
            'Partitioning and clustering available',
            'DML works: INSERT, UPDATE, MERGE, DELETE',
            'You own a stable copy of the data',
            'The bytes live twice: bucket and table',
          ],
        },
        {
          emoji: '🔗', title: 'External table', sub: 'data stays in the bucket', color: 'blue', mark: '•',
          points: [
            'No copy, no load job, instant to create',
            'Always shows the files as they are now',
            'Files are read at query time, so slower',
            'No DML and no clustering',
            'No consistency guarantee if files change',
          ],
        },
      ],
      verdict: '🏆 Queried every day? Load it. Peek, share or archive? Leave it outside. Need both? That is the lakehouse.',
      notes: 'The exam loves this trade-off. Every limitation on the right is from Google’s external tables page, so they can trust it. The one-line rule: if people query it every day, load it; if you query it twice ever, leave it outside. The verdict’s last line is the bridge to the next slide. 3 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 4 · Lakehouse',
      title: 'Lakehouse and Apache Iceberg, in one slide',
      reveal: true,
      cards: [
        { icon: 'storage', color: 'blue', title: 'Open files', text: 'Your data sits in your own Cloud Storage bucket as Parquet. BigQuery, Spark and other engines read the same files, with no copies.' },
        { emoji: '🧊', color: 'green', title: 'Apache Iceberg', text: 'An open table format: metadata on top of those files that adds updates, deletes, schema changes and time travel.' },
        { emoji: '🏛️', color: 'red', title: 'Lakehouse', text: 'Google’s managed layer for all this, formerly BigLake: shared tables, permissions and a catalog that many engines use.' },
      ],
      bottomNote: '📄 Docs still say “BigLake tables”; Iceberg managed tables were “BigLake tables for Apache Iceberg”. Same thing.',
      notes: 'Keep this to three minutes; it is awareness, not a lab. The line that matters: a lakehouse is a data lake you are allowed to UPDATE. Naming warning, said once: Google’s product page now says "Lakehouse for Apache Iceberg (formerly BigLake)", while many docs pages, flags and tutorials still say BigLake — nothing they find online is wrong. Day 1 introduced the word; today they see why it exists. 3 minutes.',
    },
    {
      type: 'grid',
      kicker: 'Session 4 · No code at all',
      title: 'Sometimes the right pipeline is a form, not code',
      cols: 2,
      items: [
        { icon: 'datastream', name: 'Datastream', text: 'Change data capture from MySQL, PostgreSQL, Oracle, SQL Server', highlight: true },
        { icon: 'bigquery', name: 'Data Transfer Service', text: 'Scheduled loads: Cloud Storage, S3, Google Ads, GA4 and more' },
        { icon: 'storage', name: 'Storage Transfer Service', text: 'Bulk file moves from other clouds, on-premises or HDFS' },
        { emoji: '🧩', name: 'When to write code', text: 'Odd APIs, custom logic, live streams: that is Day 4' },
      ],
      notes: 'Say plainly: the best pipeline is often the one you did not write. Datastream is serverless change data capture — it keeps a copy of an app database in sync by sending only the changes. The Data Transfer Service is the same idea on a schedule, and scheduled queries run on it too (Day 3). Storage Transfer Service is for moving big piles of files, like two years of marketing data sitting in another cloud. All three appear in the exam guide under data migrations, section 1.4. 3 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 4 · Real company',
      title: 'Real company: Falabella stopped copying whole databases',
      cards: [
        { emoji: '😵', color: 'red', title: 'The problem', text: 'Latin America’s largest retail platform copied full database snapshots that took hours to build and load, using custom tools that were hard to debug.' },
        { emoji: '🛠️', color: 'blue', title: 'What they did', text: 'Moved to Datastream for near real-time replication of operational data into BigQuery. Their head of data solutions: “best code = no code!”' },
        { icon: 'datastream', color: 'green', title: 'The idea you just learned', text: 'Change data capture: copy only what changed, all the time, and never run analytics on the live app database.' },
      ],
      source: 'Google Cloud blog, 4 Apr 2023 — cloud.google.com/blog/products/databases/serverless-replication-of-operational-data-into-bigquery',
      notes: 'The quote is from René Delgado, Head of Data Solutions at Falabella, in Google’s own launch post. The story is Riya’s problem at a much bigger scale: copying the whole database every time is slow, and custom scripts break at 3 AM. The post also says their data scientists used to spin up expensive database replicas just to run analytics — exactly what Riya is trying to avoid. 3 minutes.',
    },
    {
      type: 'picker',
      kicker: '🕹️ Pick the service · Session 4',
      title: 'Load, external, Lakehouse or no-code? Decide first',
      rows: [
        { emoji: '📄', scenario: 'A partner drops one CSV in a bucket every night, and it should land in BigQuery', answer: 'Data Transfer Service', icon: 'bigquery', why: 'Scheduled load, no code' },
        { emoji: '🗄️', scenario: 'App database rows must show up in BigQuery within minutes, forever', answer: 'Datastream (CDC)', icon: 'datastream', why: 'Only the changes' },
        { emoji: '🔍', scenario: 'You only need to know whether marketing’s big file is usable at all', answer: 'External table', icon: '🔗', why: 'No copy, instant' },
        { emoji: '🧊', scenario: 'Spark jobs and BigQuery must both read and update one table', answer: 'Iceberg on Lakehouse', icon: '🧊', why: 'One open table' },
        { emoji: '☁️', scenario: 'Two years of files in another cloud must move to Cloud Storage, once', answer: 'Storage Transfer Service', icon: 'storage', why: 'Bulk file move' },
      ],
      notes: 'Let them shout before each reveal — this is the exam-style question they will actually meet. If the room says Dataflow for row one, ask what it would add over a scheduled load: nothing but cost and code. Row four is the only one where the lakehouse is the honest answer. 4 minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 4 · How it breaks',
      title: 'Four ways the lake bites when you query it in place 💥',
      reveal: true,
      items: [
        { emoji: '🐌', bold: 'Slow on purpose.', text: 'External files are read at query time. For a table the whole class queries all day, load it.' },
        { emoji: '🔀', bold: 'Files changed mid-query.', text: 'Google does not guarantee consistency for external data. Never overwrite files while people query them.' },
        { emoji: '🚫', bold: 'UPDATE on an external table.', text: 'Not allowed — no DML on external tables. Need edits on open files? That is what Iceberg is for.' },
        { emoji: '📁', bold: 'A stray file in the folder.', text: 'uris ending in * picks up everything under the prefix. One README.txt in there can break every query.' },
      ],
      side: { dark: true, emoji: '🧰', title: 'Riya’s rule', text: 'Explore outside. Load what people query daily. Never edit files under a live table.' },
      notes: 'Reveal one at a time and ask which one would hurt BhookLagi most on DPL final night — probably the first, because a slow dashboard during the final is useless. Item three is a lab step: they will try an UPDATE and read the error. Item four is why raw/ has a naming convention and why only the loader writes to it. 3 minutes.',
    },
    {
      type: 'lab',
      id: 'DE 2.4',
      title: 'Query the lake without loading it',
      minutes: 40,
      level: 'Core',
      build: [
        { icon: 'storage', label: 'Raw files' },
        { emoji: '🔗', label: 'External' },
        { icon: 'bigquery', label: 'Native' },
        { emoji: '⏱️', label: 'Compare' },
      ],
      steps: [
        'Create orders_ext over raw/orders/ with dt= partitions',
        'Run one GROUP BY on orders_ext and on orders',
        'Record time and bytes processed from Job information',
        'Add WHERE dt = \'2026-05-31\' and compare again',
        'Try an UPDATE on orders_ext and read the error',
        'Write one line: when would you load, when not?',
      ],
      done: 'your table compares native vs external on time and bytes, with and without the dt filter.',
      guide: 'labs/de/day2/lab-2.4-query-the-lake-without-loading',
      notes: 'Insist on the written comparison — the lab is worthless if they only click through. Numbers will differ a little between students, which is fine; the direction is what matters. Boss level: create a Parquet copy of one day with bq extract, point a second external table at it, and compare again. Cleanup drops orders_ext but keeps the buckets. 40 minutes.',
    },

    // ---------------------------------------------------------------- WRAP
    {
      type: 'quiz',
      kicker: '⚡ End of day quiz',
      question: 'Marketing’s files change every hour, analysts query them all day, and it must be fast. Best choice?',
      options: [
        'External table over their bucket',
        'Load into a native table on a schedule',
        'Download the files to your laptop',
        'A new bucket in us-central1',
      ],
      answer: 1,
      explain: 'Queried all day and must be fast means native storage. Keep the files as the raw zone and reload on a schedule, or make them an Iceberg table if other engines need them too.',
      notes: 'Hands up for each before you reveal. Option A is tempting because it is always fresh — ask what "slower on every query, all day" costs in patience. Option D gets a laugh; ask why it is wrong anyway (location, again). 2 minutes.',
    },
    {
      type: 'stats',
      kicker: 'Bonus lab DE 2.5 · Real public data',
      title: 'June 2013 in the Uttarakhand rainfall record',
      stats: [
        { value: '488.9 mm', label: 'Uttarakhand, June 2013', sub: 'About three times the June average for the sub-division — the clearest anomaly in the whole series.', color: 'red' },
        { value: '1901–2017', label: '117 years of monthly data', sub: 'India Meteorological Department sub-divisional rainfall, published as open data on data.gov.in.' },
        { value: '2013', label: 'The Kedarnath disaster', sub: 'A real event in which thousands of people died. Spotting anomalies early is part of why this work matters.' },
      ],
      source: 'Source: data.gov.in · Government Open Data Licence – India. IMD sub-divisional monthly rainfall, 1901–2017.',
      notes: 'Change your tone here, and slow down. State it plainly: 488.9 mm, about three times the June average, and that month is the Kedarnath disaster in which thousands of people died. No jokes on this slide. Then the point: anomaly detection is not an academic exercise, and the first person to see a number like this is usually someone doing the job they are learning today. Credit data.gov.in out loud and move to the lab. 90 seconds.',
    },
    {
      type: 'lab',
      id: 'DE 2.5',
      title: '117 years of Uttarakhand rain',
      minutes: 30,
      level: 'Bonus',
      optional: true,
      build: [
        { emoji: '🌧️', label: 'IMD CSV' },
        { icon: 'storage', label: 'raw/' },
        { icon: 'bigquery', label: 'Load' },
        { emoji: '📈', label: 'Anomaly' },
      ],
      steps: [
        'Get the IMD rainfall CSV (link in the guide)',
        'Land it in raw/imd/ in your raw bucket',
        'bq load it with an explicit schema',
        'Filter to the Uttarakhand sub-division',
        'Rank every June from 1901 to 2017',
        'Put the GODL-India credit line under your result',
      ],
      done: 'your query returns June 2013, at 488.9 mm, as the wettest June in 117 years.',
      guide: 'labs/de/day2/lab-2.5-117-years-of-uttarakhand-rain',
      notes: 'For whoever finished early; the rest can take it home. It reuses every skill from today — land in raw, explicit schema, load, query — on real public data. Insist on the credit line: the Government Open Data Licence requires attribution, and crediting sources is a habit before Day 5 governance. 30 minutes.',
    },
    {
      type: 'recap',
      title: 'DE Day 2 done. You have a lake and a warehouse. 🎉',
      reveal: true,
      points: [
        'Name sources and sinks, and pick CSV, JSON, Avro, Parquet or Iceberg on purpose',
        'Build a zoned lake with the right location, class, access and lifecycle',
        'Load BigQuery with an explicit schema, and say why it beats autodetect',
        'Store an order with its dishes nested, and UNNEST it without double counting',
        'Choose between a load, an external table, the Lakehouse and no-code ingestion',
      ],
      exam: [
        '§2.1 Planning pipelines: sources and sinks',
        '§3.1 Storage systems, costs, lifecycle',
        '§3.2 Data warehouse: degree of normalization',
        '§3.3 Using a data lake · §1.4 Data migrations',
      ],
      examName: 'Google Cloud Professional Data Engineer — exam guide sections',
      next: 'DE Day 3 — make it fast, clean and cheap: partitioning, clustering, raw to gold, MERGE and quality gates.',
      notes: 'Reveal the five points and ask for a thumbs up or down on each — anything with thumbs down gets two minutes now. The exam corner uses the section titles from Google’s Professional Data Engineer guide; say clearly that we point at the guide and never promise a result. End on Riya’s next complaint: reports are slow and cost a bomb — that is tomorrow. 5 minutes.',
    },
  ],
};
