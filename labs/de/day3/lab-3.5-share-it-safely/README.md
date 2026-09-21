# DE 3.5 — Bonus: Share it safely

> ⏱ **25 min** · 👥 Pairs · 💸 a few MB scanned · 📶 Medium-easy · DE Day 3 · Wrap (bonus)

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Customer IDs are fake, but we treat them as if they were real.

## The story

Sameer the analyst wants "just read access to the orders table, nothing fancy". The orders table has
customer IDs in it. Riya's answer: "He gets the numbers, not the people." Sameer, predictably, then
asks for "just one more column".

**By the end you will have** a separate dataset holding an **authorised view** of area-level
aggregates. Your buddy, playing Sameer, can query that view but gets **Access Denied** on the table
underneath. No customer IDs leave your dataset.

## You will build

```mermaid
flowchart LR
  A[(bhooklagi_$ME.orders_clean<br/>has customer_id 🔒)] -->|authorised view| B[share_$ME.area_summary<br/>aggregates only]
  S[🧑‍💼 Sameer<br/>your buddy] -->|dataViewer on share_$ME| B
  S -. ❌ Access Denied .-> A
```

## Before you start

- [ ] Cloud Shell is open and `echo $ME $PROJECT_ID $REGION` prints three values
- [ ] You have a **buddy** (your neighbour). You play Sameer for them, they play Sameer for you. No
      buddy? A mentor will be your Sameer.
- [ ] You know your buddy's Google account email and roll number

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

✅ **Check:** **78,764**.

### 2. Make a dataset just for sharing

Access in BigQuery is granted per dataset (or table). So the thing you share lives in its own box.

```bash
bq --location=$REGION mk --dataset --description "What Sameer is allowed to see" share_$ME
```

✅ **Check:** `bq ls` lists both `bhooklagi_…` and `share_…`, and `bq show share_$ME` shows
location `asia-south1` (it **must** match the source dataset's location).

### 3. Write the view: numbers, not people

```bash
bq query --use_legacy_sql=false "
CREATE OR REPLACE VIEW share_$ME.area_summary AS
SELECT DATE(order_ts, 'Asia/Kolkata')          AS order_date,
       area,
       COUNT(*)                               AS orders,
       SUM(amount)                            AS revenue,
       ROUND(AVG(rating), 2)                  AS avg_rating,
       ROUND(100 * COUNTIF(is_late) / COUNT(*), 1) AS late_pct,
       APPROX_COUNT_DISTINCT(customer_id)     AS customers
FROM bhooklagi_$ME.orders_clean
GROUP BY order_date, area"
bq show --schema --format=prettyjson share_$ME.area_summary | grep '"name"'
```

✅ **Check:** seven column names print and **none** of them is `customer_id`. `customers` is a count,
not a list. Nobody can turn it back into IDs.

### 4. Authorise the view on your private dataset

Right now the view is useless to anyone but you, because Sameer cannot read `orders_clean`. An
**authorised view** is allowed to read the source dataset *on behalf of* its readers. You add it
to the source dataset's access list:

```bash
bq show --format=prettyjson $PROJECT_ID:bhooklagi_$ME > ~/ds_$ME.json
jq --arg p "$PROJECT_ID" --arg d "share_$ME" \
  '.access += [{"view": {"projectId": $p, "datasetId": $d, "tableId": "area_summary"}}]' \
  ~/ds_$ME.json > ~/ds_new_$ME.json
bq update --source ~/ds_new_$ME.json $PROJECT_ID:bhooklagi_$ME
```

✅ **Check:** this prints your view as an entry in the access list:

```bash
bq show --format=prettyjson bhooklagi_$ME | jq '.access[] | select(.view)'
```

(Console way, same result: dataset `bhooklagi_…` → **Sharing** → **Authorize views** ⚠️ VERIFY-ON-GCP
menu name.)

### 5. Give Sameer (your buddy) the share dataset, and only that

This line **asks** for the email, so there is nothing to edit in the command:

```bash
read -p "Your buddy's Google account email: " SAMEER
bq add-iam-policy-binding --member="user:$SAMEER" --role="roles/bigquery.dataViewer" \
  $PROJECT_ID:share_$ME
```

✅ **Check:** `bq show --format=prettyjson share_$ME | grep -i "$SAMEER"` finds their email
(⚠️ VERIFY-ON-GCP: dataset-level IAM bindings may show in `bq get-iam-policy` instead). Tell your
buddy "you're in". Note: nothing was granted on `bhooklagi_$ME`.

### 6. Swap seats: be Sameer

Now **you** test your buddy's setup. Enter *their* roll number:

```bash
read -p "Your buddy's roll number: " OWNER
bq query --use_legacy_sql=false "
SELECT area, SUM(orders) AS orders, ROUND(AVG(late_pct), 1) AS avg_late_pct
FROM share_$OWNER.area_summary
WHERE order_date = '2026-05-31'
GROUP BY area ORDER BY orders DESC LIMIT 3"
```

✅ **Check:** three areas print, with Bidholi near the top on final night. You are reading your
buddy's data **through** the view.

Now try to sneak around it:

```bash
bq query --use_legacy_sql=false "SELECT customer_id FROM bhooklagi_$OWNER.orders_clean LIMIT 1"
```

✅ **Check:** `Access Denied: … User does not have permission to query table …`. 🎉 That red error is
the success message of this lab.

### 7. "Just one more column"

Sameer asks for `customer_id` "only for a quick check". Talk it through with your buddy for one
minute: if you added `customer_id` to the view's `SELECT`, would Sameer see it? (Yes. The view is
authorised by **name**, not by its SQL. Whoever can edit the view decides what leaks.)

✅ **Check:** you can say, in one sentence, why only the data owner should be able to edit an
authorised view. (Hint: that is why the view lives in *your* dataset and Sameer is only a viewer.)

## 🧠 Why this matters

Least privilege is not about trusting Sameer less, it is about blast radius. An authorised view
shares a **result** without sharing the **table**, so the raw data, with its customer IDs, never
leaves your dataset. The same idea scales up to authorised datasets, column-level security with
policy tags, row-level access policies and, on DE Day 5, Sensitive Data Protection.

## 🔥 Boss level

Tanya wants Sameer to see only **Bidholi and Rajpur Road**. Do it without a new view: create a
row access policy on `bhooklagi_$ME.orders_clean` (`CREATE ROW ACCESS POLICY … GRANT TO (…) FILTER
USING (area IN (…))`) and find out whether it applies when Sameer reads **through** the authorised
view ⚠️ VERIFY-ON-GCP. Careful: once any row access policy exists on a table, people not named in
a policy (you included) see zero rows, so add one for yourself too. Drop the policies afterwards.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| Sameer gets `Access Denied` on **the view** too | Step 4 did not stick, or Step 5 was skipped | Run the Step 4 check; re-run Step 5 |
| `Cannot authorize a view in a different location` (or similar) | `share_$ME` was created outside `asia-south1` | `bq rm -r -f -d share_$ME`, then redo Steps 2–4 with `--location=$REGION` |
| `jq: error: … Cannot iterate over null` | `ds_$ME.json` is empty (the `bq show` failed) | Run `echo $ME`, then Step 4 again |
| `Not found: Dataset …:share_` | `$OWNER` is empty; `read` values vanish in a new tab | Run the `read -p` line again |
| `BigQuery error in update operation: … concurrent` / `412` | Dataset changed between your `show` and `update` | Run all of Step 4 again |
| `Invalid member` on Step 5 | Typo in the email | Run Step 5 again and paste it carefully |

## 🧹 Clean up

Remove Sameer, remove the authorisation, delete the share dataset:

```bash
[ -z "$SAMEER" ] && read -p "Your buddy's Google account email: " SAMEER
bq remove-iam-policy-binding --member="user:$SAMEER" --role="roles/bigquery.dataViewer" $PROJECT_ID:share_$ME
bq show --format=prettyjson $PROJECT_ID:bhooklagi_$ME \
  | jq --arg d "share_$ME" '.access |= map(select(.view.datasetId != $d))' > ~/ds_clean_$ME.json
bq update --source ~/ds_clean_$ME.json $PROJECT_ID:bhooklagi_$ME
bq rm -r -f -d $PROJECT_ID:share_$ME
rm -f ~/ds_$ME.json ~/ds_new_$ME.json ~/ds_clean_$ME.json
```

✅ **Check:** `bq ls` no longer lists `share_…`, and
`bq show --format=prettyjson bhooklagi_$ME | jq '.access[] | select(.view)'` prints nothing.
Keep `orders_clean` and the gold tables: DE Day 4 and Day 5 build on them.

## 📌 You can now say

"I shared aggregated BigQuery data with an analyst through an authorised view, following least
privilege, without exposing customer identifiers."
Maps to: *Professional Data Engineer — Section 1: Designing data processing systems (designing for
security and compliance: IAM, least privilege) and Section 4: Preparing and using data for analysis
(sharing data: authorised views)*.

## Docs

- Authorised views: https://cloud.google.com/bigquery/docs/authorized-views
- Control access to datasets (`bq update --source`): https://cloud.google.com/bigquery/docs/control-access-to-resources-iam
- BigQuery IAM roles: https://cloud.google.com/bigquery/docs/access-control
- Row-level security: https://cloud.google.com/bigquery/docs/row-level-security-intro
