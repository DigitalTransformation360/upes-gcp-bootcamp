# Trainer briefing — read before Day 1

Everyone teaching or mentoring this week reads this once. Ten minutes.

## The engagement

| | |
|---|---|
| **Client** | UPES Dehradun |
| **Students** | ~130 B.Tech final-year, CGPA ~8.5–9. Basic Python and SQL, comfortable with GitHub |
| **Length** | 5 days. Day 1 shared; Days 2–5 run as two tracks in parallel |
| **Track A — Data Engineering** | Siddarth sir, Vikas sir · aligned to Professional Data Engineer |
| **Track B — Machine Learning** | Bipeen · aligned to Professional Machine Learning Engineer |
| **Delivery** | From 1 October 2026 |
| **Why it matters** | Feedback reaches the Google-side ATP contact. Students must enjoy it **and** feel capable |

## The level

**Easy to medium-easy, deliberately.** Google's own trainer material is the coverage baseline, not
the difficulty baseline — it is too hard for this room and will lose half of it by Wednesday.

The room is bright and has almost no cloud experience. That combination means: they will keep up with
ideas easily, and they will get stuck on a missing permission or a typo'd dataset name. Design your
attention accordingly — spend it on unblocking, not on explaining harder things.

Every lab has a **Boss level** and every day has a **bonus lab**, so the fast students always have a
next thing. Nobody has to wait, and nobody has to be rescued in public.

## The tone

Warm, quick, a bit funny, never condescending. Second person. Short sentences. The words "simply" and
"just" are banned — when something is hard, say it is hard and that everyone finds it hard.

Interactive roughly **every 10 minutes**: a quiz, a poll, a show of hands, a live demo, a
"tell your neighbour in one sentence". The decks carry 29 quizzes and 9 polls
([`quiz-answers.md`](quiz-answers.md)) — but they are unevenly spread, so check your day's count in
the run of show and plan your own beats where the deck is thin.

**Every session ends with something running on the student's own screen.** That is the promise of the
week. If a session is running late, cut teaching, never the lab.

## The story

One fictional company all week: **BhookLagi**, a 10-minute food delivery startup in Dehradun, and the
night the **DPL final** nearly broke it — 5,200 orders, a peak of 1,212 an hour against a normal 254,
and 29.2% of deliveries late. Recurring cast: Kabir (founder, panics in caps), Riya (CTO, calm),
Tanya (city ops), Sameer (analyst who shares screenshots he should not).

Use the names. It is what makes a five-day bootcamp feel like one thing instead of nine decks.

## Non-negotiables

1. **No invented numbers.** Prices, quotas and limits come from a Google page you can point at, or
   they do not go on the slide. If a student asks "what does this cost?", open the pricing page — that
   is the honest answer and it models the right habit.
2. **Real companies only from published sources**, with the link on the slide. Names in text, no logos.
3. **All BhookLagi data is fictional and generated**, and we say so. Real public data (Uttarakhand
   rainfall, Wikimedia edits) is credited in the lab that uses it.
4. **Nothing copyrighted** — no memes, stock photos, film stills, no real IPL data, teams or players.
5. **No promises** about jobs, salaries or exam results. The exam corner points at the official guide
   sections and stops there.
6. **2026 product names**, with the old name once in brackets: Gemini Enterprise Agent Platform
   (formerly Vertex AI) · Managed Service for Apache Airflow (was Cloud Composer) · Managed Service
   for Apache Spark (was Dataproc) · Knowledge Catalog (was Dataplex) · Data Studio (was Looker
   Studio) · Cloud Run functions (was Cloud Functions) · Sensitive Data Protection (was Cloud DLP) ·
   Lakehouse (was BigLake) · BigQuery sharing (was Analytics Hub) · Google Skills (was Cloud Skills
   Boost). **The CLIs and SDKs still use the old names** (`gcloud composer`, `vertexai` imports) —
   say this once, early, so nobody thinks the material is wrong.
7. **No Hinglish on slides.** In the room, absolutely — speak however the room listens best.

## Money

One shared project, real billing, a **small** budget, and the low default quotas of a new billing
account. Students never pay and never need a card. The rules that keep it that way:

| Track | Rule |
|---|---|
| Both | Queries under ~1 GB scanned; `--dry_run` first; **every lab ends with clean-up** |
| DE | Beam runs locally for everyone (free). **You** run ONE Dataflow job for the class; captains only if quota allows, never more than 3 at once. Airflow runs free inside Cloud Shell |
| ML | Notebooks in **free Colab**. No per-student endpoints — one shared endpoint for the canary demo, undeployed the same day. No GPUs or TPUs. AutoML trained once, by you, in advance |
| Both | Spanner, Bigtable, Dataproc clusters, Data Fusion are slides or demos, never 130 copies |

Run the evening checklist (`labs/00-setup/trainer-setup.md` §8) at the end of every single day. Ten
minutes there is what keeps the bill boring.

## When something breaks

It will. The room forgives it completely as long as you are straight about it:

1. Say it out loud: "This is broken, give me three minutes."
2. Switch to the lab's Plan B or run it from your screen.
3. Move the lab to the bonus slot and keep teaching.
4. Write it into that day's `TESTING.md` the same evening.

Never debug one student's problem from the front of the room while 64 people watch. Hand it to a
mentor and carry on.

## Mentors in the lab blocks

- Aim for one mentor per ~20 students during labs. Walk, do not sit.
- **Do not take the keyboard.** Ask "what does the error say?" and read it together. The
  "😵 When it breaks" table in every guide is the first place to look, and teaching them to look
  there is half the job.
- A student stuck for more than 5 minutes is a student you go to, not one who raises a hand.
- Escalate anything that looks like a permission problem to whoever holds the roster — it is usually
  one row in `students.csv` and a re-run of `grant-access.sh`.

## Your five-minute pre-flight, every morning

- [ ] Deck in Presenter View (notes carry the timing and the framing questions)
- [ ] Today's `TESTING.md` open in another window
- [ ] Signed in as a **test student**, not as Owner — Owner hides the errors your students will hit
- [ ] Yesterday's evening checklist actually run
- [ ] Board: today's labs, the handle format, the repo link

## Where everything is

| What | Where |
|---|---|
| Decks | `decks/out/*.pptx` (Presenter View for the notes) · slide PNGs in `decks/previews/` |
| Lab guides | `labs/` — the student portal is `labs/README.md` |
| Trainer setup | `labs/00-setup/trainer-setup.md`, `grant-access.sh` |
| Per-day test checklists | `labs/<track>/<day>/TESTING.md` |
| Run of show | [`run-of-show-de.md`](run-of-show-de.md) · [`run-of-show-ml.md`](run-of-show-ml.md) |
| Quiz key | [`quiz-answers.md`](quiz-answers.md) (generated — `node trainer/build-quiz-key.js`) |
| Capstone judging | [`score-sheets.md`](score-sheets.md) |
| Feedback | [`feedback-form.md`](feedback-form.md) |
| The master plan | `PROGRAM.md` · the story and naming: `STORY.md` |

## The one thing

They should walk out on Friday believing they could build this themselves. Everything else — the
exam mapping, the coverage, the slide count — is in service of that.
