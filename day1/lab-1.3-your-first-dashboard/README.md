# Lab 1.3 — Your first dashboard

> ⏱ **40 min** · 👤 Solo · 💸 near zero (one small table, a few MB per refresh) · 📶 Easy · Day 1 · Session 3

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

## The story

Your five answers from this morning were a hit. Now the founders want them on a screen in the office, so
they stop asking you in WhatsApp at 11 pm. They want one page: how many orders, how many late, where, when,
and how people paid, with a way to jump to final night.

**By the end you will have** a one-page Data Studio report on your own BigQuery table, with four charts,
two scorecards and a date control, that you can share with a link.

## You will build

```mermaid
flowchart LR
  A[(bhooklagi_$ME<br/>.day1_orders_may)] -- CREATE TABLE AS --> B[(bhooklagi_$ME<br/>.day1_dashboard<br/>Indian time)]
  B -- BigQuery connector --> C[Data Studio<br/>data source]
  C --> D[Report: BhookLagi — May 2026<br/>scorecards · trend · areas · payments · hours]
```

## Before you start

- [ ] You finished Lab 1.2, and `bq ls $PROJECT_ID:bhooklagi_$ME` lists `day1_orders_may`
- [ ] You are signed in to the browser with the **same** Google account you use in Cloud Shell
      (check the avatar in the top-right corner; mixed accounts cause most of today's errors)

> **Name check:** Data Studio was called **Looker Studio** until recently. Older blogs and videos use the
> old name. Same product, same free tool.

## Steps

### 1. Make a dashboard-friendly table

Dashboards should not do time-zone maths on every refresh. We do it once in SQL: Indian date, Indian hour,
and a 0/1 late flag that is easy to average.

```bash
bq query --use_legacy_sql=false \
  "CREATE OR REPLACE TABLE bhooklagi_$ME.day1_dashboard AS
   SELECT
     order_id,
     DATE(order_ts, 'Asia/Kolkata') AS order_date,
     EXTRACT(HOUR FROM order_ts AT TIME ZONE 'Asia/Kolkata') AS hour_ist,
     area, restaurant_id, payment_method, channel, amount,
     IF(is_late, 1, 0) AS late_flag
   FROM bhooklagi_$ME.day1_orders_may"
bq show $PROJECT_ID:bhooklagi_$ME.day1_dashboard
```

✅ **Check:** `bq show` says **Total Rows: 78764** and the schema has `order_date` as `DATE` and
`late_flag` as `INTEGER`.

### 2. Open Data Studio and start a blank report

Go to https://datastudio.google.com ⚠️ VERIFY-ON-GCP (the 2026 URL; `lookerstudio.google.com` may still
redirect). The first time, it asks for your country and to accept the terms. On the home page, click
**Create** (top-left) → **Report**. A blank canvas opens with an **Add data to report** panel on top.

✅ **Check:** you see a list of connectors, with **BigQuery** near the top.

### 3. Connect your table

In the panel: **BigQuery** → **Authorize** if asked → **My projects** → `upes-de-lab-2026` →
`bhooklagi_<your roll number>` → `day1_dashboard` → **Add** (bottom-right) → **Add to report** in the
pop-up.

✅ **Check:** a default table chart appears on the canvas, and on the right the **Data** panel lists your
fields: `order_date`, `hour_ist`, `area`, `payment_method`, `amount`, `late_flag`… plus a green
**Record Count**. Green fields are numbers you can add up (metrics); the others are labels (dimensions).

### 4. Fix the late flag once, at the source

Click **Resource** in the top menu → **Manage added data sources** → **Edit** next to `day1_dashboard`.
Find `late_flag`: set **Aggregation** to **Average**, and its **Type** to **Numeric → Percent**. Check that
`order_date` has type **Date & Time → Date**. Click **Done**, then **Close**.
⚠️ VERIFY-ON-GCP (menu path Resource → Manage added data sources, and the Percent type, in the 2026 UI)

✅ **Check:** back on the canvas, nothing breaks. (You changed the meaning of a field, not a chart.)

### 5. Two scorecards: orders and late %

Delete the default table (select it, press Delete). Top toolbar → **Add a chart** → **Scorecard**. In the
right-hand **Setup** tab, set the metric to **Record Count**. Add a second scorecard with metric
`late_flag`. Rename it: click the metric chip's name and type `Late %`.

✅ **Check:** the first scorecard shows **78,764** and the second **19.2%** (or 19.16%, depending on
decimals). If the second shows a big whole number in the thousands, it is still summing; redo step 4.

### 6. The month as a line

**Add a chart** → **Time series**. Dimension: `order_date`. Metric: **Record Count**. Stretch it wide across
the canvas.

✅ **Check:** a mostly flat line around 2,000 a day with **eight spikes** (the DPL match days) and the
tallest spike on the far right: 31 May, **5,200**. Hover over it to see the number.

### 7. Where the orders come from

**Add a chart** → **Bar** (horizontal). Dimension: `area`. Metric: **Record Count**. In **Setup**, sort
by Record Count, descending.

✅ **Check:** **Rajpur Road** is the longest bar at **13,235**, then Bidholi, Clock Tower and Prem Nagar.

### 8. How people pay, and when they order

Add a **Donut chart**: dimension `payment_method`, metric **Record Count**. Then add a **Column chart**:
dimension `hour_ist`, metric **Record Count**, sorted by `hour_ist` **ascending** so the hours read left to
right.

✅ **Check:** the donut shows **UPI at about 62%**, card about 18%, wallet about 12%, cash on delivery about
8%. The column chart is small in the morning, bumps at lunch (12–13), and towers from 19 to 22, with 20
(8 pm) the tallest.

### 9. Add a date control and jump to final night

Toolbar → **Add a control** → **Date range control**. Place it at the top. In view mode (or just click it
in edit mode), choose a custom range **31 May 2026 to 31 May 2026**.

✅ **Check:** every chart changes together. Orders shows **5,200**, Late % shows **29.2%**, the column chart
peaks at **20** with **1,212**, and **Bidholi** jumps to the top bar. Set the control back to the full month
(1–31 May 2026) when you are done staring.

### 10. Make it look like a real product, then share it

Click the report name (top-left, "Untitled Report") and rename it `BhookLagi — May 2026 — $ME` using your
roll number. Add a **Text** box as a title. Toolbar → **Theme and layout** → pick any theme you like.
Then **Share** (top-right) → add your neighbour's email as **Viewer**, or **Manage access** → "Anyone with
the link can view".

✅ **Check:** your neighbour opens the link and sees your charts with numbers, not an error.

## 🧠 Why this matters

A dashboard is the last step of a pipeline: raw files → warehouse → a table shaped for people → charts.
We shaped the table in SQL (time zone, 0/1 flag) so the dashboard stays dumb and fast, and every refresh
reads a few MB instead of redoing maths. Data Studio sends a query to BigQuery for each chart, so a
narrow, pre-shaped table is also the cheap choice. Also notice who can see what: viewers of your report
see data through **your** credentials by default. With real customer data, that decision matters a lot.

## 🔥 Boss level

Show orders **by cuisine**. The cuisine lives in `shared.restaurants`, not in your table. Add it as a
second data source, then use **Blend data** (select a chart → Setup → Blend) to join on `restaurant_id`.
Which cuisine wins final night, and is it the same one that wins the month? Make a bet before you look.
⚠️ VERIFY-ON-GCP (Blend menu location in the 2026 UI)

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `upes-de-lab-2026` is missing under **My projects** | Data Studio is signed in with a different Google account than Cloud Shell | Check the avatar top-right; switch account, or use an Incognito window with only the lab account |
| "Data Set Configuration Error … Access Denied" on a chart | Same account mix-up, or `bhooklagi_$ME` belongs to someone else | Connect the table from **your** dataset; one person, one account |
| Late % shows a big whole number in the thousands | `late_flag` is being summed | Step 4: Aggregation → Average, Type → Percent |
| Date range control does nothing | The data source has no Date-type field | Step 4: set `order_date` type to Date |
| Final night shows fewer than 5,200 orders | You built charts on `order_ts` (UTC) from another table instead of `order_date` | Use `day1_dashboard` and `order_date` |
| Your neighbour sees "You need access" | The report was not shared with them | **Share** → add their email, or link access |

## 🧹 Clean up

Nothing runs in the background here: Data Studio only queries when someone opens the report. Keep the
report and `day1_dashboard` until the end of the day; Lab 1.4's clean-up drops the Day 1 tables. After that,
the report shows an error, so delete it from the Data Studio home page (⋮ next to the report → **Remove**).

✅ **Check:** your report is listed on the Data Studio home page under your account.

## 📌 You can now say

"I built and shared a self-serve BigQuery dashboard in Data Studio, with a reporting table shaped in SQL."
Maps to: *Professional Data Engineer — Preparing and using data for analysis → Preparing data for
visualization*.

## Docs

- Connect Data Studio to BigQuery: https://cloud.google.com/looker/docs/studio/connect-to-google-bigquery
- Data Studio help centre: https://support.google.com/looker-studio
- BigQuery CREATE TABLE AS SELECT: https://cloud.google.com/bigquery/docs/reference/standard-sql/data-definition-language
