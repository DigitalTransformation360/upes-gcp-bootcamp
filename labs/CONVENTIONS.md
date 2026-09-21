# How lab guides are written

Students read these on GitHub, on a phone or a laptop, while a trainer walks around. A lab guide is
not a document — it is a set of instructions that must work on the first try.

## Non-negotiables

1. **Every command is complete and copy-pasteable.** The only placeholders allowed are the shell
   variables set during setup: `$ME`, `$PROJECT_ID`, `$REGION`, `$TEAM`. No `<your-bucket-here>`.
2. **Every step has a check.** After each step: `✅ **Check:** …` saying exactly what the student
   should see. If they cannot see it, they know instantly.
3. **Nothing is left running.** Every lab ends with a Clean up section: delete jobs, cancel
   subscriptions, drop tables that are not needed later. The shared project has a budget.
4. **Cheap by design.** Follow the cost rules in `PROGRAM.md` §4. Show `bq query --dry_run` before any
   query that scans more than a few MB.
5. **Verify commands against the current docs.** For every product used, fetch the relevant
   `cloud.google.com` page and make sure flags and names still exist in 2026. List the pages you used
   under `## Docs` at the end. If you cannot verify a step, mark it `⚠️ VERIFY-ON-GCP` and add it to
   `TESTING.md` — do not quietly guess.
6. **2026 product names** (see `PROGRAM.md` §5). In commands, the CLI still uses old service names
   (`gcloud composer`, `gcloud dataproc`) — say so in a note so nobody thinks the guide is wrong.
7. **Region** `asia-south1` everywhere, unless the lab explains why not.
8. **No screenshots.** We cannot take real ones, and stale screenshots are worse than none. Describe
   what the Console looks like in words ("left menu → BigQuery → your dataset appears under the
   project"). Use a Mermaid diagram for architecture — GitHub renders it.

## File and folder layout

```
labs/
  README.md                      portal home: the four days, links, setup
  CONVENTIONS.md                 this file
  00-setup/student-setup.md      what a student does once, before Day 1
  00-setup/trainer-setup.md      what the trainer does once, before Day 1
  00-setup/grant-access.sh       reads students.csv, grants roles
  00-setup/students.csv.example
  day1/lab-1.N-slug/             Day 1, shared by both tracks
  de/dayN/lab-N.M-slug/          Data Engineering track, days 2-5  (student-facing ID "DE N.M")
  ml/dayN/lab-N.M-slug/          Machine Learning track, days 2-5  (student-facing ID "ML N.M")
    README.md                    the guide
    solution/                    finished SQL / Python / notebook (students peek if stuck)
  <day folder>/TESTING.md        every command to run on a real project before delivery
  data/                          generated BhookLagi data (do not edit by hand)
  generators/                    stream_orders.py, stream_balls.py, stream_wiki_edits.py
```

## Voice

Warm, direct, a bit funny. Short sentences. Second person ("you"). Emoji as signposts, not decoration.
Never condescending, never "simply" or "just". When something is genuinely hard, say so and tell them
it is normal.

## The shape of a lab

See `LAB-TEMPLATE.md`. Keep to it. Sections in order:

1. Title line with the time/solo/cost/level badges
2. **The story** — two or three sentences, in the BhookLagi world, ending in what they must produce
3. **You will build** — a Mermaid diagram
4. **Before you start** — a checklist of what must already be true
5. **Steps** — numbered, each with commands and a ✅ Check
6. **🧠 Why this matters** — the concept behind the clicking, in four or five lines
7. **🔥 Boss level** — one optional harder task for fast finishers
8. **😵 When it breaks** — a table of error → cause → fix, with at least four real errors
9. **🧹 Clean up**
10. **📌 You can now say** — one line they could put on a CV, and the exam section it maps to
11. **## Docs** — the pages used to verify the commands
