#!/usr/bin/env bash
# Grants every student in students.csv what they need in the shared lab project,
# and pre-creates their two buckets so nobody can delete a classmate's data lake.
#
#   bash grant-access.sh students.csv --dry-run
#   bash grant-access.sh students.csv
#
# students.csv columns: email,me,team,captain
set -euo pipefail

CSV="${1:-students.csv}"
DRY=""
[[ "${2:-}" == "--dry-run" ]] && DRY="echo [dry-run]"

: "${PROJECT_ID:?set PROJECT_ID first: export PROJECT_ID=upes-de-lab-2026}"
REGION="${REGION:-asia-south1}"
SHARED_BUCKET="${SHARED_BUCKET:-upes-de-shared}"

# Project-level roles every student gets. Deliberately no storage.admin at project level:
# bucket rights are granted per bucket below.
STUDENT_ROLES=(
  roles/bigquery.user                 # create datasets, run queries
  roles/bigquery.jobUser              # run jobs
  roles/pubsub.editor                 # topics + subscriptions
  roles/cloudfunctions.developer      # deploy Cloud Run functions
  roles/run.developer                 # the Cloud Run side of the same thing
  roles/eventarc.developer            # storage trigger for the auto-loader
  roles/artifactregistry.writer       # function builds push an image
  roles/iam.serviceAccountUser        # deploy/run as the default service account
  roles/dlp.user                      # Sensitive Data Protection scans
  roles/dataplex.viewer               # Knowledge Catalog search
  roles/monitoring.editor             # dashboards + alerting policies
  roles/logging.viewer                # read logs
  roles/composer.user                 # Airflow UI on day 4
)
# Captains only: they are the ones who launch Dataflow jobs.
CAPTAIN_ROLES=(
  roles/dataflow.developer
)

echo "project: $PROJECT_ID   region: $REGION   roster: $CSV"
[[ -n "$DRY" ]] && echo "(dry run — nothing will change)"

tail -n +2 "$CSV" | while IFS=, read -r email me team captain; do
  [[ -z "${email// }" ]] && continue
  email="$(echo "$email" | tr -d '[:space:]')"
  me="$(echo "$me" | tr -d '[:space:]' | tr '[:upper:]' '[:lower:]')"
  captain="$(echo "${captain:-no}" | tr -d '[:space:]' | tr '[:upper:]' '[:lower:]')"
  if [[ ! "$me" =~ ^[a-z0-9]+$ ]]; then
    echo "!! skipping $email — handle '$me' must be letters and digits only"
    continue
  fi
  echo "--- $email  ($me, $team${captain:+, captain=$captain})"

  for role in "${STUDENT_ROLES[@]}"; do
    $DRY gcloud projects add-iam-policy-binding "$PROJECT_ID" \
      --member="user:$email" --role="$role" --condition=None --quiet >/dev/null
  done
  if [[ "$captain" == "yes" ]]; then
    for role in "${CAPTAIN_ROLES[@]}"; do
      $DRY gcloud projects add-iam-policy-binding "$PROJECT_ID" \
        --member="user:$email" --role="$role" --condition=None --quiet >/dev/null
    done
  fi

  # read-only access to the shared reference data
  $DRY gcloud storage buckets add-iam-policy-binding "gs://$SHARED_BUCKET" \
    --member="user:$email" --role="roles/storage.objectViewer" --quiet >/dev/null
  $DRY bq add-iam-policy-binding --member="user:$email" \
    --role="roles/bigquery.dataViewer" "$PROJECT_ID:shared" >/dev/null

  # the student's own buckets, owned by them alone
  for zone in raw clean; do
    bucket="gs://upes-de-$me-$zone"
    if ! gcloud storage buckets describe "$bucket" >/dev/null 2>&1; then
      $DRY gcloud storage buckets create "$bucket" --location="$REGION" \
        --uniform-bucket-level-access --quiet >/dev/null
    fi
    $DRY gcloud storage buckets add-iam-policy-binding "$bucket" \
      --member="user:$email" --role="roles/storage.admin" --quiet >/dev/null
  done
done

echo
echo "done. Now sign in as ONE test student and run Lab 1.1, Lab 3.2 and Lab 4.2 end to end."
echo "Your own admin account will not hit the permission errors the students will."
