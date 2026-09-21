# The story, the cast and the data

Everything in the bootcamp hangs on one story. Decks and labs must use these names, spellings and
column names exactly.

---

## 1. The story

**BhookLagi** is a *fictional* 10-minute food delivery startup in Dehradun. Students join on day one as
its first data engineering interns. Across four days they build BhookLagi's data platform, and on the
last evening the platform has to survive the **DPL final** â€” the night when everyone in Doon orders
food between overs.

Two lines that must appear on the first story slide of Day 1 and in every lab guide's header block:

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

**The five-day arc.** Day 1 everyone joins BhookLagi together. From Day 2 the data engineers and the ML
engineers work on different parts of the same company.

| Day | Data Engineering interns | ML engineering interns |
|---|---|---|
| 1 (shared) | "We have data everywhere and no idea what it says." â†’ a bucket, a BigQuery table, a dashboard, a first prediction | same |
| 2 | "Our files are a mess." â†’ a zoned lake and a loaded warehouse | "Can we predict delivery times?" â†’ four BigQuery ML models |
| 3 | "Reports are slow and cost a bomb." â†’ partitioned, cleaned, quality-checked gold tables | "Can we do better than SQL?" â†’ notebooks, experiments, AutoML, ready-made AI |
| 4 | "Tonight is the DPL final. We need to see orders *now*." â†’ Pub/Sub, live tables, Beam, an auto-loader | "Ship it." â†’ a registered model, live on Cloud Run, a pipeline that retrains it |
| 5 | "Make it run by itself and keep customers safe." â†’ Airflow, PII masking, monitoring, the War Room capstone | "Customers want answers, and the model broke on match night." â†’ the Gemini support bot, guardrails, drift, the BhookLagi AI capstone |

## 2. Cast (use these names and roles)

| Name | Role | Voice |
|---|---|---|
| **Kabir** | Founder/CEO | Panics in the group chat, asks for numbers "right now" |
| **Riya** | CTO | Calm, technical, sets the constraints ("keep it under â‚¹500 a day") |
| **Tanya** | Head of city ops | Cares about riders and areas, not about SQL |
| **you** | The new data engineering intern | The student |
| **Sameer** | Business analyst | Asks for "just one more column" |

## 3. The DPL (fictional league)

Doon Premier League. Six teams, all invented:
**Doon Dragons Â· Mussoorie Mist Â· Rishikesh Rafters Â· Haridwar Hurricanes Â· Nainital Knights Â· Roorkee Rockets**

The final is **Doon Dragons vs Mussoorie Mist, 31 May 2026, 7:30 PM IST**. Player names in the ball
events are invented too. Never use IPL, a real team, a real player or real ball-by-ball data.

**The hook that makes streaming click:** every six hit in the final is followed, within about 90
seconds, by a spike in orders. Students can see that correlation in their own pipeline by the end of
Day 3.

## 4. Areas of Dehradun used in the data

Real place names (fine to use), fictional restaurants inside them:
Rajpur Road Â· Clock Tower Â· Bidholi (the UPES campus side) Â· Prem Nagar Â· Clement Town Â· Sahastradhara
Road Â· Ballupur Â· Jakhan Â· Race Course Â· ISBT Â· Patel Nagar Â· Dalanwala

## 5. Generated datasets (`labs/data/`, built by `data-gen/generate.js`, seed fixed)

All files are deterministic: the same seed always produces the same rows, so every screenshot,
number and expected result in a lab guide stays true.

| File | Rows | Columns |
|---|---|---|
| `restaurants.csv` | 120 | `restaurant_id,name,area,cuisine,rating,is_veg_only,avg_prep_min,lat,lng,partner_since` |
| `menu_items.csv` | 897 | `item_id,restaurant_id,item_name,category,price,is_veg,spice_level` |
| `customers.csv` | 6,000 | `customer_id,name,phone,email,area,joined_on,upi_id,app_version` |
| `DATA-FACTS.json` | â€” | the measured facts below, rewritten every time the data is generated |
| `reviews.csv` *(ML track)* | 4,000 | `review_id,order_id,customer_id,restaurant_id,rating,review_text,language,created_ts` â€” English and Hinglish, tied to real order ratings |
| `helpcenter/*.md` *(ML track)* | 12 articles | BhookLagi's fictional help centre (late delivery credits, refunds, promo codes, match nights, payments, privacyâ€¦) â€” the knowledge base for the support bot |
| `menu-cards/*.png` *(ML track)* | 6 images | menu cards for the OCR lab: four in English, two in **Hindi** (`menu-05-hi-â€¦`, `menu-06-hi-â€¦`) |
| `DATA-FACTS-ML.json` | â€” | measured facts for the ML files (made by `data-gen/generate-ml.js`, which never touches the core files) |
| `riders.csv` | 400 | `rider_id,name,phone,vehicle,zone,joined_on,rating` |
| `orders/orders_YYYY-MM-DD.csv` (31 files, May 2026) | 78,764 total | `order_id,order_ts,customer_id,restaurant_id,area,item_count,amount,payment_method,promo_code,rider_id,promised_min,delivered_min,is_late,rating,channel` |
| `orders_nested.ndjson` | last 10 days | same fields plus `items[]` = `{item_id,item_name,qty,price}` |
| `orders_dirty.csv` | ~2,700 | deliberately broken rows for the cleaning lab: duplicate `order_id`s, blank areas, negative amounts, `NA` ratings, two date formats, lowercase payment methods |
| `matches.csv` | 8 | `match_id,match_date,venue,home_team,away_team,start_ts,winner` |
| `ball_events.ndjson` | 240 | `match_id,innings,over,ball,batter,bowler,runs,is_four,is_six,is_wicket,event_ts` |
| `menu_updates.csv` | 60 | a partner's price update file, for the event-driven lab |

**Facts, measured from the generated files** (`labs/data/DATA-FACTS.json` is regenerated with the data â€”
never quote a number that is not in there):

- Orders run from **1â€“31 May 2026**. **78,764** orders, 8 DPL match days, the **final on 31 May**.
- A normal evening peaks at **254 orders/hour**; final night peaks at **1,212 orders/hour**.
- Final night: **5,200** orders; the final has **27 sixes** across **240** balls.
- **Rajpur Road** is the busiest area (13,235 orders); **Bidholi** goes from **13.3%** of orders on a
  normal day to **19.9%** on final night â€” the campus crowd.
- Payment mix: **UPI 62%**, card 18%, wallet 12%, cash on delivery 8%.
- Late deliveries: **19.2%** overall, **29.2%** on final night.
- Total order value for the month: about **â‚¹3.96 crore**.

**ML-track facts** (`labs/data/DATA-FACTS-ML.json`):

- **4,000** text reviews, **34.4%** in Hinglish. Ratings run 2â€“5 (the core data has no 1-star orders):
  2â˜… 250 Â· 3â˜… 247 Â· 4â˜… 1,851 Â· 5â˜… 1,652 â€” so "negative" reviews are rare, which is itself a lesson in
  class imbalance.
- **12** help-centre articles. Key fictional policies the bot must get right: orders more than 10 minutes late
  get â‚¹29 in credits automatically; free cancellation within 60 seconds; promo codes DOON50 / MATCHDAY /
  FIRST100 / BIDHOLI20 with the rules in `promo-codes.md`; no surge pricing on match nights; BhookLagi never
  asks for a PIN or OTP.
- **The drift story for ML Day 5:** final night has about 4.5Ã— a normal evening's peak volume (1,212 vs 254
  orders/hour) and deliveries run longer (29.2% late vs 19.2% overall). A delivery-time model trained on
  normal days will be measurably worse on 31 May â€” students measure exactly how much in their own lab.

Personal data is fake by construction: emails end in `@example.com`, UPI IDs in `@bhookpay`, phone
numbers are random 10-digit numbers starting 6â€“9. Labs must still treat them as if they were real â€”
that is the point of the Day 4 governance lab.

## 6. Real public data we use (credit it every time)

| Where | Dataset | Credit line |
|---|---|---|
| Lab 1.5 | `bigquery-public-data.google_trends.international_top_rising_terms` | "Data source: Google Trends" |
| Lab 2.5 | IMD sub-divisional rainfall 1901â€“2017 (Uttarakhand) via data.gov.in | "Source: data.gov.in Â· Government Open Data Licence â€“ India" |
| Lab 3.5 | Wikimedia EventStreams `recentchange` | "Source: Wikimedia Foundation EventStreams" (a descriptive User-Agent is required) |
| Day 1 slides | Anything else public | Only with a link on the slide |

June 2013 in the rainfall data (488.9 mm in Uttarakhand, about three times the June average) is the
month of the Kedarnath disaster. Handle it as a data-for-good moment: say plainly that the anomaly is
a real event that killed thousands, and that spotting anomalies early is part of why this work matters.
No jokes, no emoji on that slide.

## 7. Naming (labs and decks must match)

```
$ME                     lowercase roll number, e.g. r0000001
project                 upes-de-lab-2026 (set by trainer; labs read it from $PROJECT_ID)
region                  asia-south1
dataset                 bhooklagi_$ME              shared read-only: shared
buckets                 upes-de-$ME-raw, upes-de-$ME-clean     shared: upes-de-shared
tables (gold)           orders, orders_clean, restaurant_leaderboard, area_demand, orders_live
topics                  orders-live-$ME, ball-events-$ME       subs: <topic>-sub, <topic>-bq
function                auto-loader-$ME
airflow DAG             payouts_$ME.py
Beam job                orders-per-over-$TEAM
ML models (BigQuery)    bhooklagi_$ME.eta_model, late_model, customer_tribes, match_forecast
ML (Agent Platform)     display names prefixed $ME-, e.g. $ME-eta-sklearn
Cloud Run service       eta-api-$ME
support bot notebook    support_bot_$ME.ipynb
```

## 8. Where things live

```
decks:  specs/day1.js (shared) Â· specs/de-day2..de-day5.js Â· specs/ml-day2..ml-day5.js
labs:   labs/day1/lab-1.N-slug/ Â· labs/de/dayN/lab-N.M-slug/ Â· labs/ml/dayN/lab-N.M-slug/
lab IDs are written "DE 3.2" and "ML 3.2" everywhere a student sees them; Day 1 labs are "1.1"â€¦"1.5"
```
