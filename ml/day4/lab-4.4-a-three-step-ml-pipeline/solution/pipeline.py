"""ML 4.4 · A three-step ML pipeline (BhookLagi ETA).

prepare (BigQuery: run features.sql) -> train (BigQuery ML CREATE MODEL) -> evaluate-and-gate
(ML.EVALUATE; only "promote" when test MAE beats the threshold) -> [promote, only if it passed].

Runs on Gemini Enterprise Agent Platform Pipelines (formerly Vertex AI Pipelines). The SDK is
still called google-cloud-aiplatform.

Usage (in Cloud Shell, inside ~/eta-venv, with $ME, $PROJECT_ID and $REGION set):
    python pipeline.py compile        # only writes eta_pipeline.yaml
    python pipeline.py 60             # compile + submit, MAE threshold 60 min (easy to beat)
    python pipeline.py 1              # compile + submit, MAE threshold 1 min (will be rejected)
"""
import os
import sys
from typing import NamedTuple

from kfp import compiler, dsl
from kfp.dsl import Metrics, Output

IMAGE = "python:3.11-slim"
BQ = ["google-cloud-bigquery==3.*"]
FEATURE_COLUMNS = ("hour, day_of_week, is_match_day, item_count, amount, avg_prep_min, "
                   "CAST(area_idx AS STRING) AS area")


@dsl.component(base_image=IMAGE, packages_to_install=BQ)
def prepare(project: str, location: str, dataset: str, features_sql: str) -> int:
    """Step 1: run the SAME feature recipe the rest of Day 4 uses; return the training row count."""
    from google.cloud import bigquery

    bq = bigquery.Client(project=project, location=location)
    bq.query(features_sql).result()
    rows = list(bq.query(
        f"SELECT COUNT(*) AS n FROM {dataset}.eta_training_set WHERE split = 'train'").result())
    print(f"eta_training_set rebuilt, {rows[0].n} training rows")
    return int(rows[0].n)


@dsl.component(base_image=IMAGE, packages_to_install=BQ)
def train(project: str, location: str, dataset: str, train_rows: int, model_type: str,
          feature_columns: str) -> str:
    """Step 2: train a BigQuery ML model on the 'train' split; return its name."""
    from google.cloud import bigquery

    if train_rows < 1000:
        raise ValueError(f"Only {train_rows} training rows - refusing to train on too little data")
    model_name = f"{dataset}.eta_candidate"
    sql = f"""
    CREATE OR REPLACE MODEL {model_name}
    OPTIONS (model_type = '{model_type}',
             input_label_cols = ['delivered_min'],
             data_split_method = 'NO_SPLIT')
    AS SELECT {feature_columns}, delivered_min
    FROM {dataset}.eta_training_set
    WHERE split = 'train'"""
    bigquery.Client(project=project, location=location).query(sql).result()
    print(f"trained {model_name} ({model_type}) on {train_rows} rows")
    return model_name


@dsl.component(base_image=IMAGE, packages_to_install=BQ)
def evaluate_and_gate(project: str, location: str, dataset: str, model_name: str,
                      mae_threshold: float, feature_columns: str,
                      metrics: Output[Metrics]) -> NamedTuple("Outputs", [("decision", str),
                                                                        ("mae", float)]):
    """Step 3: measure MAE on the held-out 'test' split and decide promote / reject."""
    from collections import namedtuple
    from google.cloud import bigquery

    sql = f"""
    SELECT mean_absolute_error
    FROM ML.EVALUATE(MODEL {model_name},
      (SELECT {feature_columns}, delivered_min FROM {dataset}.eta_training_set WHERE split = 'test'))"""
    row = list(bigquery.Client(project=project, location=location).query(sql).result())[0]
    mae = float(row.mean_absolute_error)
    decision = "promote" if mae < mae_threshold else "reject"
    metrics.log_metric("test_mae_min", round(mae, 3))
    metrics.log_metric("mae_threshold_min", mae_threshold)
    metrics.log_metric("promoted", 1 if decision == "promote" else 0)
    print(f"test MAE {mae:.2f} min vs threshold {mae_threshold} -> {decision}")
    return namedtuple("Outputs", ["decision", "mae"])(decision, mae)


@dsl.component(base_image=IMAGE, packages_to_install=BQ)
def promote(project: str, location: str, dataset: str, model_name: str, test_mae: float,
            run_name: str):
    """Only runs when the gate says 'promote': label the model and write an audit row."""
    from google.cloud import bigquery

    bq = bigquery.Client(project=project, location=location)
    bq.query(f"ALTER MODEL {model_name} SET OPTIONS (labels = [('stage', 'approved')])").result()
    bq.query(f"""CREATE TABLE IF NOT EXISTS {dataset}.model_promotions
                 (model STRING, test_mae_min FLOAT64, pipeline_run STRING, promoted_at TIMESTAMP)""").result()
    bq.query(f"""INSERT {dataset}.model_promotions
                 VALUES ('{model_name}', {test_mae}, '{run_name}', CURRENT_TIMESTAMP())""").result()
    print(f"promoted {model_name} (MAE {test_mae:.2f}) from run {run_name}")


@dsl.pipeline(name="bhooklagi-eta-pipeline",
              description="prepare -> train (BigQuery ML) -> evaluate-and-gate -> promote")
def eta_pipeline(project: str, location: str, dataset: str, features_sql: str,
                 mae_threshold: float = 60.0, model_type: str = "LINEAR_REG"):
    p = prepare(project=project, location=location, dataset=dataset, features_sql=features_sql)
    p.set_display_name("1 prepare features")

    t = train(project=project, location=location, dataset=dataset, train_rows=p.output,
              model_type=model_type, feature_columns=FEATURE_COLUMNS)
    t.set_display_name("2 train (BigQuery ML)")

    g = evaluate_and_gate(project=project, location=location, dataset=dataset,
                          model_name=t.output, mae_threshold=mae_threshold,
                          feature_columns=FEATURE_COLUMNS)
    g.set_display_name("3 evaluate and gate")

    with dsl.If(g.outputs["decision"] == "promote", name="mae-beats-threshold"):
        pr = promote(project=project, location=location, dataset=dataset, model_name=t.output,
                     test_mae=g.outputs["mae"], run_name=dsl.PIPELINE_JOB_NAME_PLACEHOLDER)
        pr.set_display_name("4 promote")

    # Smallest sensible machine for every step: these steps only send SQL to BigQuery.
    for task in (p, t, g, pr):
        task.set_cpu_limit("1").set_memory_limit("2G")


if __name__ == "__main__":
    compiler.Compiler().compile(eta_pipeline, "eta_pipeline.yaml")
    print("compiled -> eta_pipeline.yaml")
    if len(sys.argv) > 1 and sys.argv[1] == "compile":
        sys.exit(0)

    from google.cloud import aiplatform

    ME, PROJECT, REGION = os.environ["ME"], os.environ["PROJECT_ID"], os.environ["REGION"]
    threshold = float(sys.argv[1]) if len(sys.argv) > 1 else 60.0
    aiplatform.init(project=PROJECT, location=REGION)
    job = aiplatform.PipelineJob(
        display_name=f"{ME}-eta-pipeline",
        template_path="eta_pipeline.yaml",
        pipeline_root=f"gs://upes-de-{ME}-clean/pipeline-root",
        parameter_values={
            "project": PROJECT,
            "location": REGION,
            "dataset": f"bhooklagi_{ME}",
            "features_sql": open(os.path.expanduser(
                os.environ.get("FEATURES_SQL", "~/day4/features.sql"))).read(),
            "mae_threshold": threshold,
        },
        enable_caching=True,
        labels={"owner": ME, "lab": "ml-4-4"},
    )
    job.submit(service_account=f"pipelines-runner@{PROJECT}.iam.gserviceaccount.com")
    print(f"submitted {job.resource_name} with mae_threshold={threshold}")
