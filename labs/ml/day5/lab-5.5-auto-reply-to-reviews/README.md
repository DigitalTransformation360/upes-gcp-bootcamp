# ML 5.5 — Bonus: Auto-reply to reviews

> ⏱ **25 min** · 👤 Solo · 💸 a few paise (20 Gemini calls) · 📶 Easy–medium · ML Day 5 · Wrap (bonus)

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The reviews are
> generated, not written by real customers.

## The story

Sameer has a spreadsheet of unhappy reviews and "just one more column" in mind: *a reply to each one*.
BhookLagi has 4,000 reviews, 34.4% of them in Hinglish, and nobody has replied to any. Riya's rule:
*"AI can draft. A human sends."*

**By the end you will have** a BigQuery remote model that talks to Gemini, 20 draft replies to 2-star
reviews (10 English, 10 Hinglish, each answered in its own language) sitting in a table as
`PENDING_REVIEW`, and a human-approval step that marks which ones are safe to send. All in SQL, no
notebook.

## You will build

```mermaid
flowchart LR
  G[(gs://upes-de-shared<br/>reviews.csv)] --> T[(bhooklagi_$ME.reviews)]
  T -->|20 two-star reviews| P[ML.GENERATE_TEXT]
  C[Connection gemini_conn<br/>asia-south1, set up by trainer] --> RM[Remote model<br/>reply_model]
  RM --> P
  P --> D[(review_reply_drafts<br/>status PENDING_REVIEW)]
  D --> H{Human review<br/>you}
  H -->|APPROVED| S[Ready to send]
  H -->|REJECTED| X[Rewrite by hand]
```

## Before you start

- [ ] Cloud Shell is open and `echo $ME $PROJECT_ID $REGION` prints three values
- [ ] Your dataset `bhooklagi_$ME` exists (ML 5.3 step 2 makes it if not)
- [ ] The trainer says the BigQuery connection `gemini_conn` is ready (see `../TESTING.md`)

> 🏷️ The remote model calls Gemini on *Gemini Enterprise Agent Platform (formerly Vertex AI)*. The
> connection's service account needs permission there, which is why the trainer sets it up once for
> everyone.

## Steps

### 1. Load the reviews

```bash
bq load --source_format=CSV --skip_leading_rows=1 --allow_quoted_newlines --replace \
  bhooklagi_$ME.reviews gs://upes-de-shared/bhooklagi/reviews.csv \
  review_id:STRING,order_id:STRING,customer_id:STRING,restaurant_id:STRING,rating:INT64,review_text:STRING,language:STRING,created_ts:TIMESTAMP
bq query --use_legacy_sql=false "SELECT rating, COUNT(*) AS reviews FROM bhooklagi_$ME.reviews GROUP BY rating ORDER BY rating"
```

✅ **Check:** 4 rows: 2★ **250**, 3★ **247**, 4★ **1851**, 5★ **1652**. There are no 1-star reviews in
this data, so "low-rated" means 2 stars here.

### 2. See the connection the trainer made

```bash
bq show --connection $PROJECT_ID.$REGION.gemini_conn
```

✅ **Check:** you see a `CLOUD_RESOURCE` connection with a `serviceAccountId` ending in
`gcp-sa-bigquery-condel.iam.gserviceaccount.com`. That robot account is who actually calls Gemini.

### 3. Create the remote model

A **remote model** is a BigQuery model whose brain lives somewhere else. Here that is a Gemini
endpoint. Nothing is trained; BigQuery just learns where to send the prompts.

```bash
bq query --use_legacy_sql=false "
CREATE OR REPLACE MODEL bhooklagi_$ME.reply_model
  REMOTE WITH CONNECTION \`$PROJECT_ID.$REGION.gemini_conn\`
  OPTIONS (ENDPOINT = 'gemini-2.5-flash')"
```

The backticks are escaped (`\``) so Cloud Shell does not try to run them as a command.
⚠️ VERIFY-ON-GCP: the trainer confirms the current flash model name for `ENDPOINT`.

✅ **Check:** `bq ls --models bhooklagi_$ME` lists `reply_model`.

### 4. Draft 20 replies, each in the review's language

```bash
bq query --use_legacy_sql=false "
CREATE OR REPLACE TABLE bhooklagi_$ME.review_reply_drafts AS
SELECT review_id, language, rating, review_text,
  TRIM(ml_generate_text_llm_result) AS draft_reply,
  ml_generate_text_status AS api_status,
  'PENDING_REVIEW' AS status,
  CAST(NULL AS STRING) AS reviewed_by
FROM ML.GENERATE_TEXT(
  MODEL bhooklagi_$ME.reply_model,
  (SELECT review_id, language, rating, review_text,
     CONCAT(
       'You write replies for the customer-care team of BhookLagi, a food delivery app in Dehradun. ',
       'Write ONE short, warm, polite reply (under 45 words) to the customer review below. ',
       'Reply in the SAME language and style as the review: English for English, Hinglish in Roman script for Hinglish. ',
       'Apologise once. Do NOT promise refunds, credits, discounts or free food. ',
       'Ask them to use the Help with this order button in the app so the team can look into it. ',
       'No phone numbers, emails or links. Sign off as Team BhookLagi. ',
       'Review (', CAST(rating AS STRING), ' stars): ', review_text) AS prompt
   FROM bhooklagi_$ME.reviews
   WHERE rating <= 2
   QUALIFY ROW_NUMBER() OVER (PARTITION BY language ORDER BY review_id) <= 10),
  STRUCT(0.3 AS temperature, 256 AS max_output_tokens, TRUE AS flatten_json_output))"
```

The `QUALIFY ... <= 10` line is your **budget guard**: exactly 10 English and 10 Hinglish reviews,
so 20 Gemini calls. Never remove it "to see all 250".

✅ **Check:** the table is created. Then:

```bash
bq query --use_legacy_sql=false --max_rows=20 "
SELECT review_id, language, review_text, draft_reply, api_status
FROM bhooklagi_$ME.review_reply_drafts ORDER BY language, review_id"
```

You see 20 rows, `V00027` first among the English ones and `V00034` first among the Hinglish ones.
`api_status` is empty for every row (empty means success). Hinglish reviews like *"Butter chicken
thanda aaya yaar."* got Hinglish replies.

### 5. Human review: you are the last line of defence

Read all 20 drafts. Reject a draft if it:

- promises a refund, credit, discount or free food (the prompt said not to, and models still slip)
- answers in the wrong language, or is longer than a short paragraph
- contains a phone number, email or link, or sounds sarcastic

First an automatic safety net: any draft that mentions money-back words, a 10-digit number or a
link is rejected before a human even looks. (It will also catch an innocent "feel free". A false
alarm here is cheap; a false promise is not.)

```bash
bq query --use_legacy_sql=false "
UPDATE bhooklagi_$ME.review_reply_drafts
SET status = 'REJECTED', reviewed_by = 'auto-filter'
WHERE status = 'PENDING_REVIEW' AND REGEXP_CONTAINS(LOWER(draft_reply), r'refund|credit|discount|free|coupon|[0-9]{10}|http')"
```

Then approve the ones **you** read and liked. Replace the IDs below with your own choices (these two
are only the first review of each language):

```bash
bq query --use_legacy_sql=false "
UPDATE bhooklagi_$ME.review_reply_drafts
SET status = 'APPROVED', reviewed_by = '$ME'
WHERE status = 'PENDING_REVIEW' AND review_id IN ('V00027', 'V00034')"
bq query --use_legacy_sql=false "SELECT status, COUNT(*) AS drafts FROM bhooklagi_$ME.review_reply_drafts GROUP BY status"
```

✅ **Check:** the counts add up to 20, and nothing is `APPROVED` that you did not personally read.
Anything still `PENDING_REVIEW` is not sent. That is the rule.

### 6. The newer one-liner: AI.GENERATE (optional)

BigQuery also has a newer function that calls Gemini without creating a model first. Try it on 3
rows only:

```bash
bq query --use_legacy_sql=false "
SELECT review_id, review_text,
  AI.GENERATE(
    CONCAT('Reply in the same language, under 30 words, politely, no promises of refunds: ', review_text),
    connection_id => '$PROJECT_ID.$REGION.gemini_conn',
    endpoint => 'gemini-2.5-flash').result AS draft
FROM bhooklagi_$ME.reviews WHERE rating = 2 ORDER BY review_id LIMIT 3"
```

⚠️ VERIFY-ON-GCP: `AI.GENERATE` argument names and the `.result` field. If it errors, skip this
step. Step 4 is the path we tested.

✅ **Check:** 3 rows, each with a short draft.

## 🧠 Why this matters

Gen AI in SQL means the data never leaves the warehouse to go through someone's laptop, and the
whole batch is one query you can schedule, audit and limit. The remote model plus connection pattern
is how BigQuery reaches Gemini, and the permission sits on a **service account**, not on each
student. The `status` column is a tiny version of a real **human-in-the-loop** workflow: generated
text is a draft until an accountable person approves it.

## 🔥 Boss level

Add a column `tone_ok` using a second `ML.GENERATE_TEXT` call that acts as a judge (like ML 5.2):
ask the model to answer only `YES` or `NO` to "Is this reply polite, in the same language as the
review, and free of promises?". Compare its verdicts with yours. Where do you disagree?

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `Access Denied: Connection ...gemini_conn: Permission bigquery.connections.use denied` | You lack the Connection User role | Tell a mentor; the trainer grants `roles/bigquery.connectionUser` |
| `... service account ... does not have permission to access Vertex AI` / `aiplatform.endpoints.predict` | The connection's service account lacks Agent Platform access, or the grant has not spread yet | Trainer grants `roles/aiplatform.user` to it; wait a minute and retry |
| `Not found: Connection upes-de-lab-2026.asia-south1.gemini_conn` | The connection is missing, or in a different location from your dataset | The connection, dataset and model must all be in `asia-south1` |
| `The endpoint gemini-2.5-flash is not supported in location asia-south1` (or similar) | This Gemini model is not offered to BigQuery in Mumbai | Trainer's fallback: a `US` dataset plus a `US` connection; see `../TESTING.md` |
| `api_status` says `A retryable error occurred: RESOURCE_EXHAUSTED` on some rows | Class-wide quota | Wait a minute, re-run step 4. Only the 20 rows are called again |
| `Unrecognized name: ml_generate_text_llm_result` | `flatten_json_output` was left out | Keep `TRUE AS flatten_json_output` in the `STRUCT` |

## 🧹 Clean up

```bash
bq rm -f -m bhooklagi_$ME.reply_model
bq rm -f -t bhooklagi_$ME.review_reply_drafts
```

Keep `bhooklagi_$ME.reviews` if you want it for practice; it is small. Do not delete the shared
connection: it belongs to the trainer.

✅ **Check:** `bq ls bhooklagi_$ME` no longer lists `reply_model` or `review_reply_drafts`.

## 📌 You can now say

"I used Gemini from BigQuery through a remote model to draft multilingual replies to customer
reviews in SQL, with a human-approval step before anything is sent."
Maps to: *Professional Machine Learning Engineer — §1 Architecting low-code AI solutions (BigQuery ML
and generative AI in SQL)* ⚠️ VERIFY-ON-GCP wording against the June 2026 guide.

## Docs

- Remote models over Gemini: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-create-remote-model
- ML.GENERATE_TEXT: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-generate-text
- AI.GENERATE: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-ai-generate
- Cloud resource connections: https://cloud.google.com/bigquery/docs/create-cloud-resource-connection
- Generate text tutorial: https://cloud.google.com/bigquery/docs/generate-text

> These links were written from memory, not re-fetched on the day of writing. See `../TESTING.md`.
