"""DE 4.4 - the auto-loader.

A Cloud Run function (formerly Cloud Functions), triggered through Eventarc every time an object
is finalized (created or overwritten) in the student's raw bucket. Any CSV under incoming/ is
loaded into <dataset>.<file name>_staging (replaced each time, so a re-upload gives the same
result). Files that match a MERGE rule are then merged into a clean table, keyed, so duplicates
cannot pile up.
"""
import json
import os
import re

import functions_framework
from google.cloud import bigquery

DATASET = os.environ["DATASET"]
client = bigquery.Client()

# file-name prefix -> MERGE statement (staging -> clean table, keyed on item_id)
MERGE_RULES = {
    "menu_updates": """
MERGE `{project}.{dataset}.menu_prices` T
USING `{staging}` S
ON T.item_id = S.item_id
WHEN MATCHED THEN UPDATE SET
  price = CAST(S.new_price AS NUMERIC),
  effective_from = CAST(S.effective_from AS DATE),
  source_file = @source_file,
  loaded_at = CURRENT_TIMESTAMP()
WHEN NOT MATCHED THEN INSERT
  (item_id, restaurant_id, item_name, price, effective_from, source_file, loaded_at)
VALUES
  (S.item_id, S.restaurant_id, S.item_name, CAST(S.new_price AS NUMERIC),
   CAST(S.effective_from AS DATE), @source_file, CURRENT_TIMESTAMP())
""",
}


def log(severity, message, **fields):
    """One JSON line = one structured log entry in Cloud Logging, with a severity."""
    print(json.dumps({"severity": severity, "message": message, **fields}, default=str))


@functions_framework.cloud_event
def load_csv(cloud_event):
    data = cloud_event.data
    bucket, name = data["bucket"], data["name"]

    if not name.startswith("incoming/") or not name.lower().endswith(".csv"):
        log("INFO", f"skipped {name}: not a CSV under incoming/")
        return

    base = os.path.splitext(os.path.basename(name))[0].lower()
    table = re.sub(r"[^a-z0-9_]", "_", base)
    staging = f"{client.project}.{DATASET}.{table}_staging"
    uri = f"gs://{bucket}/{name}"

    job = client.load_table_from_uri(
        uri,
        staging,
        job_config=bigquery.LoadJobConfig(
            source_format=bigquery.SourceFormat.CSV,
            skip_leading_rows=1,
            autodetect=True,
            write_disposition=bigquery.WriteDisposition.WRITE_TRUNCATE,
        ),
    )
    try:
        job.result()
    except Exception as err:  # bad file: log it loudly, then fail this event
        log("ERROR", f"load failed for {uri}", errors=job.errors or str(err))
        raise

    log("INFO", f"loaded {job.output_rows} rows from {uri} into {staging}")

    for prefix, sql in MERGE_RULES.items():
        if table.startswith(prefix):
            query = client.query(
                sql.format(project=client.project, dataset=DATASET, staging=staging),
                job_config=bigquery.QueryJobConfig(
                    query_parameters=[bigquery.ScalarQueryParameter("source_file", "STRING", name)]
                ),
            )
            query.result()
            log("INFO", f"merged {staging} into menu_prices", rows_affected=query.num_dml_affected_rows)
