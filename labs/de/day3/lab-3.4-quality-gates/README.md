# DE 3.4 — Quality gates

> ⏱ **45 min** · 👤 Solo · 💸 a few MB scanned · 📶 Medium-easy · DE Day 3 · Session 4

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real.

## The story

Last month a bad file slipped through and Kabir told investors that Clock Tower had negative
revenue. He has not forgotten. Riya's rule from today: "No gold table gets built unless the data
passes its checks. Every night. Automatically."

**By the end you will have** a Dataform workflow in SQLX (a declared source, a staging view, a gold
table built with `ref()`, and assertions for uniqueness, non-null values and row conditions), run by
hand, then scheduled every morning. If Dataform blocks you, **Plan B** at the end does the same job
with a scheduled query and `ASSERT` statements.

## You will build

```mermaid
flowchart LR
  A[(orders_clean<br/>declared source)] --> B[stg_orders<br/>view]
  B --> G{{assert_orders_sane<br/>manual gate}}
  G -->|passes| C[(area_daily<br/>gold table)]
  C --> D{{built-in assertions<br/>uniqueKey · nonNull · rowConditions}}
  E[⏰ workflow configuration<br/>06:00 IST daily] -. runs .-> A
```

## Before you start

- [ ] Cloud Shell is open and `echo $ME $PROJECT_ID $REGION` prints three values
- [ ] You finished DE 3.3 (Step 1 below catches you up if not)
- [ ] Your trainer confirmed that Dataform access and the `dataform-runner` service account are set up
      (⚠️ VERIFY-ON-GCP, see `TESTING.md`). If not, jump straight to **Plan B**.

## Steps

### 1. Catch-up (skip if DE 3.3 went fine)

```bash
bq show bhooklagi_$ME >/dev/null 2>&1 || bq --location=$REGION mk --dataset bhooklagi_$ME; \
bq show bhooklagi_$ME.orders >/dev/null 2>&1 || bq --location=$REGION load --source_format=CSV --skip_leading_rows=1 \
  bhooklagi_$ME.orders "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv" \
  order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INTEGER,amount:INTEGER,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:INTEGER,delivered_min:INTEGER,is_late:BOOLEAN,rating:INTEGER,channel:STRING; \
bq show bhooklagi_$ME.orders_clean >/dev/null 2>&1 || bq query --use_legacy_sql=false \
  "CREATE TABLE bhooklagi_$ME.orders_clean CLUSTER BY order_id AS SELECT * FROM bhooklagi_$ME.orders"
bq query --use_legacy_sql=false "SELECT COUNT(*) AS orders FROM bhooklagi_$ME.orders_clean"
```

✅ **Check:** **78,764** rows in `orders_clean`.

### 2. Create your Dataform repository

Print the names you will type, so there are no typos:

```bash
echo "Repository ID:   bhooklagi-$ME"
echo "Region:          $REGION"
echo "Service account: dataform-runner@$PROJECT_ID.iam.gserviceaccount.com"
echo "Workspace:       ws-$ME"
```

Console: left menu → **BigQuery** → **Dataform** (in 2026 it may sit under a *Pipelines* heading
⚠️ VERIFY-ON-GCP) → **Create repository**. Paste the repository ID, pick region `asia-south1`, and
choose the service account printed above → **Create**.

✅ **Check:** your `bhooklagi-…` repository appears in the list with region `asia-south1`.

### 3. Create and initialise a workspace

Open the repository → **Create development workspace** → name it with the `ws-…` name printed
above → open it → **Initialize workspace**.

✅ **Check:** the file tree on the left shows `workflow_settings.yaml` and a `definitions/` folder.

### 4. Point Dataform at your dataset

```bash
cat <<EOF
defaultProject: $PROJECT_ID
defaultLocation: $REGION
defaultDataset: bhooklagi_$ME
defaultAssertionDataset: bhooklagi_$ME
EOF
```

Open `workflow_settings.yaml`, replace every line **except** the `dataformCoreVersion` line with the
four lines Cloud Shell printed, and save.

✅ **Check:** the file has five lines, and the `defaultDataset` line shows *your* roll number.

### 5. Declare the source

In `definitions/`, create `sources.sqlx` (⋮ next to the folder → **Create file**), then paste:

```sql
config {
  type: "declaration",
  name: "orders_clean",
  description: "Cleaned orders from DE 3.3. Dataform reads it, never writes it."
}
```

✅ **Check:** the editor shows no red underline, and the status bar says the project compiled.

### 6. A staging view that uses `ref()`

Create `definitions/stg_orders.sqlx`:

```sql
config {
  type: "view",
  description: "One row per order, with the order date in Indian time."
}

SELECT
  order_id,
  DATE(order_ts, "Asia/Kolkata") AS order_date,
  area,
  restaurant_id,
  amount,
  payment_method,
  is_late,
  rating
FROM ${ref("orders_clean")}
```

`${ref("orders_clean")}` does two jobs: it fills in the full table name, **and** it tells Dataform
"this runs after `orders_clean`". That is how the dependency graph gets built.

✅ **Check:** the **Compiled queries** panel shows the real name `` `…bhooklagi_…orders_clean` ``.

### 7. The manual gate

Create `definitions/assert_orders_sane.sqlx`. An assertion is a query that returns the **bad
rows**. Zero rows = pass.

```sql
config {
  type: "assertion",
  description: "Every order has an id, a positive amount and a known payment method."
}

SELECT order_id, amount, payment_method
FROM ${ref("stg_orders")}
WHERE order_id IS NULL
   OR amount <= 0
   OR payment_method NOT IN ("UPI", "CARD", "WALLET", "COD")
```

✅ **Check:** it compiles with no errors.

### 8. The gold table, with built-in assertions

Create `definitions/area_daily.sqlx`:

```sql
config {
  type: "table",
  description: "Gold: orders and revenue per area per day.",
  dependencies: ["assert_orders_sane"],
  bigquery: {
    partitionBy: "order_date",
    clusterBy: ["area"]
  },
  assertions: {
    uniqueKey: ["order_date", "area"],
    nonNull: ["order_date", "area", "orders", "revenue"],
    rowConditions: [
      "orders > 0",
      "revenue > 0",
      "order_date BETWEEN '2026-05-01' AND '2026-05-31'"
    ]
  }
}

SELECT
  order_date,
  area,
  COUNT(*)         AS orders,
  SUM(amount)      AS revenue,
  COUNTIF(is_late) AS late_orders
FROM ${ref("stg_orders")}
GROUP BY order_date, area
```

`dependencies` is the gate: if `assert_orders_sane` finds bad rows, `area_daily` is **not built**.

✅ **Check:** open **Compiled graph**. You see `orders_clean → stg_orders → assert_orders_sane →
area_daily`, plus three assertion nodes hanging off `area_daily`.

### 9. Run it

**Start execution** → **Execute actions** → **All actions** → **Start execution**. Open the execution
from the pop-up (or **Executions** tab).

```bash
bq ls bhooklagi_$ME | grep -E "stg_orders|area_daily|assert"
bq query --use_legacy_sql=false "SELECT SUM(orders) AS final_night FROM bhooklagi_$ME.area_daily WHERE order_date = '2026-05-31'"
```

✅ **Check:** every action is green. `stg_orders` is a VIEW, `area_daily` is a TABLE, and
`final_night` is **5,200**.

### 10. Watch a gate slam shut

Tanya says "every order must have a rating". Add one line to the `WHERE` in
`assert_orders_sane.sqlx`:

```sql
   OR rating IS NULL
```

Run all actions again.

✅ **Check:** `assert_orders_sane` goes **red**, and `area_daily` is **skipped**, not rebuilt. Click
the failed assertion to see its query: it found unrated orders. Plenty of customers never rate, so
this is a bad rule, not bad data. **Delete that line again**, run once more, all green.
Deciding which rules are real is the actual job.

### 11. Schedule it

1. Click **Commit** (top left), message `quality gates`, then **Push to default branch**.
2. Repository page → **Releases & scheduling** → **Create release configuration**: ID `nightly`,
   git reference `main`, frequency **Never** (the workflow configuration will compile it) → **Create**.
3. **Create workflow configuration**: ID `gates-0600`, release configuration `nightly`, service
   account from Step 2, frequency `0 6 * * *`, time zone `Asia/Kolkata`, **All actions** → **Create**.
4. Open it and click **Execute** (⚠️ VERIFY-ON-GCP button name) to try it without waiting until 6 AM.

✅ **Check:** the workflow configuration lists a next run at 06:00, and **Workflow execution logs**
shows your manual run as successful.

## 🅱️ Plan B: scheduled query with `ASSERT` (no Dataform needed)

`ASSERT` stops a script with your message the moment a check fails, so the gold table below it
never gets rebuilt.

```bash
cat > ~/gates_$ME.sql <<EOF
ASSERT (SELECT COUNT(*) - COUNT(DISTINCT order_id) FROM bhooklagi_$ME.orders_clean) = 0
  AS 'Gate 1 failed: duplicate order_id in orders_clean';
ASSERT (SELECT COUNTIF(area IS NULL OR order_ts IS NULL) FROM bhooklagi_$ME.orders_clean) = 0
  AS 'Gate 2 failed: missing area or order_ts';
ASSERT (SELECT COUNTIF(amount <= 0) FROM bhooklagi_$ME.orders_clean) = 0
  AS 'Gate 3 failed: zero or negative amount';
CREATE OR REPLACE TABLE bhooklagi_$ME.area_daily_sql AS
SELECT DATE(order_ts, 'Asia/Kolkata') AS order_date, area, COUNT(*) AS orders, SUM(amount) AS revenue
FROM bhooklagi_$ME.orders_clean
GROUP BY order_date, area;
EOF
bq query --use_legacy_sql=false "$(cat ~/gates_$ME.sql)"
```

✅ **Check:** the script finishes and `area_daily_sql` exists (its own name, so it never fights
with the Dataform table). Now prove a gate can fail:

```bash
bq query --use_legacy_sql=false "ASSERT (SELECT COUNTIF(rating IS NULL) FROM bhooklagi_$ME.orders_clean) = 0 AS 'Every order must be rated'"
```

✅ **Check:** an error ending in `Every order must be rated`. Then schedule the good script:

```bash
bq --location=$REGION mk --transfer_config \
  --data_source=scheduled_query \
  --display_name="quality-gates-$ME" \
  --schedule="every day 00:30" \
  --params="$(jq -n --rawfile q ~/gates_$ME.sql '{query: $q}')"
bq ls --transfer_config --transfer_location=$REGION | grep quality-gates-$ME
```

✅ **Check:** one line with `quality-gates-…` (00:30 UTC is 06:00 IST). If it says access denied,
your role cannot create scheduled queries; show the trainer and keep the script.

## 🧠 Why this matters

Cleaning once is a project. Checking every night is a pipeline. Assertions turn "I think the data
is fine" into a test that fails loudly, and a dependency on the assertion keeps bad data out of
gold. Dataform adds `ref()` graphs, version control and scheduling. Knowledge Catalog (formerly
Dataplex) data-quality scans do the same job with rules you declare instead of write.

## 🔥 Boss level

Add an incremental table `area_daily_inc` (`type: "incremental"`) that only processes new dates,
using `${when(incremental(), ...)}` and `${self()}`. Run it twice and compare bytes processed in
the execution details.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `Permission denied … dataform.repositories.create` | Your account has no Dataform role | Tell a mentor, then do Plan B |
| Execution fails with `Access Denied: … bigquery.jobs.create` or `… does not have permission to act as service account` | The service account lacks BigQuery roles, or you lack `actAs` on it | Trainer fixes it once for everyone (`TESTING.md`) |
| `Could not resolve "orders_clean"` | Missing or misspelt declaration | Check `sources.sqlx`; `name` must match the table |
| `Not found: Dataset …:bhooklagi_r000…` in compiled SQL | `workflow_settings.yaml` still has the default dataset | Redo Step 4 |
| `assert_orders_sane` red on the first run | Step 10's line is still in the file | Remove `OR rating IS NULL` |
| Plan B: `Syntax error … Unexpected "$"` | You ran `cat <<'EOF'` with quotes, so `$ME` was not filled in | Use `<<EOF` exactly as shown |

## 🧹 Clean up

Nightly jobs for 65 students add up. Delete the schedules:

- Dataform: **Releases & scheduling** → delete `gates-0600`, then `nightly`.
- Plan B:

```bash
bq ls --transfer_config --transfer_location=$REGION --format=json \
  | jq -r ".[] | select(.displayName==\"quality-gates-$ME\") | .name" \
  | xargs -r -n1 bq rm -f --transfer_config
bq ls bhooklagi_$ME | awk '/assertions|assert_orders_sane/ {print $1}' | xargs -r -I{} bq rm -f -t bhooklagi_$ME.{}
bq rm -f -t bhooklagi_$ME.area_daily_sql
```

✅ **Check:** no `quality-gates-…` line in the transfer list, no workflow configuration in Dataform.
Keep `area_daily` and `orders_clean` for DE 3.5.

## 📌 You can now say

"I built a Dataform SQL workflow with dependencies and data-quality assertions and scheduled it, with
a scripted ASSERT fallback."
Maps to: *Professional Data Engineer — Section 5: Maintaining and automating data workloads
(orchestrating and scheduling jobs, monitoring data quality) and Section 2: Ingesting and processing
the data (data validation)*.

## Docs

- Dataform overview: https://cloud.google.com/dataform/docs/overview
- Create a repository: https://cloud.google.com/dataform/docs/create-repository
- Declare a source: https://cloud.google.com/dataform/docs/declare-source
- Assertions: https://cloud.google.com/dataform/docs/assertions
- Schedule with workflow configurations: https://cloud.google.com/dataform/docs/workflow-configurations
- `ASSERT` statement: https://cloud.google.com/bigquery/docs/reference/standard-sql/debugging-statements
- Scheduling queries: https://cloud.google.com/bigquery/docs/scheduling-queries
