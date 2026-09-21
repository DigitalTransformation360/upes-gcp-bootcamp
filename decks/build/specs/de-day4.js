// DE DAY 4 — "Real time: DPL final night"  (Data Engineering track, PROGRAM.md §4)
// Baseline: Build Streaming Data Pipelines + Serverless Data Processing with Dataflow: Foundations.
// Numbers: labs/data/DATA-FACTS.json only. Product names: PROGRAM.md §7.
// Order O0077706 (20:14:12, Rajpur Road, ₹210) and the sixes at 19:57:51 / 20:03:31 are real rows in
// labs/data/orders/orders_2026-05-31.csv and labs/data/ball_events.ndjson.
// Google facts quoted on slides were fetched on 18 Sep 2026 from:
//   cloud.google.com/pubsub/docs/subscription-properties  (retention 7d default, 10 min–31 days;
//     ack deadline 10 s default, 600 s max; dead-letter max delivery attempts 5–100)
//   cloud.google.com/pubsub/docs/ordering                 (same key in order, 1 MBps per key,
//     publish in one region, enable ordering on the subscription)
//   cloud.google.com/pubsub/docs/subscriber               (pull vs push wording)
//   cloud.google.com/pubsub/docs/exactly-once-delivery    (pull only; publish-side duplicates remain)
//   cloud.google.com/pubsub/docs/bigquery                 (BigQuery subscription is at-least-once;
//     dead-letter attribute CloudPubSubDeadLetterSourceDeliveryErrorMessage)
//   cloud.google.com/bigquery/docs/continuous-queries-introduction (definition, sinks, reservation)
//   cloud.google.com/dataflow/docs/concepts/streaming-pipelines    (window + watermark + late data
//     + trigger definitions, quoted verbatim)
//   cloud.google.com/dataflow/docs/concepts/dataflow-templates     (template definition, Flex)
//   cloud.google.com/eventarc/docs/overview               (definition, destinations)
//   cloud.google.com/certification/guides/data-engineer   (exam section titles: §2 ~25%, §2.1, §2.2
//     "Streaming (e.g., windowing, late arriving data)", §1.2)
//   cloud.google.com/pubsub/docs/subscription-overview    (only messages published after the sub exists)
//   cloud.google.com/bigquery/docs/cached-results         (no cache when write-optimized storage has data)
//   cloud.google.com/bigquery/docs/creating-clustered-tables (clustering can be modified later)
//   cloud.google.com/functions/docs/bestpractices/retries (event retries are off by default)
// Real-company slides (all opened 18 Sep 2026):
//   S1 Spotify   engineering.atspotify.com/2019/11/spotifys-event-delivery-life-in-the-cloud
//   S2 Traveloka cloud.google.com/customers/traveloka
//   S3 Twitter   cloud.google.com/blog/products/data-analytics/modernizing-twitters-ad-engagement-analytics-platform
//   S4 Viant     github.com/viant/bqtail (README + tail/README)
// No price appears anywhere in this deck on purpose.
module.exports = {
  meta: {
    day: 4,
    file: 'DE-Day4-Real-Time-DPL-Final-Night',
    title: 'Real time: DPL final night',
    footer: 'Google Cloud Data Engineering Track · UPES Dehradun × 360 Digital Transformation',
    brandLine: 'UPES Dehradun × 360 Digital Transformation · October 2026',
  },
  slides: [
    // ---------------------------------------------------------------- opening
    {
      type: 'cover',
      pill: 'DAY 4',
      pill2: 'DATA ENGINEERING',
      title: 'DPL final night.\nOrders explode.\nYou keep the data flowing.',
      subtitle: 'Pub/Sub, Dataflow and live tables — for the busiest three hours of BhookLagi’s year',
      icons: ['pubsub', 'dataflow', 'bigquery', 'functions', 'eventarc', 'datastudio'],
      stickers: ['🏏 27 sixes', '🔥 1,212 orders/hr'],
      notes: 'Open loud: tonight is the DPL final, Doon Dragons vs Mussoorie Mist, and BhookLagi has never seen a night like it. Days 1 to 3 answered “what happened yesterday”; today is the first day where the answer has to arrive while the thing is still happening. Tell them the two numbers on the stickers are measured from our generated data and they will see both with their own eyes by 5 PM. 2 minutes, then straight into the chat slide — do not linger.',
    },
    {
      type: 'chat',
      kicker: 'Session 1 · The problem',
      title: '9:47 PM — the war room chat 😱',
      group: 'BhookLagi · war room',
      members: 'Kabir (CEO), Riya (CTO), Tanya (Ops), you (data intern)',
      messages: [
        { from: 'Kabir', text: 'Dragons just hit three sixes in one over. Orders are going crazy 🔥', time: '9:47 PM' },
        { from: 'Tanya', text: 'Rajpur Road riders are all out. Bidholi has four free. I need to see this NOW, not tomorrow.', time: '9:48 PM' },
        { from: 'Riya', text: 'Our dashboard rebuilds at 6 AM. So: tomorrow. 🙃', time: '9:48 PM' },
        { from: 'you', side: 'right', text: 'Give me 20 minutes. Pub/Sub into BigQuery, live table, no pipeline code.', time: '9:49 PM' },
      ],
      side: { emoji: '🎯', title: 'By 5 PM today', text: 'Your own pipeline shows orders per over, live, while the match is still being played.' },
      notes: 'Read it out in character — Kabir panicking, Riya deadpan, Tanya angry about riders. Then ask the room: yesterday ka pipeline was perfect — partitioned, clean, quality-checked — so why is it useless right now? Answer: because it is scheduled, and the match is not. Keep coming back to this slide after every lab; it is the whole day in one screen. 3 minutes.',
    },
    {
      type: 'stats',
      kicker: 'DE Day 4 · The prize',
      title: 'The three numbers you are chasing tonight',
      stats: [
        { emoji: '🏏', value: '27', label: 'Sixes in the final', sub: 'Across 240 balls. Every single one moves the order graph within about 90 seconds.', color: 'red' },
        { emoji: '🍔', value: '5,200', label: 'Orders on final night', sub: '31 May 2026. A normal May day in our data is 2,000 to 2,360 orders.' },
        { emoji: '🔥', value: '1,212', label: 'Orders in the peak hour', sub: 'Against 254 in a normal evening peak. That is the wave your pipeline has to ride.', color: 'green' },
      ],
      source: 'BhookLagi and the DPL are invented for this workshop; the order data is generated, not real. Measured facts: labs/data/DATA-FACTS.json',
      notes: 'Say all three numbers out loud and write 254 → 1,212 on the whiteboard; it stays there all day. Ask: agar aapka pipeline 254 ke liye bana hai, to 1,212 pe kya hoga? Somebody says “it falls over” — that is exactly the right instinct, and Pub/Sub is the answer. Be honest that the six-to-spike pattern is built into our generator, so they are going to rediscover something we planted — which is the point of a teaching dataset. 3 minutes.',
    },
    {
      type: 'agenda',
      kicker: 'DE Day 4 · Plan',
      title: 'Today you build the live pipeline ⚡',
      items: [
        { time: '9:00', title: 'Events, not tables', sub: 'Pub/Sub: topics, subs, retention, dead-letter', lab: 'DE 4.1 · 35 min' },
        { time: '10:30', kind: 'break', title: 'Chai break' },
        { time: '10:45', title: 'Into BigQuery, no code', sub: 'BigQuery subscriptions, schemas, live tables', lab: 'DE 4.2 · 40 min' },
        { time: '12:15', kind: 'lunch', title: 'Lunch' },
        { time: '1:15', title: 'Beam on Dataflow', sub: 'Windows, watermarks, late data, triggers', lab: 'DE 4.3 · 50 min' },
        { time: '2:45', kind: 'break', title: 'Chai break' },
        { time: '3:00', title: 'Event-driven loading', sub: 'Cloud Run functions, Eventarc, the 3 failures', lab: 'DE 4.4 · 40 min' },
        { time: '4:30', title: 'The reveal, quiz, recap, bonus', sub: 'Six → spike, then real live Wikipedia edits', lab: 'DE 4.5 · bonus', kind: 'optional' },
      ],
      notes: 'Keep to the clock — labs start on time even if the theory is not finished. Two warnings now: Session 3 is the hardest hour of the whole week, so nobody disappears after lunch; and only team captains launch Dataflow jobs, because we all share one project and one budget. Point at 4:30: that is when we put the sixes next to the order spikes, so they should keep their pipelines alive until then. The bonus lab uses real live data from Wikipedia. 1 minute.',
    },

    // ---------------------------------------------------------- SESSION 1
    {
      type: 'section',
      num: '01',
      title: 'Events, not tables',
      subtitle: 'A batch pipeline answers “what happened yesterday”. Tonight Kabir needs “what is happening right now”.',
      time: '9:00 – 10:30',
      emoji: '⚡',
      icons: ['pubsub', 'dataflow', 'bigquery'],
      notes: 'Session 1 opener. Read the subtitle slowly — it is the only difference between everything they built on DE Days 2 and 3 and today. Day 1 already showed batch and streaming side by side, so do not re-teach it; just ask one student for a streaming example from their own phone (UPI payment alerts always come up). 1 minute.',
    },
    {
      type: 'cards',
      kicker: 'Session 1 · Concepts',
      title: 'Four words, and Pub/Sub stops being scary',
      reveal: true,
      cards: [
        { emoji: '📦', color: 'blue', title: 'Event', text: 'One thing that happened: “order O0077706 placed at 20:14:12”. Small, immutable, and it carries its own timestamp.' },
        { icon: 'pubsub', color: 'red', title: 'Topic', text: 'The pipe you publish into. The publisher never waits for a reader, and never knows who is reading.' },
        { emoji: '📬', color: 'green', title: 'Subscription', text: 'A reader’s own queue on that pipe. Two teams, two subscriptions, the same events, no extra work.' },
        { emoji: '🤝', color: 'yellow', title: 'Ack', text: '“Got it, you can delete it.” Until you acknowledge a message, Pub/Sub keeps it and will send it again.' },
      ],
      bottomNote: '🧠 If you can explain “topic vs subscription” to the person next to you, you are ready for the lab.',
      notes: 'Reveal one card at a time, then actually make them turn to a neighbour and explain topic vs subscription in one sentence. The confusion that costs people an hour later: a topic does not store per-reader progress, the subscription does. The order on the Event card is a real row in orders_2026-05-31.csv — a Rajpur Road order placed at 8:14 PM on final night — so they can go and look it up. 4 minutes.',
    },
    {
      type: 'flow',
      kicker: 'Session 1 · Architecture',
      title: 'What you are building today, end to end',
      reveal: true,
      nodes: [
        { emoji: '📱', label: 'BhookLagi app', sub: 'orders + ball events' },
        { icon: 'pubsub', label: 'Pub/Sub', sub: 'one topic per stream', hot: true },
        { icon: 'dataflow', label: 'Dataflow', sub: 'windows and joins' },
        { icon: 'bigquery', label: 'BigQuery', sub: 'live tables' },
        { icon: 'datastudio', label: 'Data Studio', sub: 'was Looker Studio' },
      ],
      edges: [{ label: 'JSON' }, { label: 'stream', hot: true }, { label: 'per over' }, { label: 'refresh' }],
      caption: '🎯 Every real-time system you will ever build: produce → buffer → process → store → show',
      notes: 'Draw this on the whiteboard as well, because they rebuild it piece by piece across the day: Lab DE 4.1 is arrow one, DE 4.2 skips the middle box, DE 4.3 puts Dataflow in, DE 4.4 adds a side door for files. Ask them what the DE Day 2 lake looked like: the first arrow was a file upload, and almost nothing else changes. 3 minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 1 · Fan-out',
      title: 'One topic, three readers, zero extra work',
      groups: [{ x: 3.4, y: 1.95, w: 6.3, h: 4.8, label: 'Google Cloud · asia-south1', fill: 'FBFAF8' }],
      nodes: [
        { id: 'app', x: 1.55, y: 4.3, emoji: '📱', label: 'App', sub: 'publishes once' },
        { id: 'topic', x: 4.6, y: 4.3, icon: 'pubsub', label: 'orders-live', sub: 'one topic', hot: true },
        { id: 'bq', x: 8.35, y: 2.75, w: 1.75, h: 1.35, icon: 'bigquery', label: 'BigQuery', sub: 'analytics team' },
        { id: 'df', x: 8.35, y: 4.3, w: 1.75, h: 1.35, icon: 'dataflow', label: 'Dataflow', sub: 'per-over counts' },
        { id: 'fn', x: 8.35, y: 5.85, w: 1.75, h: 1.35, icon: 'functions', label: 'Cloud Run fn', sub: 'was Cloud Functions' },
      ],
      edges: [
        { from: 'app', to: 'topic', label: 'publish' },
        { from: 'topic', to: 'bq', label: '-bq sub' },
        { from: 'topic', to: 'df', label: '-df sub', hot: true },
        { from: 'topic', to: 'fn', label: '-fn sub' },
      ],
      stickers: [{ x: 10.15, y: 2.2, w: 2.4, text: 'Every subscription gets every message 🎉', fontSize: 12, rotate: 4 }],
      notes2: [
        { x: 0.6, y: 6.42, w: 12.1, h: 0.35, text: 'Adding a fourth reader tomorrow is one new subscription. The app is not redeployed, retested, or even told.', fontSize: 11.5, align: 'center', italic: true },
      ],
      notes: 'This is the slide that sells Pub/Sub. Ask what they would have to change in the app to add a fourth consumer — answer: nothing, ever. Warn them that fan-out means the same message is processed three times, so three different bugs are possible. The function box is called Cloud Run functions in 2026; we come back to the old command names in Session 4. 4 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 1 · Real company',
      title: 'Spotify: every kind of event gets its own topic',
      cards: [
        { emoji: '🎧', color: 'yellow', title: 'The problem', text: 'More than 500 event types, from “song finished” to “account created”, peaking above 8M events a second in 2019. Some of them pay artists’ royalties.' },
        { icon: 'pubsub', color: 'blue', title: 'What they did', text: 'Cloud Pub/Sub is the backbone, and every event type has its own topic, so “a noisy, broken, or blocked Event Type will not halt the rest of the system.”' },
        { emoji: '🧠', color: 'green', title: 'You just learned this', text: 'One topic per stream. Your orders-live and ball-events topics are separate for the same reason: a broken ball feed must never stop the orders.' },
      ],
      source: 'Spotify Engineering, Nov 2019 · engineering.atspotify.com/2019/11/spotifys-event-delivery-life-in-the-cloud',
      notes: 'Everything on this slide is from Spotify’s own engineering blog, linked at the bottom — do not add anything they did not write. The line to land: they isolate event streams “as soon as possible” so that high-volume or noisy events cannot disrupt business-critical data, like the song-finished event that pays royalties. Ask the room: which BhookLagi stream is business-critical, and which is noisy? Orders pay the bills; ball events are nice-to-have. For the curious, their 2016 “Road to the Cloud” series explains why they picked Pub/Sub in the first place. 3 minutes.',
    },
    {
      type: 'compare',
      kicker: 'Session 1 · Pull or push',
      title: 'Two ways a message reaches your code',
      reveal: true,
      cols: [
        {
          emoji: '🎣', title: 'Pull', sub: 'your code asks', color: 'blue', mark: '•',
          points: [
            'Your subscriber client requests messages',
            'Best for high volume and back-pressure',
            'Works with no public HTTPS endpoint',
            'The only type that can be exactly-once',
            'What Dataflow and your Python client use',
          ],
        },
        {
          emoji: '📮', title: 'Push', sub: 'Pub/Sub calls you', color: 'red', mark: '•',
          points: [
            'Pub/Sub sends each message to your URL',
            'Best for a webhook or a Cloud Run service',
            'Needs an endpoint Pub/Sub can reach',
            'Push and export subs: at-least-once only',
            'Pub/Sub backs off and retries when you fail',
          ],
        },
      ],
      verdict: '🏆 Pull when you own the consumer. Push when the consumer is already an HTTP service.',
      notes: 'Ask which one a web service on Cloud Run wants — push, because it is already a URL waiting to be called. Then ask which one Dataflow wants — pull, because it needs to control its own rate. The exactly-once line is from cloud.google.com/pubsub/docs/exactly-once-delivery: push and export subscriptions do not support it, only pull. 3 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 1 · The four promises',
      title: 'What Pub/Sub promises, and what it does not',
      reveal: true,
      cards: [
        { emoji: '📨', color: 'red', title: 'Retention', text: 'Unacked messages wait in the subscription: 7 days by default, settable from 10 minutes to 31 days. Your consumer can crash and nothing is lost.' },
        { emoji: '🔁', color: 'yellow', title: 'At least once', text: 'Every message arrives — sometimes twice. Retries and expired ack deadlines create duplicates, so whatever you write must be idempotent.' },
        { emoji: '🔢', color: 'blue', title: 'Ordering keys', text: 'Same key, same order. Publish that key from one region, and turn ordering on when you create the subscription — you cannot add it later.' },
        { emoji: '☠️', color: 'green', title: 'Dead letter', text: 'After a number of failed deliveries you choose — anywhere from 5 to 100 — the message moves to a dead-letter topic instead of blocking the queue.' },
      ],
      bottomNote: '📄 Defaults and ranges: cloud.google.com/pubsub/docs/subscription-properties · /pubsub/docs/ordering (checked 18 Sep 2026)',
      notes: 'These four sentences answer most Pub/Sub exam questions, so reveal slowly. The one that always shocks people: “at least once” means your loader will see the same order twice on a bad night, and that is normal, not a bug. Ordering keys have a real cost — the docs cap publish throughput at 1 MBps per key and say ordered delivery increases latency — so use them only where order genuinely matters. 4 minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 1 · Hands on',
      title: 'Create the topics and stream your first events',
      lang: 'bash',
      file: 'Cloud Shell · gcloud pubsub',
      code: `# 1. one topic per stream: orders, and ball-by-ball events
gcloud pubsub topics create orders-live-$ME
gcloud pubsub topics create ball-events-$ME

# 2. subscriptions FIRST, so nothing is lost while you build
gcloud pubsub subscriptions create orders-live-$ME-sub \\
  --topic=orders-live-$ME --message-retention-duration=1h

# 3. publish one test order by hand
gcloud pubsub topics publish orders-live-$ME \\
  --message='{"order_id":"O0077706","area":"Rajpur Road","amount":210}'

# 4. read it back (pull is a debugging tool, not a pipeline)
gcloud pubsub subscriptions pull orders-live-$ME-sub \\
  --auto-ack --limit=5`,
      callouts: [
        '$ME is your roll number. Everyone shares one project, so every single name must be unique.',
        'A subscription only receives what is published after it exists. Create it first, always.',
        'Publishing is one API call — any app, any language, any cloud. Nothing to size, nothing to patch.',
        'Real consumers are a BigQuery subscription or Dataflow. Pull with --auto-ack is for proving it works.',
      ],
      notes: 'Everyone runs steps 1 and 2 together before you move on; that way the API-not-enabled and permission errors surface now instead of inside the lab. The classic failure is doing step 3 before step 2 and then asking where the message went — let that happen once on purpose, it teaches better than the slide does. The order id and amount are the same real row as the Event card. 6 minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 1 · How it breaks',
      title: 'Four ways Pub/Sub surprises you in week one 💥',
      reveal: true,
      items: [
        { emoji: '🕳️', bold: 'No subscription, no message.', text: 'A subscription only receives what is published after it exists. Subs first, always.' },
        { emoji: '⏰', bold: 'The ack deadline.', text: '10 seconds by default, 600 at most. Slow processing means the same message arrives again.' },
        { emoji: '🐌', bold: 'Ordering is not free.', text: 'One ordering key is capped at 1 MBps and ordered delivery adds latency. Use keys sparingly.' },
        { emoji: '📈', bold: 'Nobody watches the backlog.', text: 'Unacked messages pile up quietly. Alert on subscription backlog before Kabir tells you.' },
      ],
      side: { dark: true, emoji: '🧰', title: 'Safety kit', text: 'Subscriptions first · an ack deadline you can meet · a dead-letter topic · an alert on backlog' },
      notes: 'Item two is the one that wastes an afternoon: the code works, it is just slow, so Pub/Sub assumes it died and redelivers. Ask what they would do about a step that genuinely takes 30 seconds — raise the deadline, or extend the lease from the client. The backlog alert comes back properly tomorrow, on DE Day 5, in the monitoring session. 3 minutes.',
    },
    {
      type: 'quiz',
      kicker: '⚡ Quick quiz · Session 1',
      question: 'Your Dataflow job crashes at 9:50 PM. You fix it at 9:58 PM. What happened to the orders published in between?',
      options: [
        'They are gone forever 💀',
        'They waited in the subscription and get delivered',
        'Pub/Sub re-sends only the most recent one',
        'The app has to publish them all again',
      ],
      answer: 1,
      explain: 'Unacknowledged messages stay in the subscription — 7 days by default, up to 31. That buffer is the entire reason you put a queue between the app and the pipeline.',
      notes: 'Hands up for each option before you click. Usually a third of the room picks A, and that is the moment the word “buffer” finally means something. Then ask the follow-up: what if you take eight days to fix it? Answer: now they are gone, and that is why you alert on backlog. 2 minutes.',
    },
    {
      type: 'lab',
      id: 'DE 4.1',
      title: 'Ball-by-ball on Pub/Sub',
      minutes: 35,
      level: 'Beginner',
      build: [
        { icon: 'shell', label: 'Cloud Shell' },
        { icon: 'pubsub', label: 'Topics' },
        { emoji: '📬', label: 'Subs' },
        { emoji: '🐍', label: 'Generator' },
        { emoji: '🏏', label: 'Fan-out' },
      ],
      steps: [
        'Create the orders-live-$ME and ball-events-$ME topics',
        'Add a pull subscription to each, 1 hour retention',
        'Publish one order by hand, then pull it back',
        'Add a second subscription to ball-events-$ME',
        'Run stream_balls.py and pull from both subs',
        'Check: 240 balls, 27 sixes, both subs see every ball',
      ],
      done: 'Both subscriptions return the same 27 sixes, and you can explain out loud why.',
      guide: 'labs/de/day4/lab-4.1-ball-by-ball-on-pubsub',
      notes: 'Walk the room in the first five minutes — that is when the Pub/Sub API and IAM errors appear, and the guide has the exact commands. Insist on step 4 before step 5, because the whole point is seeing two subscriptions receive the same ball independently. Fast finishers should try the boss level in the guide: publish with an ordering key and watch what changes. Call time at 30 minutes so everybody reaches the cleanup step. 35 minutes.',
    },

    // ---------------------------------------------------------- SESSION 2
    {
      type: 'section',
      num: '02',
      title: 'Into BigQuery, no code',
      subtitle: 'Tanya does not want a pipeline. She wants a table that fills itself while the match is still on.',
      time: '10:45 – 12:15',
      emoji: '📥',
      icons: ['pubsub', 'bigquery', 'datastudio'],
      notes: 'Session 2 opener. One line: the cheapest streaming pipeline is the one you never wrote. 30 seconds.',
    },
    {
      type: 'meme',
      variant: 'drake',
      kicker: '😂 Meme break · Session 2',
      title: 'Choose your fighter',
      no: 'Refreshing a dashboard that rebuilds at 6 AM, during the final over',
      yes: 'Rows landing in BigQuery while the ball is still in the air',
      notes: 'Ten seconds of laughing, then the serious version: the top row is what BhookLagi has today and the bottom row is forty minutes away. Ask who has refreshed a page hoping the data would change. Move on quickly. 1 minute.',
    },
    {
      type: 'steps',
      kicker: 'Session 2 · Concepts',
      title: 'What a BigQuery subscription actually does',
      reveal: true,
      steps: [
        { emoji: '📤', title: 'Publish', text: 'The app publishes JSON to your topic. Nothing in the app changes at all.' },
        { emoji: '🧾', title: 'Check schema', text: 'Pub/Sub matches the message against the topic schema and your table schema.' },
        { emoji: '🧱', title: 'Write rows', text: 'Pub/Sub writes straight into your BigQuery table. No Dataflow, no VM, no code.' },
        { emoji: '🔍', title: 'Query it', text: 'SELECT while the stream runs. Rows are queryable in seconds, not tomorrow.' },
      ],
      caption: '🎯 Two gcloud commands and a schema replace an entire streaming pipeline. Use it whenever it fits.',
      notes: 'Stress step 3: nothing of yours is running, so nothing of yours can crash at 9:50 PM. Ask what is missing compared with Dataflow — no joins, no windows, no transformation, so you get raw events and you do the shaping later in SQL. That trade-off is the reason Session 3 exists. 3 minutes.',
    },
    {
      type: 'table',
      kicker: 'Session 2 · Cheat sheet',
      title: 'Four kinds of subscription, one topic',
      columns: ['Subscription', 'Who moves the data', 'Reach for it when'],
      rows: [
        ['Pull', 'your subscriber asks for messages', 'Dataflow, Python, high volume'],
        ['Push', 'Pub/Sub sends to your endpoint', 'webhooks, Cloud Run services'],
        ['BigQuery', 'Pub/Sub writes the rows for you', 'a live table with no pipeline'],
        ['Cloud Storage', 'Pub/Sub writes the files for you', 'a landing zone you replay later'],
      ],
      highlight: [2],
      note: '💡 Pull is the only type that supports exactly-once delivery. Push and export subscriptions are at-least-once.',
      notes: 'This is a photograph slide, so pause and say nothing for fifteen seconds. The two export subscriptions — BigQuery and Cloud Storage — are the ones people forget exist, and they are exactly what an exam question about “no-code ingestion” is pointing at. Ask which one they would use to keep a cheap raw copy of every event for replay: Cloud Storage, straight into the raw zone of the lake they built on DE Day 2. 3 minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 2 · Hands on',
      title: 'A live table, a schema, and one subscription',
      lang: 'bash',
      file: 'Cloud Shell · bq + gcloud pubsub',
      code: `# 1. the live table: partitioned by day, clustered by area
bq mk --table --schema=./schema/orders_live.json \\
  --time_partitioning_field=order_ts --clustering_fields=area \\
  bhooklagi_$ME.orders_live

# 2. an Avro schema on the topic, so bad messages die early
gcloud pubsub schemas create orders-schema-$ME \\
  --type=AVRO --definition-file=./schema/orders.avsc
gcloud pubsub topics update orders-live-$ME \\
  --schema=orders-schema-$ME --message-encoding=json

# 3. the entire pipeline: one subscription, zero code
gcloud pubsub subscriptions create orders-live-$ME-bq \\
  --topic=orders-live-$ME \\
  --bigquery-table=$PROJECT_ID:bhooklagi_$ME.orders_live \\
  --use-topic-schema

# 4. watch it fill while the generator runs
bq query --use_legacy_sql=false \\
  "SELECT COUNT(*) AS rows_so_far FROM bhooklagi_$ME.orders_live"`,
      callouts: [
        'Partition and cluster when you create it: rows start landing the moment the subscription exists.',
        'A topic schema is a contract: a message that does not fit is rejected at publish time, not at 2 AM.',
        'That one subscription IS the pipeline. Its service account needs BigQuery Data Editor on the dataset.',
        'A BigQuery subscription is at-least-once, so expect the odd duplicate row. Session 4 is how you fix it.',
      ],
      notes: 'Run step 3 live if the project is ready; the applause moment is step 4 returning a bigger number every time. The failure you will definitely see is a permissions error on the Pub/Sub service account, and the guide has the exact grant — do it together rather than debugging twenty students separately. Say plainly that the Avro schema file is given to them; writing Avro by hand is not the lesson. Partitioning is the DE Day 3 bill-saver habit, now on a live table. 6 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 2 · Three jobs',
      title: 'Land it, react to it, show it',
      reveal: true,
      cards: [
        { icon: 'bigquery', color: 'red', title: 'Land it', text: 'A BigQuery subscription writes every event into a table. This is Lab DE 4.2, and it needs no code at all.' },
        { emoji: '🔄', color: 'blue', title: 'React to it', text: 'Continuous queries: SQL that never finishes, reading rows as they arrive and writing results onward. Needs a reservation — concept only today.' },
        { icon: 'datastudio', color: 'green', title: 'Show it', text: 'Data Studio on the live table. Tanya watches orders per minute climb after every six.' },
      ],
      bottomNote: '📄 “Continuous queries are SQL statements that run continuously.” — cloud.google.com/bigquery/docs/continuous-queries-introduction',
      notes: 'Continuous queries are the newest idea on this slide and the one most likely to appear in an interview: SQL as a long-running streaming job, so no Beam and no Java. Be straight about why there is no lab — the docs say they need an Enterprise or Enterprise Plus reservation with a CONTINUOUS assignment and do not support on-demand billing, so they do not fit our shared project. Ask where they would send the output: the docs list BigQuery tables, Pub/Sub topics, Bigtable and Spanner — a Pub/Sub topic could trigger a rider alert. 4 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 2 · Real company',
      title: 'Traveloka: live events into BigQuery, no capacity planning',
      cards: [
        { emoji: '😩', color: 'yellow', title: 'The problem', text: 'Their streaming pipeline fed fraud detection, personalisation and A/B tests, but it was not keeping pace, and the old store kept only 14 days of data.' },
        { icon: 'pubsub', color: 'blue', title: 'What they did', text: 'Pub/Sub for events, Dataflow to process, BigQuery to store. Over 4TB a day enters Pub/Sub, which autoscales “without any work on our part”.' },
        { icon: 'bigquery', color: 'green', title: 'You just learned this', text: 'Events land in BigQuery and are queried live — “a major advantage”, says their data lead. Your BigQuery subscription does the landing with no code.' },
      ],
      source: 'Google Cloud customer story: Traveloka · cloud.google.com/customers/traveloka',
      notes: 'Traveloka is a travel and booking company founded in 2012; everything here is quoted from Google Cloud’s published customer story, linked at the bottom. Be precise: they used Dataflow between Pub/Sub and BigQuery — we are not claiming they used BigQuery subscriptions. The point for us is the autoscaling line: the 254 → 1,212 wave on our whiteboard is exactly the kind of jump nobody wants to capacity-plan by hand. Ask: what would 14 days of history mean for a DPL season? 3 minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 2 · How it breaks',
      title: 'The no-code pipeline breaks in four places 💥',
      reveal: true,
      items: [
        { emoji: '🧩', bold: 'Schema drift.', text: 'Sameer adds one field, messages stop matching the table, and every row is rejected.' },
        { emoji: '☠️', bold: 'No dead-letter topic.', text: 'A message that cannot be written is never acked, so it is retried and the backlog grows.' },
        { emoji: '👯', bold: 'Duplicate rows.', text: 'BigQuery subscriptions are at-least-once. Deduplicate in a view or with MERGE, not by hoping.' },
        { emoji: '🧊', bold: 'No query cache.', text: 'A table with fresh streaming rows will not serve a cached result, so dashboards keep paying.' },
      ],
      side: { emoji: '🛟', title: 'The one setting', text: 'A dead-letter topic on the subscription. The failure reason arrives as a message attribute, so you can read exactly why a row was refused.' },
      notes: 'The attribute is called CloudPubSubDeadLetterSourceDeliveryErrorMessage — do not make them memorise it, just show that the reason travels with the message. Item four connects back to DE Day 3: the query-cache trick from Lab DE 3.2 does not help on a table that is receiving streamed rows, so a dashboard should read a small aggregate, not the raw table. Ask who is going to add the dead-letter topic in the lab: everyone. 3 minutes.',
    },
    {
      type: 'picker',
      kicker: '🕹️ Pick the service · Session 2',
      title: 'Which one would you reach for? 🤔',
      rows: [
        { emoji: '🍕', scenario: 'Live orders must land in a table within seconds, with no code to maintain', answer: 'BigQuery subscription', icon: 'pubsub', why: 'No pipeline to run' },
        { emoji: '🏏', scenario: 'Count orders per over and join them against the ball events', answer: 'Dataflow (Apache Beam)', icon: 'dataflow', why: 'Windows and joins' },
        { emoji: '📄', scenario: 'A partner drops a CSV in your bucket at random times of the night', answer: 'Cloud Run fn + Eventarc', icon: 'functions', why: 'Event-driven load' },
        { emoji: '🗓️', scenario: 'Rebuild yesterday’s rider payout table every night at 2 AM', answer: 'Airflow or a schedule', icon: 'airflow', why: 'Predictable batch' },
      ],
      notes: 'Let them shout before every reveal — this is exactly the shape of a PDE exam question. If somebody says Dataflow for row one, ask what it would add: nothing except a job to babysit. Row four is tomorrow’s first session on DE Day 5, so plant the flag: Managed Service for Apache Airflow, which older tutorials call Cloud Composer. 4 minutes.',
    },
    {
      type: 'lab',
      id: 'DE 4.2',
      title: 'Live orders into BigQuery',
      minutes: 40,
      level: 'Core',
      build: [
        { emoji: '🐍', label: 'Generator' },
        { icon: 'pubsub', label: 'Topic' },
        { emoji: '🧾', label: 'Schema' },
        { icon: 'bigquery', label: 'Live table' },
        { icon: 'datastudio', label: 'Dashboard' },
      ],
      steps: [
        'Create orders_live, partitioned by day, clustered by area',
        'Attach the Avro schema to orders-live-$ME',
        'Add a BigQuery subscription pointing at the table',
        'Add a dead-letter topic, then run stream_orders.py',
        'SELECT COUNT(*) every 10 seconds and watch it climb',
        'Chart orders per minute in Data Studio',
      ],
      done: 'Your table grows while the generator runs, and your chart moves when you refresh it.',
      guide: 'labs/de/day4/lab-4.2-live-orders-into-bigquery',
      notes: 'Expect ten minutes of IAM confusion on the Pub/Sub service account; the guide has the exact role, so do that grant as a class. Tell everyone to run the generator at its default speed, where one match-minute takes one second — the numbers have to move while they are watching or the lesson dies. Anybody who finishes early should publish a deliberately malformed message and go find it in the dead-letter topic. 40 minutes.',
    },

    // ---------------------------------------------------------- SESSION 3
    {
      type: 'section',
      num: '03',
      title: 'Windows, watermarks, late data',
      subtitle: 'A stream never ends, so “count the orders” is not yet a question. You have to say which slice of time.',
      time: '1:15 – 2:45',
      emoji: '🪟',
      icons: ['beam', 'dataflow', 'bigquery'],
      notes: 'Session 3 opener, straight after lunch, so start loud and on your feet. Tell them honestly: this is the hardest hour of the week, and everything in it maps onto a cricket over, so nobody needs to panic. 30 seconds.',
    },
    {
      type: 'statement',
      emoji: '🧠',
      text: 'A stream is just a table that never stops growing.',
      highlight: 'never stops growing',
      sub: 'Everything you know about SQL still applies. You only have to say which slice of time you mean.',
      notes: 'Pause here and let it land — no clicking, no talking for five seconds. Then ask: SELECT COUNT(*) FROM a stream — what is wrong with that question? Answer: nothing, except it never finishes, because the answer changes forever. That is the whole reason windows exist. 1 minute.',
    },
    {
      type: 'cards',
      kicker: 'Session 3 · Concepts',
      title: 'Apache Beam in four words',
      reveal: true,
      cards: [
        { icon: 'beam', color: 'blue', title: 'Pipeline', text: 'The whole job, from read to write. You describe it in Python; a runner goes and executes it.' },
        { emoji: '🪣', color: 'red', title: 'PCollection', text: 'A distributed, possibly endless bag of elements. Every element carries its own event timestamp.' },
        { emoji: '🔧', color: 'green', title: 'PTransform', text: 'One step: Map, Filter, GroupByKey, Combine, WindowInto. Steps are joined with the | operator.' },
        { emoji: '🏃', color: 'yellow', title: 'Runner', text: 'Where it runs. DirectRunner in Cloud Shell, DataflowRunner in the cloud. The same file, both times.' },
      ],
      bottomNote: '🧠 Write once, run anywhere: one pipeline runs on a CSV in Cloud Shell and on Google’s workers in Dataflow.',
      notes: 'The one idea that matters: Beam is the language, Dataflow is one of the places it can run — Flink and Spark are others. Ask why the event timestamp lives on the element and not on the message: because the phone made the order, and Pub/Sub may see it minutes later. That single sentence sets up watermarks. 4 minutes.',
    },
    {
      type: 'table',
      kicker: 'Session 3 · Cheat sheet',
      title: 'The windows you will actually use',
      columns: ['Window', 'Google’s own words', 'BhookLagi example', 'Beam'],
      rows: [
        ['Fixed', 'consistent, disjoint time interval', 'orders per over', 'FixedWindows(360)'],
        ['Sliding', 'consistent interval, may overlap', '10-min average, every 2 min', 'SlidingWindows(600, 120)'],
        ['Session', 'elements within a gap duration of another', 'one customer browsing', 'Sessions(600)'],
        ['Global', '(Beam’s default: no time slices)', 'batch totals, not streaming', 'GlobalWindows()'],
      ],
      highlight: [0],
      note: '📄 Definitions quoted from cloud.google.com/dataflow/docs/concepts/streaming-pipelines (checked 18 Sep 2026). Dataflow calls fixed windows tumbling and sliding windows hopping.',
      notes: 'Photograph slide, so pause. The numbers in the Beam column are seconds: 360 is six minutes of match clock, which is roughly one over in our ball-by-ball data. The one they always get wrong in the exam is session windows, so give them the human version: a session ends when the customer stops doing anything for ten minutes. Rule of thumb out loud: start with fixed, add sliding only when a stakeholder asks for a smoother line, and reach for session only when the gap itself is the signal. 4 minutes.',
    },
    {
      type: 'poll',
      kicker: '🙋 This or that? · Session 3',
      title: 'Orders per over: how do you slice the stream?',
      left: { emoji: '🪟', title: 'Fixed windows', text: 'Every 6 minutes of match clock, one count. Disjoint, predictable, one number per window.' },
      right: { emoji: '🔁', title: 'Sliding windows', text: 'Every minute, count the last 6 minutes. Smoother, but each order sits in six windows.' },
      answer: '🏆 Live scoreboard: fixed. Use sliding only when somebody genuinely asks for a moving average.',
      notes: 'Hands up for each side before the reveal; the room usually splits, which is the right argument to have. The deciding question is who reads the number: a rider dispatcher wants one clean count per over, an analyst wants a smooth trend. Point out the cost — with sliding windows every order belongs to several windows, so you do the work several times. 2 minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 3 · The cricket clock',
      title: 'A window is about one over. A late order turns up after it shuts.',
      groups: [
        { x: 0.85, y: 2.45, w: 5.0, h: 2.15, label: 'Window A · 19:54–20:00 match clock', fill: 'E8F0FE' },
        { x: 6.3, y: 2.45, w: 5.0, h: 2.15, label: 'After 20:00 · window B is open', fill: 'E6F4EA' },
      ],
      nodes: [
        { id: 'a1', x: 2.15, y: 3.5, w: 1.7, h: 1.15, emoji: '🏏', label: 'a six', sub: '19:57:51' },
        { id: 'a2', x: 4.45, y: 3.5, w: 1.7, h: 1.15, emoji: '🔥', label: 'order spike', sub: 'within ~90 s', hot: true },
        { id: 'b1', x: 7.6, y: 3.5, w: 1.7, h: 1.15, emoji: '🌊', label: 'watermark', sub: 'passes 20:00' },
        { id: 'b2', x: 9.95, y: 3.5, w: 1.8, h: 1.15, emoji: '📊', label: 'A fires', sub: 'count emitted' },
        { id: 'late', x: 5.6, y: 5.75, w: 2.6, h: 1.0, emoji: '🐌', label: 'late order', sub: 'placed 19:59:40' },
      ],
      edges: [
        { from: 'a1', to: 'a2', label: '~90 s' },
        { from: 'a2', to: 'b1', label: 'time moves', hot: true },
        { from: 'b1', to: 'b2', label: 'trigger' },
        { from: 'late', to: 'b2', label: 'arrives 20:02', dash: true },
      ],
      stickers: [{ x: 9.2, y: 5.65, w: 2.6, text: 'Drop it, or fire window A again?', fontSize: 12, rotate: 4 }],
      notes2: [
        { x: 0.6, y: 1.78, w: 12.1, h: 0.4, text: 'A watermark is “a threshold that indicates when Dataflow expects all of the data in a window to have arrived”.', fontSize: 11, align: 'center', italic: true },
        { x: 0.6, y: 6.34, w: 12.1, h: 0.3, text: '“If the watermark has progressed past the end of the window and new data arrives with a timestamp within the window, the data is considered late data.”', fontSize: 10, align: 'center', italic: true },
        { x: 0.6, y: 6.62, w: 12.1, h: 0.26, text: 'cloud.google.com/dataflow/docs/concepts/streaming-pipelines · checked 18 Sep 2026', fontSize: 9, align: 'center', color: '9A9AA3' },
      ],
      notes: 'Slow down: this is the slide the whole session is built on. The six at 19:57:51 is a real ball in ball_events.ndjson. Do it with cricket first and code never — the window is a slice of match clock about as long as an over, the watermark is the system saying “I think everything up to 20:00 is in”, and an order placed at 19:59:40 on a phone in a Mussoorie tunnel that only reaches us at 20:02 is late data. Ask the sticker question out loud and take a vote: drop it, or fire window A again with a corrected count? Both are legitimate, and allowed lateness is where you write down your choice. 6 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 3 · Concepts',
      title: 'Watermark, trigger, allowed lateness',
      reveal: true,
      cards: [
        { emoji: '🌊', color: 'blue', title: 'Watermark', text: 'The system’s estimate that all the data for a window has arrived. It moves forward on its own as event timestamps come in.' },
        { emoji: '🔔', color: 'red', title: 'Trigger', text: 'When to emit a result. By default, results are emitted when the watermark passes the end of the window.' },
        { emoji: '🐌', color: 'yellow', title: 'Allowed lateness', text: 'How long the window stays open after that. Inside it a late order fires the trigger again; outside it, the order is dropped.' },
      ],
      bottomNote: '🧠 Accumulating panes restate the whole window; discarding panes emit only the new part. Pick one, and tell the dashboard which.',
      notes: 'These three are one idea in three pieces, so reveal them as a sentence: the watermark says “probably done”, the trigger says “publish now”, allowed lateness says “but keep the door open”. Ask which one they would change if the dashboard showed numbers that never corrected themselves — the trigger, so it fires again on late data. Accumulating versus discarding is the follow-up question interviewers love. 4 minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 3 · Hands on',
      title: 'Orders per over, in twenty lines of Beam',
      lang: 'python',
      file: 'orders_per_over.py',
      code: `import apache_beam as beam
from apache_beam import window
from apache_beam.transforms.trigger import (
    AccumulationMode, AfterCount, AfterWatermark)

OVER = 6 * 60   # six minutes of match clock, about one over

per_over = beam.WindowInto(
    window.FixedWindows(OVER),
    trigger=AfterWatermark(late=AfterCount(1)),
    allowed_lateness=180,
    accumulation_mode=AccumulationMode.ACCUMULATING)

with beam.Pipeline(options=opts) as p:
    (p
     | "Read"    >> beam.io.ReadFromText(CSV, skip_header_lines=1)
     | "Stamp"   >> beam.Map(stamp)     # (area, 1) at order_ts
     | "PerOver" >> per_over
     | "Count"   >> beam.CombinePerKey(sum)
     | "ToRow"   >> beam.Map(to_bq_row)
     | "Write"   >> beam.io.WriteToBigQuery(TABLE))`,
      callouts: [
        'Read, stamp, window, count, write. Every streaming pipeline you ever write has this shape.',
        'Event time comes from order_ts — when the phone placed the order, not when we read the line.',
        'allowed_lateness keeps the window open three more minutes; a late order fires the trigger again.',
        'Captains: swap Read for ReadFromPubSub, add --streaming and --runner=DataflowRunner.',
      ],
      notes: 'Do not type this live — they copy it from the guide. Point at exactly four things: the window size, the trigger, the allowed lateness, and the pipe operators. Ask what ACCUMULATING means for the dashboard: each new result restates the whole window, so the number corrects itself instead of adding twice. Heads-up for the captains’ live run: on a Pub/Sub source the element timestamp is the publish time unless you tell Beam otherwise, and the generator replays 60 match-minutes per real minute — check the window value the guide uses for the live run before class. 7 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 3 · Real company',
      title: 'Twitter: one Beam model for batch and streaming',
      cards: [
        { emoji: '😩', color: 'yellow', title: 'The problem', text: 'Ad engagement counts ran on separate batch and real-time systems, so “much of the logic was duplicated between systems”, and the real-time layer was costly.' },
        { icon: 'dataflow', color: 'blue', title: 'What they did', text: 'Chose Apache Beam on Dataflow. Streams arrive through Pub/Sub, and four Dataflow jobs perform more than 3 million aggregations a second.' },
        { icon: 'beam', color: 'green', title: 'You just learned this', text: 'Same shape as orders_per_over.py: read, aggregate by key, write. One Beam model, whether the input is a file or a live topic.' },
      ],
      source: 'Google Cloud blog, Mar 2020 · cloud.google.com/blog/products/data-analytics/modernizing-twitters-ad-engagement-analytics-platform',
      notes: 'This story was co-written by a Twitter (now X) engineer and a Google Cloud architect on the Google Cloud blog, linked at the bottom. The detail that matters for today: they evaluated Apache Flink, Kafka Streams and Apache Beam, and chose Beam — and their batch layer became a Dataflow job too, so the same model covers both. Ask the room why duplicated logic is dangerous: the batch number and the live number disagree, and nobody knows which one is right. Do not add claims beyond the article. 3 minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 3 · How it breaks',
      title: 'Four ways a streaming job ruins your evening 💥',
      reveal: true,
      items: [
        { emoji: '🕳️', bold: 'Late data, silently dropped.', text: 'No allowed lateness, so the order placed at 19:59:40 that arrives at 20:02 never counts.' },
        { emoji: '🔥', bold: 'A hot key.', text: 'Rajpur Road has 13,235 orders in May, the most of any area. Key on area and one worker carries it.' },
        { emoji: '💸', bold: 'A job that never ends.', text: 'A streaming job keeps running, and billing, until you drain or cancel it. Captains only.' },
        { emoji: '🧟', bold: 'A stuck watermark.', text: 'One old unacked message holds the watermark back and every window stops emitting results.' },
      ],
      side: { dark: true, emoji: '🧰', title: 'Before you launch', text: 'One captain per team · at most 2 workers · a stop time on the whiteboard · cancel before chai' },
      notes: 'Item three is a shared-project rule, not advice: one captain per team launches a job, everyone else watches, and we all cancel together. Item four is the incident nobody diagnoses on their first try — the pipeline looks alive, the graph is flat, and the cause is one message sitting unacked in a subscription. Ask how they would spot it: watch the age of the oldest unacked message, which is a DE Day 5 monitoring metric. 4 minutes.',
    },
    {
      type: 'compare',
      kicker: 'Session 3 · Decide',
      title: 'Dataflow or Managed Spark? Same data, different history.',
      reveal: true,
      cols: [
        {
          emoji: '🌊', title: 'Dataflow', sub: 'runs Apache Beam', color: 'red', mark: '•',
          points: [
            'One Beam pipeline, batch or streaming',
            'No cluster to size: it autoscales itself',
            'Windows, watermarks and late data built in',
            'Templates let others run it from a form',
            'Pick it for new streaming work',
          ],
        },
        {
          emoji: '⚡', title: 'Managed Spark', sub: 'was Dataproc', color: 'blue', mark: '•',
          points: [
            'Runs Spark, PySpark, Hive and notebooks',
            'Serverless batches, or a managed cluster',
            'Best when the Spark code already exists',
            'Streaming means Structured Streaming',
            'Pick it to lift and shift, or for Spark ML',
          ],
        },
      ],
      verdict: '🏆 New streaming pipeline → Dataflow. Existing Spark code → Managed Service for Apache Spark (Dataproc).',
      notes: 'Say the full 2026 name out loud once: Managed Service for Apache Spark, which every tutorial before this year calls Dataproc — and the command is still gcloud dataproc, so nothing is broken when they see that. The honest answer to “which is better” is neither — it is about which code you already own and which team has to maintain it. Our cost rules keep Spark clusters demo-only, so tell them plainly there is no Spark lab this week. 3 minutes.',
    },
    {
      type: 'quiz',
      kicker: '⚡ Quick quiz · Session 3',
      question: 'Your per-over table shows fewer orders in one window than the war-room screen showed live. Why?',
      options: [
        'BigQuery lost some rows',
        'Late orders arrived after the window closed',
        'The watermark was set too high',
        'Fixed windows always undercount',
      ],
      answer: 1,
      explain: 'Once the watermark passes the end of a window, anything later is late data. Allowed lateness plus a late-firing trigger lets the window emit again; without them, those orders are dropped.',
      notes: 'Hands up before you click. Option C is the tempting wrong answer, because a watermark is not a setting you type — it is an estimate the runner maintains from the data. Follow up by asking who is responsible for the wrong number on Kabir’s screen: you are, which is why this slide exists. 2 minutes.',
    },
    {
      type: 'lab',
      id: 'DE 4.3',
      title: 'Orders per over with Beam',
      minutes: 50,
      team: true,
      level: 'Core',
      build: [
        { icon: 'beam', label: 'Beam' },
        { icon: 'shell', label: 'Local run' },
        { icon: 'pubsub', label: 'Live topic' },
        { icon: 'dataflow', label: 'Dataflow' },
        { icon: 'bigquery', label: 'Per-over' },
      ],
      steps: [
        'Run the pipeline on the 31 May CSV with DirectRunner',
        'Window into 6 minutes of match clock, count per area',
        'Add allowed lateness and a late-firing trigger',
        'Captain only: DataflowRunner, at most 2 workers',
        'Point it at orders-live-$ME and start the generator',
        'Cancel the job, then compare counts with your table',
      ],
      done: 'Your per-over counts rise after each six, and the captain’s Dataflow job is cancelled.',
      guide: 'labs/de/day4/lab-4.3-orders-per-over-with-beam',
      notes: 'Steps 1 to 3 are everybody, on a file, in Cloud Shell — that is where the learning happens and it costs nothing. Step 4 is one captain per team of four or five with --max_num_workers=2, as our cost rules require. Set an alarm for step 6: every Dataflow job must be cancelled before the chai break, and you check the jobs list yourself. Expect the DirectRunner to be slow on the whole file — tell them to try it on a slice of the file first. 50 minutes.',
    },

    // ---------------------------------------------------------- SESSION 4
    {
      type: 'section',
      num: '04',
      title: 'Event-driven loading',
      subtitle: 'Not everything is a stream. Some things are a file that lands at 11:58 PM and must be in a table by midnight.',
      time: '3:00 – 4:30',
      emoji: '📄',
      icons: ['eventarc', 'functions', 'bigquery'],
      notes: 'Session 4 opener, the last teaching hour of the day, so keep the energy up. One line: between “every second” and “every night” there is a third option — whenever it happens. 30 seconds.',
    },
    {
      type: 'meme',
      variant: 'nobody',
      kicker: '😂 Meme break · Session 4',
      title: 'At least once, they said',
      who: 'Pub/Sub at 9:52 PM',
      text: '“Here is that order again. And again. At least once, exactly as documented.”',
      emoji: '🔁',
      notes: 'Ten seconds of laughing, then the point that will matter in every job they ever have: duplicates are the documented behaviour, not a bug, so the fix belongs in your code and not in a support ticket. Ask what a duplicate order does to Kabir’s revenue number. Move on. 1 minute.',
    },
    {
      type: 'steps',
      kicker: 'Session 4 · Concepts',
      title: 'File lands → function wakes → table grows',
      reveal: true,
      steps: [
        { emoji: '📄', title: 'Upload', text: 'A partner drops menu_updates.csv into incoming/ in your bucket' },
        { emoji: '📣', title: 'Eventarc', text: 'Cloud Storage announces “object finalised” and Eventarc routes it' },
        { emoji: '⚡', title: 'Function', text: 'Your Cloud Run function wakes up and reads the object name' },
        { emoji: '📊', title: 'Load', text: 'It starts a BigQuery load job, merges, and logs the result' },
      ],
      caption: '🎯 No server, no schedule, no polling. Nothing runs until a file actually lands.',
      notes: 'Contrast it with the cron job they would have written: check every five minutes, do nothing almost every time, and still be up to five minutes late. Ask what happens if two partners upload at the same time — two events, two function instances, which is exactly why the loader must be idempotent. 3 minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 4 · Architecture',
      title: 'The auto-loader, including the bits that go wrong',
      groups: [{ x: 3.2, y: 2.05, w: 9.5, h: 4.0, label: 'Google Cloud · asia-south1', fill: 'FBFAF8' }],
      nodes: [
        { id: 'p', x: 1.5, y: 2.9, emoji: '🏪', label: 'Partner', sub: 'menu_updates.csv' },
        { id: 'gcs', x: 4.1, y: 2.9, w: 1.75, h: 1.5, icon: 'storage', label: 'incoming/', sub: 'your raw bucket' },
        { id: 'ea', x: 6.7, y: 2.9, w: 1.75, h: 1.5, icon: 'eventarc', label: 'Eventarc', sub: 'object finalised' },
        { id: 'fn', x: 9.3, y: 2.9, w: 1.75, h: 1.5, icon: 'functions', label: 'auto-loader', sub: 'Cloud Run fn', hot: true },
        { id: 'bq', x: 11.8, y: 2.9, w: 1.75, h: 1.5, icon: 'bigquery', label: 'BigQuery', sub: 'MERGE, not INSERT' },
        { id: 'log', x: 6.7, y: 5.3, w: 1.9, h: 1.3, icon: 'logging', label: 'Logging', sub: 'every attempt' },
        { id: 'dlq', x: 9.3, y: 5.3, w: 1.9, h: 1.3, icon: 'pubsub', label: 'dead-letter', sub: 'poison files' },
      ],
      edges: [
        { from: 'p', to: 'gcs', label: 'upload' },
        { from: 'gcs', to: 'ea', label: 'event' },
        { from: 'ea', to: 'fn', label: 'trigger', hot: true },
        { from: 'fn', to: 'bq', label: 'load job', hot: true },
        { from: 'fn', to: 'log', label: 'logs' },
        { from: 'fn', to: 'dlq', label: 'gives up', dash: true },
      ],
      stickers: [{ x: 0.75, y: 5.3, w: 2.2, text: 'One CSV. Zero servers. 🎉', fontSize: 12, rotate: -4 }],
      notes2: [
        { x: 3.2, y: 6.15, w: 9.5, h: 0.4, text: 'Eventarc “lets you build event-driven architectures without having to implement, customize, or maintain the underlying infrastructure” — cloud.google.com/eventarc/docs/overview', fontSize: 9.5, align: 'center', italic: true },
      ],
      notes: 'Build it left to right and then point at the two grey boxes at the bottom: those are the difference between a demo and a system. Ask what Eventarc can trigger apart from a function — Cloud Run services, Workflows, GKE endpoints — so this same picture becomes tomorrow’s orchestration lesson on DE Day 5. Say clearly that the function is one of the destinations Eventarc supports, not a special case. 4 minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 4 · Real company',
      title: 'Viant: 1.4 million files a day, loaded by events',
      cards: [
        { emoji: '😩', color: 'yellow', title: 'The problem', text: 'Files pour into Cloud Storage all day and all of them must reach BigQuery — within BigQuery’s load-job quotas, and despite the odd corrupted file.' },
        { icon: 'functions', color: 'blue', title: 'What they did', text: 'Built and open-sourced bqtail: a Cloud Storage-triggered function batches files into load jobs. Viant says it ingests 1.4 million files a day.' },
        { emoji: '🧠', color: 'green', title: 'You just learned this', text: 'The same bones as auto-loader-$ME: load into a temp table first, deduplicate, retry failures, and move corrupted files aside.' },
      ],
      source: 'Viant, bqtail README (open source, Apache 2.0) · github.com/viant/bqtail',
      notes: 'Viant is an advertising-technology company, and bqtail is their own open-source project; every claim here is from its README, linked at the bottom. Their README calls the loader a “google storage triggered cloud function”, and says it is used to ingest 70+ billion transactions and 1.4 million files a day into 100+ tables. Point at the third card: temp table, dedupe, retries, corrupted-file quarantine — that is the next three slides. Ask: why batch many files into one load job instead of one job per file? Because load jobs have quotas. 3 minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 4 · Hands on',
      title: 'The whole loader, in nineteen lines',
      lang: 'python',
      file: 'main.py · auto-loader-$ME',
      code: `# deployed as auto-loader-$ME, triggered by Eventarc
import functions_framework
from google.cloud import bigquery

@functions_framework.cloud_event
def load_csv(event):
    data = event.data
    name = data["name"]                  # incoming/menu_updates.csv
    if not name.startswith("incoming/"):
        return                           # not ours: ack, move on
    uri = f"gs://{data['bucket']}/{name}"
    job = bigquery.Client().load_table_from_uri(
        uri, f"{DATASET}.menu_staging",
        job_config=bigquery.LoadJobConfig(
            source_format="CSV", skip_leading_rows=1,
            write_disposition="WRITE_TRUNCATE",
            schema=MENU_SCHEMA))
    job.result()        # raises -> the event is marked failed
    merge_into_menu()   # idempotent: see the MERGE slide`,
      callouts: [
        'The event hands you the bucket and the object name, not the file. You load it yourself.',
        'Filter first. Eventarc calls you for every object in the bucket, including files you wrote.',
        'WRITE_TRUNCATE into a staging table, so a retry can never double-load the same rows.',
        'Raising marks the event failed. It is only retried if you deployed with retries switched on.',
        'Cloud Run functions was called Cloud Functions, and you still deploy with gcloud functions.',
      ],
      notes: 'Read the last two lines twice: return means “done, never again”, raise means “this failed” — and it is only tried again if retries are switched on for the trigger, which Google’s docs say is not the default. Getting that backwards is how data disappears. Ask why we load into a staging table instead of straight into the real one — because the MERGE coming up is what makes the whole thing safe to repeat. The deploy command is in the lab guide; do not type it here. 6 minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 4 · How it breaks',
      title: 'The three classic failures, and their fixes 💥',
      reveal: true,
      items: [
        { emoji: '🔁', bold: 'Duplicates.', text: 'Delivery is at least once, and even exactly-once cannot stop publish-side copies. MERGE, never INSERT.' },
        { emoji: '🐌', bold: 'Late data.', text: 'A phone in a Mussoorie tunnel sends its order four minutes late. Drop it, or re-open the window?' },
        { emoji: '☠️', bold: 'Poison messages.', text: 'One malformed row, retried forever, blocks everything behind it. That is what dead-letter is for.' },
      ],
      side: { dark: true, emoji: '🧰', title: 'Three fixes', text: 'MERGE on a natural key · allowed lateness with a late trigger · a dead-letter topic with an alert on it' },
      notes: 'These three show up in every real incident and in the exam, so make them write the fixes down. The exactly-once subtlety is worth one sentence: the docs say a subscription can still receive copies because of publish-side duplicates, so idempotency is never optional. Ask which of the three they have already met today — late data, in Lab DE 4.3. 4 minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 4 · Hands on',
      title: 'MERGE: run it twice, change nothing',
      lang: 'sql',
      file: 'BigQuery · merge_into_menu()',
      code: `-- the loader may see the same file twice. Run this as often
-- as you like: the table looks identical every time.
MERGE \`bhooklagi_r0000001.menu_items\` AS t
USING (
  SELECT * FROM \`bhooklagi_r0000001.menu_staging\`
  QUALIFY ROW_NUMBER() OVER (
    PARTITION BY item_id ORDER BY effective_from DESC) = 1
) AS s
ON t.item_id = s.item_id
WHEN MATCHED AND t.price != s.new_price THEN
  UPDATE SET price = s.new_price
WHEN NOT MATCHED THEN
  INSERT (item_id, restaurant_id, item_name, price)
  VALUES (s.item_id, s.restaurant_id, s.item_name, s.new_price);

-- the same idea on the live table: count the copies
SELECT COUNT(*) - COUNT(DISTINCT order_id) AS duplicate_rows
FROM \`bhooklagi_r0000001.orders_live\`;`,
      callouts: [
        'Idempotent means: run it twice, nothing changes. That is the entire defence against duplicates.',
        'Dedupe the source first: MERGE fails if two source rows match the same target row.',
        'Update only when the price really changed, so a repeat upload touches nothing at all.',
        'Streamed duplicates are the same problem. Measure them on orders_live, never assume them.',
      ],
      notes: 'This is DE Day 3’s MERGE from Lab DE 3.3 coming back to save them, so say so out loud — the tool they learned for cleaning dirty batch data is the same tool that makes an event-driven loader safe. Ask what happens if you run the MERGE three times: nothing, and the word for that is idempotency. The last query is the streaming version of the same worry: the BigQuery subscription from Lab DE 4.2 is at-least-once, so count duplicates on your dashboard and dedupe with QUALIFY in a view. 6 minutes.',
    },
    {
      type: 'quiz',
      kicker: '⚡ Quick quiz · Session 4',
      question: 'One message has amount = "four hundred". Your subscriber raises an error every time it sees it. What happens next?',
      options: [
        'Pub/Sub throws that message away',
        'It is redelivered and the backlog grows behind it',
        'BigQuery inserts the row with a NULL amount',
        'Eventarc sends you an email about it',
      ],
      answer: 1,
      explain: 'Without a dead-letter topic, an unacked message is redelivered until it expires, and everything behind it waits. Set max delivery attempts — anywhere from 5 to 100 — and a dead-letter topic.',
      notes: 'Hands up before the reveal; option A is the popular wrong answer because people assume something sensible happens by default. Nothing sensible happens by default. Then ask who has to read the dead-letter topic afterwards — you do, on Monday morning, which is why it needs an alert. 2 minutes.',
    },
    {
      type: 'lab',
      id: 'DE 4.4',
      title: 'The auto-loader',
      minutes: 40,
      level: 'Core',
      build: [
        { icon: 'storage', label: 'incoming/' },
        { icon: 'eventarc', label: 'Eventarc' },
        { icon: 'functions', label: 'Function' },
        { icon: 'bigquery', label: 'MERGE' },
        { icon: 'logging', label: 'Logs' },
      ],
      steps: [
        'Deploy auto-loader-$ME with a Cloud Storage trigger',
        'Drop menu_updates.csv into incoming/ and watch it load',
        'Read the logs: which event, how many rows, how long',
        'Upload the same file again and prove MERGE is safe',
        'Upload a broken file and find out what happened to it',
        'Delete the trigger and the function before you leave',
      ],
      done: 'The file loads itself, a second upload changes nothing, and the broken file is caught.',
      guide: 'labs/de/day4/lab-4.4-the-auto-loader',
      notes: 'Deployment takes a few minutes, so start it early and teach the logs while it builds. The two errors you will see all afternoon are a missing Eventarc service-account role and a trigger on the wrong bucket; both are in the guide with the exact commands. Step 6 is not optional — a live trigger left behind fires all week on somebody else’s uploads. 40 minutes.',
    },

    // ---------------------------------------------------------------- wrap
    {
      type: 'chart',
      kicker: 'Wrap · The reveal',
      title: 'Every six, then a spike. You just watched it happen. 🏏',
      chartType: 'bar',
      labels: ['Normal evening peak', 'DPL final night peak'],
      series: [{ name: 'Orders in the peak hour', values: [254, 1212] }],
      showValue: true,
      insight: { emoji: '🔥', title: '27 sixes, and your pipeline saw them', text: 'Put your per-over counts next to the sixes in ball_events: orders jump within about 90 seconds of each one. That is why final night peaks so high.' },
      source: 'Generated BhookLagi data · labs/data/DATA-FACTS.json. No real match or company data is used.',
      notes: 'This is the emotional centre of the day, so slow down. Before this slide, put one captain’s per-over table on the projector next to the list of sixes and let the room spot the pattern themselves. Then ask what a nightly batch job would have told Tanya about this — tomorrow morning, which is worthless to a rider standing in Bidholi right now. Remind them the pattern is designed into our generator, so they verified a known answer — which is the only honest way to learn a new tool. 4 minutes.',
    },
    {
      type: 'quiz',
      kicker: '⚡ Exam corner · Wrap',
      question: 'Tanya needs orders per area within seconds of the order, and no pipeline to babysit. What do you build?',
      options: [
        'A Dataflow job with 1-second windows',
        'A BigQuery subscription on the topic',
        'A Cloud Run function per message',
        'A scheduled query every minute',
      ],
      answer: 1,
      explain: 'Least machinery wins. A BigQuery subscription needs no code and no job to monitor; Dataflow earns its cost only when you need windows, joins or real transformation.',
      notes: 'This is the shape of a real exam question: every option works, only one is proportionate. Make them say why the others are wrong — a job to monitor, a function invocation per row, and a one-minute lag you did not need. Then go straight into the bonus lab and the recap. 2 minutes.',
    },
    {
      type: 'lab',
      id: 'DE 4.5',
      title: 'Live Wikipedia edits',
      minutes: 30,
      level: 'Stretch',
      optional: true,
      build: [
        { emoji: '🌐', label: 'EventStreams' },
        { icon: 'pubsub', label: 'Topic' },
        { icon: 'bigquery', label: 'Table' },
        { emoji: '🤖', label: 'Bots vs us' },
      ],
      steps: [
        'Run stream_wiki_edits.py with your own --contact string',
        'Publish real live edits into wiki-edits-$ME',
        'Land them with a BigQuery subscription',
        'Count edits per minute, per wiki',
        'Split bots from humans and chart both lines',
        'Credit it: Source — Wikimedia Foundation EventStreams',
      ],
      done: 'Real edits from around the world land in your table, credited on your chart.',
      guide: 'labs/de/day4/lab-4.5-live-wikipedia-edits',
      notes: 'For whoever finished early; everybody else can take it home, because it needs nothing but Cloud Shell. Two rules: Wikimedia asks every client to send a descriptive User-Agent, so --contact is required, and the credit line goes on the chart — real public data is always credited. The best moment is when they see how much of Wikipedia is edited by bots. 30 minutes.',
    },
    {
      type: 'recap',
      title: 'DE Day 4 done. You are streaming. 🎉',
      reveal: true,
      points: [
        'Explain events, topics, subscriptions, and why a buffer saves your night',
        'Get live data into BigQuery with no pipeline code at all',
        'Window a stream, and say out loud what a watermark is',
        'Load a file the moment it lands, with Eventarc and a function',
        'Name the three classic failures and the fix for each one',
      ],
      exam: [
        '§2 Ingesting and processing the data (~25%)',
        '§2.1 Planning pipelines: sources and sinks',
        '§2.2 Building pipelines: streaming, windowing, late data',
        '§1.2 Reliability: fault tolerance, data validation',
      ],
      examName: 'Google Cloud Professional Data Engineer',
      next: 'DE Day 5 — make it run by itself with Airflow, hide the customer phone numbers, then the DPL War Room capstone.',
      notes: 'Reveal the five points and take a thumbs up or down on each; anything with thumbs down gets two minutes now, not tomorrow. The exam lines are section titles from the official Professional Data Engineer guide (cloud.google.com/certification/guides/data-engineer, checked 18 Sep 2026) — §2.2 literally says “Streaming (e.g., windowing, late arriving data)”. Present them as a map for self-study, never as a promise of a result. Finish on the capstone teaser so they come back on time. 5 minutes.',
    },
  ],
};
