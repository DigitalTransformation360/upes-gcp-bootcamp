// DE DAY 3 — "Make it fast, clean and cheap"   (Data Engineering track, Siddarth sir + Vikas sir)
// Baseline: Data Engineering on Google Cloud — Build Data Lakes and Data Warehouses (BigQuery cost and
// performance) + Build Batch Data Pipelines (ELT in BigQuery, Dataform, data quality).
// Does NOT re-teach Day 1 (columnar storage, the SELECT * / LIMIT quiz) or DE Day 2 (formats, loading,
// UNNEST, external tables, Lakehouse).
// Numbers: labs/data/DATA-FACTS.json only (daily counts, 78,764, 5,200, top areas, payment mix).
// Google facts below were fetched on 18 Sep 2026 from:
//   cloud.google.com/bigquery/pricing (on-demand per TiB; first 1 TiB/month free; errors + cache hits free;
//     rounded up to the MB with a 10 MB minimum per table referenced and per query; pricing applies per account)
//   docs.cloud.google.com/bigquery/docs/best-practices-costs (Preview free; maximum bytes billed fails with no
//     charge; 90 days unmodified -> storage price drops 50%; LIMIT on clustered tables can reduce bytes)
//   docs.cloud.google.com/bigquery/docs/estimate-costs (dry run; estimate is an upper bound)
//   docs.cloud.google.com/bigquery/docs/partitioned-tables (types; pruning; < ~10 GB partitions -> cluster)
//   docs.cloud.google.com/bigquery/docs/clustered-tables (max 4 columns; order matters; auto-reclustering)
//   docs.cloud.google.com/bigquery/docs/cached-results (~24 h; free; no-cache cases; per user, per project)
//   docs.cloud.google.com/bigquery/docs/materialized-views-intro / -create / -manage (smart tuning, always
//     fresh, refresh within 5-30 min, cap 30 min by default, supported aggregates incl. APPROX_COUNT_DISTINCT)
//   docs.cloud.google.com/bigquery/docs/reference/standard-sql/approximate_aggregate_functions
//   docs.cloud.google.com/bigquery/docs/reference/standard-sql/dml-syntax (MERGE error text)
//   docs.cloud.google.com/bigquery/docs/scheduling-queries (Data Transfer Service; 5-minute minimum)
//   docs.cloud.google.com/dataform/docs/assertions · /dependencies · /workflow-configurations
//   docs.cloud.google.com/dataplex/docs/auto-data-quality-overview · /use-auto-data-quality (Knowledge Catalog)
//   docs.cloud.google.com/bigquery/docs/authorized-views
// Real companies (all pages opened 18 Sep 2026): Shopify Engineering (S1), Viant via Google Cloud blog (S2),
// Intuit Mailchimp via Google Cloud blog (S3), Uber Engineering (S4).
module.exports = {
  meta: {
    day: 3,
    file: 'DE-Day3-Fast-Clean-Cheap',
    title: 'Make it fast, clean and cheap',
    footer: 'Google Cloud Data Engineering Track · UPES Dehradun × 360 Digital Transformation',
    brandLine: 'UPES Dehradun × 360 Digital Transformation · October 2026',
    subject: 'Google Cloud Data Engineering',
  },
  slides: [
    // ---------------------------------------------------------------- opening
    {
      type: 'cover',
      pill: 'DE DAY 3',
      pill2: 'DATA ENGINEERING',
      title: 'Slow reports.\nA scary bill.\nDirty data.',
      subtitle: 'Make BigQuery fast, clean and cheap: partitions, materialised views, bronze → silver → gold, quality gates',
      icons: ['bigquery', 'billing', 'datastudio', 'catalog', 'scheduler', 'github'],
      stickers: ['💸 Bytes = money', '🥇 Raw → gold'],
      notes: 'Open with where they stand: yesterday they built the lake and loaded the warehouse, so BhookLagi finally has its data in one place. Today the complaints change — it is slow, it is expensive, and the numbers are wrong. Say the three words out loud: fast, clean, cheap. Tell them this is the most SQL-heavy day of the track and the one their first manager will notice. 90 seconds.',
    },
    {
      type: 'chat',
      kicker: 'Session 1 · The problem',
      title: '9:02 AM — the warehouse works. Now everyone hates it 😅',
      group: 'BhookLagi · data requests',
      members: 'Kabir (CEO), Riya (CTO), Sameer (analyst), you (data intern)',
      messages: [
        { from: 'Kabir', text: 'The sales dashboard takes forever to load. I refreshed it again and again in the board meeting 😤', time: '9:02 AM' },
        { from: 'Riya', text: 'And the BigQuery bill jumped. Someone runs SELECT * on every refresh. Keep it under ₹500 a day, please.', time: '9:03 AM' },
        { from: 'Sameer', text: 'Also my revenue does not match finance. Some orders are in there twice?? 🫠', time: '9:04 AM' },
        { from: 'you', side: 'right', text: 'On it. By 5 PM: partitions, a materialised view, a gold layer and quality checks.', time: '9:06 AM' },
      ],
      side: { emoji: '🎯', title: 'By 5 PM today', text: 'Kabir’s dashboard is instant, every query shows its price first, and bad rows get stopped at a gate.' },
      notes: 'Read it in character: Kabir angry, Riya calm, Sameer tired. Ask the room which complaint they would fix first — most say the bill, some say the wrong numbers; tell them wrong numbers are worse, because nobody notices. Each of today’s four sessions answers one of these messages, so come back to this slide after every lab. 3 minutes.',
    },
    {
      type: 'agenda',
      kicker: 'DE Day 3 · Plan',
      title: 'Four fixes, four labs, one bonus if you are fast',
      items: [
        { time: '9:00', title: 'Bytes are money', sub: 'How BigQuery bills · partitions · clusters · dry runs', lab: 'DE 3.1 · 40 min' },
        { time: '10:30', kind: 'break', title: 'Chai break' },
        { time: '10:45', title: 'Make the dashboard instant', sub: 'Cache · materialised views · approximate functions', lab: 'DE 3.2 · 35 min' },
        { time: '12:15', kind: 'lunch', title: 'Lunch' },
        { time: '1:15', title: 'Raw to gold', sub: 'Bronze → silver → gold · cleaning · MERGE', lab: 'DE 3.3 · 45 min' },
        { time: '2:45', kind: 'break', title: 'Chai break' },
        { time: '3:00', title: 'Quality gates', sub: 'Assertions · Dataform · schedules · quality scans', lab: 'DE 3.4 · 45 min' },
        { time: '4:30', title: 'Quiz, recap and bonus lab', sub: 'Share it safely: an authorised view for Sameer', lab: 'DE 3.5 · bonus', kind: 'optional' },
      ],
      notes: 'Keep to the clock: labs start on time even if the theory is not finished, because the lab is where it sticks. Point out that Session 1 and Session 3 build tables the later labs reuse, so nobody skips them. Fast finishers get the bonus lab at 4:30. 1 minute.',
    },

    // ---------------------------------------------------------- SESSION 1
    {
      type: 'section',
      num: '01',
      title: 'Bytes are money',
      subtitle: 'Day 1 told you BigQuery bills the bytes you touch. Today you learn to touch fewer of them, and prove it before you pay.',
      time: '9:00 – 10:30',
      emoji: '💸',
      icons: ['bigquery', 'billing', 'shell'],
      notes: 'Session 1 opener. Remind them of the Day 1 idea in one line — columnar storage, you pay for the columns you read — and say today adds the rows: partitions and clusters decide which rows get read at all. 30 seconds.',
    },
    {
      type: 'meme',
      variant: 'pov',
      text: 'You ran SELECT * on the orders table just to check what the columns are called',
      emoji: '🫠',
      punchline: 'The Schema and Preview tabs show you that for free. Save your bytes for real questions.',
      notes: 'Ten seconds of laughing — everyone has done this. Then the fact: Google’s own cost guide says the table Preview tab samples data at no charge, and the Schema tab lists every column. Ask who knew Preview was free; usually almost nobody. 1 minute.',
    },
    {
      type: 'cards',
      kicker: 'Session 1 · How BigQuery bills',
      title: 'Four facts about the BigQuery bill',
      reveal: true,
      cards: [
        { emoji: '🧮', color: 'red', title: 'On-demand', tag: 'our model', text: 'You pay per TiB your queries process. The first 1 TiB a month is free — per billing account, so all of us share it.' },
        { emoji: '🏭', color: 'blue', title: 'Capacity', text: 'Big teams reserve slots (virtual CPUs) and pay per slot-hour instead. Fewer bytes still means less work for those slots.' },
        { emoji: '🗄️', color: 'green', title: 'Storage', text: 'Billed separately from queries. A table left unmodified for 90 days drops to half the storage price on its own.' },
        { emoji: '🆓', color: 'yellow', title: 'Free, always', text: 'Dry runs, the Preview tab, cache hits and queries that fail with an error cost nothing. Use them all day.' },
      ],
      bottomNote: '🐜 Small print that matters today: every query is billed at least 10 MB per table it reads, rounded up to the MB.',
      source: 'cloud.google.com/bigquery/pricing · docs.cloud.google.com/bigquery/docs/best-practices-costs (fetched 18 Sep 2026)',
      notes: 'Reveal one card at a time and ask which one they think costs BhookLagi the most. The honest answer for a small company is on-demand queries, which is why the rest of the session is about bytes. Say the shared free tier out loud: 130 students on one billing account share one free tier, so a careless SELECT * is everybody’s problem. The 10 MB minimum explains a surprise they will see in the lab — tiny queries still show 10 MB billed. Do not quote rupee prices from memory; open the pricing page if asked. 4 minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 1 · The picture',
      title: 'Partitions skip days. Clusters skip blocks inside a day.',
      groups: [
        { x: 2.95, y: 2.1, w: 5.1, h: 4.1, label: 'orders_part · PARTITION BY order_date', fill: 'FBFAF8' },
        { x: 8.45, y: 2.1, w: 4.2, h: 4.1, label: 'inside 31 May · CLUSTER BY area', fill: 'FBFAF8' },
      ],
      nodes: [
        { id: 'q', x: 1.6, y: 2.95, w: 1.8, h: 1.75, emoji: '⌨️', label: 'Kabir’s query', sub: '31 May · Bidholi' },
        { id: 'd31', x: 5.5, y: 2.7, w: 4.6, h: 0.6, label: '31 May · 5,200 orders 🏏', hot: true, fill: 'FDE8E6' },
        { id: 'd30', x: 5.5, y: 3.42, w: 4.6, h: 0.6, label: '30 May · 2,360 orders', fill: 'DFDBD2' },
        { id: 'dx', x: 5.5, y: 4.14, w: 4.6, h: 0.6, label: '… 27 more days …', fill: 'DFDBD2' },
        { id: 'd2', x: 5.5, y: 4.86, w: 4.6, h: 0.6, label: '2 May · 2,360 orders', fill: 'DFDBD2' },
        { id: 'd1', x: 5.5, y: 5.58, w: 4.6, h: 0.6, label: '1 May · 2,360 orders', fill: 'DFDBD2' },
        { id: 'c1', x: 10.55, y: 2.7, w: 3.7, h: 0.6, label: 'blocks: Ballupur', fill: 'DFDBD2' },
        { id: 'c2', x: 10.55, y: 3.42, w: 3.7, h: 0.6, label: 'blocks: Bidholi', hot: true, fill: 'FDE8E6' },
        { id: 'c3', x: 10.55, y: 4.14, w: 3.7, h: 0.6, label: 'blocks: Clement Town', fill: 'DFDBD2' },
        { id: 'c4', x: 10.55, y: 4.86, w: 3.7, h: 0.6, label: 'blocks: Clock Tower', fill: 'DFDBD2' },
        { id: 'c5', x: 10.55, y: 5.58, w: 3.7, h: 0.6, label: '… 8 more areas …', fill: 'DFDBD2' },
      ],
      edges: [
        { from: 'q', to: 'd31', label: 'prune', hot: true },
        { from: 'd31', to: 'c2', hot: true },
      ],
      stickers: [
        { x: 0.7, y: 4.25, w: 1.95, text: 'Red = read and billed. Grey = skipped 🎉', fontSize: 11.5, rotate: -3 },
      ],
      notes2: [
        { x: 0.6, y: 6.33, w: 12.1, h: 0.35, text: 'Partition pruning skips 30 of the 31 days. Block pruning skips every area except Bidholi. You pay for what is left.', fontSize: 12, align: 'center', italic: true },
      ],
      notes: 'This is the mental model for the whole session, so draw it on the whiteboard too. A partition is a physical slice of the table, one per day here; a filter on the partition column lets BigQuery skip whole slices. Clustering sorts the rows inside each slice by area, so a filter on area skips blocks. Ask: what if Kabir forgets the date filter? Answer: all 31 slices get read — which is why we add a seatbelt on the next slides. The day counts are from our generated May data. 4 minutes.',
    },
    {
      type: 'poll',
      kicker: '🙋 This or that? · Session 1',
      title: 'Tanya asks about areas all day. Partition by what?',
      left: { emoji: '📅', title: 'Partition by date', text: 'One slice per day. Kabir asks about a day or a week, and old days are rarely touched.' },
      right: { emoji: '📍', title: 'Partition by area', text: 'One slice per area. Tanya filters by area in almost every question she asks.' },
      answer: '🏆 Date. You can only partition on a date/time column, ingestion time or an integer range. Area is text, so you cluster by it.',
      notes: 'Hands up for each side before the reveal. The room usually splits, and the area voters have a good instinct — they just picked the wrong tool. BigQuery partitions on a DATE, TIMESTAMP or DATETIME column, on ingestion time, or on integer ranges; a STRING like area is clustering territory. Then ask: so how does Tanya still get her speed-up? Cluster by area. 2 minutes.',
    },
    {
      type: 'compare',
      kicker: 'Session 1 · Decide',
      title: 'Partitioning and clustering are not the same thing',
      reveal: true,
      cols: [
        {
          emoji: '📅', title: 'Partitioning', sub: 'coarse physical slices', color: 'red', mark: '•',
          points: [
            'One slice per hour, day, month, year or int range',
            'A filter on that column skips whole slices',
            'Dry run gives an accurate estimate up front',
            'Can be made mandatory: require_partition_filter',
            'Slices under ~10 GB? Google suggests clustering',
          ],
        },
        {
          emoji: '🧮', title: 'Clustering', sub: 'sorted blocks inside', color: 'blue', mark: '•',
          points: [
            'Up to four columns, and their order matters',
            'Filters on them skip blocks, not whole days',
            'Dry run shows an upper bound; bill can be lower',
            'BigQuery re-sorts it in the background',
            'Great for many values: area, restaurant, customer',
          ],
        },
      ],
      verdict: '🏆 Big and filtered by date: partition by date. Then cluster by what you filter or group by. Then dry-run.',
      source: 'docs.cloud.google.com/bigquery/docs/partitioned-tables · /clustered-tables (fetched 18 Sep 2026)',
      notes: 'The exam question is almost always “which one do you add?” and the answer is usually both, in this order. Be honest about the last partitioning bullet: Google’s own guidance says that if each partition would be under roughly 10 GB, clustering alone is often the better choice. Our May table is tiny, so in the lab we partition to learn the mechanics — at BhookLagi-in-five-years scale it pays for real. 3 minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 1 · Hands on',
      title: 'Build orders_part: partition by the IST date, cluster by area',
      lang: 'sql',
      file: 'BigQuery · one-time setup',
      code: `-- rebuild orders as a partitioned, clustered table
CREATE OR REPLACE TABLE \`bhooklagi_$ME.orders_part\`
PARTITION BY order_date
CLUSTER BY area, payment_method
OPTIONS (require_partition_filter = TRUE) AS
SELECT *, DATE(order_ts, 'Asia/Kolkata') AS order_date
FROM \`bhooklagi_$ME.orders\`;

-- cheap: one partition, then only the Bidholi blocks inside it
SELECT payment_method, COUNT(*) AS orders, SUM(amount) AS revenue
FROM \`bhooklagi_$ME.orders_part\`
WHERE order_date = '2026-05-31' AND area = 'Bidholi'
GROUP BY payment_method;

-- refused on purpose: no filter on order_date
SELECT COUNT(*) FROM \`bhooklagi_$ME.orders_part\`;`,
      callouts: [
        'PARTITION BY order_date: one slice per day, 31 for May. A filter on order_date skips the rest.',
        'DATE(order_ts) alone gives the UTC date, so orders before 5:30 AM IST land on the wrong day.',
        'CLUSTER BY area, payment_method sorts rows inside each slice. Order matters: area first.',
        'require_partition_filter is a seatbelt: no date filter means the query is rejected, not billed.',
      ],
      notes: 'Type it with them. In the BigQuery console, replace $ME with your roll number — the lab guide runs the same SQL from Cloud Shell, where $ME fills itself in. Spend a full minute on the time-zone line: order_ts is stored in UTC, and Kabir means the Dehradun date, so an order at 12:30 AM IST belongs to the next IST day but the previous UTC day. Run the last statement live so they read the error; it is the most useful error message in BigQuery. 6 minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 1 · Hands on',
      title: 'Ask the price before you pay it',
      lang: 'bash',
      file: 'Cloud Shell · bq query --dry_run',
      code: `# 1. the price tag first: nothing runs, nothing is billed
bq query --dry_run --use_legacy_sql=false \\
  "SELECT * FROM bhooklagi_$ME.orders"

# 2. two named columns, all 31 days
bq query --dry_run --use_legacy_sql=false \\
  "SELECT area, amount FROM bhooklagi_$ME.orders"

# 3. two columns, one day, on the partitioned table
bq query --dry_run --use_legacy_sql=false \\
  "SELECT area, SUM(amount) AS revenue
   FROM bhooklagi_$ME.orders_part
   WHERE order_date = '2026-05-31'
   GROUP BY area"

# 4. a seatbelt for real runs: over the limit = fails, no charge
bq query --use_legacy_sql=false --maximum_bytes_billed=100000000 \\
  "SELECT area, SUM(amount) AS revenue
   FROM bhooklagi_$ME.orders GROUP BY area"`,
      callouts: [
        'A dry run checks the SQL and prints the bytes it would process. It costs nothing.',
        'Write all three dry-run numbers on the whiteboard. The ratio between them is today’s lesson.',
        'Our tables are tiny, and each query bills at least 10 MB per table. Compare dry-run bytes, not the bill.',
        '--maximum_bytes_billed: if the estimate is over your limit, the query fails and costs nothing.',
      ],
      source: 'docs.cloud.google.com/bigquery/docs/estimate-costs · /best-practices-costs · cloud.google.com/bigquery/pricing',
      notes: 'Run 1 to 3 live and let the class read the numbers out; keep them on the board for the lab. Explain callout 3 carefully, because a sharp student will notice the bill says 10 MB for everything — that is the 10 MB minimum per table on the pricing page, and it is exactly why our comparison uses dry-run bytes. The seatbelt in step 4 is set to 100 MB here, well inside our class rule of under about 1 GB per query. 6 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 1 · A real company',
      title: 'Shopify: the query that would have cost $1M a month',
      reveal: true,
      cards: [
        { emoji: '🔥', color: 'red', title: 'The problem', text: 'A new feature’s query scanned 75 GB every run. At 60 runs a minute, the team projected a bill of almost $1 million a month.' },
        { emoji: '🧮', color: 'blue', title: 'What they did', text: 'They clustered the table on the two columns in the query’s WHERE clause. Bytes billed fell to 508.1 MB a run — about 150 times less.' },
        { emoji: '💡', color: 'green', title: 'The idea you just learned', text: 'Cluster on the columns you filter by, and check bytes before launch — not after the invoice. That is Lab DE 3.1.' },
      ],
      bottomNote: '💬 Their numbers and their prices, from 2022. The habit is what transfers: measure bytes before you ship.',
      source: 'Shopify Engineering blog, Nov 2022 — shopify.engineering/reducing-bigquery-costs',
      notes: 'Tell it as a story: a team about to launch, one engineer does the maths on the query cost, and the number is terrifying. Their fix was not clever — two clustering columns taken straight from the WHERE clause — and they measured the result in bytes billed, exactly like the lab. Say clearly that the dollar figures are Shopify’s own estimate in their blog, not a price we are quoting. Ask: whose job was it to notice? The engineer who wrote the query. 3 minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 1 · How it breaks',
      title: 'Four ways partitioning quietly fails you 💥',
      reveal: true,
      items: [
        { emoji: '🕐', bold: 'UTC is not IST.', text: 'DATE(order_ts) is the UTC date, so late-night orders land in the wrong partition. Use DATE(order_ts, \'Asia/Kolkata\').' },
        { emoji: '🎯', bold: 'Filtering the wrong column.', text: 'Partitioned by order_date but filtering on order_ts? No pruning. The filter must hit the partition column.' },
        { emoji: '🐜', bold: 'Partitioning tiny tables.', text: 'Slices under ~10 GB often do better with clustering alone. Our May table is tiny: here it teaches, it does not save.' },
        { emoji: '🔮', bold: 'Trusting the estimate blindly.', text: 'On a clustered table the dry run is an upper bound. Check “Bytes billed” in the job details after the run.' },
      ],
      side: { dark: true, emoji: '🧰', title: 'Riya’s checklist', text: 'Named columns · IST date · filter on the partition column · dry run first · seatbelt on' },
      notes: 'Reveal one at a time and ask who would have caught it. The time-zone one bites real teams every year: a daily report that is always slightly off, and nobody knows why. The wrong-column one is also an exam favourite. Close with the checklist on the right — it is the whole session in one line. 3 minutes.',
    },
    {
      type: 'quiz',
      kicker: '⚡ Quick quiz · Session 1',
      question: 'orders_part is partitioned by order_date and clustered by area. Which filter reads the fewest bytes?',
      options: [
        "WHERE area = 'Bidholi'",
        "WHERE order_date = '2026-05-31' AND area = 'Bidholi'",
        "WHERE DATE(order_ts) = '2026-05-31'",
        "WHERE order_date BETWEEN '2026-05-01' AND '2026-05-31'",
      ],
      answer: 1,
      explain: 'The date filter prunes 30 of 31 partitions, then the area filter prunes blocks inside the one left. A and C never filter order_date, so require_partition_filter rejects them.',
      notes: 'Hands up for each option before the reveal. Option C gets votes because it looks like a date filter — it is, but on the wrong column, so nothing is pruned and the seatbelt refuses it. Option D is legal but reads the whole month. 2 minutes.',
    },
    {
      type: 'lab',
      id: 'DE 3.1',
      title: 'The bill saver: partition, cluster, prove it',
      minutes: 40,
      level: 'Core',
      build: [
        { emoji: '🧾', label: 'Dry runs' },
        { icon: 'bigquery', label: 'Partitions' },
        { emoji: '🧮', label: 'Clusters' },
        { emoji: '📉', label: 'Bytes' },
      ],
      steps: [
        'Dry-run SELECT * on orders and write down the bytes',
        'Dry-run the same question with two named columns',
        'Build orders_part: IST date partitions, area clusters',
        'Dry-run the one-day Bidholi query on orders_part',
        'Run a query with no date filter and read the error',
        'Fill the bytes table in the guide, then clean up',
      ],
      done: 'three dry-run numbers are written down, and the one-day query reads a sliver of SELECT *.',
      guide: 'labs/de/day3/lab-3.1-the-bill-saver',
      notes: 'Insist on the written numbers — the lab is worthless if they just click through. Walk the room in the first five minutes: the usual problems are a missing Day 2 orders table (they can start from the read-only shared dataset) and $ME typed literally in the console. Boss level for fast finishers: find a query where LIMIT does reduce bytes on the clustered table, which Google’s cost guide says can happen. Call time at 35 minutes so everyone reaches cleanup. 40 minutes.',
    },

    // ---------------------------------------------------------- SESSION 2
    {
      type: 'section',
      num: '02',
      title: 'Make the dashboard instant',
      subtitle: 'The fastest query is one BigQuery has already answered. Cache, materialised views and a few honest shortcuts.',
      time: '10:45 – 12:15',
      emoji: '⚡',
      icons: ['bigquery', 'datastudio', 'monitoring'],
      notes: 'Session 2 opener. Link back to Kabir’s first message: the dashboard is slow. Session 1 made each query cheaper; this session makes most of them unnecessary. 30 seconds.',
    },
    {
      type: 'meme',
      variant: 'expectation',
      kicker: '😂 Meme break · Session 2',
      title: 'Every dashboard: launch day vs week three',
      expectation: 'Kabir opens the dashboard and the numbers are simply there',
      reality: 'Every chart fires its own query at the raw orders table, for every viewer, on every refresh',
      e1: '😇',
      e2: '🐌',
      notes: 'Ten seconds of laughing, then the point: a dashboard is not one query, it is one query per chart, repeated for every person who opens it. Ask how many charts their college project dashboard had — then multiply by viewers. 1 minute.',
    },
    {
      type: 'cards',
      kicker: 'Session 2 · Concepts',
      title: 'Four speed tricks, from free to fancy',
      reveal: true,
      cards: [
        { emoji: '⚡', color: 'green', title: 'Query cache', tag: 'free', text: 'Same query text, unchanged tables: the answer comes back from cache for about 24 hours, and a cache hit is not charged.' },
        { emoji: '🪞', color: 'red', title: 'Materialised view', text: 'BigQuery keeps a small pre-computed answer fresh in the background and quietly reroutes matching queries to it.' },
        { emoji: '🎯', color: 'blue', title: 'Approximate functions', text: 'APPROX_COUNT_DISTINCT and friends trade exactness for much less memory and time on very large data.' },
        { emoji: '🥇', color: 'yellow', title: 'BI-friendly tables', text: 'Flat, pre-aggregated, partitioned gold tables. BI Engine can then keep the hot parts in memory.' },
      ],
      bottomNote: '📄 docs.cloud.google.com/bigquery/docs — cached-results · materialized-views-intro · bi-engine-intro',
      notes: 'Reveal in order and say the pattern: each trick does less work at query time by doing it earlier, or by doing it roughly. BI Engine is awareness only — an in-memory layer that a billing admin reserves capacity for; we do not use it in the lab. The lab builds the second card. 3 minutes.',
    },
    {
      type: 'table',
      kicker: 'Session 2 · The query cache',
      title: 'When the cache saves you, and when it cannot',
      columns: ['You do this…', 'Cache hit?', 'Why'],
      rows: [
        ['Run the exact same query again', '✅ Yes, and free', 'Same text, tables unchanged'],
        ['Add a space or rename an alias', '❌ No', 'Query text must match exactly'],
        ['Load new orders into the table first', '❌ No', 'A referenced table changed'],
        ['Filter with CURRENT_DATE()', '❌ No', 'Non-deterministic function'],
        ['Write results to a destination table', '❌ No', 'Destination tables skip the cache'],
        ['Query a table with fresh streaming rows', '❌ No', 'Recent streaming inserts (Day 4!)'],
      ],
      highlight: [3],
      note: '📄 About 24 hours, per user and per project — docs.cloud.google.com/bigquery/docs/cached-results',
      notes: 'This is a photograph slide, so no reveal. The highlighted row is the one that burns money in real dashboards: someone writes “last 7 days” with CURRENT_DATE() and every single refresh becomes a full, paid scan. The fix is a date parameter from the dashboard, or a fixed date filter. The last row sets up tomorrow — live tables with streaming inserts never hit the cache. 3 minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 2 · Hands on',
      title: 'A materialised view behind Kabir’s dashboard',
      lang: 'sql',
      file: 'BigQuery · area_daily_mv',
      code: `-- the small, pre-computed answer the dashboard reads
CREATE MATERIALIZED VIEW \`bhooklagi_$ME.area_daily_mv\`
PARTITION BY order_date
CLUSTER BY area
OPTIONS (enable_refresh = TRUE, refresh_interval_minutes = 30)
AS
SELECT order_date, area,
       COUNT(*) AS orders,
       SUM(amount) AS revenue,
       COUNTIF(is_late) AS late_orders,
       APPROX_COUNT_DISTINCT(customer_id) AS customers
FROM \`bhooklagi_$ME.orders_part\`
GROUP BY order_date, area;

-- what the chart asks: small, cheap, and fresh
SELECT area, SUM(orders) AS orders,
       ROUND(100 * SUM(late_orders) / SUM(orders), 1) AS late_pct
FROM \`bhooklagi_$ME.area_daily_mv\`
WHERE order_date = '2026-05-31'
GROUP BY area;`,
      callouts: [
        'Same partition column as orders_part, so refreshes and reads touch only the days that changed.',
        'Refresh runs in the background, within 5 to 30 minutes of a change. No job, no schedule to write.',
        'No maths on aggregates inside the view: store late_orders and orders, divide when you read.',
        'COUNT(DISTINCT) is not allowed in a materialised view. APPROX_COUNT_DISTINCT is.',
      ],
      source: 'docs.cloud.google.com/bigquery/docs/materialized-views-create · /materialized-views-manage (fetched 18 Sep 2026)',
      notes: 'Walk the SQL top to bottom and ask why there is no late_pct column in the view. Answer: a materialised view can only output plain aggregates; anything computed from an aggregate is refused, so we divide at read time. If the CREATE complains about the seatbelt on orders_part, the lab guide shows the fix — do not improvise it live. The 30-minute refresh cap is the default; we write it out so they see the knob. 6 minutes.',
    },
    {
      type: 'compare',
      kicker: 'Session 2 · Decide',
      title: 'View, gold table or materialised view?',
      reveal: true,
      cols: [
        {
          emoji: '👓', title: 'View', sub: 'saved SQL, stores nothing', color: 'blue', mark: '•',
          points: ['Always fresh', 'Full query cost on every read', 'One shared definition of revenue', 'Any SQL you like'],
        },
        {
          emoji: '🥇', title: 'Gold table', sub: 'you rebuild it', color: 'yellow', mark: '•',
          points: ['Built by a scheduled query or Dataform', 'Cheapest to read', 'Stale until the next rebuild', 'Any SQL you like'],
        },
        {
          emoji: '🪞', title: 'Materialised view', sub: 'BigQuery refreshes it', color: 'red', mark: '•',
          points: ['Fresh: merges in changes since refresh', 'Matching queries rerouted to it', 'No window functions or COUNT(DISTINCT)', 'Pays for storage and refreshes'],
        },
      ],
      verdict: '🏆 A shared definition: a view. The nightly report: a gold table. A hot aggregate on a changing table: a materialised view.',
      notes: 'Ask which one Sameer’s dashboard should point at. Good answers: the materialised view for live-ish numbers, a gold table for the morning report. The wrong answer is a plain view over raw orders, because every chart refresh becomes a full scan. The exam loves this three-way choice. 3 minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 2 · Good enough, fast',
      title: 'Approximate functions: a stated error for a big speed-up',
      lang: 'sql',
      file: 'BigQuery · approximate aggregation',
      code: `-- exact: must remember every customer it has seen
SELECT area, COUNT(DISTINCT customer_id) AS customers
FROM \`bhooklagi_$ME.orders_part\`
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-31'
GROUP BY area;

-- approximate: a statistical estimate, far less memory
SELECT area, APPROX_COUNT_DISTINCT(customer_id) AS customers
FROM \`bhooklagi_$ME.orders_part\`
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-31'
GROUP BY area;

-- median and 90th-percentile delivery time, final night
SELECT area,
       APPROX_QUANTILES(delivered_min, 10)[OFFSET(5)] AS p50,
       APPROX_QUANTILES(delivered_min, 10)[OFFSET(9)] AS p90
FROM \`bhooklagi_$ME.orders_part\`
WHERE order_date = '2026-05-31'
GROUP BY area;`,
      callouts: [
        'COUNT(DISTINCT) keeps every value in memory. On billions of rows, that hurts.',
        'APPROX_COUNT_DISTINCT returns an estimate: less accurate, but much faster on very large input.',
        'On our small May table you will not feel the difference. Run both and compare the numbers.',
        'Never approximate money. Approximate is for “about how many”, not for payouts or invoices.',
      ],
      source: 'docs.cloud.google.com/bigquery/docs/reference/standard-sql/approximate_aggregate_functions',
      notes: 'Run the first two side by side and let them compare the counts per area — the estimate will be close but not always identical, and that is the whole point. Ask when “close” is fine: unique visitors, unique customers per area, a 90th-percentile delivery time. Ask when it is never fine: rider payouts, GST, refunds. The third query is the one Tanya actually wants on final night. 4 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 2 · A real company',
      title: 'Viant: sub-second reports from materialised views',
      reveal: true,
      cards: [
        { emoji: '🖥️', color: 'red', title: 'The problem', text: 'Viant’s reporting screens send about 8,000 SQL queries a day straight from the UI, and each must finish in under a second.' },
        { emoji: '🪞', color: 'blue', title: 'What they did', text: 'They used BigQuery materialised views for those reports, and moved their old Vertica reporting cluster to BigQuery.' },
        { emoji: '💡', color: 'green', title: 'The idea you just learned', text: 'Pre-compute the hot aggregate once, let BigQuery keep it fresh, and point the dashboard at the small answer. That is Lab DE 3.2.' },
      ],
      bottomNote: '💬 “Not only does it come with great cost reduction, but it also hugely improves performance.” — Viant',
      source: 'Google Cloud blog, 2021 — cloud.google.com/blog/products/data-analytics/bigquery-materialized-views-now-ga',
      notes: 'The quote comes from Viant’s SVP and chief architect, in Google’s launch post for materialised views. The detail worth repeating is the constraint: every query under one second, because a person is waiting on a screen. Ask: what is BhookLagi’s version of that screen? Tanya’s ops dashboard on final night. 2 minutes.',
    },
    {
      type: 'quiz',
      kicker: '⚡ Quick quiz · Session 2',
      question: 'Kabir’s chart reads area_daily_mv, last refreshed at 9:00 PM. New orders land in orders_part at 9:02. What does the chart show at 9:03?',
      options: [
        'The 9:00 numbers, until the next refresh',
        'Fresh numbers: BigQuery merges in the new rows',
        'An error until the refresh finishes',
        'Nothing: the view is locked during refresh',
      ],
      answer: 1,
      explain: 'Materialised views are always fresh: BigQuery combines the pre-computed part with base-table changes since the last refresh. Refresh only decides how much work is done ahead of time.',
      notes: 'Most of the room picks A, because “cached” sounds like “stale”. That is the misconception to kill: the refresh schedule is about cost and speed, not correctness. Mention there is an opt-in setting to allow some staleness for speed, but the default is fresh. 2 minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 2 · How it breaks',
      title: 'Four ways the dashboard stays slow anyway 💥',
      reveal: true,
      items: [
        { emoji: '📅', bold: 'CURRENT_DATE() in the chart query.', text: 'Non-deterministic, so the cache never hits. Pass the date in as a parameter or a fixed filter.' },
        { emoji: '🧱', bold: 'The view that will not build.', text: 'Window functions, COUNT(DISTINCT) or CURRENT_DATE() inside a materialised view are refused. Keep it simple.' },
        { emoji: '💰', bold: 'Approximate numbers on invoices.', text: 'APPROX_ functions answer “about how many”. Payouts and revenue stay exact.' },
        { emoji: '🎯', bold: 'Charts pointed at raw orders.', text: 'Every chart scans the big table on every refresh. Point Data Studio at the view or a gold table.' },
      ],
      side: { emoji: '🪜', title: 'The speed ladder', text: 'Cache first · materialised view for hot aggregates · gold tables for reports · raw tables for engineers only' },
      notes: 'Reveal one at a time. Data Studio is the 2026 name for Looker Studio, so any tutorial they find under the old name still applies. Ask who will point their lab chart at orders instead of the view “just to test” — that is item four, and it is how slow dashboards are born. 3 minutes.',
    },
    {
      type: 'lab',
      id: 'DE 3.2',
      title: 'Make the dashboard instant',
      minutes: 35,
      level: 'Core',
      build: [
        { icon: 'bigquery', label: 'orders_part' },
        { emoji: '🪞', label: 'MV' },
        { emoji: '⚡', label: 'Cache hit' },
        { icon: 'datastudio', label: 'Chart' },
      ],
      steps: [
        'Create area_daily_mv on orders_part, partitioned by date',
        'Dry-run the same question on the view and on orders_part',
        'Run a query twice; find “cache hit” in Job information',
        'Connect Data Studio to the view: orders by area chart',
        'Add a late % field: SUM(late_orders) / SUM(orders)',
        'Clean up exactly as the guide says',
      ],
      done: 'your chart loads from area_daily_mv, and the second run of your query says cache hit.',
      guide: 'labs/de/day3/lab-3.2-make-the-dashboard-instant',
      notes: 'The Data Studio step needs them signed in with the same account that has access to the lab project — check that before lunch eats the time. Common confusion: a view shows up under the dataset with a different icon, and some expect it in a separate list. Boss level: add APPROX_QUANTILES of delivery time as a second chart from a gold table. 35 minutes.',
    },

    // ---------------------------------------------------------- SESSION 3
    {
      type: 'section',
      num: '03',
      title: 'Raw to gold',
      subtitle: 'Bronze keeps the truth, silver cleans it, gold answers questions. All of it in SQL, inside BigQuery.',
      time: '1:15 – 2:45',
      emoji: '🥇',
      icons: ['bigquery', 'storage', 'datastudio'],
      notes: 'Session 3 opener, right after lunch, so start with energy. Link back to Sameer’s message: some orders are in there twice. This session is how you make a messy file boring and trustworthy. 30 seconds.',
    },
    {
      type: 'meme',
      variant: 'nobody',
      kicker: '😂 Meme break · Session 3',
      title: 'Every ELT job starts in the same place',
      who: 'The partner’s re-upload at 11:58 PM',
      text: '“NA” ratings, blank areas, an amount of −661, two date formats, and order O0056106 sent twice',
      emoji: '🗑️',
      notes: 'Ten seconds of laughing, then tell them every item on this slide is really in orders_dirty.csv — O0056106 appears twice, and one copy has an amount of minus 661 and a blank area. It is a partner’s re-upload of 24 May, broken on purpose. Ask which of these they would even notice in Excel. 1 minute.',
    },
    {
      type: 'flow',
      kicker: 'Session 3 · The picture',
      title: 'Bronze, silver, gold: three tables, one truth',
      reveal: true,
      nodes: [
        { emoji: '📄', label: 'orders_dirty.csv', sub: 'raw zone, untouched' },
        { emoji: '🥉', label: 'Bronze', sub: 'every column STRING' },
        { emoji: '🥈', label: 'Silver', sub: 'typed, deduped', hot: true },
        { emoji: '🥇', label: 'Gold', sub: 'area_demand + more' },
        { icon: 'datastudio', label: 'Data Studio', sub: 'Kabir reads this' },
      ],
      edges: [{ label: 'bq load' }, { label: 'clean SQL', hot: true }, { label: 'aggregate' }, { label: 'read' }],
      caption: '🎯 Each layer is one SQL statement you can re-run. Lose silver or gold, and bronze rebuilds them.',
      notes: 'This is ELT from Day 2, now done properly: load first, exactly as it arrived, then transform with SQL inside BigQuery. Bronze is all STRING on purpose, so the load never fails on a bad value. Ask which layer analysts may query: gold, sometimes silver, never bronze. Companies call these raw, staging and marts too — the names change, the idea never does. 3 minutes.',
    },
    {
      type: 'table',
      kicker: 'Session 3 · Know your dirt',
      title: 'Six kinds of dirt, and the SQL that fixes each',
      columns: ['The dirt', 'Seen in orders_dirty.csv', 'The fix'],
      rows: [
        ['Duplicate orders', 'O0056106 appears twice', 'QUALIFY ROW_NUMBER() … = 1'],
        ['Blank area', "area = ''", "NULLIF(TRIM(area), '') → reject"],
        ['Negative amount', 'amount = −661', 'keep amount > 0, reject the rest'],
        ['“NA” rating', "rating = 'NA'", "SAFE_CAST(NULLIF(rating, 'NA') …)"],
        ['Two date formats', '24/05/2026 20:04:15 vs ISO', 'SAFE_CAST, then SAFE.PARSE_TIMESTAMP'],
        ['Lowercase payments', 'upi instead of UPI', 'UPPER(TRIM(payment_method))'],
      ],
      note: '💡 Fix what you can, reject what you cannot, and count both. Never drop a row silently.',
      notes: 'Photograph slide, no reveal. Go row by row and ask the room for the fix before you point at the third column. The interesting argument is the negative amount: you could flip it with ABS(), but that is a business decision, not an engineering one — ask Tanya, and write the rule down. 4 minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 3 · Hands on',
      title: 'Silver: make the dirty file boring',
      lang: 'sql',
      file: 'BigQuery · orders_clean',
      code: `CREATE OR REPLACE TABLE \`bhooklagi_$ME.orders_clean\` AS
WITH typed AS (
  SELECT
    order_id,
    COALESCE(SAFE_CAST(order_ts AS TIMESTAMP),
      SAFE.PARSE_TIMESTAMP('%d/%m/%Y %H:%M:%S', order_ts,
                           'Asia/Kolkata')) AS order_ts,
    NULLIF(TRIM(area), '') AS area,
    SAFE_CAST(amount AS NUMERIC) AS amount,
    UPPER(TRIM(payment_method)) AS payment_method,
    SAFE_CAST(NULLIF(rating, 'NA') AS INT64) AS rating
  FROM \`bhooklagi_$ME.orders_bronze\`
)
SELECT *
FROM typed
WHERE order_ts IS NOT NULL AND area IS NOT NULL AND amount > 0
QUALIFY ROW_NUMBER() OVER (
  PARTITION BY order_id ORDER BY order_ts DESC) = 1;`,
      callouts: [
        'SAFE_CAST returns NULL instead of failing the whole job on one bad value.',
        'Two date formats: try the ISO parse first, then dd/mm/yyyy, read as IST.',
        'QUALIFY with ROW_NUMBER keeps one row per order_id: deduplication in one clause.',
        'Rows that fail the WHERE go to orders_rejects with a reason. The guide has that query.',
        'Six of the 15 columns fit on the slide. The guide keeps all of them.',
      ],
      notes: 'Type it with them and ask what each line defends against — every line maps to a row of the dirt table. The reject table matters most: when Tanya asks why 24 May revenue dropped, “we quietly dropped some rows” is not an answer, a table of rejected rows with reasons is. Common mistake: using CAST, which kills the job at the first NA. 7 minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 3 · The picture',
      title: 'MERGE: one statement, three possible outcomes',
      nodes: [
        { id: 'src', x: 1.65, y: 3.1, emoji: '📄', label: 'orders_updates', sub: 'new rows + fixes' },
        { id: 'merge', x: 4.9, y: 4.15, w: 1.9, h: 1.6, emoji: '🔀', label: 'MERGE', sub: 'ON order_id', hot: true },
        { id: 'upd', x: 8.3, y: 2.75, w: 2.1, h: 1.25, emoji: '✏️', label: 'UPDATE', sub: 'matched + newer' },
        { id: 'ins', x: 8.3, y: 4.3, w: 2.1, h: 1.25, emoji: '➕', label: 'INSERT', sub: 'not matched' },
        { id: 'err', x: 8.3, y: 5.85, w: 2.1, h: 1.1, emoji: '🛑', label: 'ERROR', sub: 'two source rows, one key' },
        { id: 'tgt', x: 11.55, y: 3.5, w: 1.9, h: 2.2, icon: 'bigquery', label: 'orders_clean', sub: 'the silver table' },
      ],
      edges: [
        { from: 'src', to: 'merge', label: 'USING' },
        { from: 'merge', to: 'upd', label: 'matched' },
        { from: 'merge', to: 'ins', label: 'new key' },
        { from: 'merge', to: 'err', label: 'duplicate', hot: true },
        { from: 'upd', to: 'tgt' },
        { from: 'ins', to: 'tgt' },
      ],
      stickers: [
        { x: 0.7, y: 4.55, w: 2.3, text: 'Dedupe the source first, or MERGE refuses 🛑', fontSize: 12, rotate: -3 },
      ],
      notes2: [
        { x: 0.6, y: 6.45, w: 6.4, h: 0.3, text: 'Run it twice and nothing changes. That is idempotency.', fontSize: 12, italic: true },
      ],
      notes: 'Walk the three arrows. Matched and newer: update. A key the target has never seen: insert. Two source rows with the same key: BigQuery refuses to guess which one wins and stops with an error. Then say the word idempotency and make them repeat it — a job you can safely run twice. Tomorrow’s streaming day needs exactly this, because Pub/Sub can deliver the same message twice. 3 minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 3 · Hands on',
      title: 'MERGE the late updates, safely, as often as you like',
      lang: 'sql',
      file: 'BigQuery · MERGE',
      code: `MERGE \`bhooklagi_$ME.orders_clean\` AS t
USING (
  SELECT * FROM \`bhooklagi_$ME.orders_updates\`
  WHERE order_id IS NOT NULL
  QUALIFY ROW_NUMBER() OVER (
    PARTITION BY order_id ORDER BY order_ts DESC) = 1
) AS s
ON t.order_id = s.order_id
WHEN MATCHED AND s.order_ts > t.order_ts THEN
  UPDATE SET area = s.area, amount = s.amount,
             rating = s.rating, order_ts = s.order_ts
WHEN NOT MATCHED THEN
  INSERT (order_id, order_ts, area, amount, payment_method, rating)
  VALUES (s.order_id, s.order_ts, s.area, s.amount,
          s.payment_method, s.rating);`,
      callouts: [
        'MERGE is an upsert: update what exists, insert what does not, in one statement.',
        'Dedupe the source first. Two source rows for one key and MERGE stops with an error.',
        'The s.order_ts > t.order_ts guard stops an old correction overwriting a newer truth.',
        'Run it twice and the table is identical. That is what makes a pipeline safe to retry.',
      ],
      notes: 'This is the most valuable slide of the day for their first job. The lab guide tells them exactly which table plays orders_updates. Ask what happens on the third run — nothing, and that is the point. If someone asks about deletes: MERGE also has WHEN NOT MATCHED BY SOURCE, which can delete target rows that vanished from the source; mention it, do not teach it. 6 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 3 · A real company',
      title: 'Intuit Mailchimp: 300+ tables transformed in SQL',
      reveal: true,
      cards: [
        { emoji: '🐌', color: 'red', title: 'The problem', text: 'Mailchimp transformed its data with an in-house system that was struggling to scale to meet its needs.' },
        { emoji: '🧱', color: 'blue', title: 'What they did', text: 'They adopted Dataform, then Dataform in Google Cloud — SQL workflows run in BigQuery — and scaled the layer to 300+ tables.' },
        { emoji: '💡', color: 'green', title: 'The idea you just learned', text: 'ELT: land raw data first, then transform it with SQL where it already sits. That is bronze → silver → gold, and Lab DE 3.3.' },
      ],
      bottomNote: '💬 “…faster testing, clearer logging, and broader accessibility.” — Neil Schwalb, Intuit Mailchimp',
      source: 'Google Cloud blog, Jun 2023 — cloud.google.com/blog/products/data-analytics/introducing-dataform-in-ga',
      notes: 'The quote is from Mailchimp’s data engineering manager in Google’s Dataform launch post. The point for the room: the transformation layer of a well-known product is SQL, run inside the warehouse — the same thing they are writing this afternoon. Dataform is the tool for Session 4, so this is also the bridge. 2 minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 3 · How it breaks',
      title: 'Four ways a gold table lies 💥',
      reveal: true,
      items: [
        { emoji: '🕳️', bold: 'Rows vanish silently.', text: 'A WHERE drops bad rows and revenue falls. Send them to a reject table with a reason, and count both sides.' },
        { emoji: '💥', bold: 'CAST instead of SAFE_CAST.', text: 'One “NA” and the whole job fails at 2 AM. SAFE_CAST turns bad values into NULLs you can count.' },
        { emoji: '🔁', bold: 'An INSERT that runs twice.', text: 'A retry doubles the day’s revenue. MERGE on order_id is safe to re-run; a plain INSERT is not.' },
        { emoji: '✖️', bold: 'The join that multiplies.', text: 'Join orders to a table with two rows per restaurant and every order counts twice. Check row counts after joins.' },
      ],
      side: { emoji: '🥈', title: 'Silver rules', text: 'SAFE_CAST · reject table · dedupe on the key · MERGE, not INSERT · count rows in and out' },
      notes: 'Reveal one at a time and ask for a real example of each; the double-counting join always gets a story from someone’s college project. The one habit to leave with: after every step, rows in should equal rows out plus rejects plus duplicates. If the maths does not close, stop. 3 minutes.',
    },
    {
      type: 'quiz',
      kicker: '⚡ Quick quiz · Session 3',
      question: 'Your MERGE stops: “UPDATE/MERGE must match at most one source row for each target row.” What is wrong?',
      options: [
        'The target table needs a partition filter',
        'The source has duplicate order_ids',
        'MERGE cannot update and insert together',
        'The two tables are in different regions',
      ],
      answer: 1,
      explain: 'BigQuery will not guess which duplicate should win. Dedupe the source first: QUALIFY ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY order_ts DESC) = 1.',
      notes: 'This is the exact error text from the BigQuery DML reference, and they will meet it within a month of starting work, so read it out slowly. Ask what the fix costs: one QUALIFY line. 2 minutes.',
    },
    {
      type: 'lab',
      id: 'DE 3.3',
      title: 'Raw to gold: clean it, MERGE it, serve it',
      minutes: 45,
      level: 'Core',
      build: [
        { emoji: '🥉', label: 'Bronze' },
        { emoji: '🥈', label: 'Silver' },
        { emoji: '🔀', label: 'MERGE' },
        { emoji: '🥇', label: 'Gold' },
      ],
      steps: [
        'Load orders_dirty.csv as orders_bronze, all STRING',
        'Build orders_clean with SAFE_CAST, NULLIF and QUALIFY',
        'Write rejected rows to orders_rejects with a reason',
        'MERGE the updates into orders_clean, then run it again',
        'Build the gold tables: area_demand and the leaderboard',
        'Check: rows in = clean + rejects + duplicates',
      ],
      done: 'one row per order_id, a second MERGE changes nothing, and both gold tables exist.',
      guide: 'labs/de/day3/lab-3.3-raw-to-gold',
      notes: 'Step 4 says “run it again” on purpose — the second run must report zero rows changed, and that is the proof of idempotency. Expect confusion between bronze STRING columns and typed silver columns; that is the lesson, not a bug. Keep an eye on the clock: this lab runs long, so anyone behind skips the leaderboard and builds only area_demand. 45 minutes.',
    },

    // ---------------------------------------------------------- SESSION 4
    {
      type: 'section',
      num: '04',
      title: 'Quality gates',
      subtitle: 'A pipeline that runs is not a pipeline that is right. Tests, schedules and scans that catch bad data before Kabir does.',
      time: '3:00 – 4:30',
      emoji: '🚦',
      icons: ['bigquery', 'catalog', 'scheduler'],
      notes: 'Session 4 opener. Say the first sentence twice. Everything so far made the data fast and clean once; this session keeps it clean every day, without you watching. 30 seconds.',
    },
    {
      type: 'chat',
      kicker: 'Session 4 · The problem',
      title: '3:02 PM — the pipeline ran fine. The numbers did not 🙃',
      group: 'BhookLagi · founders',
      members: 'Kabir (CEO), Riya (CTO), Tanya (Ops), Sameer (analyst), you',
      messages: [
        { from: 'Kabir', text: 'Why did Bidholi revenue fall off a cliff yesterday?? Investors are asking 😰', time: '3:02 PM' },
        { from: 'Tanya', text: 'Riders say it was a normal night in Bidholi. Busy, even.', time: '3:03 PM' },
        { from: 'Sameer', text: 'Found it. The partner file had blank areas. The job succeeded, so nobody noticed.', time: '3:05 PM' },
        { from: 'Riya', text: 'Green pipeline, wrong numbers. The worst kind of bug. Can we make this impossible?', time: '3:05 PM' },
        { from: 'you', side: 'right', text: 'Yes. Tests on silver, a gate before gold, and a scan that tells us first.', time: '3:07 PM' },
      ],
      side: { emoji: '🚦', title: 'By 4:30 PM', text: 'Bad rows stop at a gate, gold only rebuilds when the tests pass, and a human gets told.' },
      notes: 'Read it in character. The key phrase is Riya’s: green pipeline, wrong numbers. Ask the room why this is worse than a crash — because a crash gets fixed in an hour, while a wrong number gets presented to investors. That is the whole motivation for quality checks. 2 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 4 · Concepts',
      title: 'Six questions every important table must answer',
      reveal: true,
      cols: 3,
      cards: [
        { emoji: '⏰', color: 'red', title: 'Freshness', text: 'Did today’s data arrive? orders must have yesterday’s rows by 6 AM.' },
        { emoji: '📦', color: 'blue', title: 'Volume', text: 'About the usual row count? A normal day is around 2,000 orders, not forty.' },
        { emoji: '🕳️', color: 'yellow', title: 'Completeness', text: 'No blanks where values must exist: every order has an area and an amount.' },
        { emoji: '🪪', color: 'green', title: 'Uniqueness', text: 'One row per key: each order_id appears exactly once in orders_clean.' },
        { emoji: '✅', color: 'purple', title: 'Validity', text: 'Values make sense: amount above 0, rating 1 to 5, a known payment method.' },
        { emoji: '🔗', color: 'ink', title: 'Consistency', text: 'Tables agree: every restaurant_id in orders exists in restaurants.' },
      ],
      bottomNote: '📄 Knowledge Catalog (formerly Dataplex) reports data quality under dimensions like these, plus accuracy.',
      notes: 'Reveal one at a time and ask for the BhookLagi check before you reveal the text. Yesterday’s Bidholi bug was a completeness failure that also showed up as a volume drop — two checks would have caught it. The around-2,000 figure is a normal weekday in our generated May data. These dimension names are the ones Knowledge Catalog uses, which is useful vocabulary for the exam. 4 minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 4 · The picture',
      title: 'A Dataform workflow with a real gate before gold',
      groups: [
        { x: 3.2, y: 2.1, w: 6.4, h: 4.15, label: 'Dataform repository · SQLX files in Git', fill: 'FBFAF8' },
      ],
      nodes: [
        { id: 'src', x: 1.65, y: 3.15, emoji: '📄', label: 'orders_bronze', sub: 'declared source' },
        { id: 'silver', x: 4.55, y: 3.15, icon: 'bigquery', label: 'orders_clean', sub: 'orders_clean.sqlx', hot: true },
        { id: 'tests', x: 4.55, y: 5.3, w: 2.1, h: 1.25, emoji: '✅', label: 'assertions', sub: 'uniqueKey · nonNull' },
        { id: 'gold', x: 8.2, y: 3.15, emoji: '🥇', label: 'area_demand', sub: 'waits for the tests' },
        { id: 'ds', x: 11.55, y: 3.15, icon: 'datastudio', label: 'Data Studio', sub: 'Kabir’s dashboard' },
        { id: 'sched', x: 11.55, y: 5.3, w: 1.9, h: 1.25, icon: 'scheduler', label: 'Schedule', sub: 'cron 0 6 * * *' },
      ],
      edges: [
        { from: 'src', to: 'silver', label: 'ref()' },
        { from: 'silver', to: 'tests', label: 'test', dash: true },
        { from: 'silver', to: 'gold', label: 'ref()' },
        { from: 'tests', to: 'gold', label: 'gate', hot: true },
        { from: 'gold', to: 'ds', label: 'read' },
        { from: 'sched', to: 'gold', label: 'runs' },
      ],
      notes2: [
        { x: 0.6, y: 6.4, w: 12.1, h: 0.35, text: 'By default a failed assertion does NOT stop the next table. dependOnDependencyAssertions turns it into a real gate.', fontSize: 12, align: 'center', italic: true },
      ],
      notes: 'One idea: you stop writing “run this, then that” and start declaring ref(), so Dataform works out the order itself. Then the surprise from Google’s docs, written under the picture: out of the box, a failed assertion does not block the next action — you must opt in to the gate. Ask which assertion would have caught Sameer’s blank areas: nonNull on area. 4 minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 4 · Hands on',
      title: 'Assertions live next to the SQL they protect',
      lang: 'sql',
      file: 'Dataform · definitions/*.sqlx',
      code: `-- definitions/orders_clean.sqlx
config {
  type: "table",
  assertions: {
    uniqueKey: ["order_id"],
    nonNull: ["order_id", "order_ts", "area", "amount"],
    rowConditions: [
      "amount > 0",
      "rating IS NULL OR rating BETWEEN 1 AND 5"
    ]
  }
}
SELECT ...  -- your silver SQL, reading \${ref("orders_bronze")}

-- definitions/area_demand.sqlx
config { type: "table", dependOnDependencyAssertions: true }
SELECT area, DATE(order_ts, "Asia/Kolkata") AS order_date,
       COUNT(*) AS orders, SUM(amount) AS revenue
FROM \${ref("orders_clean")}
GROUP BY area, order_date`,
      callouts: [
        'Each assertion is a query hunting for bad rows. If it returns any rows, it fails.',
        'uniqueKey, nonNull and rowConditions are built in. Anything else: a manual assertion file.',
        'ref() declares the dependency, and Dataform works out the run order for you.',
        'Without dependOnDependencyAssertions, gold rebuilds even when silver’s tests fail.',
      ],
      source: 'docs.cloud.google.com/dataform/docs/assertions · /dependencies (fetched 18 Sep 2026)',
      notes: 'Two files on one slide; in the lab they are two SQLX files in the definitions folder. Ask which assertion fails if someone deletes the QUALIFY line from silver — uniqueKey, and that is exactly the break-it-on-purpose step in the lab. Dataform writes each assertion as a view in a dataform_assertions dataset, so they can open the failing rows and look at them. 6 minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 4 · No pipeline needed',
      title: 'Knowledge Catalog: a data-quality scan in one YAML file',
      lang: 'yaml',
      file: 'dq-orders.yaml · rules for bhooklagi_$ME.orders_clean',
      code: `rules:
- uniquenessExpectation: {}
  column: order_id
  dimension: UNIQUENESS
- nonNullExpectation: {}
  column: area
  dimension: COMPLETENESS
  threshold: 1
- rangeExpectation:
    minValue: '1'
    maxValue: '5'
  column: rating
  ignoreNull: true
  dimension: VALIDITY
- setExpectation:
    values: ['UPI', 'CARD', 'WALLET', 'COD']
  column: payment_method
  dimension: VALIDITY

# gcloud dataplex datascans create data-quality dq-orders-$ME \\
#   --location=asia-south1 --data-quality-spec-file=dq-orders.yaml \\
#   --data-source-resource=//bigquery.googleapis.com/projects/…`,
      callouts: [
        'A scan checks any BigQuery table, even one your pipeline does not own.',
        'threshold: 1 means every row must pass. Real data often needs a little slack.',
        'Run it on demand or on a schedule; results can be exported to a BigQuery table.',
        'The CLI still says dataplex: Knowledge Catalog was called Dataplex until 2026.',
      ],
      source: 'docs.cloud.google.com/dataplex/docs/auto-data-quality-overview · /use-auto-data-quality',
      notes: 'This is the second way to test data: instead of tests inside your pipeline, a scan that watches a table from the outside. The rule names come straight from Google’s sample spec; the payment values are the four in our data. Say the rename clearly, because the command, the API and every older tutorial say dataplex. In the lab this is the boss level; the trainer can demo one scan on a shared table. 5 minutes.',
    },
    {
      type: 'picker',
      kicker: '🕹️ Pick the tool · Session 4',
      title: 'Who runs it on a schedule? Decide before the arrow',
      rows: [
        { emoji: '🌅', scenario: 'Rebuild one gold table every morning at 6 AM. Nothing else depends on it.', answer: 'Scheduled query', icon: 'bigquery', why: 'Five clicks, done' },
        { emoji: '🧬', scenario: 'Five SQLX tables with tests must rebuild in order every hour', answer: 'Dataform workflow config', icon: 'scheduler', why: 'ref() order + tests' },
        { emoji: '🌐', scenario: 'Load a partner file, call an API, then run Dataform — with retries and backfills', answer: 'Managed Service for Apache Airflow', icon: 'airflow', why: 'Cloud Composer · Day 5' },
        { emoji: '🔍', scenario: 'Every night, check another team’s customers table for blank phone numbers', answer: 'Knowledge Catalog scan', icon: 'catalog', why: 'Watches from outside' },
      ],
      notes: 'Let them shout before each arrow. Scheduled queries run on the BigQuery Data Transfer Service and cannot run more often than every 5 minutes. Dataform schedules are workflow configurations with a cron expression, and they need a service account. Row three is Managed Service for Apache Airflow — the new name for Cloud Composer, and the CLI still says gcloud composer — which gets a full session on Day 5. 3 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 4 · A real company',
      title: 'Uber: when bad data quietly breaks pricing',
      reveal: true,
      cards: [
        { emoji: '🚗', color: 'red', title: 'The problem', text: 'If supply and demand data is incomplete, Uber’s surge multiplier drifts to its minimum: fewer trips, lower driver earnings.' },
        { emoji: '🧪', color: 'blue', title: 'What they did', text: 'A data-quality platform testing freshness, completeness, duplicates and cross-datacenter consistency — per partition, once it is complete.' },
        { emoji: '💡', color: 'green', title: 'The idea you just learned', text: 'Your version today: Dataform assertions on silver, a gate before gold, and a Knowledge Catalog scan that alerts a human.' },
      ],
      bottomNote: '📊 Uber reports the platform covered over 2,000 critical datasets and detected around 90% of data-quality incidents.',
      source: 'Uber Engineering blog, Aug 2021 — uber.com/blog/operational-excellence-data-quality',
      notes: 'Tell the surge story slowly, because it is the best answer to “why does data quality matter?” — a table with missing rows changes what drivers earn. Then point at the second card: freshness, completeness, duplicates are the same checks as our six questions. Uber built this platform in-house; the lesson is the pattern, not the product. 3 minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 4 · How it breaks',
      title: 'Four ways quality checks fail quietly 💥',
      reveal: true,
      items: [
        { emoji: '🚧', bold: 'The gate that is not a gate.', text: 'A failed assertion does not stop the next table by default. Add dependOnDependencyAssertions.' },
        { emoji: '⏱️', bold: 'Testing too early.', text: 'Check yesterday’s rows at 12:05 AM and the day looks empty. Test after the data is complete — Uber’s lesson too.' },
        { emoji: '🔔', bold: 'Alerts nobody reads.', text: 'A red email every hour and people stop opening them. Fewer rules, a named owner, sensible thresholds.' },
        { emoji: '🔑', bold: 'Scheduled as the intern.', text: 'Runs tied to your personal login break the week you leave. Scheduled runs belong to a service account.' },
      ],
      side: { dark: true, emoji: '🛡️', title: 'Quality habits', text: 'Test the key · test the meaning · gate the gold · alert a human · every rule has an owner' },
      notes: 'Reveal one at a time. The first is the surprise from the Dataform docs and it will be in the lab. The last one is real life: Google’s own docs say scheduled Dataform runs need a custom service account or user credentials, and user credentials leave with the user. 3 minutes.',
    },
    {
      type: 'meme',
      variant: 'drake',
      kicker: '😂 Meme break · Session 4',
      title: 'When would you rather find the bad data?',
      no: 'Kabir finding blank areas while reading revenue out loud to investors',
      yes: 'An assertion failing at 6:01 AM, and gold waiting until you fix it',
      notes: 'Ten seconds. Then: the first one is a career moment, the second one is a Tuesday. Straight into the lab. 30 seconds.',
    },
    {
      type: 'lab',
      id: 'DE 3.4',
      title: 'Quality gates: tests that stop bad data',
      minutes: 45,
      level: 'Core',
      build: [
        { icon: 'github', label: 'Repository' },
        { emoji: '✅', label: 'Assertions' },
        { emoji: '🚦', label: 'Gate' },
        { icon: 'scheduler', label: 'Schedule' },
      ],
      steps: [
        'Create your Dataform repository and workspace',
        'Declare orders_bronze; add orders_clean with assertions',
        'Break it on purpose: drop the dedupe, watch it fail',
        'Add area_demand with dependOnDependencyAssertions',
        'Schedule a workflow configuration for 6 AM IST',
        'Clean up: pause the schedule, keep the repository',
      ],
      done: 'a bad silver table fails its test, gold does not rebuild, and a 6 AM schedule exists.',
      guide: 'labs/de/day3/lab-3.4-quality-gates',
      notes: 'The repository and the service account for scheduling are the two setup traps; the trainer setup should have granted what is needed, so check one student’s schedule early. The break-it step is the heart of the lab — they must see uniqueKey fail and area_demand stay untouched. Boss level: a Knowledge Catalog data-quality scan on orders_clean with the YAML from the slide. 45 minutes.',
    },

    // ---------------------------------------------------------------- wrap
    {
      type: 'quiz',
      kicker: '⚡ End of day quiz',
      question: 'Tanya’s dashboard filters by date and area. It is slow and costly, and the table keeps growing. What do you do first?',
      options: [
        'Add LIMIT 1000 to every chart query',
        'Partition by date, cluster by area, dry-run it',
        'Copy the table into Cloud SQL',
        'Turn off the query cache',
      ],
      answer: 1,
      explain: 'Her filters are exactly what partitions and clusters prune. LIMIT does not cut bytes on an unclustered table, Cloud SQL is not built for analytics, and the cache is free help.',
      notes: 'This is the exam shape: a symptom, four plausible fixes, one that matches the access pattern. Ask for the second step after the right answer — a materialised view or a gold table behind the dashboard. Then move to the bonus lab and the recap. 2 minutes.',
    },
    {
      type: 'lab',
      id: 'DE 3.5',
      title: 'Share it safely: an authorised view for Sameer',
      minutes: 30,
      level: 'Stretch',
      optional: true,
      build: [
        { icon: 'bigquery', label: 'orders_clean' },
        { emoji: '👓', label: 'View' },
        { icon: 'iam', label: 'Authorise' },
        { emoji: '🙋', label: 'Sameer' },
      ],
      steps: [
        'Create a separate dataset to hold shared views',
        'Create a view: date, area, revenue — no customer data',
        'Authorise the view on your bhooklagi_$ME dataset',
        'Give your neighbour (as Sameer) read access to the view',
        'Neighbour: the view works, orders_clean is denied',
        'Clean up: remove the grant and the authorisation',
      ],
      done: 'your neighbour can query the view but gets “Access Denied” on orders_clean.',
      guide: 'labs/de/day3/lab-3.5-share-it-safely',
      notes: 'An authorised view lets people query a view without any access to the dataset underneath — Sameer gets the numbers, never the phone numbers. Before the day, check trainer-setup.md: if students already hold project-wide BigQuery read access, the “denied” moment will not happen. Day 5 goes deeper on row- and column-level security. 30 minutes.',
    },
    {
      type: 'recap',
      title: 'DE Day 3 done. Fast, clean and cheap. 🎉',
      reveal: true,
      points: [
        'Read a query’s price with a dry run before you pay for it',
        'Partition by the IST date, cluster by area, and prove it in bytes',
        'Make a dashboard instant with the cache and a materialised view',
        'Turn a dirty file into bronze, silver and gold, with MERGE for re-runs',
        'Stop bad data with assertions, a gate before gold, and a quality scan',
      ],
      exam: [
        '5.1 Optimizing resources: partitions, clusters, cost',
        '4.1 Preparing data for visualization: MVs, cache',
        '2.2 Building pipelines: ELT, cleansing, MERGE',
        '1.2 Reliability and fidelity: data validation',
      ],
      examName: 'Google Cloud Professional Data Engineer · exam guide sections',
      next: 'DE Day 4: the DPL final. Pub/Sub, live tables, a Beam pipeline, and MERGE again for duplicate events.',
      notes: 'Reveal the five points and ask for a thumbs up or down on each; anything with thumbs down gets two minutes now. The exam corner names sections of the official Professional Data Engineer guide — it points them at what to read, it is not a promise about the exam. End on tomorrow: the DPL final night, the most fun day of the track. 5 minutes.',
    },
  ],
};
