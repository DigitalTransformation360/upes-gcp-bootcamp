# DE 5.5 — Bonus: Forecast tomorrow's rush

> ⏱ **30 min** · 👤 Solo · 💸 about ₹1 (a tiny time series; one small model) · 📶 Medium-easy · DE Day 5 · Wrap (bonus)

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

## The story

Tanya (Head of city ops) has to decide, every afternoon, how many riders to call in for the evening.
Too few and 29.2% of orders arrive late (hello, final night). Too many and riders stand around
eating momos on the company's money. 🥟 She asks you: "Can the computer tell me tomorrow's rush?"

**By the end you will have** trained a BigQuery ML `ARIMA_PLUS` time-series model on 30 days of
hourly orders, forecast the next 24 hours with a confidence band, compared it with what *actually*
happened on 31 May — and you will be able to explain, in one sentence, what the model could never
have known.

## You will build

```mermaid
flowchart LR
  O[(bhooklagi_$ME.orders<br/>1–31 May)] --> H[(orders_hourly<br/>one row per IST hour, zeros filled)]
  H -->|1–30 May| M[[rush_forecast<br/>ARIMA_PLUS]]
  M --> F[ML.FORECAST<br/>next 24 h + 90% band]
  H -->|31 May actuals| C{forecast vs actual}
  F --> C
```

## Before you start

- [ ] Cloud Shell is open and `echo $ME $PROJECT_ID $REGION` prints three values
- [ ] `bhooklagi_$ME.orders` has **78764** rows. If not, run the load in the "Before you start" of DE 5.3.

## Steps

### 1. Turn orders into an hourly time series

A forecast model needs one number per time step — and *every* time step, including the quiet 4 AM
hours with zero orders. So we build a full hour "spine" and fill the gaps with 0.

```bash
bq query --use_legacy_sql=false --location=$REGION \
  'CREATE OR REPLACE TABLE bhooklagi_'$ME'.orders_hourly AS
   WITH spine AS (
     SELECT hour_ts
     FROM UNNEST(GENERATE_TIMESTAMP_ARRAY(
       TIMESTAMP("2026-05-01 00:00:00+05:30"),
       TIMESTAMP("2026-05-31 23:00:00+05:30"),
       INTERVAL 1 HOUR)) AS hour_ts
   ),
   counts AS (
     SELECT TIMESTAMP_TRUNC(order_ts, HOUR, "Asia/Kolkata") AS hour_ts, COUNT(*) AS orders
     FROM bhooklagi_'$ME'.orders
     GROUP BY hour_ts
   )
   SELECT s.hour_ts, IFNULL(c.orders, 0) AS orders
   FROM spine AS s LEFT JOIN counts AS c USING (hour_ts)'
```

✅ **Check:** this prints **744** rows (31 days × 24 hours), a total of **78764** and a peak of **1212**:

```bash
bq query --use_legacy_sql=false \
  'SELECT COUNT(*) AS hours, SUM(orders) AS total, MAX(orders) AS peak FROM bhooklagi_'$ME'.orders_hourly'
```

That 1,212 is 8–9 PM on final night. A normal evening peaks at 254. Remember that gap. 👀

### 2. Train on 1–30 May only

We hide the final from the model on purpose, then ask it to predict 31 May.

```bash
bq query --use_legacy_sql=false --location=$REGION \
  'CREATE OR REPLACE MODEL bhooklagi_'$ME'.rush_forecast
   OPTIONS (
     model_type = "ARIMA_PLUS",
     time_series_timestamp_col = "hour_ts",
     time_series_data_col = "orders",
     data_frequency = "HOURLY",
     holiday_region = "IN",
     auto_arima = TRUE,
     horizon = 48
   ) AS
   SELECT hour_ts, orders
   FROM bhooklagi_'$ME'.orders_hourly
   WHERE hour_ts < TIMESTAMP("2026-05-31 00:00:00+05:30")'
```

`auto_arima` tries many model shapes and keeps the best; ARIMA_PLUS also finds seasonality (the
daily lunch-and-dinner rhythm), handles holidays for the region you give it, and cleans spikes.

⚠️ VERIFY-ON-GCP: training time (usually well under a few minutes for 720 points) and that
`holiday_region = "IN"` is accepted.

✅ **Check:** the command ends without an error, and `bq ls bhooklagi_$ME` lists `rush_forecast` as a MODEL.

### 3. What did it learn?

```bash
bq query --use_legacy_sql=false \
  'SELECT non_seasonal_p, non_seasonal_d, non_seasonal_q, has_drift, seasonal_periods, ROUND(AIC, 1) AS aic
   FROM ML.ARIMA_EVALUATE(MODEL bhooklagi_'$ME'.rush_forecast)'
```

✅ **Check:** one or more rows; the best one's `seasonal_periods` includes **`DAILY`**. The model
noticed that people eat at the same times every day. Groundbreaking. 🍛 (Weekly seasonality may or
may not show up — 30 days is only four-and-a-bit weeks.)

### 4. Forecast the next 24 hours

```bash
bq query --use_legacy_sql=false \
  'SELECT FORMAT_TIMESTAMP("%d %b %H:%M", forecast_timestamp, "Asia/Kolkata") AS hour_ist,
          ROUND(forecast_value) AS forecast,
          ROUND(prediction_interval_lower_bound) AS low_90,
          ROUND(prediction_interval_upper_bound) AS high_90
   FROM ML.FORECAST(MODEL bhooklagi_'$ME'.rush_forecast, STRUCT(24 AS horizon, 0.9 AS confidence_level))
   ORDER BY forecast_timestamp'
```

✅ **Check:** 24 rows from `31 May 00:00` to `31 May 23:00`, with the biggest forecasts in the
evening. The band (`low_90` to `high_90`) is where the model is 90% sure the real number will land.

### 5. The moment of truth: forecast vs what actually happened

```bash
bq query --use_legacy_sql=false \
  'WITH f AS (
     SELECT forecast_timestamp AS hour_ts, ROUND(forecast_value) AS forecast,
            ROUND(prediction_interval_upper_bound) AS high_90
     FROM ML.FORECAST(MODEL bhooklagi_'$ME'.rush_forecast, STRUCT(24 AS horizon, 0.9 AS confidence_level))
   )
   SELECT FORMAT_TIMESTAMP("%H:%M", f.hour_ts, "Asia/Kolkata") AS hour_ist,
          f.forecast, f.high_90, a.orders AS actual,
          IF(a.orders > f.high_90, "🔥 OUTSIDE BAND", "") AS verdict
   FROM f JOIN bhooklagi_'$ME'.orders_hourly AS a USING (hour_ts)
   WHERE EXTRACT(HOUR FROM f.hour_ts AT TIME ZONE "Asia/Kolkata") BETWEEN 17 AND 23
   ORDER BY f.hour_ts'
```

✅ **Check:** the `20:00` row shows **actual = 1212**, far above the forecast — and very likely
flagged `🔥 OUTSIDE BAND`. The model did its job for a normal evening. Final night was not normal.

> 📊 Want a picture? Run the same query in the BigQuery console and open the **Chart** tab of the
> results: line chart, x = `hour_ist`, y = `forecast`, `high_90` and `actual`.

### 6. What the model cannot know

Write down your answer before reading on. Then compare:

- **It only knows the past of this one number.** ARIMA looks at orders-per-hour and nothing else.
  It has never heard of the DPL, a final, or Doon Dragons vs Mussoorie Mist.
- **The final is a one-off.** 1 final in 31 days is not a pattern it can learn. Final night took
  5,200 orders against 2,000–3,823 on the other days.
- **It cannot see causes.** Sixes (27 of them in the final), rain, a promo code, an app outage — all
  move orders, none are in the series.
- **Holidays ≠ events.** `holiday_region = "IN"` knows public holidays, not a local cricket league.

The fix is not a cleverer algorithm. It is **giving the model the information**: a "match tonight"
flag (see Boss level), or a human who says "final tonight — call every rider in".

✅ **Check:** you can tell Tanya, in one sentence, when to trust this forecast and when not to.

## 🧠 Why this matters

Forecasting is where data engineering meets the business: a clean, gap-free, correctly time-zoned
series is 80% of the work, and BigQuery ML turns the other 20% into one `CREATE MODEL`. But every
forecast has a blind spot — the things that are not in the data. Knowing and *saying* what your
model cannot know is the difference between a useful forecast and a dangerous one.

## 🔥 Boss level

Teach it about match days. Build `ARIMA_PLUS_XREG` with an extra column `is_match` (1 if
`DATE(hour_ts, "Asia/Kolkata")` is a `match_date` in `shared.matches`, else 0). Forecast 31 May again —
this time `ML.FORECAST` needs a third argument: a table of future `hour_ts` + `is_match` values.
Does the 20:00 gap shrink? *Hint and full SQL:* `solution/boss-xreg.sql`.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `Not found: Table ...orders` | DE 2.2's table is missing | Run the load in DE 5.3 "Before you start" |
| Step 1 check shows `total` ≠ 78764 | Your `orders` table has duplicates or missing days (an old experiment?) | Reload with `--replace` (DE 5.3 "Before you start") |
| `Invalid time series: duplicate timestamps` | The hourly table has two rows for one hour | Re-run Step 1 exactly — the `GROUP BY hour_ts` prevents it |
| `Syntax error: Unexpected identifier "MODEL"` | Quotes broke inside the single-quoted SQL | Re-copy the whole block; do not add `'` inside the query |
| Forecast rows start at `18:30` or `05:30` | Hours were truncated in UTC, not IST | Keep `TIMESTAMP_TRUNC(order_ts, HOUR, "Asia/Kolkata")` |
| `Access Denied: ... bigquery.models.create` | Role missing on your dataset | Tell a mentor your roll number |

## 🧹 Clean up

```bash
bq rm -f -m bhooklagi_$ME.rush_forecast
bq rm -f -t bhooklagi_$ME.orders_hourly
```

✅ **Check:** `bq ls bhooklagi_$ME` no longer lists `rush_forecast` or `orders_hourly`.

## 📌 You can now say

"I built an hourly demand forecast with BigQuery ML ARIMA_PLUS, validated it against a held-out day,
and explained its blind spots to the business."
Maps to: *Professional Data Engineer — Section 4: Preparing and using data for analysis → Preparing
data for machine learning (BigQuery ML)*.

## Docs

- ARIMA_PLUS CREATE MODEL: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-create-time-series
- ML.FORECAST: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-forecast
- ML.ARIMA_EVALUATE: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-arima-evaluate
- ARIMA_PLUS_XREG: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-create-multivariate-time-series
- Forecasting tutorial: https://cloud.google.com/bigquery/docs/arima-single-time-series-forecasting-tutorial

> These pages were not re-fetched while writing this guide; every command is listed in `../TESTING.md`
> for a run on the real project before class.
