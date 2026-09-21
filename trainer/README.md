# Trainer pack

Everything the people in the room need. Read [`briefing.md`](briefing.md) first — it is the only one
that is compulsory.

| File | What it is | When you need it |
|---|---|---|
| [`briefing.md`](briefing.md) | Audience, level, tone, the non-negotiables, the money rules, what to do when something breaks | Before Day 1, everyone |
| [`run-of-show-de.md`](run-of-show-de.md) | Data Engineering: day by day, session by session, with the traps | Every morning, DE trainers |
| [`run-of-show-ml.md`](run-of-show-ml.md) | Machine Learning: same, plus the PMLE mapping | Every morning, ML trainer |
| [`quiz-answers.md`](quiz-answers.md) | Every quiz and poll in the nine decks, with the answer and the "why" | Prep, and during the wrap |
| [`score-sheets.md`](score-sheets.md) | How the Day 5 capstones are judged, plus a class tracker | Day 5 afternoon |
| [`feedback-form.md`](feedback-form.md) | The Day 1 pulse check and the Day 5 form, and what we do with them | Day 1 evening, Day 5 wrap |

Not in this folder, because it belongs with the labs:

- **Provisioning:** `labs/00-setup/trainer-setup.md` and `grant-access.sh`
- **Per-day test checklists:** `labs/<track>/<day>/TESTING.md` — run these on the real project before delivery
- **The order to test in:** `labs/TESTING-PLAN.md` — what to run first, and what has a lead time
- **Capstone rubrics:** in each capstone's `solution/judge-score-sheet.md`

## Regenerating the quiz key

`quiz-answers.md` is generated from the deck specs so it can never drift from the slides. After any
change to a quiz or poll:

```bash
node trainer/build-quiz-key.js
```

Do not edit `quiz-answers.md` by hand.
