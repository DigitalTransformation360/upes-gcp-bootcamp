#!/usr/bin/env bash
# Lab 1.2 — First queries in BigQuery: the finished commands, in order.
# Needs $ME, $PROJECT_ID, $REGION from Lab 1.1. Expected answers are in the comments.

SCHEMA=order_id:STRING,order_ts:TIMESTAMP,customer_id:STRING,restaurant_id:STRING,area:STRING,item_count:INTEGER,amount:INTEGER,payment_method:STRING,promo_code:STRING,rider_id:STRING,promised_min:INTEGER,delivered_min:INTEGER,is_late:BOOLEAN,rating:INTEGER,channel:STRING

# 1. public warm-up (US location, a few MB)
bq query --use_legacy_sql=false --dry_run \
  'SELECT word, SUM(word_count) AS times FROM `bigquery-public-data.samples.shakespeare` GROUP BY word ORDER BY times DESC LIMIT 10'
bq query --use_legacy_sql=false \
  'SELECT word, SUM(word_count) AS times FROM `bigquery-public-data.samples.shakespeare` GROUP BY word ORDER BY times DESC LIMIT 10'
bq query --use_legacy_sql=false \
  'SELECT LOWER(word) AS word, SUM(word_count) AS times FROM `bigquery-public-data.samples.shakespeare` WHERE LOWER(word) IN ("love", "hate", "bread", "hungry", "feast") GROUP BY 1 ORDER BY times DESC'

# 2. dataset
bq --location=$REGION mk --dataset --description="BhookLagi intern $ME" $PROJECT_ID:bhooklagi_$ME

# 3. final night -> 5200 rows
bq load --source_format=CSV --skip_leading_rows=1 \
  $PROJECT_ID:bhooklagi_$ME.day1_final_night \
  gs://upes-de-shared/bhooklagi/orders/orders_2026-05-31.csv $SCHEMA
bq show $PROJECT_ID:bhooklagi_$ME.day1_final_night

# Q1 -> 5200
bq query --use_legacy_sql=false "SELECT COUNT(*) AS orders FROM bhooklagi_$ME.day1_final_night"

# Q2 -> 29.2
bq query --use_legacy_sql=false \
  "SELECT ROUND(100 * COUNTIF(is_late) / COUNT(*), 1) AS late_pct FROM bhooklagi_$ME.day1_final_night"

# Q3 -> top row hour_ist 20, 1212 orders
bq query --use_legacy_sql=false \
  "SELECT EXTRACT(HOUR FROM order_ts AT TIME ZONE 'Asia/Kolkata') AS hour_ist, COUNT(*) AS orders
   FROM bhooklagi_$ME.day1_final_night GROUP BY hour_ist ORDER BY orders DESC LIMIT 3"

# Q4 -> Bidholi first, 19.9
bq query --use_legacy_sql=false \
  "SELECT area, COUNT(*) AS orders, ROUND(100 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS pct
   FROM bhooklagi_$ME.day1_final_night GROUP BY area ORDER BY orders DESC LIMIT 5"

# Q5: whole month -> 78764 rows
bq load --source_format=CSV --skip_leading_rows=1 \
  $PROJECT_ID:bhooklagi_$ME.day1_orders_may \
  "gs://upes-de-shared/bhooklagi/orders/orders_2026-05-*" $SCHEMA
bq show $PROJECT_ID:bhooklagi_$ME.day1_orders_may

Q5="SELECT 'whole month' AS slice, COUNT(*) AS orders, ROUND(100 * COUNTIF(is_late) / COUNT(*), 1) AS late_pct
   FROM bhooklagi_$ME.day1_orders_may
   UNION ALL
   SELECT 'final night', COUNT(*), ROUND(100 * COUNTIF(is_late) / COUNT(*), 1)
   FROM bhooklagi_$ME.day1_orders_may
   WHERE DATE(order_ts, 'Asia/Kolkata') = '2026-05-31'"
bq query --use_legacy_sql=false --dry_run "$Q5"
bq query --use_legacy_sql=false "$Q5"    # whole month 78764 19.2 ; final night 5200 29.2

# 10. job list
bq ls -j -n 5 $PROJECT_ID

# Boss level (a) payment mix -> UPI 62, CARD 18, WALLET 12, COD 8
bq query --use_legacy_sql=false \
  "SELECT payment_method, ROUND(100 * COUNT(*) / SUM(COUNT(*)) OVER ()) AS pct
   FROM bhooklagi_$ME.day1_orders_may GROUP BY payment_method ORDER BY pct DESC"
# Boss level (b) month value in crore -> 3.96
bq query --use_legacy_sql=false \
  "SELECT ROUND(SUM(amount) / 1e7, 2) AS crore FROM bhooklagi_$ME.day1_orders_may"
