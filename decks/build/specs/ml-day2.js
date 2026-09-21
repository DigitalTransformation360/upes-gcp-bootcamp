// ML DAY 2 — "Machine learning with just SQL"   (Machine Learning track, trainer: Bipeen)
// PMLE guide (1 Jun 2026) sections covered: 1.1 (BigQuery ML models, feature engineering, predictions),
// 2.1 (exploring and preprocessing data, choosing BigQuery SQL for scale, handling PII).
// Numbers: labs/data/DATA-FACTS.json only. No model metric values, prices, quotas or limits are quoted.
// The MAE/RMSE arithmetic on the metrics slide uses four made-up misses and says so on the slide.
// Real companies (every source opened and read on 18 Sep 2026):
//   S1 Uber (DeepETA)   — uber.com/blog/deepeta-how-uber-predicts-arrival-times/
//   S2 Stripe (Radar)   — stripe.com/guides/primer-on-machine-learning-for-fraud-protection
//   S3 none: no public source could be opened within the fetch budget, so the slide is left out
//   S4 Uber (forecasting) — uber.com/blog/forecasting-introduction/
module.exports = {
  meta: {
    day: 2,
    file: 'ML-Day2-ML-With-Just-SQL',
    title: 'Machine learning with just SQL',
    subject: 'Google Cloud Machine Learning Engineering',
    footer: 'Google Cloud ML Engineering Track · UPES Dehradun × 360 Digital Transformation',
    brandLine: 'UPES Dehradun × 360 Digital Transformation · October 2026',
  },
  slides: [
    // ---------------------------------------------------------------- opening
    {
      type: 'cover',
      pill: 'DAY 2',
      pill2: 'ML ENGINEERING',
      title: 'Four models.\nZero Python.\nJust SQL.',
      subtitle: 'Predict delivery times, pick a threshold, find customer tribes and forecast match night, all in BigQuery',
      icons: ['bigquery', 'agentplatform', 'automl', 'datastudio', 'sklearn', 'pandas'],
      stickers: ['🧠 SQL is enough today', '🧪 5 labs'],
      notes: 'Welcome the ML half of the room — yesterday everyone was together, today it is just us. The promise: by 5 PM each of them has four working models in BigQuery and did not write a single line of Python. Tell them honestly that SQL-only ML is not a toy; it is exam section 1.1 and real teams ship it. Ninety seconds, then the chat.',
    },
    {
      type: 'chat',
      kicker: 'Day 2 · The problem',
      title: '9:05 AM — “can we predict delivery times?” ⏱️',
      group: 'BhookLagi · ML squad',
      members: 'Kabir (CEO), Riya (CTO), Tanya (city ops), Sameer (analyst), you',
      messages: [
        { from: 'Kabir', text: 'Customers keep asking “kitna time lagega?” and our app just says 30 minutes. For everything. 😬', time: '9:05 AM' },
        { from: 'Tanya', text: 'I don’t need exact minutes. I need to know which orders will be late, before they are late.', time: '9:07 AM' },
        { from: 'Sameer', text: 'Marketing wants to know who our customers actually are. “Students” is not a segment.', time: '9:08 AM' },
        { from: 'Riya', text: 'And the DPL final is coming. How many orders per hour? No Python servers yet, please. Use BigQuery.', time: '9:10 AM' },
        { from: 'you', side: 'right', text: 'Four questions, four models, one warehouse. Give me till 5 PM.', time: '9:12 AM' },
      ],
      side: { emoji: '🎯', title: 'By 5 PM today', text: 'A delivery-time model, a late-order alarm, customer tribes and a match-night forecast.' },
      notes: 'Read it in character. Then ask the room to classify each message: is Kabir’s a number question or a yes/no question? What about Tanya’s? Sameer’s has no answer column at all — plant that, it becomes unsupervised learning. Riya’s “use BigQuery” is the constraint for the whole day. Three minutes.',
    },
    {
      type: 'stats',
      kicker: 'Day 2 · What you have',
      title: 'The same tables as Day 1. Today they become models.',
      stats: [
        { emoji: '📦', value: '78,764', label: 'Orders in May 2026', sub: 'Every one has delivered_min and is_late. Those are the answers our models learn from.', color: 'red' },
        { emoji: '⏰', value: '19.2%', label: 'Delivered late', sub: 'And 29.2% on DPL final night. “Late” is the rare class — hold that thought for Session 2.' },
        { emoji: '🧑‍🤝‍🧑', value: '6,000', label: 'Customers', sub: 'No labels, no tribes, nothing. Just what they order and when. Session 3 finds the groups.', color: 'green' },
        { emoji: '🏏', value: '5,200', label: 'Orders on final night', sub: 'The biggest day of the month by far. Session 4 asks: could we have seen it coming?', color: 'blue' },
      ],
      source: 'BhookLagi is fictional; all of this data is generated, not real. Facts: labs/data/DATA-FACTS.json',
      notes: 'Each stat is a session today, left to right. Ask: which of these four numbers would you most want to predict if you were Kabir? Usually the fourth, and that is the right instinct — it is the one that costs money when you get it wrong. Remind them the data is generated and the company is made up. Two minutes.',
    },
    {
      type: 'agenda',
      kicker: 'Day 2 · Plan',
      title: 'Four sessions, four models, one bonus if you are fast',
      items: [
        { time: '9:00', title: 'ML, explained with food', sub: 'Supervised vs unsupervised · the model menu · features', lab: 'ML 2.1 · 40 min' },
        { time: '10:30', kind: 'break', title: 'Chai break' },
        { time: '10:45', title: 'Is it any good?', sub: 'MAE, RMSE · precision, recall · thresholds', lab: 'ML 2.2 · 45 min' },
        { time: '12:15', kind: 'lunch', title: 'Lunch' },
        { time: '1:15', title: 'The customer tribes of Doon', sub: 'k-means · naming clusters · segments for promos', lab: 'ML 2.3 · 40 min' },
        { time: '2:45', kind: 'break', title: 'Chai break' },
        { time: '3:00', title: 'Forecast match night', sub: 'ARIMA_PLUS · seasonality · events · intervals', lab: 'ML 2.4 · 40 min' },
        { time: '4:30', title: 'Quiz, recap and bonus lab', sub: 'Why did the model say that? EXPLAIN_PREDICT', lab: 'ML 2.5 · bonus', kind: 'optional' },
      ],
      notes: 'Point out the pattern: every session is one new kind of model, and every lab adds one model to their dataset. Tomorrow they open a notebook and try to beat today’s SQL models, so today’s numbers matter — tell them to write their MAE down. One minute.',
    },

    // ---------------------------------------------------------------- SESSION 1
    {
      type: 'section',
      num: '01',
      title: 'ML, explained with food',
      subtitle: 'What a model really is, the two big families, the BigQuery ML menu, and features you can write in SQL.',
      time: '9:00 – 10:30',
      emoji: '🍛',
      icons: ['bigquery', 'agentplatform', 'automl'],
      notes: 'Session 1 opener. Most of the room has done an ML course and knows the words; the goal is to make the ideas feel obvious, not to re-teach the syllabus. Thirty seconds.',
    },
    {
      type: 'meme',
      variant: 'pov',
      text: 'You have ordered from the same dhaba 40 times. You just know: Friday, 9 PM, butter chicken = 45 minutes.',
      emoji: '🧠',
      punchline: 'Congrats, your brain trained a regression model. ML is that, written down and checked.',
      notes: 'Hook. Ask: how did you learn that number? Nobody told you a rule — you saw many past orders with their answers and your brain found the pattern. That is supervised learning in one sentence. Then ask what your brain gets wrong: the one night it rained, or the match night. Models have exactly the same problem. One minute.',
    },
    {
      type: 'compare',
      kicker: 'Session 1 · What ML really is',
      title: 'Rules you write vs rules the data writes',
      reveal: true,
      cols: [
        {
          emoji: '📝', title: 'Normal code', sub: 'you write the rule', color: 'blue', mark: '•',
          points: [
            'IF area = Rajpur Road AND hour = 20 THEN 40 min',
            'Works until the city changes',
            'One new area means twenty new IF lines',
            'Nobody can write rules for 78,764 orders',
          ],
        },
        {
          emoji: '🧠', title: 'Machine learning', sub: 'examples in, rule out', color: 'red', mark: '•',
          points: [
            'Show it past orders with their real minutes',
            'It finds the pattern that fits them best',
            'New month, new data: just train it again',
            'You judge it by how wrong it is on new days',
          ],
        },
      ],
      verdict: '🏆 A model is a rule learned from examples. The examples need the answer, and the test needs days it never saw.',
      notes: 'Reveal left then right. The left column is how most of them would build this in a hackathon, and it is not stupid — for three areas it works. The point is scale and change. The last bullet on the right is the most important sentence of the day: a model is only as good as its error on days it did not train on. Three minutes.',
    },
    {
      type: 'compare',
      kicker: 'Session 1 · Two big families',
      title: 'Supervised or unsupervised? Is there an answer column?',
      reveal: true,
      cols: [
        {
          emoji: '🏷️', title: 'Supervised', sub: 'the answer is in the data', color: 'red', mark: '•',
          points: [
            'Regression: how many minutes? → delivered_min',
            'Classification: late or not? → is_late',
            'Forecasting: orders next hour? → past counts',
            'Learns from examples that have the answer',
          ],
        },
        {
          emoji: '🔍', title: 'Unsupervised', sub: 'no answer column at all', color: 'green', mark: '•',
          points: [
            'Clustering: which customers behave alike?',
            'Nobody labelled 6,000 customers “student”',
            'The model finds groups; you name them',
            'Judged by whether the groups are useful',
          ],
        },
      ],
      verdict: '🏆 Kabir, Tanya and Riya asked supervised questions. Sameer asked the unsupervised one.',
      notes: 'Go back to the 9:05 chat: Kabir wants minutes (regression), Tanya wants yes/no (classification), Riya wants orders per hour (forecasting), Sameer wants groups with no answer (clustering). Food version for the room: supervised is a cooking class where the teacher shows the finished dish; unsupervised is sorting a messy fridge into shelves nobody named. Forecasting is supervised learning where the answer is simply the future value of the series. Three minutes.',
    },
    {
      type: 'table',
      kicker: 'Session 1 · The menu 📸',
      title: 'The BigQuery ML menu: one model_type per question',
      columns: ['The question', 'model_type', 'Today'],
      rows: [
        ['How many minutes will it take?', 'LINEAR_REG', 'ML 2.1 · eta_model_linear'],
        ['Same, but catch the tricky patterns', 'BOOSTED_TREE_REGRESSOR', 'ML 2.1 · the rematch'],
        ['Will this order be late?', 'LOGISTIC_REG', 'ML 2.2 · late_model'],
        ['Which customers are alike?', 'KMEANS', 'ML 2.3 · customer_tribes'],
        ['How many orders next hour?', 'ARIMA_PLUS', 'ML 2.4 · match_forecast'],
        ['Deep nets, AutoML, Gemini, imports', 'DNN_… · AUTOML_… · remote', 'Day 3 and later'],
      ],
      highlight: [0],
      note: '📸 Same CREATE MODEL statement every time. Change model_type and the label, and you have a different kind of ML.',
      notes: 'Photograph slide. This is literally PMLE section 1.1: “building models in BigQuery ML based on the business problem — classification, regression, forecasting and clustering”. Read the first column aloud and ask the room to shout the model type before you point at it. The last row is a teaser: BigQuery ML can also train DNNs, call AutoML, import TensorFlow or ONNX models and reach Gemini as a remote model — not today. Three minutes.',
    },
    {
      type: 'picker',
      kicker: 'Session 1 · Your turn',
      title: 'Which model_type? Shout it before the reveal 🙋',
      rows: [
        { emoji: '🧾', scenario: 'How much will this customer spend on their next order, in rupees?', answer: 'Regression', icon: 'bigquery', why: 'The answer is a number' },
        { emoji: '🚩', scenario: 'Will this customer cancel within 60 seconds of ordering?', answer: 'Classification', icon: 'bigquery', why: 'Yes or no' },
        { emoji: '🏪', scenario: 'Group the 120 restaurants by how they behave, with no labels', answer: 'Clustering (KMEANS)', icon: 'bigquery', why: 'No answer column' },
        { emoji: '📈', scenario: 'How many orders will Bidholi get each hour next Saturday?', answer: 'Forecasting (ARIMA_PLUS)', icon: 'bigquery', why: 'A series over time' },
        { emoji: '🥘', scenario: 'Is this photo of a dish veg or non-veg?', answer: 'Not SQL: images', icon: 'automl', why: 'Day 3 territory' },
      ],
      notes: 'Let them shout. Row two trips people: “cancel within 60 seconds” sounds like a time, but the question is yes or no, so it is classification. Row five is the honest limit of today — images need a deep network or AutoML, which is tomorrow. Three minutes.',
    },
    {
      type: 'flow',
      kicker: 'Session 1 · Features from SQL',
      title: 'Features: the clues the model gets, all written in SQL',
      reveal: true,
      nodes: [
        { icon: 'bigquery', label: 'orders', sub: 'one row per order', note: 'area, item_count, order_ts' },
        { emoji: '⏰', label: 'Time clues', sub: 'EXTRACT the hour', note: 'Hour and weekday, in Asia/Kolkata time' },
        { emoji: '🍳', label: 'Kitchen clue', sub: 'JOIN restaurants', note: 'avg_prep_min: slow kitchens are slow' },
        { emoji: '🏏', label: 'Match clue', sub: 'JOIN matches', note: 'is_match_day: TRUE on 8 DPL days', hot: true },
        { emoji: '🏷️', label: 'The label', sub: 'delivered_min', note: 'The answer. Never a clue.' },
      ],
      edges: [{ label: 'EXTRACT' }, { label: 'JOIN' }, { label: 'JOIN', hot: true }, { label: 'label' }],
      caption: '🎯 Better clues beat a fancier model. Every clue must be known at the moment the order is placed.',
      notes: 'Reveal left to right, and for each clue ask why it might matter. Match day is the one they suggest themselves once they remember Day 1’s final-night chart — make a fuss when someone does. The rule in the caption is the leakage rule from Day 1, stated positively. This slide is PMLE section 1.1 “feature engineering using BigQuery ML” and 2.1 “choosing BigQuery SQL for preprocessing at scale”. Four minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 1 · Hands on',
      title: 'One view holds every feature, for every model today',
      lang: 'sql',
      file: 'BigQuery · bhooklagi_$ME',
      code: `CREATE OR REPLACE VIEW \`bhooklagi_$ME.order_features\` AS
SELECT
  o.order_id,
  DATE(o.order_ts, 'Asia/Kolkata') AS order_date,
  o.area,
  o.item_count,
  r.avg_prep_min,
  CAST(EXTRACT(HOUR FROM o.order_ts AT TIME ZONE 'Asia/Kolkata')
       AS STRING) AS order_hour,
  FORMAT_DATE('%a', DATE(o.order_ts, 'Asia/Kolkata')) AS weekday,
  m.match_id IS NOT NULL AS is_match_day,
  o.delivered_min
FROM \`bhooklagi_$ME.orders\` AS o
JOIN \`shared.restaurants\` AS r USING (restaurant_id)
LEFT JOIN \`shared.matches\` AS m
  ON m.match_date = DATE(o.order_ts, 'Asia/Kolkata');`,
      callouts: [
        'order_id and order_date are for splitting and joining, not clues. We drop them when we train.',
        'Text columns like area are one-hot encoded by BigQuery ML automatically. Nothing to do.',
        'The hour as a STRING: 11 PM and midnight are neighbours, not 23 units apart.',
        'LEFT JOIN keeps every order. No match that day means match_id is NULL, so the flag is FALSE.',
      ],
      notes: 'Type it live. The hour-as-string trick is the one that makes students go “ohh”: as a number, a linear model thinks hour 23 and hour 0 are as far apart as possible. The time-zone part matters because order_ts is stored in UTC — without AT TIME ZONE the 8 PM rush shows up as 2 PM. A view costs nothing to create and keeps every model today using identical features. If the lab guide names tables differently, the guide wins. Five minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 1 · Hands on',
      title: 'Two models, one word apart, one honest test',
      lang: 'sql',
      file: 'BigQuery · bhooklagi_$ME',
      code: `CREATE OR REPLACE MODEL \`bhooklagi_$ME.eta_model_linear\`
OPTIONS (model_type = 'LINEAR_REG',
         input_label_cols = ['delivered_min']) AS
SELECT * EXCEPT (order_id, order_date)
FROM \`bhooklagi_$ME.order_features\`
WHERE order_date <= '2026-05-24';

-- the rematch: same rows, one word changes
CREATE OR REPLACE MODEL \`bhooklagi_$ME.eta_model\`
OPTIONS (model_type = 'BOOSTED_TREE_REGRESSOR',
         input_label_cols = ['delivered_min']) AS
SELECT * EXCEPT (order_id, order_date)
FROM \`bhooklagi_$ME.order_features\`
WHERE order_date <= '2026-05-24';

-- score each one on the week it never saw
SELECT mean_absolute_error, SQRT(mean_squared_error) AS rmse
FROM ML.EVALUATE(MODEL \`bhooklagi_$ME.eta_model_linear\`,
  (SELECT * FROM \`bhooklagi_$ME.order_features\`
   WHERE order_date > '2026-05-24'));`,
      callouts: [
        'input_label_cols names the answer. Every other column left in the SELECT is a feature.',
        'Train on 1–24 May only. 25–31 May, final night included, is the exam.',
        'ML.EVALUATE gives mean_squared_error. RMSE is its square root: one SQRT and you have it.',
        'Run the last query again with eta_model. Same rows, same metric, so the comparison is fair.',
      ],
      notes: 'The gasp moment: changing one word swaps a straight-line model for a few hundred small trees. Warn them that the boosted tree takes a few minutes to train — do not re-run it in a panic. Do not predict which one wins; collect three or four MAEs on the whiteboard after the lab, write them down for tomorrow, and let the data speak. Five minutes.',
    },
    {
      type: 'compare',
      kicker: 'Session 1 · How they think',
      title: 'Straight-line thinker vs a team of tiny trees',
      reveal: true,
      cols: [
        {
          emoji: '📏', title: 'LINEAR_REG', sub: 'one weight per clue', color: 'blue', mark: '•',
          points: [
            '+ some minutes per extra item, + some for Rajpur Road',
            'Adds the effects up, one clue at a time',
            'Fast, simple, easy to explain to Tanya',
            'Misses combos: match night AND 8 PM AND Bidholi',
          ],
        },
        {
          emoji: '🌳', title: 'BOOSTED_TREE', sub: 'many small if-then trees', color: 'green', mark: '•',
          points: [
            'Tree 1 guesses; tree 2 fixes tree 1’s mistakes…',
            'Learns combinations of clues on its own',
            'Usually stronger on tables like ours',
            'Slower to train and harder to explain',
          ],
        },
      ],
      verdict: '🏆 Start with the simple model as a baseline. The fancy one has to beat it on the test week to earn its place.',
      notes: 'Food analogy: linear regression is a recipe where each ingredient adds a fixed amount of spice. Boosted trees are a line of cooks, each one tasting the dish and fixing what the last one got wrong. Ask: which would you rather explain to a restaurant partner who is angry about a long ETA? The bonus lab comes back to explaining models. Three minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 1 · A real company',
      title: 'Uber: arrival times as a regression problem',
      cols: 3,
      cards: [
        { emoji: '🚗', color: 'red', title: 'The problem', text: 'Every ride and every food delivery needs an arrival time. Uber uses it for fares, for matching pickups and for planning deliveries.' },
        { emoji: '🧠', color: 'blue', title: 'What they did', text: 'A routing engine makes the first guess. An ML model then predicts what that guess gets wrong, from origin, destination, request time and live traffic.' },
        { icon: 'bigquery', color: 'green', title: 'The idea you just met', text: 'Features from time and place, a number as the label, judged on mean absolute error. The same shape as your eta_model_linear.' },
      ],
      bottomNote: '🧠 Their loss lets them choose whether predicting too early or too late costs more. Session 2 is all about that choice.',
      source: 'Uber Engineering blog, 10 Feb 2022 · uber.com/blog/deepeta-how-uber-predicts-arrival-times',
      notes: 'The post is “DeepETA: How Uber Predicts Arrival Times Using Deep Learning”, written by Uber’s own engineers. Their model is a deep network, not SQL — the point is the shape of the problem, not the tool. Two phrases worth reading aloud: they call their approach “ETA post-processing”, predicting the residual on top of the routing engine, and they say MAE is a primary metric. Ask: what is BhookLagi’s version of the routing engine? The promised_min the app shows today. Three minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 1 · How it breaks',
      title: 'Four ways a delivery-time model fools you 🤡',
      reveal: true,
      items: [
        { emoji: '🕳️', bold: 'Clues from the future.', text: 'rating and is_late are only known after delivery. Leave them in and the model looks brilliant, then fails live.' },
        { emoji: '🔢', bold: 'Numbers that are really labels.', text: 'Hour 23 is not “bigger” than hour 2. Cast codes and hours to STRING so they become categories.' },
        { emoji: '🔀', bold: 'Random splits on time data.', text: 'Shuffle May and the model trains on 31 May to predict 30 May. Split by date, always.' },
        { emoji: '🔁', bold: 'Different features in the app.', text: 'Compute the hour in UTC in the app and in IST in training and the model is quietly wrong all day.' },
      ],
      side: { dark: true, emoji: '🧪', title: 'The rule', text: 'Only clues known when the order is placed, computed the same way in training and in the app.' },
      notes: 'The fourth bullet has an exam name: training-serving skew. It is why we put features in one view, and why the bonus lab shows TRANSFORM, which stores the feature logic inside the model itself. Ask the room for one more leaky column in the orders table — rider_id is a good debate, since the rider may be assigned after the order. Three minutes.',
    },
    {
      type: 'quiz',
      kicker: '⚡ Quick quiz · Session 1',
      question: 'You are predicting delivered_min when the order is placed. Which column must NOT be a feature?',
      options: [
        'area',
        'item_count',
        'rating',
        'order_hour',
      ],
      answer: 2,
      explain: 'Customers rate after the food arrives, so rating secretly carries the answer. Great test score, useless in the app, where the rating does not exist yet.',
      notes: 'Hands up for each option before revealing. If anyone picks order_hour, ask them when the hour is known — at the moment of ordering, so it is fine. Rating is the sneaky leak because it feels like a restaurant property, but it is a property of this delivery. Two minutes, then the lab.',
    },
    {
      type: 'lab',
      id: 'ML 2.1',
      title: 'Predict delivery time',
      minutes: 40,
      level: 'Core',
      build: [
        { icon: 'bigquery', label: 'Features' },
        { emoji: '📏', label: 'LINEAR_REG' },
        { emoji: '🌳', label: 'Trees' },
        { emoji: '📊', label: 'MAE' },
        { emoji: '🔮', label: 'Predict' },
      ],
      steps: [
        'Create the order_features view: joins, hour, match day',
        'Train eta_model_linear (LINEAR_REG) on 1–24 May',
        'Train eta_model (BOOSTED_TREE_REGRESSOR)',
        'ML.EVALUATE both on 25–31 May: MAE and RMSE',
        'Pick a winner and write both MAEs down',
        'ML.PREDICT five orders; drop any spare models',
      ],
      done: 'you can say both models’ test MAE out loud, and which one you would ship to Kabir.',
      guide: 'labs/ml/day2/lab-2.1-predict-delivery-time',
      notes: 'The boosted tree takes the longest; tell them to start it and then read the linear model’s evaluation while it trains. The most common error is a typo in the dataset name — bhooklagi_ plus their lowercase roll number. Fast finishers: add promised_min as a feature and discuss whether that is fair. Keep the two MAEs: Day 3 tries to beat them in a notebook. Cleanup: keep eta_model_linear and eta_model, drop any extra experiments. 40 minutes.',
    },

    // ---------------------------------------------------------------- SESSION 2
    {
      type: 'section',
      num: '02',
      title: 'Is it any good?',
      subtitle: 'How wrong in minutes, how often it cries wolf, how many late orders it misses — and who picks the threshold.',
      time: '10:45 – 12:15',
      emoji: '🎯',
      icons: ['bigquery', 'datastudio', 'agentplatform'],
      notes: 'Session 2 opener, straight after chai. Promise: by lunch they will turn Day 1’s late-delivery model into something Tanya would actually trust, and they will be the one who picks its threshold. Thirty seconds.',
    },
    {
      type: 'meme',
      variant: 'pov',
      text: 'The weather app said 10% chance of rain. You are standing in a Dehradun downpour, no umbrella.',
      emoji: '🌧️',
      punchline: 'Every model is wrong sometimes. Evaluation says how often, how badly, and in which direction.',
      notes: 'Hook. Ask: is the weather app a bad model? Not necessarily — 10% means it rains on one day in ten like this one. The real question is whether it is wrong in the direction that hurts you. That is this whole session: minutes off for regression, false alarms and misses for classification. One minute.',
    },
    {
      type: 'cards',
      kicker: 'Session 2 · Regression metrics',
      title: 'MAE vs RMSE: how wrong, and how badly wrong',
      cols: 3,
      reveal: true,
      cards: [
        { emoji: '🧾', color: 'blue', title: 'Four orders, four misses', text: 'A made-up example: the model is off by 2, 2, 2 and 14 minutes. The 14 is a final-night order.' },
        { emoji: '📏', color: 'green', title: 'MAE = 5 minutes', text: 'Add the misses, divide by four: (2+2+2+14) ÷ 4. “On average we are 5 minutes off.” Easy to say to Kabir.' },
        { emoji: '🔥', color: 'red', title: 'RMSE ≈ 7.2 minutes', text: 'Square each miss, average them, take the root. The one 14-minute disaster drags it up. Big misses hurt more.' },
      ],
      bottomNote: '🧠 RMSE much bigger than MAE? You have a few huge misses, not lots of small ones. Go and look at final night.',
      notes: 'Do the arithmetic on the whiteboard with the class: 4+4+4+196 is 208, divided by 4 is 52, the square root is about 7.2. The numbers are invented for the example — they are not a BhookLagi result. Ask which metric a customer feels: MAE is the everyday experience, RMSE is the horror story they tweet about. Both are in ML.EVALUATE (RMSE via SQRT of mean_squared_error). Four minutes.',
    },
    {
      type: 'diagram',
      kicker: 'Session 2 · The confusion matrix',
      title: 'Four boxes that explain every yes/no model',
      nodes: [
        { id: 'tp', x: 5.3, y: 3.3, w: 3.1, h: 1.75, emoji: '✅', label: 'Caught it', sub: 'said late · was late', fill: 'EAF6EC', step: 1 },
        { id: 'fp', x: 8.6, y: 3.3, w: 3.1, h: 1.75, emoji: '🚨', label: 'False alarm', sub: 'said late · was on time', fill: 'FFF6DB', step: 2 },
        { id: 'fn', x: 5.3, y: 5.3, w: 3.1, h: 1.75, emoji: '😡', label: 'Missed late order', sub: 'said on time · was late', fill: 'FDECEC', hot: true, step: 3 },
        { id: 'tn', x: 8.6, y: 5.3, w: 3.1, h: 1.75, emoji: '😌', label: 'Quiet win', sub: 'said on time · was on time', step: 4 },
      ],
      edges: [],
      notes2: [
        { x: 3.75, y: 1.95, w: 3.1, h: 0.4, text: 'Really LATE', fontSize: 14, align: 'center', color: '1B1B1F' },
        { x: 7.05, y: 1.95, w: 3.1, h: 0.4, text: 'Really ON TIME', fontSize: 14, align: 'center', color: '1B1B1F' },
        { x: 0.7, y: 3.05, w: 2.9, h: 0.5, text: 'Model says LATE 🚩', fontSize: 14, align: 'right', color: '1B1B1F' },
        { x: 0.7, y: 5.05, w: 2.9, h: 0.5, text: 'Model says ON TIME', fontSize: 14, align: 'right', color: '1B1B1F' },
      ],
      stickers: [
        { x: 10.45, y: 2.55, w: 2.2, text: 'Precision reads the top row ➡️', fontSize: 12, rotate: 3, step: 5 },
        { x: 10.45, y: 4.65, w: 2.2, text: 'Recall reads the left column ⬇️', fontSize: 12, rotate: -3, step: 5 },
      ],
      notes: 'Build it box by box and give every box a BhookLagi face: caught it means Tanya moved a rider in time; false alarm means a rider was pulled for nothing; missed late order means an angry customer and ₹29 in credits; quiet win means nothing happened, which is the goal. Ask which box costs BhookLagi the most. There is no single right answer — that is the point of the next three slides. Four minutes.',
    },
    {
      type: 'compare',
      kicker: 'Session 2 · Precision and recall',
      title: 'False alarm or missed late order? Pick your pain',
      reveal: true,
      cols: [
        {
          emoji: '🚨', title: 'Precision', sub: 'of the orders we flagged, how many were late?', color: 'blue', mark: '•',
          points: [
            'Hurt by false alarms',
            'High: Tanya trusts every single alert',
            'Low: riders sent running for nothing',
            'The top row of the matrix',
          ],
        },
        {
          emoji: '😡', title: 'Recall', sub: 'of the late orders, how many did we flag?', color: 'red', mark: '•',
          points: [
            'Hurt by missed late orders',
            'High: few angry customers slip through',
            'Low: the alarm sleeps through final night',
            'The left column of the matrix',
          ],
        },
      ],
      verdict: '🏆 You rarely get both at their best. Moving the threshold trades one for the other.',
      notes: 'The trick for remembering: Precision is about the alerts you raised (were they right?), Recall is about the late orders that existed (did you catch them?). Ask a student to explain each to Tanya without using the word “positive”. If someone asks about F1 score, say it is a single number that balances the two, and it is in ML.EVALUATE too. Three minutes.',
    },
    {
      type: 'steps',
      kicker: 'Session 2 · The threshold',
      title: 'The model gives a probability. You draw the line.',
      reveal: true,
      steps: [
        { emoji: '🪫', title: 'Threshold 0.3', text: 'Flag anything with a 30% chance of being late. Catches more late orders, raises more false alarms. Recall up.' },
        { emoji: '⚖️', title: 'Threshold 0.5', text: 'The default. Not tuned for Tanya, not tuned for customers. Just where BigQuery ML starts.' },
        { emoji: '🔒', title: 'Threshold 0.8', text: 'Flag only near-certain orders. Almost every alert is real, but many late orders slip past. Precision up.' },
        { emoji: '🎯', title: 'You choose', text: 'Ask what a false alarm costs and what a miss costs. Allow more of the cheaper mistake.' },
      ],
      caption: '🎯 Moving the threshold needs no retraining. It is a business decision, not a maths one.',
      notes: 'Draw a line from 0 to 1 on the board and put a sliding marker on it. Every order gets a probability; everything to the right of the marker is flagged. Slide it left and more orders cross; slide it right and fewer do. The model does not change, only the decision. This is the exact idea behind the lab title “pick your threshold”. Four minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 2 · Hands on',
      title: 'Day 1’s model, made good: new clues, weights, your threshold',
      lang: 'sql',
      file: 'BigQuery · bhooklagi_$ME',
      code: `CREATE OR REPLACE VIEW \`bhooklagi_$ME.late_features\` AS
SELECT f.* EXCEPT (delivered_min), o.is_late
FROM \`bhooklagi_$ME.order_features\` AS f
JOIN \`bhooklagi_$ME.orders\` AS o ON o.order_id = f.order_id;

CREATE OR REPLACE MODEL \`bhooklagi_$ME.late_model\`
OPTIONS (model_type = 'LOGISTIC_REG',
         input_label_cols = ['is_late'],
         auto_class_weights = TRUE) AS
SELECT * EXCEPT (order_id, order_date)
FROM \`bhooklagi_$ME.late_features\`
WHERE order_date <= '2026-05-24';

-- the confusion matrix at YOUR threshold, on the unseen week
SELECT *
FROM ML.CONFUSION_MATRIX(MODEL \`bhooklagi_$ME.late_model\`,
  (SELECT * FROM \`bhooklagi_$ME.late_features\`
   WHERE order_date > '2026-05-24'),
  STRUCT(0.3 AS threshold));`,
      callouts: [
        'A view on a view: the same clues as this morning, delivered_min out, is_late in as the answer.',
        'auto_class_weights = TRUE makes each rare late order count for more while training.',
        'Change 0.3 and run it again. Same model, no retraining: only the decision line moves.',
        'ML.ROC_CURVE lists recall and false alarms at many thresholds at once. You use it in the lab.',
      ],
      notes: 'This replaces the late_model from Day 1 on purpose: same name, better model — hour, weekday, kitchen speed and match day are new clues, and class weights deal with late orders being rare. The threshold argument works the same way in ML.EVALUATE. Run the confusion matrix at 0.5 first, then 0.3, and let the room watch the four numbers shift. Do not promise what the numbers will be. Five minutes.',
    },
    {
      type: 'chart',
      kicker: 'Session 2 · Class imbalance',
      title: 'Late orders are the rare class. That changes everything.',
      chartType: 'pie',
      labels: ['Late', 'On time'],
      series: [{ name: 'Share of May orders', values: [19.2, 80.8] }],
      showValue: true,
      format: '0.0"%"',
      colors: ['E5342A', 'D9D4CC'],
      insight: { emoji: '⚖️', title: 'A lazy model looks fine here', text: '“Always on time” is right 80.8% of the time and catches zero late orders. Three fixes: class weights, precision and recall instead of accuracy, and your own threshold.' },
      source: 'Generated BhookLagi data, May 2026 · labs/data/DATA-FACTS.json',
      notes: 'They met the 80.8% trap in the Day 1 quiz, so do not re-quiz it — ask who remembers it and move to the fix. Class imbalance is everywhere: fraud, disease, spam, machine failures. The rarer the thing you care about, the more useless accuracy becomes. Mention that final night runs 29.2% late, so the balance itself changes on the night that matters most. Three minutes.',
    },
    {
      type: 'picker',
      kicker: 'Session 2 · Pick your threshold',
      title: 'High bar or low bar? Shout it out 🙋',
      rows: [
        { emoji: '🛵', scenario: 'Final night. Tanya has five spare riders, and every alert sends one of them.', answer: 'High threshold', icon: '🔒', why: 'Riders are scarce' },
        { emoji: '👨‍🍳', scenario: 'Ping the kitchen to start cooking early. Costs almost nothing if wrong.', answer: 'Low threshold', icon: '🪫', why: 'Cheap false alarm' },
        { emoji: '📞', scenario: 'A manager phones every flagged customer to apologise in advance.', answer: 'High threshold', icon: '🔒', why: 'Calls are expensive' },
        { emoji: '🩺', scenario: 'A screening test for a serious disease, followed by a proper check-up.', answer: 'Low threshold', icon: '🪫', why: 'A miss is the disaster' },
        { emoji: '📧', scenario: 'A spam filter that could hide your internship offer email.', answer: 'High threshold', icon: '🔒', why: 'A false alarm hurts' },
      ],
      notes: 'Let them shout before each reveal. The pattern to name: when a false alarm is cheap, lower the bar and chase recall; when a false alarm is expensive, raise the bar and chase precision. The screening row is the classic interview example; the spam row is the one they feel personally. Four minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 2 · A real company',
      title: 'Stripe: the same trade-off, with money on the line',
      cols: 3,
      cards: [
        { emoji: '💳', color: 'red', title: 'The problem', text: 'Fraud is a small share of card payments. Block a real customer and you lose a sale; let fraud through and you lose money.' },
        { emoji: '🎚️', color: 'blue', title: 'What they did', text: 'A model gives each payment a probability of fraud. A policy blocks payments above a chosen threshold.' },
        { icon: 'bigquery', color: 'green', title: 'The idea you just met', text: 'Raise the threshold: precision goes up, recall goes down. The right point depends on what each mistake costs.' },
      ],
      bottomNote: '🧠 Their guide even says a business’s margins change where the threshold should sit. Lab 2.2 is that decision.',
      source: 'Stripe guide · stripe.com/guides/primer-on-machine-learning-for-fraud-protection',
      notes: 'Stripe’s own guide defines precision as the fraction of blocked transactions that are really fraudulent, and recall as the fraction of all fraud caught. The line to read aloud: “as you increase the probability threshold for blocking, precision will increase … and recall will decrease.” It also says a low-margin business may accept more false positives than a high-margin one. Ask: is BhookLagi on final night more like a low-margin or a high-margin business? Three minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 2 · How it breaks',
      title: 'Four ways a good classifier makes bad decisions 🧯',
      reveal: true,
      items: [
        { emoji: '🎭', bold: 'Accuracy theatre.', text: 'On a rare class, accuracy hides everything. Report precision and recall, always together.' },
        { emoji: '🙈', bold: 'Tuning on the test week.', text: 'Try forty thresholds on 25–31 May and pick the best, and that week stops being an honest exam.' },
        { emoji: '🏏', bold: 'One threshold for every night.', text: 'Final night is 29.2% late vs 19.2% overall. A threshold set on quiet Tuesdays floods Tanya on match night.' },
        { emoji: '🤷', bold: 'Nobody asked ops.', text: 'What a false alarm costs is Tanya’s call. Picking the number alone is a guess dressed up as maths.' },
      ],
      side: { dark: true, emoji: '❓', title: 'Two questions first', text: 'What does a false alarm cost? What does a missed late order cost? Then pick the threshold.' },
      notes: 'The second bullet is subtle: in the lab they will look at several thresholds on the test week, which is fine for learning, but in a real job you pick on a validation slice and confirm on the test once. The third bullet sets up Day 5, when the model meets final night and the whole balance shifts. Three minutes.',
    },
    {
      type: 'quiz',
      kicker: '⚡ Quick quiz · Session 2',
      question: 'You move late_model’s threshold from 0.5 down to 0.3. What happens?',
      options: [
        'More orders flagged: recall up, more false alarms',
        'Fewer orders flagged: precision up',
        'Nothing until you retrain the model',
        'Accuracy always goes up',
      ],
      answer: 0,
      explain: 'A lower bar means more orders cross it. You catch more of the real late ones and raise more false alarms. The model itself does not change.',
      notes: 'Vote first. Option C is the common wrong answer — people think the threshold is baked into training. Show it again with the ML.CONFUSION_MATRIX query: same model, new STRUCT, new numbers, seconds later. Two minutes, then the lab.',
    },
    {
      type: 'lab',
      id: 'ML 2.2',
      title: 'Will it be late? Pick your threshold',
      minutes: 45,
      level: 'Core',
      build: [
        { icon: 'bigquery', label: 'View' },
        { emoji: '⚖️', label: 'Weights' },
        { emoji: '🧮', label: 'Matrix' },
        { emoji: '🎚️', label: 'Threshold' },
        { emoji: '📝', label: 'Verdict' },
      ],
      steps: [
        'Create late_features: is_late in, delivered_min out',
        'Retrain late_model with auto_class_weights = TRUE',
        'ML.EVALUATE on 25–31 May: precision, recall, ROC AUC',
        'ML.CONFUSION_MATRIX at 0.5, then at 0.3',
        'Scan ML.ROC_CURVE for a threshold Tanya can live with',
        'Send Tanya your threshold and why; drop scratch tables',
      ],
      done: 'you can name your threshold, its precision and recall on the test week, and why Tanya should accept it.',
      guide: 'labs/ml/day2/lab-2.2-will-it-be-late',
      notes: 'The first ten minutes are views and training; the interesting part is the last twenty, so push them through the setup. The lab guide explains how to get precision from ML.ROC_CURVE (true positives over all flagged). Walk the room and ask each pair which mistake they decided to allow more of, and why. Fast finishers: compare with a BOOSTED_TREE_CLASSIFIER. 45 minutes.',
    },

    // ---------------------------------------------------------------- SESSION 3
    {
      type: 'section',
      num: '03',
      title: 'The customer tribes of Doon',
      subtitle: 'No labels and no answers. k-means finds customers who behave alike; you name each group and give it a promo.',
      time: '1:15 – 2:45',
      emoji: '🧑‍🤝‍🧑',
      icons: ['bigquery', 'datastudio', 'agentplatform'],
      notes: 'Session 3 opener, right after lunch, so keep it light. This is the only unsupervised model today, and it is the one Sameer asked for at 9:08. Thirty seconds.',
    },
    {
      type: 'meme',
      variant: 'drake',
      kicker: '😂 Meme break · clustering',
      title: 'How to find out who your customers are',
      no: 'Hand-label 6,000 customers “student”, “family” or “office” by gut feeling',
      yes: 'Let k-means find the groups that behave alike, then name them yourself',
      notes: 'Hook. Ask: who in the room has been put in a marketing segment? Every one of them — the “students near campus” push notification is a segment. The difference today is that the data proposes the groups and a human names them, instead of a human guessing both. One minute.',
    },
    {
      type: 'flow',
      kicker: 'Session 3 · How k-means works',
      title: 'k-means in five moves (no maths degree needed)',
      reveal: true,
      nodes: [
        { emoji: '🔢', label: 'Pick k', sub: 'say, 4 tribes', note: 'You choose how many groups you want' },
        { emoji: '📍', label: 'Drop centres', sub: '4 starting points', note: 'Anywhere to start; they will move' },
        { emoji: '🧲', label: 'Assign', sub: 'everyone → nearest', note: 'Each customer joins the closest centre' },
        { emoji: '↔️', label: 'Move centres', sub: 'to their group’s middle', note: 'Each centre walks to its group’s average' },
        { emoji: '🔁', label: 'Repeat', sub: 'until nobody switches', hot: true, note: 'Stable groups = your tribes' },
      ],
      edges: [{ label: 'start' }, { label: 'distance' }, { label: 'average' }, { label: 'loop', hot: true }],
      caption: '🎯 “Nearest” is measured on your features. Choose the features, and you have chosen what “alike” means.',
      notes: 'Act it out: ask four students to stand in different corners as centres, and the rows nearest each corner join them; then the centres walk to the middle of their group, and people re-pick. Two rounds and the room gets it. The caption is the real lesson: clustering on amount gives spending tribes, clustering on hours gives time-of-day tribes. There is no real-company slide this session; spend the spare minutes here. Four minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 3 · Hands on',
      title: 'From 78,764 orders to one row per customer, then k-means',
      lang: 'sql',
      file: 'BigQuery · bhooklagi_$ME',
      code: `CREATE OR REPLACE VIEW \`bhooklagi_$ME.customer_features\` AS
SELECT
  o.customer_id,
  COUNT(*) AS orders,
  AVG(o.amount) AS avg_amount,
  AVG(o.item_count) AS avg_items,
  COUNTIF(o.payment_method = 'UPI') / COUNT(*) AS upi_share,
  COUNTIF(IFNULL(o.promo_code, '') != '') / COUNT(*) AS promo_share,
  COUNTIF(EXTRACT(DAYOFWEEK FROM DATE(o.order_ts, 'Asia/Kolkata'))
          IN (1, 7)) / COUNT(*) AS weekend_share,
  COUNTIF(m.match_id IS NOT NULL) / COUNT(*) AS match_day_share
FROM \`bhooklagi_$ME.orders\` AS o
LEFT JOIN \`shared.matches\` AS m
  ON m.match_date = DATE(o.order_ts, 'Asia/Kolkata')
GROUP BY o.customer_id;

CREATE OR REPLACE MODEL \`bhooklagi_$ME.customer_tribes\`
OPTIONS (model_type = 'KMEANS', num_clusters = 4) AS
SELECT * EXCEPT (customer_id)
FROM \`bhooklagi_$ME.customer_features\`;`,
      callouts: [
        'GROUP BY customer_id turns 78,764 orders into one row of behaviour per customer.',
        'Shares, not counts: a deal hunter is someone for whom most orders use a promo code.',
        'customer_id is a name tag, not a clue. EXCEPT keeps it out of the model.',
        'No label at all. KMEANS only needs the number of tribes you want.',
      ],
      notes: 'Point out that there is no input_label_cols — that is what unsupervised looks like in SQL. BigQuery ML standardises the features for k-means by default, so rupees do not drown out the shares; leave that on. After training, ML.CENTROIDS shows each tribe’s centre feature by feature, and ML.PREDICT with the view gives every customer a CENTROID_ID. Phones, emails and UPI IDs never go near this query. Five minutes.',
    },
    {
      type: 'table',
      kicker: 'Session 3 · Naming the tribes',
      title: 'Read the centres like a detective, then name them',
      columns: ['If a tribe’s centre shows…', 'You might call it', 'A promo that fits'],
      rows: [
        ['Many orders, high promo share', 'Deal hunters', 'A code only they get'],
        ['Few orders, big baskets, weekends', 'Weekend feasts', 'Free delivery on Sunday combos'],
        ['Orders mostly on match days', 'Match-night crowd', 'MATCHDAY before the toss'],
        ['Frequent, small, mostly UPI', 'Daily regulars', 'A loyalty stamp, no discount'],
        ['Two orders, long ago', 'Sleeping customers', 'A “we miss you” nudge'],
      ],
      note: '🔍 Patterns to look for, not results. Your own centroids decide which tribes exist in the data.',
      notes: 'Make it clear these rows are examples of how to read a centroid, not what their model will find — the data decides. The naming is the human part of unsupervised learning, and marketing only uses tribes with names people remember. MATCHDAY is one of BhookLagi’s fictional promo codes from the help centre. Ask: what would you do with a tribe that is heavy on promo_share and light on everything else? Three minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 3 · How it breaks',
      title: 'Four ways clustering tells you pretty nonsense 🌀',
      reveal: true,
      items: [
        { emoji: '📐', bold: 'Features on different scales.', text: 'Rupees run into hundreds, shares sit between 0 and 1. Unscaled, amount decides everything. Keep standardisation on.' },
        { emoji: '🎲', bold: 'Picking k by vibes.', text: 'Try a few values. ML.EVALUATE gives a Davies–Bouldin index: lower means tighter, better-separated tribes.' },
        { emoji: '🔐', bold: 'IDs and PII as features.', text: 'customer_id, phone or email make meaningless clusters and put personal data in a model. Behaviour only.' },
        { emoji: '🪞', bold: 'Clusters are not truth.', text: 'k-means always returns k groups, even when the data has none. Name a tribe only if it makes sense.' },
      ],
      side: { dark: true, emoji: '🛠️', title: 'Useful beats perfect', text: 'A tribe is good if someone can act on it: a promo, a message, a menu. Otherwise it is trivia.' },
      notes: 'The PII bullet is exam section 2.1 — handling sensitive information — and it is also common sense: an email address carries no behaviour, only risk. Ask the room: is it fair to give one tribe a discount and not another? It is a real product-ethics question; take two answers, no more. Three minutes.',
    },
    {
      type: 'poll',
      kicker: '🙋 This or that?',
      title: 'Sameer wants tribes. How many?',
      left: { emoji: '🧩', title: 'k = 4', text: 'Four tribes marketing can remember, name, and run one campaign each for.' },
      right: { emoji: '🔬', title: 'k = 12', text: 'Twelve finer tribes. More detail — but who runs twelve campaigns a week?' },
      answer: '🏆 Usually the smaller k someone can act on. Check the Davies–Bouldin index, then ask Sameer what he can use.',
      notes: 'Hands up for each side. The honest answer is “it depends”, and the lab asks them to try a second k and compare. A larger k almost always fits tighter, so the index alone keeps pushing you up; the business question pulls you back down. Two minutes, then the lab.',
    },
    {
      type: 'lab',
      id: 'ML 2.3',
      title: 'The customer tribes of Doon',
      minutes: 40,
      level: 'Core',
      build: [
        { icon: 'bigquery', label: 'Features' },
        { emoji: '🎯', label: 'KMEANS' },
        { emoji: '📍', label: 'Centroids' },
        { emoji: '🏷️', label: 'Names' },
        { emoji: '🎁', label: 'Promos' },
      ],
      steps: [
        'Build customer_features: one row per customer',
        'Train customer_tribes: KMEANS, num_clusters = 4',
        'Read ML.CENTROIDS: what is high, what is low?',
        'Name each tribe and suggest one promo for it',
        'ML.PREDICT: count customers in each tribe',
        'Try k = 3 or 5, compare, drop the spare model',
      ],
      done: 'Sameer has four named tribes, how many customers are in each, and one promo idea per tribe.',
      guide: 'labs/ml/day2/lab-2.3-customer-tribes-of-doon',
      notes: 'The first mistake is forgetting EXCEPT (customer_id) — the model then clusters on an ID, and the tribes are nonsense; let one pair find this themselves and share it. Reading ML.CENTROIDS takes a pivot, and the guide has the query. Walk around and ask each pair for their funniest tribe name. Fast finishers: add avg_prep_min of their usual restaurants as a feature. Cleanup: keep customer_tribes, drop the k = 3 or 5 model. 40 minutes.',
    },

    // ---------------------------------------------------------------- SESSION 4
    {
      type: 'section',
      num: '04',
      title: 'Forecast match night',
      subtitle: 'Orders follow the clock, the week and the DPL. ARIMA_PLUS learns the rhythm; you learn where it cannot see.',
      time: '3:00 – 4:30',
      emoji: '📈',
      icons: ['bigquery', 'datastudio', 'scheduler'],
      notes: 'Session 4 opener. Last model of the day, and the one with the best story: can the model see the DPL final coming? Thirty seconds.',
    },
    {
      type: 'chat',
      kicker: 'Session 4 · The problem',
      title: '3:05 PM — how many riders on final night? 🛵',
      group: 'BhookLagi · ML squad',
      members: 'Kabir (CEO), Riya (CTO), Tanya (city ops), you',
      messages: [
        { from: 'Riya', text: 'Tanya needs a rider plan for final night. Orders per hour, please, not per day.', time: '3:05 PM' },
        { from: 'Tanya', text: 'Last match night my riders sat idle at 6 PM and I had none left at 9. 🙃', time: '3:06 PM' },
        { from: 'Kabir', text: 'Just give me one number. One. Number.', time: '3:07 PM' },
        { from: 'you', side: 'right', text: 'You get a number AND a range. The range is what Tanya staffs for.', time: '3:09 PM' },
      ],
      side: { emoji: '🎯', title: 'By 4:30', text: 'An hourly forecast for 31 May with a range, and an honest look at where it misses.' },
      notes: 'Read it in character; Kabir’s “one number” always lands. Ask: why is one number dangerous for Tanya? Because a forecast is never exact, and she needs to know how wrong it could be in the bad direction. That idea — prediction intervals — is the heart of the session. Two minutes.',
    },
    {
      type: 'chart',
      kicker: 'Session 4 · The data',
      title: 'Orders per day: a weekly rhythm, match spikes, then the final',
      chartType: 'bar',
      labels: ['Wed 20', 'Thu 21', 'Fri 22', 'Sat 23', 'Sun 24', 'Mon 25', 'Tue 26', 'Wed 27', 'Thu 28', 'Fri 29', 'Sat 30', 'Sun 31'],
      series: [{ name: 'Orders', values: [3240, 2000, 2360, 2360, 3499, 2000, 2000, 3240, 2000, 2360, 2360, 5200] }],
      colors: ['E5342A', '9A9AA3', '9A9AA3', '9A9AA3', 'E5342A', '9A9AA3', '9A9AA3', 'E5342A', '9A9AA3', '9A9AA3', '9A9AA3', 'E5342A'],
      showValue: true,
      insight: { emoji: '🏏', title: 'Three patterns, one chart', text: 'Red bars are DPL days. Weekdays sit at 2,000, Fridays and Saturdays at 2,360. Match days jump to 3,240–3,499. The final hits 5,200.' },
      source: 'Generated BhookLagi data, 20–31 May 2026 · labs/data/DATA-FACTS.json',
      notes: 'Ask the room to find the patterns before you say them: the weekly rhythm, the match-day spikes, and then the final towering over everything. Across the whole month, match days ran 3,240 to 3,823 orders, so even the biggest ordinary match day is well below the final. Hourly, a normal evening peaks at 254 orders an hour and final night at 1,212. Three minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 4 · What ARIMA_PLUS sees',
      title: 'ARIMA_PLUS splits a series into parts it can forecast',
      reveal: true,
      cards: [
        { emoji: '📈', color: 'blue', title: 'Trend', text: 'The slow line underneath everything. Is BhookLagi growing, flat or shrinking this month?' },
        { emoji: '🔁', color: 'green', title: 'Seasonality', text: 'Rhythms that repeat: the dinner rush every day, busier Fridays and Saturdays every week.' },
        { emoji: '🎉', color: 'yellow', title: 'Holidays and events', text: 'Days that break the rhythm. Public holidays are built in; DPL matches you have to tell it about.' },
        { emoji: '⚡', color: 'red', title: 'Spikes and dips', text: 'One-off weird hours. ARIMA_PLUS can clean them so one odd night does not bend the whole forecast.' },
      ],
      bottomNote: '🧠 It forecasts each part and adds them back up. ML.EXPLAIN_FORECAST shows you every part, hour by hour.',
      notes: 'Reveal one card at a time and ask for a BhookLagi example before showing it. Daily and weekly seasonality are the ones our data really has; with only 31 days there is no yearly pattern to learn. For events, BigQuery ML offers custom holidays in ARIMA_PLUS, and ARIMA_PLUS_XREG takes extra columns such as an is_match flag — mention both as names, the lab stays with plain ARIMA_PLUS. Four minutes.',
    },
    {
      type: 'code',
      kicker: 'Session 4 · Hands on',
      title: 'Hourly orders in, tomorrow’s hours out, with a range',
      lang: 'sql',
      file: 'BigQuery · bhooklagi_$ME',
      code: `CREATE OR REPLACE MODEL \`bhooklagi_$ME.match_forecast\`
OPTIONS (model_type = 'ARIMA_PLUS',
         time_series_timestamp_col = 'order_hour',
         time_series_data_col = 'orders',
         data_frequency = 'HOURLY') AS
SELECT TIMESTAMP_TRUNC(order_ts, HOUR, 'Asia/Kolkata') AS order_hour,
       COUNT(*) AS orders
FROM \`bhooklagi_$ME.orders\`
WHERE DATE(order_ts, 'Asia/Kolkata') <= '2026-05-30'
GROUP BY order_hour;

-- the next 24 hours: 31 May, the final
SELECT forecast_timestamp, forecast_value,
       prediction_interval_lower_bound,
       prediction_interval_upper_bound
FROM ML.FORECAST(MODEL \`bhooklagi_$ME.match_forecast\`,
                 STRUCT(24 AS horizon, 0.9 AS confidence_level));`,
      callouts: [
        'Two columns only: when (the hour) and how many (the orders). No features, no label list.',
        'Truncate to the hour in Asia/Kolkata. In UTC every IST “hour” would start at half past.',
        'Train up to 30 May. The final is the exam: can the model see it coming?',
        'A 0.9 range should hold the real value about 9 times in 10. Tanya plans with the top of it.',
      ],
      notes: 'Run it live; ARIMA_PLUS on a month of hourly rows trains quickly. Point at the forecast columns and read the lower and upper bounds aloud before the forecast value. Hours with no orders are missing rows, not zeros; the lab guide shows how that affects the night hours. Do not say what the forecast will be — the lab compares it with the real 31 May. Five minutes.',
    },
    {
      type: 'statement',
      kicker: 'Session 4 · Using a forecast',
      text: 'Tanya staffs riders for the top of the range, not the middle.',
      highlight: 'top of the range',
      sub: 'A forecast without a range is a guess wearing a suit. The range is where the planning happens.',
      emoji: '🛵',
      notes: 'One idea, said slowly. The middle forecast is the most likely value, but staffing to it means being short whenever demand runs high, and on match night being short costs late orders and ₹29 credits. Ask: when would you plan to the lower bound instead? Buying perishable stock, where leftovers are wasted — the cost of each mistake decides, exactly like the threshold this morning. Two minutes.',
    },
    {
      type: 'cards',
      kicker: 'Session 4 · A real company',
      title: 'Uber: forecasting demand, with the range built in',
      cols: 3,
      cards: [
        { emoji: '🗺️', color: 'red', title: 'The problem', text: 'Uber forecasts where riders and drivers will be, place by place and hour by hour, and how much server capacity to buy.' },
        { emoji: '📊', color: 'blue', title: 'What they did', text: 'Classical methods such as ARIMA sit alongside ML. Weekly patterns, holidays, weather and concerts all shape their demand.' },
        { icon: 'bigquery', color: 'green', title: 'The idea you just met', text: 'Seasonality plus events, and always a range: prediction intervals are “just as important as the point forecast itself”.' },
      ],
      source: 'Uber Engineering blog, 6 Sep 2018 · uber.com/blog/forecasting-introduction',
      notes: '“Forecasting at Uber: An Introduction”, written by two of Uber’s own forecasting researchers. It shows weekly seasonality in trips, holiday effects in December, and hourly data with daily and weekly cycles — the same parts as the ARIMA_PLUS slide. The line to read aloud: prediction intervals are just as important as the point forecast itself and should always be included in your forecasts. Uber’s tools are their own, not BigQuery; the ideas are the same. Three minutes.',
    },
    {
      type: 'bullets',
      kicker: 'Session 4 · How it breaks',
      title: 'Four ways a forecast lets Tanya down 📉',
      reveal: true,
      items: [
        { emoji: '🏏', bold: 'It has never seen a final.', text: 'The busiest match day had 3,823 orders; the final had 5,200. History cannot forecast what it never held.' },
        { emoji: '📅', bold: 'Too little history.', text: '31 days can show a weekly rhythm, never a yearly one. Diwali is simply not in there.' },
        { emoji: '🕐', bold: 'UTC hours.', text: 'Forget the time zone and the dinner rush lands in the afternoon. Right forecast, wrong plan.' },
        { emoji: '🎯', bold: 'The point as a promise.', text: 'Staff for forecast_value and you will often be short. Plan with the upper bound.' },
      ],
      side: { dark: true, emoji: '📣', title: 'Tell it about events', text: 'DPL matches are not public holidays. Custom holidays, or ARIMA_PLUS_XREG with an is_match column.' },
      notes: 'The first bullet is the story the lab proves: the model knows the rhythm of a normal week and even of ordinary match days, but the final is bigger than anything it has seen. That is the same failure as ML Day 5’s drift story, planted early. Ask: what could Tanya do tonight, with no better model? Add a human override for known events — honest and cheap. Three minutes.',
    },
    {
      type: 'quiz',
      kicker: '⚡ Quick quiz · Session 4',
      question: 'match_forecast was trained on 1–30 May and now forecasts 31 May. Where will it most likely go most wrong?',
      options: [
        'The quiet early-morning hours',
        'The final-night rush during the match',
        'The lunch hour',
        'Nowhere: it has seen seven match days',
      ],
      answer: 1,
      explain: 'Nothing in its history was as big as the final: 5,200 orders vs a best match day of 3,823. It learned the rhythm, not the occasion.',
      notes: 'Vote before revealing. Option D is tempting and worth unpicking: it has seen match days, but plain ARIMA_PLUS does not know which days are match days unless you tell it, and none were a final. Two minutes, then the lab.',
    },
    {
      type: 'lab',
      id: 'ML 2.4',
      title: 'Forecast match night',
      minutes: 40,
      level: 'Core',
      build: [
        { icon: 'bigquery', label: 'Hourly' },
        { emoji: '📈', label: 'ARIMA_PLUS' },
        { emoji: '🔮', label: 'Forecast' },
        { emoji: '📊', label: 'vs real' },
        { emoji: '🛵', label: 'Rider plan' },
      ],
      steps: [
        'Count orders per IST hour, 1–30 May',
        'Train match_forecast: ARIMA_PLUS, HOURLY',
        'ML.FORECAST the next 24 hours with a 90% range',
        'Put the real 31 May next to it, hour by hour',
        'ML.EXPLAIN_FORECAST: find the daily and weekly rhythm',
        'Write Tanya a rider plan; drop scratch tables',
      ],
      done: 'Tanya has an hourly rider plan for 31 May, and you can show which hours the forecast missed, and why.',
      guide: 'labs/ml/day2/lab-2.4-forecast-match-night',
      notes: 'Training is fast; the time goes into the comparison with the real 31 May, which is the whole point. Expect the forecast to underestimate the final-night hours — let students discover by how much instead of telling them. Fast finishers: build a Data Studio line chart of forecast, bounds and actuals. Cleanup: keep match_forecast, drop any scratch tables. 40 minutes.',
    },

    // ---------------------------------------------------------------- WRAP
    {
      type: 'quiz',
      kicker: '⚡ End of day quiz',
      question: 'Sameer asks: “Which customers behave like our best ones?” Which model do you build?',
      options: [
        'LINEAR_REG on amount',
        'LOGISTIC_REG on is_late',
        'KMEANS on customer behaviour',
        'ARIMA_PLUS on daily orders',
      ],
      answer: 2,
      explain: 'There is no answer column, only behaviour: that is clustering. Find the tribe your best customers fall into, and everyone else in it is “like them”.',
      notes: 'Pulls the day together — four options, four sessions. Vote first. If someone argues for regression on amount, give them credit: predicting spend is a real question, just not Sameer’s. The skill of the day is hearing a business question and naming the model type, which is exactly how exam section 1.1 is written. Two minutes.',
    },
    {
      type: 'lab',
      id: 'ML 2.5',
      title: 'Why did the model say that?',
      minutes: 30,
      level: 'Bonus',
      optional: true,
      build: [
        { icon: 'bigquery', label: 'EXPLAIN' },
        { emoji: '🏆', label: 'Importance' },
        { emoji: '🔧', label: 'TRANSFORM' },
        { emoji: '🗣️', label: 'For Tanya' },
      ],
      steps: [
        'ML.EXPLAIN_PREDICT on five of tonight’s orders',
        'Read the top clues behind each long ETA',
        'ML.FEATURE_IMPORTANCE on eta_model',
        'Rebuild it as eta_model_v2 with a TRANSFORM clause',
        'Predict from raw order columns: no view needed',
      ],
      done: 'you can give Tanya the top three reasons an order got a long ETA, and your features live inside the model.',
      guide: 'labs/ml/day2/lab-2.5-why-did-the-model-say-that',
      notes: 'For fast finishers; everyone else can take it home. EXPLAIN_PREDICT answers the restaurant partner who asks why their ETA was long. TRANSFORM is the fix for the training-serving skew bullet from Session 1: the feature logic is saved inside the model, so ML.PREDICT on raw rows computes the hour and the match flag the same way every time. Exam sections 1.1 and 2.1 both touch this. 30 minutes.',
    },
    {
      type: 'recap',
      title: 'Day 2 done. Four models, zero lines of Python. 🎉',
      reveal: true,
      points: [
        'Turn a business question into regression, classification, clustering or forecasting',
        'Build features in SQL — joins, time clues, match days — and nothing from the future',
        'Judge regression with MAE and RMSE on a week the model never saw',
        'Read a confusion matrix and pick a threshold from what each mistake costs',
        'Find customer tribes with k-means, and forecast hourly orders with a range',
      ],
      exam: [
        '§1.1 BigQuery ML: regression, classification',
        '§1.1 Clustering, forecasting, predictions',
        '§1.1 Feature engineering in BigQuery ML',
        '§2.1 Preprocessing in SQL at scale · PII',
      ],
      examName: 'Google Cloud Professional Machine Learning Engineer',
      next: 'Day 3 — can a notebook beat SQL? pandas, scikit-learn, experiments, AutoML and ready-made AI.',
      notes: 'Reveal the five points one by one. The exam corner lists real section numbers from the PMLE guide dated 1 June 2026: section 1.1 is building BigQuery ML models, feature engineering and predictions; section 2.1 is preprocessing data and handling PII. Point them at the official guide and never promise an exam result. Tomorrow’s hook: bring today’s MAE, because the notebook has to beat it. Three minutes.',
    },
  ],
};
