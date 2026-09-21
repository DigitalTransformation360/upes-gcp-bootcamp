# How to write a day deck

A deck is one file in `decks/build/specs/`, exporting `{ meta, slides: [...] }`:
`day1.js` (shared), `de-day2.js … de-day5.js` (Data Engineering), `ml-day2.js … ml-day5.js` (ML).
Build with the spec's file name: `node build.js de-day3`.

meta.footer by track:
- shared: `'Google Cloud Bootcamp · UPES Dehradun × 360 Digital Transformation'`
- DE: `'Google Cloud Data Engineering Track · UPES Dehradun × 360 Digital Transformation'`
- ML: `'Google Cloud ML Engineering Track · UPES Dehradun × 360 Digital Transformation'`

meta.brandLine for every deck: `'UPES Dehradun × 360 Digital Transformation · October 2026'`.
ML recap slides set `examName: 'Google Cloud Professional Machine Learning Engineer'`.
Lab slides use the track prefix in `id`: `'DE 3.2'`, `'ML 3.2'`, and `'1.4'` on Day 1.
Build and preview:

```
cd decks/build
node build.js day2                                      # builds out/_raw/<file>.pptx
powershell -File .\render.ps1 -Name "<file>"            # embeds fonts, exports PNGs + contact sheets
```

Then LOOK at `decks/previews/_sheets/<file>-NN.png`. If text is clipped or a slide feels empty, fix it.

## meta

```js
meta: {
  day: 2,
  file: 'Day2-Build-the-Lake-and-Warehouse',        // output file name, no spaces
  title: 'Build the lake and the warehouse',
  footer: 'Google Cloud Data Engineering Bootcamp · UPES Dehradun × 360 Digital Transformation',
  brandLine: 'UPES Dehradun × 360 Digital Transformation · 1–4 Oct 2026',
}
```

## Every slide

- `type` — one of the layouts below.
- `kicker` — small red label, e.g. `'Session 2 · Concepts'`. Keep under 40 characters.
- `title` — the headline. Under 70 characters.
- `notes` — **required.** Speaker notes for the trainer: what to say, what to ask, what usually goes
  wrong, how long to spend. Two to five sentences. Hinglish is fine here; it never appears on screen.
- `sticker` — optional `{ x, y, text, rotate, fontSize, step }` yellow sticky note, anywhere.
- `source` — optional one-line citation shown small at the bottom of ANY slide, e.g.
  `'Swiggy Bytes engineering blog, 2023 — bytes.swiggy.com/…'`. **Required on every "real company" slide.**
  Keep it under 110 characters.

## The "real company" slide (one per session)

Use `cards` (3 cards: *The problem* · *What they did* · *The Google Cloud idea you just learned*) or
`bullets` with a `side`, plus `source`. Only use a company story you have actually opened and read — the
company's own engineering blog, a Google Cloud customer story, or a conference talk page. Company names in
text only, no logos. If you cannot find a real, public source for a claim, pick a different company or drop
the slide. Never guess what a company uses.
- `reveal: true` — where listed, makes the items appear one click at a time. Use it for lists people
  should guess at first, quizzes, and diagrams you build up. Do not use it on reference slides
  students will photograph.

## Layout catalogue

Text budgets are what fits comfortably. Longer text auto-shrinks, but past the budget it looks bad.

| type | fields | budget |
|---|---|---|
| `cover` | `pill`, `pill2`, `title`, `subtitle`, `icons[6]`, `stickers[2]` | title ≤ 60 chars over ≤ 4 lines, subtitle ≤ 110 |
| `agenda` | `items[]` = `{time, title, sub, lab, kind}`; `kind`: omit, `'break'`, `'lunch'`, `'optional'` | ≤ 9 rows, title ≤ 40, sub ≤ 55 |
| `section` | `num` ('01'), `title`, `subtitle`, `time`, `emoji`, `icons[3]` | title ≤ 34, subtitle ≤ 120 |
| `chat` | `group`, `members`, `messages[]` = `{from, text, time, side:'right'}`, `side` = `{emoji,title,text}` | ≤ 6 messages, ≤ 130 chars each |
| `cards` | `cards[]` = `{emoji|icon, title, text, color, tag}`, `cols`, `bottomNote`, `reveal` | 2–6 cards; title ≤ 22; text ≤ 150 (4 cards) or ≤ 110 (6 cards) |
| `grid` | `items[]` = `{icon|emoji, name, text, highlight}`, `cols` | 4–8 items, name ≤ 22, text ≤ 60 |
| `flow` | `nodes[]` = `{icon|emoji, label, sub, note, hot, badge}`, `edges[]` = `{label, hot}` (one per gap), `caption`, `reveal` | 3–6 nodes, label ≤ 16, sub ≤ 22, edge label ≤ 12, caption ≤ 110 |
| `diagram` | `nodes[]` = `{id, x, y, w, h, icon, label, sub, hot, step}`, `edges[]` = `{from, to, label, hot, dash, step, labelDy}`, `groups[]` = `{x,y,w,h,label,fill}`, `notes2[]`, `stickers[]` | canvas is x 0.6–12.7, y 1.9–6.6; node default 1.75×1.5 (x,y is its centre) |
| `compare` | `cols[]` (2 or 3) = `{emoji, title, sub, points[], mark, color}`, `verdict`, `reveal` | ≤ 5 points, ≤ 60 chars each; verdict ≤ 110 |
| `table` | `columns[]`, `rows[][]`, `note`, `highlight[rowIndex]` | ≤ 4 columns, ≤ 7 rows, cell ≤ 45 chars |
| `stats` | `stats[]` = `{emoji, value, label, sub, color}`, `source` | 2–4 stats; value ≤ 9 chars; label ≤ 26; sub ≤ 120 |
| `code` | `lang` (`sql`\|`python`\|`bash`\|`yaml`), `file`, `code`, `callouts[]` | ≤ 22 lines and ≤ 74 chars per line with callouts; ≤ 26 lines without; ≤ 5 callouts |
| `quiz` | `question`, `options[4]`, `answer` (0-based), `explain` | question ≤ 150, option ≤ 55, explain ≤ 190. Always 4 options. |
| `poll` | `left`/`right` = `{emoji, title, text}`, `answer` | title ≤ 22, text ≤ 90, answer ≤ 130 |
| `meme` | `variant`: `drake` (`no`,`yes`) · `pov` (`text`,`emoji`,`punchline`) · `nobody` (`who`,`text`,`emoji`) · `expectation` (`expectation`,`reality`,`e1`,`e2`) · `flags` (`red[]`,`green[]`) | drake lines ≤ 90; pov text ≤ 90; flags ≤ 4 per side, ≤ 55 chars |
| `lab` | `id`, `title`, `minutes`, `team`, `cost`, `level`, `optional`, `build[]` = `{icon|emoji,label}`, `steps[]`, `done`, `guide` | title ≤ 55; ≤ 5 build icons (label ≤ 12); ≤ 6 steps, ≤ 60 chars; done ≤ 90 |
| `recap` | `points[]`, `exam[]`, `examName`, `next`, `reveal` | ≤ 5 points ≤ 90 chars; ≤ 4 exam lines ≤ 60; next ≤ 120 |
| `chart` | `chartType` (`bar`\|`line`\|`area`\|`pie`), `labels[]`, `series[]` = `{name, values[]}`, `insight` = `{emoji,title,text}`, `source`, `showValue`, `colors[]` | ≤ 12 labels; insight title ≤ 45, text ≤ 160 |
| `statement` | `text`, `highlight` (a phrase inside `text`), `sub`, `emoji`, `dark` | text ≤ 95, sub ≤ 110 |
| `steps` | `steps[]` = `{emoji, title, text}`, `active`, `caption`, `reveal` | 3–5 steps; title ≤ 18; text ≤ 105 |
| `picker` | `rows[]` = `{emoji, scenario, answer, icon, why}` | 3–5 rows; scenario ≤ 85; answer ≤ 30; why ≤ 26 |
| `bullets` | `items[]` = `{emoji|icon, bold, text}` or strings, `side` = `{emoji,title,text,dark}`, `reveal` | 3–5 items; bold + text ≤ 150 together |

## Icon keys (use these instead of emoji when you mean the product)

`bigquery storage pubsub dataflow airflow spark cloudrun functions cloudsql spanner bigtable
firestore datastudio looker agentplatform catalog sdp iam monitoring logging shell compute
workflows scheduler eventarc datastream datafusion billing kms sharing gke build`
ML track: `automl vision translate naturallanguage documentai gpu tpu artifacts recommendations speech`
Tool logos: `python sklearn pandas jupyter pytorch xgboost kubeflow fastapi beam spark airflow docker github`
(use `agentplatform` for Gemini Enterprise Agent Platform — Model Registry, Pipelines, endpoints, Model Garden).
plus logos `beam python github docker 360dt-logo 360dt-icon`.

Anything else is treated as an emoji, which is fine and encouraged for non-product ideas.

## Rules

1. Follow `PROGRAM.md` (session plan, lab IDs, minutes) and `STORY.md` (names, data, numbers) exactly.
2. Use the 2026 product names. First mention on a day: `Managed Service for Apache Airflow (Cloud Composer)`.
3. Never invent a price, quota or limit. Either cite the Google page in `source`, or leave it out.
4. Only quote data numbers that appear in `labs/data/DATA-FACTS.json`.
5. One idea per slide. If a slide needs a paragraph, it is two slides.
6. Rhythm per session: hook → concept → picture → how it breaks → lab. Add one quiz, poll or meme per
   session — that is the "interactive" part, and the reveals are what make it land.
7. Aim for 44–52 slides per day, including one `lab` slide immediately before each lab.
8. End every session with a `lab` slide and every day with a `recap`.
