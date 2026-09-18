# ML 3.5 — Bonus: What are customers saying?

> ⏱ **30 min** · 👤 Solo · 💸 a few paise (120 short API calls, no more) · 📶 Medium-easy · ML Day 3 · Wrap · ⭐ Bonus

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

## The story

BhookLagi has 4,000 written reviews and nobody has time to read them. Kabir wants a mood meter for
the app's dashboard. Sameer points out the catch: about a third of the reviews are in **Hinglish** —
*"Late aaya aur dosa bhi thanda tha"* — and nobody knows whether a ready-made sentiment model
understands that.

**By the end you will have** sentiment scores for a small, balanced sample of reviews, a comparison
with the star ratings, a list of reviews where the stars and the score disagree, and an evidence-based
answer to *"does the API cope with Hinglish?"*

## You will build

```mermaid
flowchart LR
  A[gs://upes-de-shared/bhooklagi/reviews.csv<br/>4,000 reviews, 34.4% Hinglish] --> B[pandas]
  B --> C[Sample: 10 per language x star rating]
  C --> D[Natural Language API<br/>analyze_sentiment]
  D --> E[score -1..+1, magnitude]
  E --> F[Score vs stars chart]
  E --> G[Disagreements list]
  E --> H[Hinglish: how does it cope?]
```

## Before you start

- [ ] ML 3.4 worked (the same sign-in and quota-project cell)
- [ ] A new Colab notebook named `ml35_reviews_$ME`
- [ ] The trainer has enabled the Natural Language API

## Steps

### 1. Sign in and install

```python
# ✏️ Edit these two lines, then run the cell.
PROJECT_ID = "upes-de-lab-2026"   # ✏️ the project ID your trainer gave you
ME = "r0000001"                   # ✏️ your roll number, lowercase
REGION = "asia-south1"

import os
os.environ["GOOGLE_CLOUD_PROJECT"] = PROJECT_ID
os.environ["GOOGLE_CLOUD_QUOTA_PROJECT"] = PROJECT_ID   # ⚠️ VERIFY-ON-GCP
from google.colab import auth
auth.authenticate_user()
print("Signed in. Project:", PROJECT_ID, "| you:", ME)
```

```python
%pip install -q google-cloud-language
```

✅ **Check:** your roll number prints and the install ends without a red `ERROR`.

### 2. Load the reviews

```python
import io
import pandas as pd
from google.cloud import storage

raw = storage.Client(project=PROJECT_ID).bucket("upes-de-shared").blob("bhooklagi/reviews.csv").download_as_bytes()
reviews = pd.read_csv(io.BytesIO(raw))
print(reviews.shape)
print(reviews.language.value_counts(normalize=True).round(3))
print(reviews.rating.value_counts().sort_index())
```

✅ **Check:** `(4000, 8)`; languages `en` and `hinglish`, with Hinglish at `0.344`; ratings 2 to 5,
with only 250 two-star reviews. Negative reviews are rare — keep that in mind.

### 3. Take a small, fair sample

Scoring all 4,000 would work, but it is a bounded budget and a lab. Ten per star rating per language
is enough to see the pattern.

```python
sample = (reviews.groupby(["language", "rating"], group_keys=False)
                 .sample(n=10, random_state=42)
                 .reset_index(drop=True))
MAX_CALLS = 80
assert len(sample) <= MAX_CALLS, "Too many rows - keep the sample small"
print(len(sample), "reviews to score")
sample[["rating", "language", "review_text"]].head(8)
```

✅ **Check:** `80 reviews to score` (2 languages × 4 star ratings × 10).

### 4. Score them with the Natural Language API

```python
from google.cloud import language_v2          # ⚠️ VERIFY-ON-GCP: v2 fields used below
nl = language_v2.LanguageServiceClient()

def sentiment(text, language_code=None):
    doc = {"content": text, "type_": language_v2.Document.Type.PLAIN_TEXT}
    if language_code:
        doc["language_code"] = language_code
    try:
        r = nl.analyze_sentiment(request={"document": doc})
        return r.document_sentiment.score, r.document_sentiment.magnitude, r.language_code, ""
    except Exception as e:                      # e.g. a language the API does not support
        return None, None, None, type(e).__name__ + ": " + str(e)[:80]

out = [sentiment(t) for t in sample.review_text]         # 80 calls, then stop
scores = pd.DataFrame(out, index=sample.index,
                      columns=["score", "magnitude", "detected_lang", "error"])
scores["score"] = pd.to_numeric(scores["score"])
sample[scores.columns] = scores
sample[["rating", "language", "detected_lang", "score", "magnitude", "error", "review_text"]].head(10)
```

✅ **Check:** each row has a `score` between −1 and +1 and a `magnitude` (how strongly emotional,
either way) — or an `error`. Note what `detected_lang` says for the Hinglish rows.

### 5. Does the score follow the stars?

```python
summary = (sample.groupby(["language", "rating"])["score"]
                 .agg(["mean", "count"]).round(2).unstack(0))
print(summary)
ax = sample.dropna(subset=["score"]).boxplot(column="score", by=["language", "rating"],
                                             rot=45, figsize=(9, 4))
```

✅ **Check:** for English, the average score climbs from 2★ to 5★. Now look at the Hinglish column:
does it climb as neatly? Are there missing scores (`count` below 10)?

### 6. Help the model: tell it the language

Hinglish is Hindi written in Latin letters. The sentiment language list does not include Hindi. What
if we tell the API to treat Hinglish as English?

```python
hing = sample[sample.language == "hinglish"].copy()          # 40 more calls
forced = [sentiment(t, language_code="en") for t in hing.review_text]
hing["score_forced_en"] = pd.to_numeric(pd.Series([f[0] for f in forced], index=hing.index))
print(hing.groupby("rating")[["score", "score_forced_en"]].mean().round(2))
```

✅ **Check:** a small table: rating vs the auto-detected score and the forced-English score. Write
one sentence in a text cell: *does forcing English help, hurt, or change nothing?*

### 7. Find the disagreements

```python
scored = sample.dropna(subset=["score"])
happy_stars_sad_words = scored[(scored.rating >= 4) & (scored.score < -0.2)]
sad_stars_happy_words = scored[(scored.rating <= 2) & (scored.score > 0.2)]
pd.concat([happy_stars_sad_words, sad_stars_happy_words])[
    ["rating", "language", "score", "review_text"]]
```

✅ **Check:** a short list (maybe empty — that is a result too). For each row, decide who is right:
the stars, or the words? Mixed reviews like *"Taste badhiya, packing thodi weak thi"* are the usual
suspects.

## 🧠 Why this matters

A ready-made sentiment model is a great start for plain English, with zero training. But "the API
supports sentiment" is not the same as "the API understands *our* customers". Always test a
pre-trained model on a sample of **your** data, per language and per class, before it drives a
dashboard. When it falls short — as code-mixed text often does — your options are: translate first,
use a multilingual foundation model (ML Day 5), or collect labels and train your own. And with only
250 two-star reviews, "negative" is a small class: a model can look accurate while missing most of it.

## 🔥 Boss level

Translate the 40 Hinglish reviews to English first with the Translation API from ML 3.4
(`tr.translate(list(hing.review_text), target_language="en", format_="text")`), score the English
versions, and compare with Step 6. Does *translate-then-score* beat *score-as-is*?

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `InvalidArgument: 400 The language hi is not supported for document_sentiment analysis` | The API decided a Hinglish review is Hindi | This is the experiment! The `error` column records it; Step 6 tries forcing English |
| `403 Cloud Natural Language API has not been used in project ...` | API not enabled | Tell the trainer |
| `403 ... roles/serviceusage.serviceUsageConsumer` | You cannot bill calls to the class project | Tell a mentor |
| `ValueError: Cannot take a larger sample than population when 'replace=False'` | A group has fewer than 10 rows | Use `n=5` in Step 3 |
| `ModuleNotFoundError: No module named 'google.cloud.language_v2'` | Old library in this runtime | Rerun the install cell, **Runtime → Restart session**, run all |
| `ResourceExhausted: 429` | Too many calls too fast | Wait a minute; never loop over all 4,000 |

## 🧹 Clean up

```python
# Nothing was created in the project: the scores live only in this notebook.
```

Save the notebook, then **Runtime → Disconnect and delete runtime**. The reviews have fake customer
IDs, but treat review text as personal data anyway: do not paste it into random tools.

## 📌 You can now say

"I evaluated a pre-trained sentiment API against star ratings on English and code-mixed Hinglish
reviews and documented where it breaks."
Maps to: *Professional Machine Learning Engineer — §1.2 Building AI solutions with ML APIs and
foundation models*.

## Docs

- Natural Language sentiment analysis: https://cloud.google.com/natural-language/docs/analyzing-sentiment
- Sentiment score and magnitude: https://cloud.google.com/natural-language/docs/basics#interpreting_sentiment_analysis_values
- Supported languages: https://cloud.google.com/natural-language/docs/languages
- Python client (v2): https://cloud.google.com/python/docs/reference/language/latest
