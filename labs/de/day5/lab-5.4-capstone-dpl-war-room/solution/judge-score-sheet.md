# DE 5.4 — DPL War Room · Judge's score sheet

One sheet per team. Print it or copy the table into a spreadsheet. Score what you **see working**,
not what the team says it would do with more time. Tier (Chai / Masala / Tandoori) does not change
the maximum: a clean Chai build can score 20/20.

**Team:** ______________ **Captain:** ______________ **Tier:** ☐ Chai ☐ Masala ☐ Tandoori
**Judge:** ______________ **Demo time:** ___ min ___ s

| # | Area | Max | What full marks looks like | What partial marks looks like | Score |
|---|---|---|---|---|---|
| 1 | Live + batch ingestion | 4 | Row counts shown for both: history (78,764 if all 31 files) and live (grew during the demo or the replay) | 3 = live "simulated" by a batch load of 31 May · 2 = only one of live/batch · 0 = neither | |
| 2 | Gold tables | 3 | ≥ 2 gold tables with names and columns Kabir understands; built from both sources | 2 = two tables from one source · 1 = one table · 0 = raw tables only | |
| 3 | Automation | 3 | Runs with no human; a real run shown (scheduled-query run history, Workflow execution, Airflow graph) | 2 = configured but never ran · 1 = a script someone runs by hand · 0 = none | |
| 4 | Protection | 3 | A query *proves* it: masked columns, rows filtered for a manager, or an SDP findings table | 2 = built but not demonstrated · 1 = explained only · 0 = none — or real-looking PII on the dashboard | |
| 5 | Dashboard | 3 | Answers "which areas are melting?" within 10 seconds of looking; readable labels | 2 = right data, hard to read · 1 = a table dump · 0 = none | |
| 6 | Cost awareness | 2 | States bytes/GiB billed today (from INFORMATION_SCHEMA) and one concrete saving (partitioning, named columns, dry run, `--limit`) | 1 = one of the two | |
| 7 | Demo + teamwork | 2 | ≤ 3:00, everyone speaks, honest about what broke and how they fixed it | 1 = over time, or one person did all the talking | |
| — | Clean-up deduction | −2 | — | −2 if the subscription, a replay, a schedule or a workflow is still running at the end of the Wrap session | |
| | **Total** | **20** | | | **/20** |

## Questions to ask (pick one or two; 1 minute)

- "If the replay ran for a year, which of your queries gets expensive first, and what would you change?"
- "Your scheduled query / DAG fails at 2 AM. Who finds out, and how?"
- "Sameer wants phone numbers for a promo SMS. What do you say, and what do you build?"
- "Why is this a BigQuery subscription and not a Dataflow job?" (Good answer: no transformation
  needed on the way in, fewer moving parts, cheaper to run; Dataflow when you must window, enrich or clean in flight.)
- Tandoori: "Is the six-then-spike correlation or causation? How would you tell?"

## Tie-breakers (in order)

1. Higher score on row 1 + row 3 (it works, and it runs by itself).
2. Lower GiB billed.
3. Better answer to the judges' question.

## Awards (optional, for fun)

- 🏆 **War Room Champions** — top score
- 🧊 **Coolest Under Pressure** — best recovery from a broken pipeline
- 💸 **Kanjoos Award** — lowest bytes billed for a full build
- 🌶️ **Tandoori Tamer** — best six-then-spike chart
