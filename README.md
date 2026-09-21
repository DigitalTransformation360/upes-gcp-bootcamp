# UPES Dehradun × 360 Digital Transformation — Google Cloud Bootcamp

Five days of Google Cloud, built for ~130 final-year B.Tech students: one shared day, then two
parallel tracks — **Data Engineering** (Professional Data Engineer) and **Machine Learning**
(Professional Machine Learning Engineer). Delivered from October 2026.

Everything is one story: **BhookLagi**, a fictional 10-minute food delivery startup in Dehradun, and
the night the DPL final nearly broke it.

## 👩‍🎓 Students start here → [`labs/README.md`](labs/README.md)

45 hands-on lab guides, each with a solution folder and a harder Boss level. Before Day 1, read
[`labs/00-setup/student-setup.md`](labs/00-setup/student-setup.md).

## 🧑‍🏫 Trainers start here → [`trainer/briefing.md`](trainer/briefing.md)

| | |
|---|---|
| [`trainer/`](trainer/) | Briefing, run of show per track, quiz key, capstone judging, feedback form |
| [`labs/00-setup/`](labs/00-setup/) | Project provisioning, `grant-access.sh`, student pre-work |
| [`labs/TESTING-PLAN.md`](labs/TESTING-PLAN.md) | The order to test everything in before delivery |

## What is in this repo

| Folder | What it holds |
|---|---|
| `labs/` | The 45 lab guides, the BhookLagi dataset and the stream generators |
| `decks/out/` | Nine PowerPoint decks (~52 slides each, speaker notes on every slide) |
| `decks/build/` | The deck source: one JS spec per deck, the layout kit, fonts and icons |
| `trainer/` | The trainer pack |
| `toc/` | The course outline PDF shared with UPES |
| `data-gen/` | The generators that produced the BhookLagi dataset |
| `PROGRAM.md` | The master plan every deck and lab follows |
| `STORY.md` | The BhookLagi world, the cast and the naming conventions |

## Rebuilding the decks

```bash
cd decks/build
npm install
node build.js ml-day3                       # writes decks/out/_raw/<name>.pptx
./render.ps1 -Name ML-Day3-Notebooks-AutoML-Ready-AI   # embeds fonts, exports PNGs (Windows + PowerPoint)
```

Slide PNGs (`decks/previews/`) are not committed — they are 110 MB and `render.ps1` regenerates them.

## Credits and honesty

- **BhookLagi, the DPL, and everyone in this story are invented** for this bootcamp, and the order
  data is generated. Nothing here is a real company's data.
- Real public datasets used in bonus labs are credited in the lab that uses them: Uttarakhand
  rainfall (data.gov.in) and the live Wikimedia edit stream.
- No copyrighted images, memes, logos or real cricket data. Fonts are Poppins and JetBrains Mono,
  both SIL Open Font License (licences in `decks/assets/fonts/`).
- Product names follow Google's 2026 naming; the CLIs and SDKs still use the older ones, and the
  guides say so where it matters.

Built by [360 Digital Transformation](https://360digitaltransformation.com), an Authorized Training
Partner, for UPES Dehradun.
