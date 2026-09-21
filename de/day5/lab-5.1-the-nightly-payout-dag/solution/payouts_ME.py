"""DE 5.1 - BhookLagi nightly rider payouts (fictional company, generated data).

Copy to ~/airflow/dags/payouts_$ME.py and replace the two handles:
  sed -i "s/ME_HANDLE/$ME/g; s/PROJECT_HANDLE/$PROJECT_ID/g" ~/airflow/dags/payouts_$ME.py

Flow: wait for the day's file in GCS -> load to BigQuery -> rider payouts
      -> quality gate -> summary table. Retries + a failure callback.
"""
import logging
from datetime import timedelta

import pendulum

try:  # Airflow 3
    from airflow.sdk import DAG
except ImportError:  # Airflow 2
    from airflow import DAG

from airflow.providers.google.cloud.operators.bigquery import (
    BigQueryCheckOperator,
    BigQueryInsertJobOperator,
)
from airflow.providers.google.cloud.sensors.gcs import GCSObjectExistenceSensor
from airflow.providers.google.cloud.transfers.gcs_to_bigquery import GCSToBigQueryOperator

ME = "ME_HANDLE"
PROJECT = "PROJECT_HANDLE"
REGION = "asia-south1"
DS = f"{PROJECT}.bhooklagi_{ME}"
RAW_BUCKET = f"upes-de-{ME}-raw"


def page_tanya(context):
    """Failure callback. In real life: Slack, PagerDuty, email. Here: a loud log line."""
    ti = context["task_instance"]
    logging.error(
        "PAGE TANYA: rider payouts FAILED at task '%s' (run %s). Riders will not be paid on time!",
        ti.task_id,
        context.get("run_id"),
    )


default_args = {
    "owner": ME,
    "retries": 2,
    "retry_delay": timedelta(minutes=1),
    "on_failure_callback": page_tanya,
}

ORDERS_SCHEMA = [
    {"name": "order_id", "type": "STRING"},
    {"name": "order_ts", "type": "TIMESTAMP"},
    {"name": "customer_id", "type": "STRING"},
    {"name": "restaurant_id", "type": "STRING"},
    {"name": "area", "type": "STRING"},
    {"name": "item_count", "type": "INTEGER"},
    {"name": "amount", "type": "INTEGER"},
    {"name": "payment_method", "type": "STRING"},
    {"name": "promo_code", "type": "STRING"},
    {"name": "rider_id", "type": "STRING"},
    {"name": "promised_min", "type": "INTEGER"},
    {"name": "delivered_min", "type": "INTEGER"},
    {"name": "is_late", "type": "BOOLEAN"},
    {"name": "rating", "type": "INTEGER"},
    {"name": "channel", "type": "STRING"},
]

# BhookLagi's made-up payout rule: Rs 30 per delivery + Rs 10 bonus if on time.
# DELETE + INSERT for one day makes the task idempotent: re-running a day never double-pays.
PAYOUT_SQL = """
CREATE TABLE IF NOT EXISTS `DATASET.rider_payouts` (
  payout_day DATE, rider_id STRING, deliveries INT64, on_time INT64, payout_inr INT64
) PARTITION BY payout_day;

DELETE FROM `DATASET.rider_payouts` WHERE payout_day = DATE '{{ params.day }}';

INSERT INTO `DATASET.rider_payouts`
SELECT
  DATE '{{ params.day }}' AS payout_day,
  rider_id,
  COUNT(*) AS deliveries,
  COUNTIF(NOT is_late) AS on_time,
  COUNT(*) * 30 + COUNTIF(NOT is_late) * 10 AS payout_inr
FROM `DATASET.orders_staging`
GROUP BY rider_id;
""".replace("DATASET", DS)

# Every column must come back TRUE, or the task fails (and retries, then pages Tanya).
QUALITY_SQL = """
SELECT
  (SELECT COUNT(*) FROM `DATASET.orders_staging`) > 0                       AS has_rows,
  (SELECT COUNTIF(amount < 0) FROM `DATASET.orders_staging`) = 0            AS no_negative_amounts,
  (SELECT COUNTIF(payout_inr < 0) FROM `DATASET.rider_payouts`
     WHERE payout_day = DATE '{{ params.day }}') = 0                        AS no_negative_payouts,
  (SELECT SUM(deliveries) FROM `DATASET.rider_payouts`
     WHERE payout_day = DATE '{{ params.day }}')
    = (SELECT COUNT(*) FROM `DATASET.orders_staging`)                       AS deliveries_reconcile
""".replace("DATASET", DS)

SUMMARY_SQL = """
CREATE TABLE IF NOT EXISTS `DATASET.payout_summary` (
  payout_day DATE, riders_paid INT64, orders_delivered INT64,
  total_payout_inr INT64, late_pct FLOAT64, run_at TIMESTAMP
);

DELETE FROM `DATASET.payout_summary` WHERE payout_day = DATE '{{ params.day }}';

INSERT INTO `DATASET.payout_summary`
SELECT
  DATE '{{ params.day }}',
  (SELECT COUNT(*) FROM `DATASET.rider_payouts` WHERE payout_day = DATE '{{ params.day }}'),
  (SELECT COUNT(*) FROM `DATASET.orders_staging`),
  (SELECT SUM(payout_inr) FROM `DATASET.rider_payouts` WHERE payout_day = DATE '{{ params.day }}'),
  (SELECT ROUND(100 * COUNTIF(is_late) / COUNT(*), 2) FROM `DATASET.orders_staging`),
  CURRENT_TIMESTAMP();
""".replace("DATASET", DS)

with DAG(
    dag_id=f"payouts_{ME}",
    description="Nightly rider payouts for BhookLagi (fictional)",
    schedule="30 1 * * *",  # 01:30 IST every night
    start_date=pendulum.datetime(2026, 9, 1, tz="Asia/Kolkata"),
    catchup=False,
    default_args=default_args,
    params={"day": "2026-05-31"},
    tags=["bhooklagi", "de-5.1", ME],
) as dag:

    wait_for_file = GCSObjectExistenceSensor(
        task_id="wait_for_file",
        bucket=RAW_BUCKET,
        object="incoming/orders_{{ params.day }}.csv",
        mode="reschedule",  # frees the worker slot between checks
        poke_interval=30,
        timeout=5 * 60,
    )

    load_orders = GCSToBigQueryOperator(
        task_id="load_orders",
        bucket=RAW_BUCKET,
        source_objects=["incoming/orders_{{ params.day }}.csv"],
        destination_project_dataset_table=f"{DS}.orders_staging",
        schema_fields=ORDERS_SCHEMA,
        source_format="CSV",
        skip_leading_rows=1,
        write_disposition="WRITE_TRUNCATE",
        location=REGION,
    )

    rider_payouts = BigQueryInsertJobOperator(
        task_id="rider_payouts",
        configuration={"query": {"query": PAYOUT_SQL, "useLegacySql": False}},
        location=REGION,
    )

    quality_gate = BigQueryCheckOperator(
        task_id="quality_gate",
        sql=QUALITY_SQL,
        use_legacy_sql=False,
        location=REGION,
    )

    summary = BigQueryInsertJobOperator(
        task_id="payout_summary",
        configuration={"query": {"query": SUMMARY_SQL, "useLegacySql": False}},
        location=REGION,
    )

    wait_for_file >> load_orders >> rider_payouts >> quality_gate >> summary
