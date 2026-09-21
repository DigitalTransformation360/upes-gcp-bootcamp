# Where we are — 21 Sep 2026

Content deadline **25 Sep**, delivery from **1 Oct**.

## Done

**Decks — all 9 built and rendered** (`decks/out/`, 51–52 slides each, speaker notes on every slide,
fonts embedded, 360DT + Authorized Training Partner branding throughout).
Re-rendered 21 Sep: `DE-Day2`, `ML-Day2`, `ML-Day3`, `ML-Day5`. The other five are from 18 Sep.

**Labs — all 45 guides written** and now committed: Day 1, DE Days 2–5, ML Days 2–5, each with a
`solution/` folder except ML 4.1, 4.3 and 4.5. `TESTING.md` exists for all nine days.

**Setup and trainer pack — written 21 Sep:**
`labs/00-setup/student-setup.md`, `trainer-setup.md` (rewritten for five days and both tracks),
`grant-access.sh` (track column + the ML roles), `labs/README.md` (the student portal),
`labs/TESTING-PLAN.md`, and `trainer/` (briefing, run of show per track, generated quiz key,
score sheets, feedback form).

**Consistency pass done 21 Sep:**
- All `guide:` paths in the deck specs now resolve to real lab folders (5 were wrong).
- ML Day 3 deck now teaches free Colab for the labs and Colab Enterprise/Workbench as exam topics.
- ML Day 3 deck menu-card path is `gs://upes-de-shared/bhooklagi/menu-cards/`.
- ML Day 5 deck uses `eta_model` / `eta_features`, matching the guides.
- ML Day 2 deck now matches its own labs: `order_features`, `eta_model_linear` (linear) and
  `eta_model` (boosted tree) — the deck had the two model names the other way round.
- ML Day 4's feature table renamed `eta_training_set`. It was `eta_features`, which collided with
  the view ML 5.3 creates under that name — `CREATE OR REPLACE VIEW` would have failed on Day 5.

**Git:** the whole workshop is one repo now, with the lab repo's history grafted under `labs/`.
(The old `DT-CultureTech/upes-gcp-bootcamp-labs` never existed — that push never happened.)

## Next steps (in order)

1. 🔴 **Test on a real project.** Nothing here has been run against Google Cloud; `gcloud` is not
   installed locally. `labs/TESTING-PLAN.md` is the order to do it in, with the lead-time items
   (Dataflow quota, AutoML model, Experiments warm-up) called out. This is the critical path.
2. Solution folders for ML 4.1, ML 4.3 and ML 4.5.
3. ML Day 4 and Day 5 decks are light on interaction (3 quizzes / 2 quizzes, no polls). Either add
   slides or use the fallback beats noted in `trainer/run-of-show-ml.md`.
4. Decide the ₹ cost badges on lab headers: they are estimates, and PROGRAM.md §7 rule 2 forbids
   invented numbers. Either verify them during testing or reword to "a few rupees" style.
5. Re-render the five decks not rebuilt on 21 Sep if their specs change again.
6. Independent slide-by-slide review of all nine decks — never done.
