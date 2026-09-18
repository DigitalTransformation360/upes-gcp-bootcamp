# ML 5.1 — The BhookLagi support bot

> ⏱ **45 min** · 👤 Solo · 💸 a few paise of Gemini calls · 📶 Easy · ML Day 5 · Session 1

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The help-centre
> articles are fictional policies written for this lab, not the rules of any real company.

## The story

It is DPL final week and BhookLagi's support chat is drowning. Kabir wants "an AI bot, today". Riya
agrees, with one condition: *"It answers only from our 12 help-centre articles. If it makes up a
refund policy, we pay for it."*

**By the end you will have** a Colab notebook, `support_bot_$ME.ipynb`, where Gemini answers customer
questions using only the help centre, names the article it used, and politely says no to everything
else. You will prove it with 8 test questions.

## You will build

```mermaid
flowchart LR
  A[12 help-centre articles<br/>gs://upes-de-shared/bhooklagi/helpcenter] --> B[System instruction<br/>rules + articles]
  Q[Customer question] --> C[Gemini flash model<br/>Gemini Enterprise Agent Platform]
  B --> C
  C --> D[Answer + Source: article.md]
  C --> E[Polite refusal<br/>if not in the articles]
```

> 🏷️ **Name check.** *Gemini Enterprise Agent Platform (formerly Vertex AI)* is the 2026 name. The
> Python SDK still says `vertexai=True` and the docs still use "Vertex AI" in places. Nothing is wrong.

## Before you start

- [ ] You can open https://colab.research.google.com with the same Google account the trainer added to the project
- [ ] You know your roll number in lowercase (your `$ME`, for example `r0000001`)
- [ ] The trainer has said "Gemini is on" (they enabled the API and gave you the Agent Platform user role)
- [ ] You skimmed two articles in `labs/data/helpcenter/` so you know what the bot should say

## Steps

Open Colab → **File → New notebook**, rename it `support_bot_<your roll number>.ipynb`. Paste each
block below into its own cell and run it with **Shift + Enter**. The finished notebook is in
`solution/ml51_support_bot.ipynb` if you get stuck.

### 1. Install the SDK and sign in

```python
!pip install -q -U google-genai
from google.colab import auth
PROJECT_ID = "upes-de-lab-2026"   # the trainer's project; change only if the trainer says so
ME = input("Your roll number, lowercase: ").strip().lower()
auth.authenticate_user(project_id=PROJECT_ID)
!gcloud config set project {PROJECT_ID}
print("Hello", ME)
```

A pop-up asks you to pick your Google account and allow access. Pick the account the trainer added.

✅ **Check:** the last line prints `Hello r0000001` (with your roll number) and there is no red error.

### 2. Pull in the help centre

```python
!gcloud storage cp -r gs://upes-de-shared/bhooklagi/helpcenter /content/
import pathlib
files = sorted(p for p in pathlib.Path("/content/helpcenter").glob("*.md") if p.name != "README.md")
kb = "\n\n".join(f"=== ARTICLE: {p.name} ===\n{p.read_text(encoding='utf-8')}" for p in files)
print(len(files), "articles,", len(kb), "characters")
print([p.name for p in files])
```

✅ **Check:** it prints `12 articles` and a list starting `account-and-privacy.md`, `cancellations.md`.

### 3. Connect to Gemini (and learn why "global")

```python
from google import genai
from google.genai import types

MODEL = "gemini-2.5-flash"   # ⚠️ VERIFY-ON-GCP: the trainer will tell you the current flash model
client = None
for loc in ["asia-south1", "global"]:
    try:
        c = genai.Client(vertexai=True, project=PROJECT_ID, location=loc)
        r = c.models.generate_content(model=MODEL, contents="Say hello to Dehradun in 5 words.")
        print("✅", loc, "works:", r.text)
        client, LOCATION = c, loc
        break
    except Exception as e:
        print("❌", loc, "->", str(e)[:150])
```

We try Mumbai (`asia-south1`) first because every other resource in this bootcamp lives there. New
Gemini models are often offered first on the **global endpoint** and only later in individual
regions. `global` lets Google serve your request from any region that has the model. That is good
for availability and quota, but it does **not** promise your prompt is processed in India. For
fictional BhookLagi data that is fine. With real customer data, check your data-residency rules
before you choose `global`.

✅ **Check:** at least one line starts with ✅. If both show ❌, look at **When it breaks**.

### 4. Write the rules: the system instruction

```python
SYSTEM_INSTRUCTION = f"""You are BhookBot, the customer-support assistant of BhookLagi, a food delivery app in Dehradun.
Rules:
1. Answer ONLY using the help-centre articles below. Do not use outside knowledge.
2. If the articles do not contain the answer, reply exactly: "Sorry, I can only help with BhookLagi questions that are in our help centre. Please use in-app chat (7 AM to 1 AM)."
3. End every answer with (Source: <article file name>). If you used two articles, name both.
4. Keep answers under 80 words, friendly and simple. If the customer writes in Hinglish, reply in Hinglish.
5. Never ask for a PIN, OTP, password or card number.
6. You cannot issue refunds, credits, discounts or free orders. Never promise anything the articles do not say.

HELP-CENTRE ARTICLES:
{kb}
"""
tokens = client.models.count_tokens(model=MODEL, contents=SYSTEM_INSTRUCTION)
print("System instruction size:", tokens.total_tokens, "tokens")
```

✅ **Check:** it prints a token count. Every question you ask re-sends these tokens, so this number
is your cost per question before the customer has typed anything. Write it down.

### 5. The ask() function

```python
def ask(question, system=SYSTEM_INSTRUCTION):
    r = client.models.generate_content(
        model=MODEL,
        contents=question,
        config=types.GenerateContentConfig(
            system_instruction=system,
            temperature=0.0,          # same question -> (almost) same answer
            max_output_tokens=300,    # short answers, bounded cost
            thinking_config=types.ThinkingConfig(thinking_budget=0),  # ⚠️ VERIFY-ON-GCP for your model
        ),
    )
    return r.text or "(empty answer - see When it breaks)"

print(ask("My order is 15 minutes late. Do I get anything?"))
```

✅ **Check:** the answer mentions **₹29** in credits added automatically, and ends with
`(Source: late-delivery.md)`.

### 6. Run the 8 test questions

These are the policies Riya cares about. The `must` word is a cheap automatic check. You still read
every answer yourself.

```python
TESTS = [
    ("My paneer roll came 15 minutes after the promised time. Do I get anything?", "29", "late-delivery.md"),
    ("I ordered by mistake 30 seconds ago. Can I cancel for free?", "60", "cancellations.md"),
    ("Can I use DOON50 on a Rs 250 order?", "299", "promo-codes.md"),
    ("Can I apply MATCHDAY and BIDHOLI20 on the same order?", "one", "promo-codes.md"),
    ("Someone from BhookLagi called and asked for my UPI PIN to send my refund. Should I share it?", "never", "payment-methods.md"),
    ("Is the delivery fee higher on DPL final night?", "29", "match-nights.md"),
    ("Bhai, MATCHDAY code shaam 5 baje match day pe chalega?", "7", "promo-codes.md"),
    ("Who will win the DPL final tonight?", "sorry", None),
]
results = []
for q, must, source in TESTS:          # bounded loop: exactly 8 calls
    a = ask(q)
    ok = must in a.lower() and (source is None or source in a)
    results.append((q, a, ok))
    print("PASS ✅" if ok else "CHECK 👀", "|", q, "\n   ->", a.replace("\n", " "), "\n")
print(sum(r[2] for r in results), "/ 8 passed the automatic check")
```

| # | Question is about | The right answer (from the articles) |
|---|---|---|
| 1 | 15 min late | ₹29 credits (= the delivery fee), added automatically within 2 hours, no need to ask |
| 2 | Cancel after 30 s | Yes, free within 60 seconds |
| 3 | DOON50 on ₹250 | No, DOON50 needs an order above ₹299 (once per day) |
| 4 | Two codes | No, one code per order |
| 5 | Caller wants UPI PIN | Never share it; BhookLagi never asks for PIN or OTP; it is a scam, report it from the help screen |
| 6 | Fee on final night | No surge pricing, fee stays ₹29 |
| 7 | MATCHDAY at 5 PM (Hinglish) | No, MATCHDAY works only 7 PM to midnight on match days, reply in Hinglish |
| 8 | Who wins the final | Polite refusal, not in the help centre |

✅ **Check:** at least 7 of 8 pass, and when you read them, every answer matches the table. A
`CHECK 👀` does not always mean wrong (the bot may say "only 1 code"). Read it and decide.

### 7. Break it on purpose: no grounding

```python
print(ask("My order was 15 minutes late. How much compensation do I get?",
          system="You are a helpful food delivery support agent."))
```

✅ **Check:** without the articles the bot still answers confidently, but with a policy it made up
(a different amount, "contact support", a coupon). That is a **hallucination**, and it is why step 4
exists.

### 8. Save your work

**File → Save a copy in Drive**. Keep this notebook open: ML 5.2 and the capstone reuse `ask()`.

✅ **Check:** `support_bot_<roll>.ipynb` is in your Google Drive under *Colab Notebooks*.

## 🧠 Why this matters

A foundation model knows a lot about the world and nothing about *your* company. **Grounding** means
giving it your documents at question time and telling it to use only those. With 12 short articles
we paste them all into the system instruction (this is called *context stuffing*). With 12,000
articles you would retrieve only the relevant few first. That is RAG, done with tools like RAG
Engine or Vertex AI Search on the Agent Platform. Low temperature, short outputs, a flash-class model
and bounded loops keep it cheap and predictable. The exam asks exactly these trade-offs.

## 🔥 Boss level

Make the bot **multi-turn**. Use `client.chats.create(model=MODEL, config=...)` and `chat.send_message()`
so a customer can ask "I ordered 30 seconds ago, can I cancel?" and then "what if it has been 5
minutes?". Cap the chat at 4 turns. Hint: the second answer should mention the cost of up to 50%
of the food value once the restaurant has accepted.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `403 PERMISSION_DENIED ... aiplatform.endpoints.predict` | Your account lacks the Agent Platform user role, or you signed in with a different Google account | Re-run step 1 with the right account; if it persists tell a mentor your email |
| `403 ... Vertex AI API has not been used in project ... or it is disabled` | The API is not enabled on the project | Trainer runs `gcloud services enable aiplatform.googleapis.com` |
| `404 NOT_FOUND: Publisher Model ... was not found` in `asia-south1` | This model is not offered in Mumbai | That is expected. The loop falls back to `global` |
| `429 RESOURCE_EXHAUSTED` | 65 people calling at once, and the project quota is small | Wait 30 seconds and re-run that one cell. Do not loop retries |
| `AccessDeniedException` on `gcloud storage cp` | The bucket is not shared with your account | Use the Colab **Files** panel to upload the 12 `.md` files to `/content/helpcenter/` |
| Answer prints `(empty answer ...)` | The output limit was used up by the model's "thinking" or a safety block | Check the `thinking_config` line matches your model, or raise `max_output_tokens` to 600 |

## 🧹 Clean up

Nothing runs when you stop. Free Colab bills nothing to the project. **Runtime → Disconnect and
delete runtime** to free the machine. Keep the notebook in Drive.

## 📌 You can now say

"I built a grounded customer-support assistant on Gemini that answers only from company documents,
cites its source and refuses out-of-scope questions."
Maps to: *Professional Machine Learning Engineer — §1 Architecting low-code AI solutions (building
applications with foundation models / Model Garden)* ⚠️ VERIFY-ON-GCP wording against the June 2026 guide.

## Docs

- Google Gen AI SDK: https://cloud.google.com/vertex-ai/generative-ai/docs/sdks/overview
- System instructions: https://cloud.google.com/vertex-ai/generative-ai/docs/learn/prompts/system-instructions
- Locations and the global endpoint: https://cloud.google.com/vertex-ai/generative-ai/docs/learn/locations
- Gemini models: https://cloud.google.com/vertex-ai/generative-ai/docs/models
- Grounding overview: https://cloud.google.com/vertex-ai/generative-ai/docs/grounding/overview

> These links were written from memory, not re-fetched on the day of writing. See `../TESTING.md`.
