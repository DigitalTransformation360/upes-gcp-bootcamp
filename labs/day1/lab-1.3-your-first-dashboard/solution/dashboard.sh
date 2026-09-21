#!/usr/bin/env bash
# Lab 1.3 — Your first dashboard: the SQL half, plus the finished report spec.
# Needs $ME and $PROJECT_ID from Lab 1.1 and day1_orders_may from Lab 1.2.

bq query --use_legacy_sql=false \
  "CREATE OR REPLACE TABLE bhooklagi_$ME.day1_dashboard AS
   SELECT
     order_id,
     DATE(order_ts, 'Asia/Kolkata') AS order_date,
     EXTRACT(HOUR FROM order_ts AT TIME ZONE 'Asia/Kolkata') AS hour_ist,
     area, restaurant_id, payment_method, channel, amount,
     IF(is_late, 1, 0) AS late_flag
   FROM bhooklagi_$ME.day1_orders_may"
bq show $PROJECT_ID:bhooklagi_$ME.day1_dashboard     # Total Rows: 78764

# ---------------------------------------------------------------------------
# Finished report (Data Studio, one page), built by clicking:
#   Data source : BigQuery > My projects > upes-de-lab-2026 > bhooklagi_$ME > day1_dashboard
#   Field edits : late_flag -> Aggregation Average, Type Percent ; order_date -> Type Date
#   Scorecard 1 : Record Count                          full month 78,764 | 31 May 5,200
#   Scorecard 2 : late_flag, renamed "Late %"           full month 19.2%  | 31 May 29.2%
#   Time series : order_date x Record Count             8 spikes, tallest 31 May = 5,200
#   Bar (horiz) : area x Record Count, desc             Rajpur Road 13,235 first | 31 May: Bidholi first
#   Donut       : payment_method x Record Count         UPI ~62, CARD ~18, WALLET ~12, COD ~8
#   Column      : hour_ist x Record Count, sort hour asc  peak at 20 | 31 May: 20 = 1,212
#   Control     : Date range control
#
# Boss level (blend): add shared.restaurants as a second source, blend on restaurant_id,
# chart cuisine x Record Count. Same answer in SQL:
bq query --use_legacy_sql=false \
  "SELECT r.cuisine, COUNT(*) AS orders
   FROM bhooklagi_$ME.day1_dashboard AS d
   JOIN shared.restaurants AS r USING (restaurant_id)
   WHERE d.order_date = '2026-05-31'
   GROUP BY r.cuisine ORDER BY orders DESC LIMIT 5"
