# ML 2.4 — Forecast match night

> ⏱ **40 min** · 👤 Solo · 💸 a few rupees · 📶 Medium-easy · ML Day 2 · Session 4

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real.

## The story

It is 30 May, 11 PM. Tanya needs to know how many riders to put on the road tomorrow — **DPL final
night**, Doon Dragons vs Mussoorie Mist. Too few riders and food goes cold; too many and riders sit idle.
Kabir: *"The computer knows the future now, right? Ask it."* You will ask it. Then you will find out
exactly where it is wrong, and why.

**By the end you will have** `match_forecast`, an hourly forecast of orders for 31 May with an
uncertainty band, a breakdown of what the model thinks drives demand, and a clear answer to "why did the
forecaster miss the final?"

## You will build

```mermaid
flowchart LR
  A[(orders)] --> B[hourly_orders<br/>744 hours, gaps filled with 0]
  B -->|1–30 May| C[match_forecast<br/>ARIMA_PLUS]
  C --> D[ML.FORECAST<br/>31 May + 90% band]
  C --> E[ML.EXPLAIN_FORECAST<br/>trend · daily · weekly · spikes]
  B -->|31 May actuals| F{forecast vs reality}
  D --> F
```

## Before you start

- [ ] Cloud Shell is open and `echo $ME $REGION` prints your roll number and `asia-south1`
- [ ] From the session: **trend**, **seasonality** (daily, weekly), **forecast interval**

## Steps

### 0. Catch up: orders + features view

Safe to run again — it skips the load if your `orders` table exists.

```bash
bq --location=$REGION mk -f -d bhooklagi_$ME >/dev/null 2>&1; bq show bhooklagi_$ME.orders >/dev/null 2>&1 && echo "orders already loaded ✅" || bq --location=$REGION load --source_format=CSV --skip_leading_rows=1 bhooklagi_$ME.orders "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv" order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INT64,amount:INT64,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:INT64,delivered_min:INT64,is_late:BOOL,rating:INT64,channel:STRING
```

```bash
bq query --use_legacy_sql=false <<EOF
CREATE OR REPLACE VIEW bhooklagi_$ME.order_features AS
SELECT
  o.order_id, o.customer_id, o.restaurant_id,
  DATE(o.order_ts, 'Asia/Kolkata')                          AS order_date,
  EXTRACT(HOUR FROM o.order_ts AT TIME ZONE 'Asia/Kolkata') AS hour,
  FORMAT_DATE('%a', DATE(o.order_ts, 'Asia/Kolkata'))       AS day_of_week,
  o.area,
  m.match_date IS NOT NULL                                  AS is_match_day,
  o.item_count, r.avg_prep_min, r.is_veg_only, o.amount,
  COALESCE(o.promo_code, '') != ''                          AS used_promo,
  o.promised_min, o.delivered_min, o.is_late
FROM bhooklagi_$ME.orders AS o
JOIN shared.restaurants AS r ON r.restaurant_id = o.restaurant_id
LEFT JOIN shared.matches AS m ON m.match_date = DATE(o.order_ts, 'Asia/Kolkata');
EOF
```

✅ **Check:** `bq query --use_legacy_sql=false "SELECT COUNT(*) FROM bhooklagi_$ME.order_features"` prints **78764**.

### 1. Build the hourly series (with no holes)

A forecaster needs one value per hour, **including hours with zero orders** (3 AM in Doon is quiet). A
plain `GROUP BY` would silently skip those hours, so we generate every hour of May first and fill gaps
with 0. We use Indian clock time (IST) so "8 PM" means 8 PM.

```bash
bq query --use_legacy_sql=false <<EOF
CREATE OR REPLACE TABLE bhooklagi_$ME.hourly_orders AS
WITH all_hours AS (
  SELECT DATETIME(t) AS hour_ist
  FROM UNNEST(GENERATE_TIMESTAMP_ARRAY(TIMESTAMP '2026-05-01 00:00:00', TIMESTAMP '2026-05-31 23:00:00', INTERVAL 1 HOUR)) AS t
),
counts AS (
  SELECT DATETIME_TRUNC(DATETIME(order_ts, 'Asia/Kolkata'), HOUR) AS hour_ist, COUNT(*) AS orders
  FROM bhooklagi_$ME.orders
  GROUP BY hour_ist
)
SELECT a.hour_ist, COALESCE(c.orders, 0) AS orders
FROM all_hours AS a
LEFT JOIN counts AS c ON c.hour_ist = a.hour_ist;
EOF
bq query --use_legacy_sql=false "SELECT COUNT(*) AS hours, SUM(orders) AS orders, COUNTIF(orders = 0) AS empty_hours, MAX(orders) AS peak FROM bhooklagi_$ME.hourly_orders"
```

✅ **Check:** `hours` = **744** (31 × 24), `orders` = **78764**, `empty_hours` is more than zero (those are
the holes you just filled), and `peak` = **1212** — that is 8 PM on final night.

### 2. Look before you model

```bash
bq query --use_legacy_sql=false <<EOF
SELECT DATE(h.hour_ist) AS day, FORMAT_DATE('%a', DATE(h.hour_ist)) AS dow,
       SUM(h.orders) AS orders, MAX(h.orders) AS busiest_hour,
       IF(m.match_date IS NULL, '', '🏏 match') AS match
FROM bhooklagi_$ME.hourly_orders AS h
LEFT JOIN shared.matches AS m ON m.match_date = DATE(h.hour_ist)
GROUP BY day, dow, match
ORDER BY day;
EOF
```

✅ **Check:** 31 rows. Match days stand out, and 31 May beats every other day. Also spot the weekly rhythm
on the non-match days. Remember: tonight the model will only see up to 30 May.

### 3. Train `match_forecast` on 1–30 May

```bash
bq query --use_legacy_sql=false <<EOF
CREATE OR REPLACE MODEL bhooklagi_$ME.match_forecast
OPTIONS (
  model_type = 'ARIMA_PLUS',
  time_series_timestamp_col = 'hour_ist',
  time_series_data_col = 'orders',
  data_frequency = 'HOURLY',
  horizon = 24,
  auto_arima = TRUE,
  decompose_time_series = TRUE
) AS
SELECT hour_ist, orders
FROM bhooklagi_$ME.hourly_orders
WHERE hour_ist < DATETIME '2026-05-31 00:00:00';
EOF
```

✅ **Check:** after a minute or two, `bq ls --models bhooklagi_$ME` lists `match_forecast`.

### 4. What did it learn?

```bash
bq query --use_legacy_sql=false "SELECT non_seasonal_p, non_seasonal_d, non_seasonal_q, has_drift, seasonal_periods, ROUND(AIC, 1) AS aic FROM ML.ARIMA_EVALUATE(MODEL bhooklagi_$ME.match_forecast)"
```

✅ **Check:** one row. `seasonal_periods` should include **DAILY** (people eat dinner every day, shocking)
and may include **WEEKLY**. The p, d, q numbers are the ARIMA settings auto-ARIMA picked for you.

### 5. Forecast final night — then compare with what really happened

```bash
bq query --use_legacy_sql=false <<EOF
SELECT
  EXTRACT(HOUR FROM DATETIME(f.forecast_timestamp)) AS hour,
  ROUND(f.forecast_value) AS forecast,
  ROUND(f.prediction_interval_lower_bound) AS low,
  ROUND(f.prediction_interval_upper_bound) AS high,
  h.orders AS actual,
  CASE WHEN h.orders > f.prediction_interval_upper_bound THEN '🔥 above band'
       WHEN h.orders < f.prediction_interval_lower_bound THEN '🧊 below band'
       ELSE '✅ inside' END AS verdict
FROM ML.FORECAST(MODEL bhooklagi_$ME.match_forecast, STRUCT(24 AS horizon, 0.9 AS confidence_level)) AS f
JOIN bhooklagi_$ME.hourly_orders AS h ON h.hour_ist = DATETIME(f.forecast_timestamp)
ORDER BY hour;
EOF
```

✅ **Check:** 24 rows, hours 0–23. Count the 🔥 rows and look at *which* hours they are. Then work out the
biggest gap between `actual` and `high` — that is how many orders would have arrived with no rider
planned for them. ⚠️ VERIFY-ON-GCP (the join on `forecast_timestamp`)

> 📊 **Reading the band:** a 90% interval means "on a normal day, reality lands inside this range about 9
> times in 10". It is honest about uncertainty — but only about the kind of uncertainty it has *seen*.

### 6. Open the model's brain: `ML.EXPLAIN_FORECAST`

Let's look at the last match night the model **did** see — 24 May — and how it explained those hours.

```bash
bq query --use_legacy_sql=false <<EOF
SELECT
  EXTRACT(HOUR FROM DATETIME(time_series_timestamp)) AS hour,
  time_series_data AS actual,
  ROUND(trend) AS trend,
  ROUND(seasonal_period_daily) AS daily,
  ROUND(seasonal_period_weekly) AS weekly,
  ROUND(spikes_and_dips) AS spikes_and_dips
FROM ML.EXPLAIN_FORECAST(MODEL bhooklagi_$ME.match_forecast, STRUCT(24 AS horizon, 0.9 AS confidence_level))
WHERE time_series_type = 'history'
  AND DATETIME(time_series_timestamp) BETWEEN DATETIME '2026-05-24 17:00:00' AND DATETIME '2026-05-24 23:00:00'
ORDER BY hour;
EOF
```

✅ **Check:** 7 rows (5 PM–11 PM). Look at `spikes_and_dips` in the match hours. If it is large, the model
decided the match spike was an **anomaly** and cleaned it out before learning — a match night is, to this
model, a glitch. (Some columns may be `NULL` if that seasonality was not detected — that is fine.)

### 7. Why the forecaster missed the final

Discuss with your neighbour, then write two lines in the class sheet:

1. **The model only knows time.** Its only input is "what hour is it". Nothing in the data says *"a
   match starts at 7:30 PM tomorrow"*. Matches came every 3–5 days, not on a fixed weekly beat, so they
   cannot be learned as seasonality.
2. **Spike cleaning** (on by default) treats rare spikes as noise. Great when a spike really is a one-off glitch,
   terrible when the "glitch" is the one night you care about.
3. **The final is bigger than any match** the model has seen. Even a match-aware model would underestimate
   it unless someone tells it "this one is special".

The fix is not a smarter ARIMA. It is **telling the model about the event** (Boss level) — and a human
on the ops team who reads the fixture list.

## 🧠 Why this matters

Forecasting is a separate model family from regression: the input is time itself, and the output needs
an **interval**, not a single number, because ops plans for the high end. Every forecaster learns "the
past repeats". Events that are known in advance (matches, sales, festivals) must be fed in as extra
signals, or the model will be confidently wrong on exactly the days that matter. On Day 5 you will see
the same failure hit your delivery-time model — that is **drift**.

## 🔥 Boss level

Train `match_forecast_xreg` with `model_type = 'ARIMA_PLUS_XREG'` and one extra column,
`is_match_hour` (1 on match days from 19:00 to 23:00, else 0). To forecast, you must hand
`ML.FORECAST` the *future* values of `is_match_hour` for 31 May. Does the 🔥 count drop? Is the final still
under-forecast? *Hint:* join `hourly_orders` to `shared.matches` on the date. ⚠️ VERIFY-ON-GCP

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `hours` is less than 744 in Step 1 | You used a plain `GROUP BY` without the generated hour list | Copy the Step 1 block again unchanged |
| `Invalid time series: duplicated timestamps` | Two rows for the same hour (e.g. mixed UTC and IST) | Rebuild `hourly_orders` with Step 1 — it has exactly one row per hour |
| Step 5 returns 0 rows | `forecast_timestamp` did not match `hour_ist` after conversion | Run `SELECT forecast_timestamp FROM ML.FORECAST(...) LIMIT 3` and compare with `hour_ist`; adjust the `DATETIME(...)` conversion |
| `Unrecognized name: seasonal_period_weekly` | Weekly seasonality was not detected, so the column may be missing | Delete that line from the Step 6 query |
| `No matching signature for operator < for DATETIME and STRING` | The date was written as a plain string | Write `DATETIME '2026-05-31 00:00:00'`, as in Step 3 |
| `ARIMA_PLUS_XREG ... requires the table argument` | You called `ML.FORECAST` on the XREG model without future regressor values | Pass a query with 31 May's `hour_ist` and `is_match_hour` as the third argument |

## 🧹 Clean up

Keep `match_forecast` and `hourly_orders` (Day 5 compares against them). If you did the Boss level:

```bash
bq rm -f -m bhooklagi_$ME.match_forecast_xreg
```

✅ **Check:** `bq ls --models bhooklagi_$ME` shows `match_forecast` and no `_xreg`.

## 📌 You can now say

"I built an hourly demand forecast with ARIMA_PLUS in BigQuery ML, read its prediction intervals and
decomposition, and diagnosed why a time-only model fails on scheduled events."
Maps to: *PMLE §1.1 Developing ML models using BigQuery ML* (forecasting) and *§2.1 Exploring and
preprocessing data for ML* (filling gaps in a time series).

## Docs

- CREATE MODEL for time series (ARIMA_PLUS): https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-create-time-series
- ARIMA_PLUS_XREG: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-create-multivariate-time-series
- ML.FORECAST: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-forecast
- ML.EXPLAIN_FORECAST: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-explain-forecast
- ML.ARIMA_EVALUATE: https://cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-arima-evaluate
- Forecasting tutorial: https://cloud.google.com/bigquery/docs/arima-single-time-series-forecasting-tutorial
