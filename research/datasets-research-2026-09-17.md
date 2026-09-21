# GCP Data Engineering for Beginners (UPES Dehradun): dataset research

Prepared 17 Sep 2026 for 360 Digital Transformation. Scope: real-life, India-relatable datasets and live feeds for labs on Cloud Storage, BigQuery, Pub/Sub, Dataflow, Composer/Airflow, Cloud Run functions and Looker Studio.

## How to read the status labels

- **VERIFIED**: checked on 17 Sep 2026 against a primary source (official docs, licence page) or by a live call or download.
- **PARTLY VERIFIED**: the dataset exists per official docs, but at least one attribute (freshness, row count, licence detail) could not be confirmed.
- **UNVERIFIED**: could not be confirmed. Do not rely on it without checking.

**Main limit of this research:** there was no Google Cloud login, so BigQuery tables could not be queried. Row counts and "last modified" dates for `bigquery-public-data` tables come from official docs or secondary sources. Section 7 has a zero-cost freshness-check SQL pack to run in the sandbox before the workshop.

---

## 0. Key findings

1. **Best India-first sources, all verified live or downloaded today:**
   - Cricsheet IPL ball-by-ball: 2008 to the 31 May 2026 final, 1,243 matches, 295,732 deliveries.
   - data.gov.in real-time AQI: 504 CPCB stations, including *Doon University, Dehradun*.
   - IMD Uttarakhand rainfall, 1901–2017.
   - Indian Railways timetable: 186,124 stop rows, 38 of them at Dehradun (DDN).
2. **Best no-credit-card (BigQuery sandbox) sources with an India angle:**
   - Google Trends International. The official docs show **India = 36 regions**, which matches 28 states + 8 UTs.
   - PyPI downloads, with `country_code = 'IN'`. The feed is still active: PyPI changed its counting on 24 Aug 2026.
   - GDELT events: the feed is live every 15 minutes; 86 of 1,526 events in one 15-minute file were in India.
   - Wikipedia pageviews: the 2025 table appears in current docs, and the data is CC0.
3. **Best live feeds for Pub/Sub:**
   - data.gov.in AQI (hourly poll)
   - Wikimedia EventStreams (about 37 edits/second)
   - USGS earthquakes (updated every minute)
   - GDELT 15-minute files
   - GitHub events API (warning: latency is 30 s to 6 h)
   - Google's `taxirides-realtime` topic (still documented; its live status is unverified)
4. **Retired or stale sources:**
   - **NOAA GSOD reached end of life on 29 Aug 2025.** The Dehradun station 421110 has its last day on 24 Aug 2025.
   - `covid19_open_data` has been frozen since 15 Sep 2022.
   - `geo_openstreetmap` has not been updated since Nov 2021.
   - `stackoverflow` has been frozen since about Nov 2022.
   - `openaq.global_air_quality` holds only the latest snapshot and is probably stale.
5. **Licence traps:**
   - OpenSky Network: any for-profit use needs a written licence.
   - CricketData.org free plan and Cricbuzz: non-commercial use only.
   - Open-Meteo free API: non-commercial use only.
   - Zomato, Swiggy and Flipkart terms ban scraping, which taints the Kaggle datasets built from them.
   - YouTube API policies: 30-day storage limit and a ban on aggregation.
   - Spotify policy bans any analysis of its content.
   - NOAA GSOD non-US data carries a WMO Resolution 40 note ("research, education, and other non-commercial activities").
6. **Cricsheet licence nuance.** ODC-By 1.0 (commercial use OK with attribution) is stated on the Cricsheet *Register* page. The match-data download pages carry no licence text. The README inside `ipl_csv2.zip` still says the licence is undecided and lists "you can't just take data and sell it". Attribute always, and get written confirmation before a paid cohort.
7. **Access constraints (official docs, updated 15 Sep 2026):**
   - The BigQuery sandbox needs no card, but has no streaming, no DML and no Data Transfer Service, and tables expire after 60 days.
   - The Free Trial needs a card or other payment method. The Free Tier needs a billing account.
   - So Pub/Sub, Dataflow, Composer and Cloud Run labs need a billed project; one owned by the trainer, with student IAM access, is a suggested option.
8. **No cricket, YouTube or India-specific dataset exists in `bigquery-public-data`.** India appears only as rows in global datasets. One search-engine summary claimed a `youtube.trending_videos` table, but no primary source backs it, so treat it as non-existent.

---

## 1. Ranked top-12 shortlist

| # | Dataset | ID / URL | Licence / terms | India angle | "Wow" demo idea | Status |
|---|---|---|---|---|---|---|
| 1 | **Cricsheet IPL ball-by-ball** | `https://cricsheet.org/downloads/ipl_csv2.zip` (6.8 MB; contains `all_matches.csv` 45.5 MB) · `ipl_json.zip` (5.2 MB) | ODC-By 1.0 per Cricsheet Register page; attribution required; see nuance in 3.1 | All IPL 2008–2026: 1,243 matches, 295,732 deliveries, Indian venues | Sixes per match went from **10.7 (2008) to 19.3 (2026)**; run rate 8.31 to 9.88. Replay the 2026 final (RCB beat GT by 5 wickets, Ahmedabad) ball by ball into Pub/Sub as a live scoreboard | Data **VERIFIED** (downloaded, Last-Modified 11 Jun 2026); licence **PARTLY VERIFIED** |
| 2 | **data.gov.in Real-time AQI (CPCB)** | API `https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69` (free API key) | GODL-India: commercial and non-commercial use, attribution statement required | 504 stations, 267 cities, 31 states/UTs; Uttarakhand: Doon University Dehradun, Rishikesh, Kashipur; 44 Delhi stations with PM2.5 | Hourly "Dehradun vs Delhi" race. At 21:00 IST on 17 Sep 2026, PM2.5 index: Dehradun 57, Delhi mean 78, Panipat 191 | **VERIFIED** live (3,528 records, updated 2026-09-17T16:02Z) |
| 3 | **Google Trends International** | `bigquery-public-data.google_trends.international_top_terms`, `...international_top_rising_terms` | "You can use any information from Google Trends, subject to the Google Terms of Service"; cite "Data source: Google Trends" | IN = 36 regions (official docs sample output), so Uttarakhand is expected | "What is Uttarakhand searching that Kerala isn't?" Each daily set expires after 30 days, which gives a real reason to build a snapshot pipeline | **PARTLY VERIFIED** (docs updated 16 Sep 2026; today's partition not queried) |
| 4 | **IMD sub-divisional monthly rainfall 1901–2017** | data.gov.in resource `8e0bd482-4aba-4d99-9cb9-ff124f6f1c2f` | GODL-India | 36 sub-divisions, 4,188 rows; Uttarakhand has 117 years | **June 2013 Uttarakhand rain = 488.9 mm**, the highest June in 117 years and 3x the June mean of 162.8 mm (the Kedarnath flood month) | **VERIFIED** (API, 17 Sep 2026); static, last updated 2019 |
| 5 | **Wikimedia EventStreams (recentchange)** | SSE `https://stream.wikimedia.org/v2/stream/recentchange` | Wikimedia Terms of Use and API Usage Guidelines; descriptive User-Agent required; edit text is user content (CC BY-SA) | Hindi, Bengali and Telugu wiki edits; English articles on India (Indic edits are rare: 2 in 40 s) | Live "the world is editing Wikipedia" ticker at about **37 edits/s**; bots vs humans (99 of 227 were bots) | **VERIFIED** live |
| 6 | **Wikipedia pageviews** | REST `https://wikimedia.org/api/rest_v1/metrics/pageviews/top/hi.wikipedia/all-access/YYYY/MM/DD` · BigQuery `bigquery-public-data.wikipedia.pageviews_2025` | **CC0 1.0** (Analytics API access policy); User-Agent required | `hi`, `ta`, `bn`, `mr` wikis | On 15 Sep 2026 Hindi Wikipedia's #3 article was **अभियन्ता दिवस (Engineers' Day)** and #7 was हिन्दी दिवस | API **VERIFIED**; BigQuery 2025 table in docs; `pageviews_2026` **UNVERIFIED** |
| 7 | **GDELT 2.0 Events** | `gdelt-bq.gdeltv2.events_partitioned` (filter `_PARTITIONTIME`) · 15-min files via `http://data.gdeltproject.org/gdeltv2/lastupdate.txt` | "unlimited and unrestricted use for any academic, commercial, or governmental use"; must cite GDELT with a link | 86 of 1,526 events in the 16:45 UTC file on 17 Sep 2026 were in India (Delhi, Guwahati, Hyderabad…) | "Map India's news events from the last 15 minutes" | Source **VERIFIED** live; BigQuery freshness **UNVERIFIED** |
| 8 | **PyPI downloads** | `bigquery-public-data.pypi.file_downloads` | CC BY 4.0 (PyPI docs) | `country_code = 'IN'` | "Top Python packages downloaded from India yesterday, vs the US" | **PARTLY VERIFIED** (docs; `country_code` confirmed in linehaul code; PyPI blog of 31 Aug 2026 confirms it is live). **Very large table**; see cost note in 2.1 |
| 9 | **USGS earthquake GeoJSON feeds** | `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_hour.geojson` (also `_day`, `_week`, `_month`, `2.5_month`…) | USGS-authored data is U.S. public domain; credit USGS | Himalayan belt | "Quakes within 300 km of Dehradun" using BigQuery GEOGRAPHY: M4.0 near Sarahan, HP (139 km, 26 Aug 2026) and M5.1 NE of Joshimath across the border (251 km, 3 Sep 2026) | **VERIFIED** live (updated every minute) |
| 10 | **Indian Railways timetable (as on 01.11.2017)** | data.gov.in resource `13051d52-05c2-4130-9e7b-891bdde84076` (CSV `Train_details_22122017.csv`) | GODL-India | 186,124 stop rows; 38 DDN stops (12017/12018 Shatabdi, 13009/13010 Doon Express, 22659 Kochuveli–Dehradun…) | Graph of "every train that reaches Dehradun" plus a synthetic live-delay stream on real routes | **VERIFIED** (API); static 2017; no official live-delay feed |
| 11 | **Overture Maps Places** | `bigquery-public-data.overture_maps.place` | Places: CDLA-Permissive-2.0 / Apache-2.0 (Foursquare, keep the copyright notice) / CC0; other themes ODbL | Global POIs, so Dehradun restaurants and cafés are expected | "Cafés within 3 km of campus" feeding a Swiggy-style synthetic order stream | **PARTLY VERIFIED** (Overture docs; India row counts **UNVERIFIED**) |
| 12 | **GH Archive / GitHub events** | BigQuery `githubarchive.day.YYYYMMDD` · hourly files `https://data.gharchive.org/YYYY-MM-DD-H.json.gz` · live `https://api.github.com/events` | GH Archive code is MIT; no explicit data licence; GitHub terms say API collection is not "scraping"; no spam or selling of personal info | Weak: no location field (join to repos about India or Indian orgs) | "Which language gets the most stars in the last hour?" | Hourly files **VERIFIED** (17 Sep 2026 13:00 UTC, 23 MB); API live (60 req/h unauthenticated); BigQuery freshness **UNVERIFIED** |

**Honourable mentions:**
- `projects/pubsub-public-data/topics/taxirides-realtime`: zero-setup Dataflow demo, but NYC data.
- `bigquery-public-data.thelook_ecommerce`: synthetic, good for SQL and dashboards, no India.
- NASA POWER daily point API: Dehradun temperature, no key, live to 14 Sep 2026; explicit licence **UNVERIFIED**.
- data.gov.in UPI aggregate tables (GODL).
- OpenAQ API v3 for air-quality backfill (key required; per-provider licences).
- A Faker `en_IN`/`hi_IN` synthetic generator (MIT).

---

## 2. "Do not use" list, with reasons

| Source | Why not |
|---|---|
| **OpenSky Network API** | Terms: "Any use by a for-profit or commercial entity … requires a written license from OpenSky Network, regardless of purpose." |
| **CricketData.org (CricAPI) free plan, Cricbuzz, ESPNcricinfo scraping** | CricketData: "Any use for which you receive any remuneration … is a commercial use"; free access is for personal, non-commercial use. Cricbuzz grants use "for non‑commercial use only and private viewing only". The ESPNcricinfo terms page blocked our fetcher (**UNVERIFIED**). Use a **Cricsheet replay** instead. |
| **Kaggle Zomato / Swiggy / Flipkart datasets** | Kaggle pages are JS/CAPTCHA-protected, so their licence labels can't be verified. The source platforms' terms ban scraping: Zomato forbids access "through any automated means (including use of scripts or web crawlers)"; Swiggy and Flipkart forbid any "deep-link", "page-scrape", "robot", "spider". |
| **Open-Meteo free API** | "You may only use the free API services for non-commercial purposes." A paid workshop needs a subscription (or written OK). |
| **YouTube Data API as a warehouse source** | Developer policies: stored data must be deleted or refreshed after 30 days; "Do not aggregate API Data" across content owners. Also, the `mostPopular` chart no longer reflects "Trending Now" (changed 21 Jul 2025). |
| **Spotify Web API** | "Do not analyze the Spotify Content … creating new or derived listenership metrics". |
| **`bigquery-public-data.openaq.global_air_quality`** | Latest-value snapshot only (no history). Freshness **UNVERIFIED** and probably stale: OpenAQ's v1/v2 API was retired 31 Jan 2025, and OpenAQ's docs now mention only the AWS archive. Use the data.gov.in live AQI API. |
| **`bigquery-public-data.noaa_gsod` as "current weather"** | NCEI: GSOD "reached end of life on August 29, and will receive no further updates". Its readme's WMO Resolution 40 note says the data is "intended for free and unrestricted use in research, education, and other non-commercial activities", and that for non-US locations "the data or any derived product shall not be provided to other users or be used for the re-export of commercial services". Use it for in-class history only; never redistribute. |
| **`covid19_open_data`, `geo_openstreetmap`, `stackoverflow`** | All frozen: Sep 2022, Nov 2021 and about Nov 2022 respectively. They kill the "live" feel; OSM is also ODbL share-alike. |
| **Unofficial Indian Railways live APIs (RapidAPI, indianrailapi.com, RailRadar) and scraping npci.org.in** | Unclear provenance and terms. NPCI blocked our fetcher (Akamai 403) and its terms are **UNVERIFIED**. Use data.gov.in timetable and UPI tables (GODL) plus synthetic streams. |
| **PaySim (Kaggle) and `datameet/railways`** | PaySim's licence label is unverifiable (its simulator code is GPL-3.0). datameet claims CC0, but it is a 2016 gathering of unverified provenance. |

---

## 3. Five lab storylines (GCS → BigQuery → Pub/Sub/Dataflow → Airflow → dashboard)

Each storyline has a **no-card path**: BigQuery sandbox plus Looker Studio only. The streaming stages need a billed project (see 5.4).

### Storyline 1: "IPL Match-Day War Room" (Cricsheet)
- **GCS:** land `ipl_csv2.zip` and the unzipped `all_matches.csv` under `gs://<bucket>/raw/cricsheet/ipl/load_date=2026-06-11/`. Keep versioning on to show a data refresh.
- **BigQuery:**
  - Load `all_matches.csv` (autodetect first, then an explicit schema) into `deliveries`, then derive `matches` and `over_summary`.
  - SQL "wow" moments: sixes per match by season (10.7 → 19.3); death-over economy leaderboard; does winning the toss win the match?
- **Pub/Sub + Dataflow:**
  - A Cloud Run job "ball-replayer" publishes each delivery of the 2026 final (match 1535465) to topic `ipl-balls` every 2 s.
  - Start with the Google-provided Pub/Sub → BigQuery Dataflow template, then graduate to a Beam pipeline with 1-over windows (run rate, boundary alerts, required run rate).
- **Airflow/Composer:** daily DAG that HEADs `ipl_csv2.zip`; if `Last-Modified` changed, it downloads to GCS, loads to BigQuery, runs data-quality checks (balls per innings, no negative runs), and rebuilds the aggregates.
- **Dashboard:** Looker Studio live scoreboard (auto-refresh) plus an "Evolution of IPL batting 2008–2026" page.
- **No-card path:** upload `all_matches.csv` directly in the console. It is 45.5 MB, under the 100 MB local-file limit.
- **Credit slide:** "Data: Cricsheet (cricsheet.org), ODC-By 1.0".

### Storyline 2: "Doon Air Watch" (CPCB live AQI + IMD rainfall)
- **Cloud Run + Pub/Sub:**
  - Cloud Scheduler triggers an hourly Cloud Run function that calls the data.gov.in AQI API (student key in Secret Manager).
  - The function writes raw JSON to `gs://…/raw/aqi/dt=…/hr=…/`, then publishes one message per station-pollutant to `aqi-readings`.
- **Dataflow:** turn `"NA"` into NULL; dedupe on (station, pollutant, last_update); pivot to one row per station-hour; flag hour-on-hour spikes. Write to `aqi_hourly`, partitioned by date and clustered by state and city.
- **BigQuery context:**
  - Join with IMD Uttarakhand rainfall (1901–2017, GODL): "is June 2013 the outlier?"
  - Optionally join with NOAA GSOD Dehradun history (in-class only; WMO note).
- **Airflow:** daily `aqi_daily` build; data-quality alert when a station misses more than 3 hours; "Dehradun vs Delhi" summary table.
- **Dashboard:** map of 504 stations (lat/long are in the feed), Dehradun vs Delhi vs Rishikesh lines, and a data-quality panel.
- **Teaching hook:**
  - At 21:00 IST on 17 Sep 2026 Rishikesh read 2 while Panipat read 191.
  - The resource note warns that live data "may display some errors or abnormal values", which makes a real data-quality lesson.
  - The resource describes its values as "National Air Quality Index values". Check units before comparing them with µg/m³ standards.
- **No-card path:** the trainer shares a read-only BigQuery dataset holding accumulated hourly snapshots.

### Storyline 3: "What is India searching, reading and coding?" (India Attention Dashboard)
- **BigQuery (sandbox-friendly):** Google Trends International (`country_code='IN'`, 36 regions), Wikipedia pageviews (`hi`/`en`), PyPI `country_code='IN'`, GH Archive.
- **GCS:** a Cloud Run function pulls Wikimedia top-articles JSON daily for `hi`, `ta`, `bn` and `mr` into GCS, then loads it to BigQuery.
- **Pub/Sub + Dataflow:** a Cloud Run service relays EventStreams SSE into Pub/Sub topic `wiki-edits`. It needs a User-Agent and must reconnect, because connections time out after 15 min. Dataflow then counts, in 1-minute windows, edits per wiki, bots vs humans, and the top titles.
- **Airflow:**
  - Daily snapshot of yesterday's Google Trends IN partition into `trends_in_history`. The source expires each daily set after 30 days, which is a genuine reason to build a pipeline.
  - Daily pre-aggregated PyPI India top-100 table, which protects everyone's 1 TiB quota.
- **Dashboard:** trending searches by state (Uttarakhand highlighted), top Hindi Wikipedia reads, top Python packages downloaded from India, and a live edit ticker.
- **Wow:** Engineers' Day was #3 on Hindi Wikipedia on 15 Sep 2026; about 37 Wikipedia edits per second worldwide.
- **Curation note:** top-article lists can contain adult or NSFW titles. Add a blocklist filter before projecting anything live.

### Storyline 4: "Doon Express Delay & Disruption Radar" (Railways + USGS + GDELT)
- **GCS → BigQuery:** load the data.gov.in timetable CSV (186,124 stops) into `stops`, then derive routes for the trains that touch DDN.
- **Pub/Sub:**
  - A synthetic running-status generator (clearly labelled synthetic) emits arrival and departure events with random delays for DDN trains.
  - Live disruption feeds come from Cloud Run polling USGS every 5 min.
- **Dataflow:**
  - Join the stream with the timetable as a side input to compute delay minutes and predicted arrival at Dehradun, with an alert when delay exceeds 30 min.
  - Dedupe USGS events on `id` and `updated`.
- **Airflow:**
  - A 15-minute DAG reads `lastupdate.txt`, downloads the GDELT export zip, lands it in GCS, loads it to BigQuery, and keeps `ActionGeo_CountryCode='IN'` rows.
  - A nightly punctuality KPI job.
- **Dashboard:** a "Dehradun arrivals board", a map of quakes within 300 km (`ST_DWITHIN`), and an India news-events layer.
- **Wow:** USGS logged M4.0 at 139 km and M5.1 at 251 km from Dehradun in the 30 days to 17 Sep 2026.
- **Caveat:** no official open live-train API was found, so keep delays synthetic.
- **Data-quality lesson:** in the timetable, `00:00:00` is used for origin arrival and destination departure.

### Storyline 5: "Dehradun Food Rush & UPI Fraud Radar" (synthetic, licence-clean)
- **GCS → BigQuery seeds:**
  - Dehradun restaurants and cafés from Overture `place`, exported to GCS.
  - Generated menus and prices.
  - data.gov.in UPI aggregates as a "real-world scale" table. UPI 2022 monthly volume went from 461.72 crore (Jan) to 782.95 crore (Dec). Total digital payments went from 4,370.68 crore (2020-21) to 18,120.82 crore transactions (2024-25).
- **Pub/Sub:** a Cloud Run job using Faker (`en_IN`, `hi_IN`) publishes orders and UPI-style payments (fake handles, device IDs, lat/long), with injected fraud patterns: payment bursts, impossible travel, many small payments then one large one.
- **Dataflow:** sliding windows detect order surges per locality; session windows plus rules raise fraud flags; a dead-letter topic catches malformed messages. Write `orders`, `payments` and `fraud_alerts`.
- **Airflow:** nightly KPIs and rule precision against the injected labels. Optional weekly BigQuery ML logistic-regression retrain.
- **Dashboard:** live "food rush" heat map, a fraud alert feed, and "our toy stream vs India's real digital-payments scale".
- **Licences:** Faker (MIT), Overture Places (CDLA-Permissive-2.0; keep the Foursquare notice where applicable), data.gov.in (GODL). Label everything synthetic. **No scraped Zomato or Swiggy data.**

---

## 4. Detailed dataset cards

### 4.1 BigQuery public datasets (the MUST CHECK list)

| Dataset | Table id(s) | Size / rows | Last update (2026 status) | Licence / terms | India coverage | Wow query idea | Status |
|---|---|---|---|---|---|---|---|
| Google Trends | `bigquery-public-data.google_trends.international_top_terms`, `.international_top_rising_terms`, `.top_terms`, `.top_rising_terms` (US DMAs) | Top 25 and Top 25 rising per region per day; each daily set expires after 30 days; 5-year backfill per term (international: daily granularity) | New sets "generated daily" (Google blog, Trends Help); docs updated 16 Sep 2026 query yesterday's `refresh_date` | Use "subject to the Google Terms of Service"; attribute "Data source: Google Trends (https://www.google.com/trends)" | **IN = 36 regions** (docs sample output), consistent with 28 states + 8 UTs | Rising terms in Uttarakhand yesterday vs other states | PARTLY VERIFIED |
| OpenAQ | `bigquery-public-data.openaq.global_air_quality` | Latest value per location only (5,490 locations / 47 countries at launch) | **UNVERIFIED**, probably stale (see do-not-use) | Varies by data provider; attribute OpenAQ and the provider | Historically included Indian stations; current state UNVERIFIED | Replace with data.gov.in AQI | UNVERIFIED |
| NOAA GSOD | `bigquery-public-data.noaa_gsod.gsodYYYY` (docs use `gsod2017`, `gsod2021`), `.stations` | About 9,000 stations since 1929 (secondary) | **Source retired 29 Aug 2025** (NCEI). NCEI's `access/` folder has no 2026 year; Dehradun's 2025 file ends 2025-08-24 | NCEI: cite, no warranty. Readme: WMO Res. 40 means non-US data is "for free and unrestricted use in research, education, and other non-commercial activities" and must not be provided to other users | **DEHRADUN USAF 421110 / WBAN 99999** (30.317 N, 78.033 E, 682 m, 1944-01-01 → 2025-08-24). Also MUSSOORIE 421120 (to 2020-12-09), ROORKEE 421400 (to 2018-08-10), MUKTESHWAR 421470, PANTNAGAR 421480, SAFDARJUNG 421820, INDIRA GANDHI INTL 421810. **No separate Jolly Grant (VIDN) station** in the ISD list | Dehradun's hottest days since 1944 (in class only) | Station IDs and retirement VERIFIED; BigQuery table contents UNVERIFIED |
| Stack Overflow | `bigquery-public-data.stackoverflow.posts_questions`, `.users`, `.comments` (docs samples) | Large (UNVERIFIED) | Last modified 24 Nov 2022 per a 2024 check (secondary), i.e. frozen | User content CC BY-SA (version by date; UNVERIFIED) | Free-text `users.location` ("India", "Bangalore") | Which Indian cities answer the most Python questions (to 2022) | PARTLY VERIFIED (exists); stale |
| GitHub repos | `bigquery-public-data.github_repos.commits`, `.sample_repos`, `.sample_files`, `.sample_commits` (docs) | Multi-TB; use `sample_*` tables | UNVERIFIED (community reports say not updated) | Each repo's own OSS licence | None | Tabs vs spaces by language (sample tables) | PARTLY VERIFIED |
| Wikipedia pageviews | `bigquery-public-data.wikipedia.pageviews_2025` (docs, 15 Sep 2026); earlier `pageviews_YYYY` | `pageviews_2024` is about 58.7 bn rows / 2.4 TB (secondary). **Always filter `datehour`** | 2026 table **UNVERIFIED**; the REST API is live | CC0 1.0 (Wikimedia Analytics) | `hi`, `ta`, `bn`, `mr`… wikis | Top Hindi articles in one hour | PARTLY VERIFIED |
| theLook eCommerce | `bigquery-public-data.thelook_ecommerce.users`, `.orders`, `.order_items`, `.products`, `.events`, `.inventory_items`, `.distribution_centers` | Synthetic | Used in 2026 Google docs; refresh cadence UNVERIFIED | UNVERIFIED (Google synthetic data "for product discovery, testing and evaluation") | Analyses show China, US and Brasil dominate; India not seen (UNVERIFIED) | Funnel: events → orders → returns | PARTLY VERIFIED |
| GA sample | `bigquery-public-data.google_analytics_sample.ga_sessions_YYYYMMDD` (1 Aug 2016 – 1 Aug 2017); GA4 `bigquery-public-data.ga4_obfuscated_sample_ecommerce.events_YYYYMMDD` (2020-11-01 – 2021-01-31) | Google Merchandise Store, obfuscated | Static | Sample data; docs say fields are obfuscated (e.g. `fullVisitorId`) or removed ("clientId, adWordsClickInfo and geoNetwork") | No reliable India angle (geo removed or obfuscated) | Which channel converts best | VERIFIED (Google docs) |
| Chicago / NYC taxi | `bigquery-public-data.chicago_taxi_trips.taxi_trips`; NYC `bigquery-public-data.new_york_taxi_trips.tlc_yellow_trips_YYYY` (legacy `bigquery-public-data.new_york.tlc_yellow_trips_2009…2016`) | Chicago 200M+ rows (secondary) | Chicago last modified Apr 2023 (secondary); NYC years UNVERIFIED | City open-data terms (UNVERIFIED) | None | Tips by hour of day | PARTLY VERIFIED; skip for India |
| Crypto | `bigquery-public-data.crypto_bitcoin.transactions` (partitioned by `block_timestamp_month`, about 2 TB), `bigquery-public-data.crypto_ethereum.*` | Very large | blockchain-etl lists both as maintained (about 3 / 18 block lag) | Public chain data; dataset terms UNVERIFIED | None | Busiest Bitcoin hour ever | PARTLY VERIFIED; low priority |
| World Bank WDI | Dataset `bigquery-public-data.world_bank_wdi` (Marketplace listing exists); **table names UNVERIFIED** (the Kaggle mirror points at `patents-public-data:worldbank_wdi`) | – | UNVERIFIED (the Kaggle mirror shows a 1960–2016 snapshot) | World Bank default **CC BY 4.0**, commercial use allowed (VERIFIED) | India rows | India vs world internet users; better to download fresh WDI CSV | UNVERIFIED (BigQuery) |
| COVID-19 Open Data | `bigquery-public-data.covid19_open_data.covid19_open_data` | – | **Frozen:** "As of September 15, 2022 … turning off real-time updates"; repo archived 12 Nov 2024 | Output CC BY plus per-source terms | Country and state | – | VERIFIED frozen |
| OpenStreetMap | `bigquery-public-data.geo_openstreetmap.planet_features`, `planet_nodes`, `planet_ways`, `planet_relations`, `planet_layers`, `history_*` | Planet | "Data hasn't been updated since November 2021" (OSM wiki) | OSM ODbL (share-alike) | Yes, but stale | Use Overture instead | VERIFIED stale |
| USA names | `bigquery-public-data.usa_names.usa_1910_current` (docs samples), `usa_1910_2013` | Small | Static-ish | US SSA data | None | 5-minute SQL warm-up only | PARTLY VERIFIED |
| Hacker News | `bigquery-public-data.hacker_news.full` (about 41M items, Jun 2024) | – | Export broken Nov 2022 → fixed, **daily again from Jun 2024** (HN post); 2026 UNVERIFIED | UNVERIFIED | Titles mentioning India | "India" mentions in HN titles per year | PARTLY VERIFIED |
| Shakespeare sample | `bigquery-public-data.samples.shakespeare` | 164,656 rows, about 6.4 MB (secondary) | Static | Public-domain text | None | "Hello BigQuery" word count (cheap) | VERIFIED exists (docs) |
| PyPI (extra) | `bigquery-public-data.pypi.file_downloads`, `.distribution_metadata` | Billions of rows/day (PyPI blog: 4.5–7 bn/day before 24 Aug 2026) | **Active in 2026** (counting change deployed 24 Aug 2026) | CC BY 4.0 | `country_code='IN'` | India's top packages | PARTLY VERIFIED |
| GDELT (extra) | `gdelt-bq.gdeltv2.events_partitioned`, `.eventmentions_partitioned`, `.gkg_partitioned` | Very large; partition pruning cut one query from 423 GB to 15 GB (GDELT blog) | Source live every 15 min (VERIFIED) | Free incl. commercial; cite GDELT with a link | `ActionGeo_CountryCode='IN'` | India events map | Source VERIFIED; BigQuery UNVERIFIED |
| Overture Maps (extra) | `bigquery-public-data.overture_maps.place` (+ other themes) | Global | "CARTO regularly updates … synced with the last release" | Places CDLA-P-2.0 / Apache-2.0 / CC0; others ODbL | Global POIs | Cafés near campus | PARTLY VERIFIED |
| GH Archive (extra) | `githubarchive.day.YYYYMMDD`, `.month.YYYYMM`, `.year.YYYY` | About 23 MB gz per hour of raw events | Raw hourly files live (VERIFIED); BigQuery "updated every hour" per gharchive.org, UNVERIFIED | Code MIT; data per GitHub terms | None | Stars in the last hour by language | PARTLY VERIFIED |
| NOAA GFS forecast (extra) | `bigquery-public-data.noaa_global_forecast_system.NOAA_GFS0P25` (secondary; Marketplace listing exists) | Nested forecasts, large | UNVERIFIED | NOAA model output (licence UNVERIFIED) | Global grid incl. Dehradun | 16-day forecast at the Dehradun grid point | UNVERIFIED |
| Cricket / India / YouTube | **None found** in `bigquery-public-data` | – | – | – | – | – | Searched; none |

**Cost note:**
- PyPI `file_downloads`, Wikipedia `pageviews_*`, GDELT and crypto can each burn a large share of the sandbox's 1 TiB/month in one query. pypinfo's README shows a single by-country query scanning about 150 GiB, and one year of data about 1.69 TiB.
- Always do a dry run, filter on the partition column, and have the trainer pre-aggregate small tables for the class.

### 4.2 Cricsheet IPL (checked in detail)

- **Downloads** (HEAD requests and downloads on 17 Sep 2026):

  | File | Size | Last-Modified | Notes |
  |---|---|---|---|
  | `ipl_csv2.zip` ("Ashwin" CSV) | 6,828,230 B | 11 Jun 2026 | 2,488 per-match files + `all_matches.csv` |
  | `ipl_json.zip` | 5,180,977 B | 10 Jun 2026 | 1,243 JSON files, about 104 MB unzipped |
  | `ipl_csv.zip` (original CSV) | 3,971,982 B | 10 Jun 2026 | – |
  | `ipl.zip` (YAML) | – | – | Listed on downloads page |
  | `ipl_xml.zip` | – | – | **404** |
  | `all_json.zip` (all competitions) | 146 MB | 9 Sep 2026 | – |
- **Coverage:**
  - 1,243 IPL matches from 2008 to the **final on 31 May 2026** (Narendra Modi Stadium, Ahmedabad; RCB beat GT by 5 wickets per Cricsheet data).
  - `all_matches.csv` holds 295,732 deliveries and 27 columns: `match_id, season, start_date, venue, innings, ball, actual_delivery, batting_team, bowling_team, striker, non_striker, bowler, runs_off_bat, extras, wides, noballs, byes, legbyes, penalty, non_boundary, wicket_type, player_dismissed, other_wicket_type, other_player_dismissed, fielder_1, fielder_2, fielder_3`.
  - The site overall has 22,905 matches, with frequent additions (87 matches added in the previous 2 days).
- **Licence:**
  - The Register page says: "This dataset is made available under the Open Data Commons Attribution License … You must attribute any public use of the dataset, or works produced from the dataset". The ODC-By summary lets you share, create and adapt, with no commercial restriction.
  - **Caveat:** the download pages show no licence, and the `README.txt` inside `ipl_csv2.zip` still asks for licence feedback with the criteria "the data should be free … derivative works are allowed … you can't just take data and sell it."
  - **Recommendation:** attribute on every slide and dashboard, don't resell or redistribute the raw files as a product, and email Cricsheet for written confirmation before the paid cohort.
- **Loading into BigQuery:**
  - CSV2 `all_matches.csv` loads in one step (45.5 MB, under the 100 MB console local-file limit), with a header row.
  - Gotcha: `season` is a string ("2007/08" = IPL 2008, "2009/10" = 2010, "2020/21" = 2020).
  - Gotcha: `ball` is over.ball (0.1 = 1st over, 1st ball); extras columns are blank when not relevant.
  - JSON is one pretty-printed object per match. **BigQuery requires newline-delimited JSON**, so convert first; then `innings → overs → deliveries` become REPEATED RECORDs (a great `UNNEST` lesson, but harder for beginners).
- **Verified insight from the data:**

  | Season | Sixes per match | Run rate | Death-over (16–20) run rate |
  |---|---|---|---|
  | 2008 | 10.7 | 8.31 | 9.95 |
  | 2018 | 14.5 | 8.65 | 10.14 |
  | 2024 | 17.7 | 9.56 | 11.21 |
  | 2026 | 19.3 | 9.88 | 10.79 |

### 4.3 Indian open data

- **GODL-India** (verified text on smartcities.data.gov.in):
  - Grants "a worldwide, royalty-free, non-exclusive license to use, adapt, publish … for all lawful commercial and non-commercial purposes".
  - Requires an attribution statement: provider, year, dataset name, repository, date, URL, and "Published under [Name of License]: [URL]".
  - "The user must not indicate or suggest in any manner that the data provider(s) endorses their use".
  - Exempts personal information, official symbols and logos, and data under other IP rights.
  - The licence terminates automatically on violation.
- **data.gov.in API:**
  - A key is required. Without one the API returns `"Authorization field missing"`; a bad key returns `"Key not authorised"`.
  - Registration is free. A sample key published on the resource page worked for these checks, but every student should register their own.
- **CPCB real-time AQI** (resource `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69`):
  - Fields: `country, state, city, station, last_update, latitude, longitude, pollutant_id, min_value, max_value, avg_value`.
  - On 17 Sep 2026: 3,528 rows, 504 stations, 267 cities, 31 states/UTs, all with `last_update` "17-09-2026 21:00:00"; 343 rows are `NA`.
  - The description says "Real time National Air Quality Index values".
  - The note says the "live data may display some errors or abnormal values".
- **IMD rainfall** (resource `8e0bd482-4aba-4d99-9cb9-ff124f6f1c2f`):
  - "Sub Divisional Monthly Rainfall from 1901 to 2017": 4,188 rows.
  - Fields: `subdivision, year, jan…dec, annual, jf, mam, jjas, ond`.
  - Updated 2019-05-09. The "Uttarakhand" filter returns 117 rows.
- **Indian Railways timetable** (resource `13051d52-05c2-4130-9e7b-891bdde84076`):
  - "as on 01.11.2017", 186,124 rows, updated 2018-10-30.
  - Fields: `train_no, train_name, seq, station_code, station_name, arrival_time, departure_time, _distance, source_station(_name), destination_station(_name)`.
  - There is an older 03.08.2015 version too. **No official open live running-status API was found.**
- **UPI:**
  - data.gov.in holds GODL tables built from Rajya Sabha answers:
    - "Month-wise Details of UPI Transactions during 2022": `a40ccebb-b1e7-4245-8801-a9f38eb8cab6`, 13 rows.
    - "Year-wise Details of Digital Payments Transactions including UPI, 2020-21 to 2024-25": `77ea5ac9-ce1e-4ed1-9b84-6a8fcdae3356`, 5 rows.
  - NPCI's own product-statistics pages are JS-rendered and Akamai returned 403, so **NPCI website terms are UNVERIFIED**. Quote NPCI figures with a citation; don't bulk-scrape.
- **Kaggle:**
  - Dataset pages returned only titles (JS) and the API returned a reCAPTCHA, so **no Kaggle licence label could be verified**.
  - Treat Zomato, Swiggy and Flipkart derived sets as off-limits, since each platform's terms ban scraping (quotes in section 2).

### 4.4 Live / streaming sources

| Source | Endpoint | Live check (17 Sep 2026) | Terms for a paid training | Notes |
|---|---|---|---|---|
| Wikimedia EventStreams | `https://stream.wikimedia.org/v2/stream/recentchange` (SSE) | **Live**: 1,445 events in 38.9 s (≈37/s); fields `meta, id, type, namespace, title, user, bot, wiki, server_name…` | API Usage Guidelines (effective 26 Aug 2024) don't bar commercial use; follow the User-Agent policy and rate limits; content licences apply when republishing | `since=` replay (7–31 days of history); 15-minute connection timeout, so build reconnect logic |
| Google public topic | `projects/pubsub-public-data/topics/taxirides-realtime` | Not testable without a billed project: **UNVERIFIED** | Google demo data "based on the NYC Taxi & Limousine Commission's open dataset" | Still used in the Dataflow streaming-template quickstart (updated 15 Sep 2026) |
| USGS earthquakes | `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/{all,1.0,2.5,4.5,significant}_{hour,day,week,month}.geojson` | **Live**: `all_hour` generated 16:35 UTC, 4 events | USGS-authored data "considered to be in the U.S. public domain"; credit USGS | Updated every minute; feed lifecycle policy gives at least 30 days' notice before deprecation |
| OpenSky Network | REST API | Not used | **For-profit use needs a written licence** | OAuth2 client credentials required since 18 Mar 2026 (secondary) |
| GitHub events API | `https://api.github.com/events` | **Live**: HTTP 200, `X-RateLimit-Limit: 60`, `X-Poll-Interval: 60` | GitHub AUP: API collection is not "scraping"; no spam or selling of personal info | "not built to serve real-time use cases … latency can be anywhere from 30s to 6h"; max 300 events / 30 days |
| GDELT 2.0 | `http://data.gdeltproject.org/gdeltv2/lastupdate.txt` → `YYYYMMDDHHMMSS.export.CSV.zip` | **Live**: 20260917164500 export, 1,526 events, 61 columns | Free incl. commercial; cite GDELT with a link | Good for a 15-minute Airflow micro-batch |
| data.gov.in AQI | See 4.3 | **Live**, hourly | GODL | Poll hourly |
| NASA POWER (weather) | `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M_MAX,PRECTOTCORR&community=RE&longitude=78.03&latitude=30.32&start=…&end=…&format=JSON` | **Live**: Dehradun T2M_MAX to 2026-09-14 (−999 fill for the latest 2 days) | Referencing guide asks for citation and notification; **explicit licence UNVERIFIED** | No key needed |
| Cricket live scores | CricketData.org, Cricbuzz, ESPNcricinfo | – | CricketData free plan and Cricbuzz are non-commercial; cricinfo terms UNVERIFIED | **Use a Cricsheet replay** into Pub/Sub |

---

## 5. Practical notes for course design

1. **Attribution slide per lab:**
   - "Data: Cricsheet.org (ODC-By 1.0)"
   - "Data source: Google Trends"
   - GODL attribution statement for data.gov.in
   - "GDELT Project, https://www.gdeltproject.org/"
   - "Source: USGS"
   - Wikimedia (CC0 pageviews)
   - "Data: PyPI (CC BY 4.0)"
   - Overture / Foursquare notices
2. **Data-quality lessons that come free with real data:**
   - `"NA"` strings and abnormal values in CPCB AQI.
   - Cricsheet `season` labels ("2007/08").
   - Railways `00:00:00` placeholders.
   - NASA POWER −999 fill values.
   - USGS events that update in place (dedupe on `id` and `updated`).
   - Google Trends partitions that expire after 30 days.
3. **Curate live lists** (Wikipedia top articles, Google Trends) before projecting them. NSFW or sensitive titles do appear.
4. **Billing reality:**
   - BigQuery sandbox (verified docs): no card; 10 GiB storage and 1 TiB query/month; tables expire after 60 days; no streaming, DML or Data Transfer Service.
   - Free Trial (verified docs): "you must provide a credit card or other payment method".
   - Free Tier (verified docs): "A Google Cloud billing account is required". Always-free limits include Pub/Sub 10 GiB/month, Cloud Run functions 2M invocations, and Cloud Storage 5 GB-months (US regions).
   - So Pub/Sub, Dataflow, Composer and Cloud Run labs must run in a billed project. A trainer-owned project with per-student IAM is a suggested option.

---

## 6. Sources checked (17 Sep 2026)

- BigQuery public datasets: https://docs.cloud.google.com/bigquery/public-data (updated 2026-09-15)
- BigQuery sandbox: https://docs.cloud.google.com/bigquery/docs/sandbox · Free program: https://docs.cloud.google.com/free/docs/free-cloud-features
- Local file 100 MB limit: https://docs.cloud.google.com/bigquery/docs/batch-loading-data · NDJSON requirement: https://docs.cloud.google.com/bigquery/docs/loading-data-cloud-storage-json
- Google Trends: https://support.google.com/trends/answer/12764470 · usage/citation: https://support.google.com/trends/answer/4365538 · International launch blog: https://cloud.google.com/blog/products/data-analytics/international-google-trends-datasets-in-bigquery · India 36 regions sample output: https://docs.cloud.google.com/gemini-enterprise-agent-platform/notebooks/workbench/instances/bigquery
- Wikipedia pageviews table in docs: https://docs.cloud.google.com/bigquery/docs/querying-partitioned-tables · Analytics API access policy (CC0): https://doc.wikimedia.org/generated-data-platform/aqs/analytics-api/documentation/access-policy.html
- EventStreams: https://wikitech.wikimedia.org/wiki/Event_Platform/EventStreams_HTTP_Service · API Usage Guidelines: https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_API_Usage_Guidelines
- NOAA: station list https://www.ncei.noaa.gov/pub/data/noaa/isd-history.csv · retirement https://www.ncei.noaa.gov/operating-system-upgrade-outage · GSOD readme (WMO Res. 40) https://www.ncei.noaa.gov/data/global-summary-of-the-day/doc/readme.txt · metadata https://www.ncei.noaa.gov/access/metadata/landing-page/bin/iso?id=gov.noaa.ncdc:C00516
- Cricsheet: https://cricsheet.org/downloads/ · https://cricsheet.org/register/ (licence) · ODC-By summary https://opendatacommons.org/licenses/by/summary/
- GODL-India: https://smartcities.data.gov.in/government-open-data-license-india · data.gov.in AQI: https://www.data.gov.in/resource/real-time-air-quality-index-various-locations · IMD rainfall: https://www.data.gov.in/resource/sub-divisional-monthly-rainfall-1901-2017 · Railways: https://www.data.gov.in/resource/indian-railways-time-table-trains-available-reservation-01112017 · UPI: https://www.data.gov.in/resource/month-wise-details-unified-payments-interface-upi-transactions-during-2022
- PyPI: https://docs.pypi.org/api/bigquery/ · https://blog.pypi.org/posts/2026-08-31-download-counts/ · linehaul parser: https://github.com/pypi/linehaul-cloud-function
- GDELT terms: https://www.gdeltproject.org/about.html · partitioned tables: https://blog.gdeltproject.org/announcing-partitioned-gdelt-bigquery-tables/
- Overture: https://docs.overturemaps.org/getting-data/data-mirrors/bigquery/ · https://docs.overturemaps.org/attribution/
- GH Archive: https://www.gharchive.org/ · GitHub events API: https://docs.github.com/en/rest/activity/events · GitHub AUP: https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies
- USGS feeds: https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php · policy https://earthquake.usgs.gov/earthquakes/feed/policy.php · copyright https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits (page bot-protected; wording confirmed via search index)
- Pub/Sub public topic in docs: https://docs.cloud.google.com/dataflow/docs/quickstarts/create-streaming-pipeline-template
- OpenSky terms: https://opensky-network.org/about/terms-of-use · CricketData terms: https://cricketdata.org/terms-of-use/ · Cricbuzz terms: https://www.cricbuzz.com/info/termsofuse · Open-Meteo terms: https://open-meteo.com/en/terms
- Zomato: https://www.zomato.com/policies/terms-of-service · Swiggy: https://www.swiggy.com/terms-and-conditions · Flipkart: https://www.flipkart.com/pages/terms
- YouTube developer policies: https://developers.google.com/youtube/terms/developer-policies · revision history: https://developers.google.com/youtube/v3/revision_history · Spotify policy: https://developer.spotify.com/policy
- OpenAQ: https://docs.openaq.org/about/about · https://docs.openaq.org/about/terms · https://registry.opendata.aws/openaq/
- COVID-19 Open Data repo: https://github.com/GoogleCloudPlatform/covid-19-open-data · OSM BigQuery status: https://wiki.openstreetmap.org/wiki/BigQuery_dataset
- GA samples: https://support.google.com/analytics/answer/7586738 · https://developers.google.com/analytics/bigquery/web-ecommerce-demo-dataset
- World Bank licence: https://datacatalog.worldbank.org/public-licenses · Hacker News export fix: https://news.ycombinator.com/item?id=40644563 · blockchain-etl list: https://github.com/blockchain-etl/public-datasets
- NASA POWER referencing: https://power.larc.nasa.gov/docs/referencing/ · Faker locales: https://faker.readthedocs.io/en/master/locales.html

---

## 7. Pre-workshop verification SQL pack (BigQuery sandbox)

Run these once in the week before the workshop. Metadata queries scan little or nothing. Always do a **dry run** first; the console shows bytes to be processed.

```sql
-- 1) Freshness + size of candidate tables (repeat per dataset; metadata only)
SELECT table_id, row_count, ROUND(size_bytes/1e9, 2) AS size_gb,
       TIMESTAMP_MILLIS(last_modified_time) AS last_modified
FROM `bigquery-public-data.google_trends.__TABLES__`
ORDER BY last_modified DESC;
-- swap in: pypi, wikipedia, noaa_gsod, openaq, stackoverflow, github_repos,
-- thelook_ecommerce, hacker_news, world_bank_wdi, overture_maps, crypto_bitcoin

-- 2) Google Trends: confirm India regions (incl. Uttarakhand) are present yesterday
SELECT region_name, COUNT(*) AS rows_
FROM `bigquery-public-data.google_trends.international_top_terms`
WHERE refresh_date = DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY)
  AND country_code = 'IN'
GROUP BY region_name ORDER BY region_name;

-- 3) Google Trends wow: rising searches in Uttarakhand yesterday
SELECT DISTINCT term, rank
FROM `bigquery-public-data.google_trends.international_top_rising_terms`
WHERE refresh_date = DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY)
  AND country_code = 'IN' AND region_name = 'Uttarakhand'
ORDER BY rank;

-- 4) NOAA GSOD: last Dehradun day in BigQuery (classic GSOD schema; check column names in console)
SELECT MAX(DATE(CAST(year AS INT64), CAST(mo AS INT64), CAST(da AS INT64))) AS last_day
FROM `bigquery-public-data.noaa_gsod.gsod2025`
WHERE stn = '421110';

-- 5) GDELT: India events added today (partition filter keeps the scan small)
SELECT ActionGeo_FullName, COUNT(*) AS events
FROM `gdelt-bq.gdeltv2.events_partitioned`
WHERE _PARTITIONTIME >= TIMESTAMP(CURRENT_DATE())
  AND ActionGeo_CountryCode = 'IN'
GROUP BY 1 ORDER BY 2 DESC LIMIT 20;

-- 6) PyPI: India's top packages yesterday. DRY RUN FIRST: can scan 100+ GB.
--    Trainer should materialise the result once and share it with the class.
SELECT file.project AS project, COUNT(*) AS downloads
FROM `bigquery-public-data.pypi.file_downloads`
WHERE DATE(timestamp) = DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY)
  AND country_code = 'IN'
GROUP BY project ORDER BY downloads DESC LIMIT 25;

-- 7) Wikipedia pageviews: one hour of Hindi Wikipedia (always filter datehour).
--    First check which wiki codes exist (e.g. 'hi' desktop vs 'hi.m' mobile). Column values UNVERIFIED.
SELECT title, SUM(views) AS views
FROM `bigquery-public-data.wikipedia.pageviews_2025`
WHERE datehour = '2025-09-15 12:00:00' AND wiki IN ('hi', 'hi.m')
GROUP BY title ORDER BY views DESC LIMIT 20;
```

---

## 8. Local artefacts from this research (scratchpad only)

These files are in `…\scratchpad\gcp-upes\`:

| Path | Contents |
|---|---|
| `cricsheet\csv2\all_matches.csv` | Full IPL deliveries file, plus per-match files and README |
| `cricsheet\json\` | IPL JSON match files |
| `isd-history.csv` | NOAA station list |
| `gsod_dehradun_2025.csv` | Dehradun GSOD 2025, ending 24 Aug |
| `aqi_full.json` | Live CPCB snapshot, 17 Sep 2026 21:00 IST |
| `rain_uk.json` | IMD Uttarakhand 1901–2017 |
| `wm40.jsonl` | 40-second Wikimedia edit sample |
| `usgs_25_month.json` | USGS M2.5+ past 30 days |
| `gdelt\20260917164500.export.CSV` | One GDELT 15-minute export |
| `power_ddn.json` | NASA POWER Dehradun, Sep 2026 |
