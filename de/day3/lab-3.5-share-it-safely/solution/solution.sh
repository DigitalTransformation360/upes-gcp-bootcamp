#!/usr/bin/env bash
# DE 3.5 — Share it safely: full solution. Cloud Shell, with $ME, $PROJECT_ID, $REGION set.
# Two people: the OWNER runs parts 1-5, the buddy ("Sameer") runs part 6 against the owner's roll number.
set -u

# 1. catch-up
bq show bhooklagi_$ME >/dev/null 2>&1 || bq --location=$REGION mk --dataset bhooklagi_$ME
bq show bhooklagi_$ME.orders >/dev/null 2>&1 || bq --location=$REGION load --source_format=CSV --skip_leading_rows=1 \
  bhooklagi_$ME.orders "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*.csv" \
  order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INTEGER,amount:INTEGER,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:INTEGER,delivered_min:INTEGER,is_late:BOOLEAN,rating:INTEGER,channel:STRING
bq show bhooklagi_$ME.orders_clean >/dev/null 2>&1 || bq query --use_legacy_sql=false \
  "CREATE TABLE bhooklagi_$ME.orders_clean CLUSTER BY order_id AS SELECT * FROM bhooklagi_$ME.orders"

# 2. share dataset (same location as the source!)
bq --location=$REGION mk --dataset --description "What Sameer is allowed to see" share_$ME

# 3. the view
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

# 4. authorise the view on the source dataset
bq show --format=prettyjson $PROJECT_ID:bhooklagi_$ME > ~/ds_$ME.json
jq --arg p "$PROJECT_ID" --arg d "share_$ME" \
  '.access += [{"view": {"projectId": $p, "datasetId": $d, "tableId": "area_summary"}}]' \
  ~/ds_$ME.json > ~/ds_new_$ME.json
bq update --source ~/ds_new_$ME.json $PROJECT_ID:bhooklagi_$ME
bq show --format=prettyjson bhooklagi_$ME | jq '.access[] | select(.view)'

# 5. grant the buddy read on the SHARE dataset only
read -p "Your buddy's Google account email: " SAMEER
bq add-iam-policy-binding --member="user:$SAMEER" --role="roles/bigquery.dataViewer" $PROJECT_ID:share_$ME

# 6. (run by the buddy) read through the view, then fail to read the table
read -p "Your buddy's roll number: " OWNER
bq query --use_legacy_sql=false "
SELECT area, SUM(orders) AS orders, ROUND(AVG(late_pct), 1) AS avg_late_pct
FROM share_$OWNER.area_summary
WHERE order_date = '2026-05-31'
GROUP BY area ORDER BY orders DESC LIMIT 3"
bq query --use_legacy_sql=false "SELECT customer_id FROM bhooklagi_$OWNER.orders_clean LIMIT 1"   # expected: Access Denied

# Boss level (owner): row access policy — see README; drop it afterwards:
# bq query --use_legacy_sql=false "
# CREATE ROW ACCESS POLICY sameer_two_areas ON bhooklagi_$ME.orders_clean
# GRANT TO ('user:$SAMEER') FILTER USING (area IN ('Bidholi', 'Rajpur Road'))"
# bq query --use_legacy_sql=false "DROP ROW ACCESS POLICY sameer_two_areas ON bhooklagi_$ME.orders_clean"
# Careful: once ANY row access policy exists, users not in a policy (including you) see no rows
# unless another policy grants them access. Add one for yourself or drop it straight after.

# Clean up (owner)
bq remove-iam-policy-binding --member="user:$SAMEER" --role="roles/bigquery.dataViewer" $PROJECT_ID:share_$ME
bq show --format=prettyjson $PROJECT_ID:bhooklagi_$ME \
  | jq --arg d "share_$ME" '.access |= map(select(.view.datasetId != $d))' > ~/ds_clean_$ME.json
bq update --source ~/ds_clean_$ME.json $PROJECT_ID:bhooklagi_$ME
bq rm -r -f -d $PROJECT_ID:share_$ME
rm -f ~/ds_$ME.json ~/ds_new_$ME.json ~/ds_clean_$ME.json
