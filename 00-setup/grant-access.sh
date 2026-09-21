#!/usr/bin/env bash
# Grants every student in students.csv what they need in the shared lab project,
# and pre-creates their two buckets so nobody can delete a classmate's data lake.
#
#   bash grant-access.sh students.csv --dry-run
#   bash grant-access.sh students.csv
#
# students.csv columns: email,me,track,team,captain
#   track = de | ml | both   (Day 1 is shared, so everyone gets the common roles)
#   captain = yes | no       (captains get the one role that launches cloud jobs)
#
# Re-running is safe: IAM bindings and bucket creation are both idempotent.
set -euo pipefail

CSV="${1:-students.csv}"
DRY="no"
[[ "${2:-}" == "--dry-run" ]] && DRY="yes"

# run <command...> — prints the command in --dry-run mode, runs it quietly otherwise.
run () {
  if [[ "$DRY" == "yes" ]]; then
    echo "    [dry-run] $*"
  else
    "$@" >/dev/null
  fi
}

: "${PROJECT_ID:?set PROJECT_ID first: export PROJECT_ID=upes-de-lab-2026}"
REGION="${REGION:-asia-south1}"
SHARED_BUCKET="${SHARED_BUCKET:-upes-de-shared}"

# ---------------------------------------------------------------------------
# Roles. Deliberately no storage.admin at PROJECT level — bucket rights are
# granted per bucket at the bottom, so a student is admin of their own two
# buckets and nothing else.
# ---------------------------------------------------------------------------

# Day 1 + everything both tracks share.
COMMON_ROLES=(
  roles/bigquery.user                    # create datasets, run queries
  roles/bigquery.jobUser                 # run jobs
  roles/serviceusage.serviceUsageConsumer # call APIs billed to this project
                                         #   (free Colab sets GOOGLE_CLOUD_QUOTA_PROJECT)
  roles/iam.serviceAccountUser           # deploy/run as the default service account
  roles/logging.viewer                   # read logs
)

# Track A — Data Engineering (DE Days 2-5).
DE_ROLES=(
  roles/pubsub.editor                    # topics + subscriptions          DE 4.1, 4.2
  roles/cloudfunctions.developer         # deploy Cloud Run functions      DE 4.4
  roles/run.developer                    # the Cloud Run side of the same  DE 4.4
  roles/run.invoker                      # invoke their own private service DE 4.4
  roles/eventarc.developer               # storage trigger, auto-loader    DE 4.4
  roles/artifactregistry.writer          # function builds push an image   DE 4.4
  roles/cloudbuild.builds.editor         # deploying from source starts a build
  roles/dataflow.viewer                  # open the trainer's job graph    DE 4.3
  roles/workflows.editor                 # deploy + run a workflow         DE 5.1 Path B
  roles/cloudscheduler.admin             # schedule that workflow          DE 5.1 Path B
  roles/dataform.editor                  # repositories + workspaces       DE 3.4
  roles/dlp.user                         # Sensitive Data Protection scans DE 5.2
  roles/dataplex.viewer                  # Knowledge Catalog search        DE 5.2
  roles/monitoring.editor                # dashboards + alerting policies  DE 5.3
  roles/composer.user                    # Managed Airflow UI, if used     DE 5.1
)

# Track B — Machine Learning (ML Days 2-5).
ML_ROLES=(
  roles/aiplatform.user                  # experiments, registry, batch, Gemini
                                         #   ML 3.2, 3.3, 4.1, 4.3, 4.4, 4.5, 5.1, 5.2, 5.4
  roles/cloudtranslate.user              # Translation API                 ML 3.4
  roles/bigquery.connectionUser          # shared gemini_conn connection   ML 5.5
  roles/cloudbuild.builds.editor         # gcloud run deploy --source      ML 4.2
  roles/run.developer                    # deploy the model service        ML 4.2
  roles/run.invoker                      # call their own private service  ML 4.2
  roles/artifactregistry.writer          # the build pushes an image       ML 4.2
)

# Captains only: the few people allowed to launch a cloud job.
DE_CAPTAIN_ROLES=(
  roles/dataflow.developer               # one Dataflow job per team, max 3 at once
)
ML_CAPTAIN_ROLES=(
  roles/storage.objectAdmin              # Cloud Build source-staging bucket, custom jobs
)

# ⚠️ VERIFY-ON-GCP before Day 1 (role names move around):
#  - roles/dataform.editor exists and can create a repository + workspace (DE 3.4);
#    use roles/dataform.admin if the editor role cannot.
#  - roles/run.developer alone can invoke a --no-allow-unauthenticated service;
#    roles/run.invoker above is the belt-and-braces for that (ML 4.2 step 5).
#  - roles/aiplatform.user lets a student see the Evaluate tab in ML 3.3. If not,
#    add roles/aiplatform.viewer to ML_ROLES.
#  - DE 3.4 Plan B (scheduled queries) needs bigquery.transfers.update, which is
#    NOT in roles/bigquery.user. Grant roles/bigquery.admin on the day if Plan B runs.

echo "project: $PROJECT_ID   region: $REGION   roster: $CSV"
[[ "$DRY" == "yes" ]] && echo "(dry run — nothing will change)"

grant_roles () {  # grant_roles <email> <role>...
  local email="$1"; shift
  local role
  for role in "$@"; do
    run gcloud projects add-iam-policy-binding "$PROJECT_ID" \
      --member="user:$email" --role="$role" --condition=None --quiet
  done
}

tail -n +2 "$CSV" | while IFS=, read -r email me track team captain; do
  [[ -z "${email// }" ]] && continue
  [[ "${email:0:1}" == "#" ]] && continue
  email="$(echo "$email" | tr -d '[:space:]')"
  me="$(echo "$me" | tr -d '[:space:]' | tr '[:upper:]' '[:lower:]')"
  track="$(echo "${track:-both}" | tr -d '[:space:]' | tr '[:upper:]' '[:lower:]')"
  captain="$(echo "${captain:-no}" | tr -d '[:space:]' | tr '[:upper:]' '[:lower:]')"

  if [[ ! "$me" =~ ^[a-z0-9]+$ ]]; then
    echo "!! skipping $email — handle '$me' must be letters and digits only"
    continue
  fi
  case "$track" in
    de|ml|both) ;;
    *) echo "!! skipping $email — track '$track' must be de, ml or both"; continue ;;
  esac
  echo "--- $email  ($me, track=$track, $team${captain:+, captain=$captain})"

  grant_roles "$email" "${COMMON_ROLES[@]}"

  if [[ "$track" == "de" || "$track" == "both" ]]; then
    grant_roles "$email" "${DE_ROLES[@]}"
    if [[ "$captain" == "yes" ]]; then
      grant_roles "$email" "${DE_CAPTAIN_ROLES[@]}"
    fi
  fi
  if [[ "$track" == "ml" || "$track" == "both" ]]; then
    grant_roles "$email" "${ML_ROLES[@]}"
    if [[ "$captain" == "yes" ]]; then
      grant_roles "$email" "${ML_CAPTAIN_ROLES[@]}"
    fi
  fi

  # read-only access to the shared reference data (both tracks need it)
  run gcloud storage buckets add-iam-policy-binding "gs://$SHARED_BUCKET" \
    --member="user:$email" --role="roles/storage.objectViewer" --quiet
  run bq add-iam-policy-binding --member="user:$email" \
    --role="roles/bigquery.dataViewer" "$PROJECT_ID:shared"

  # the student's own buckets, owned by them alone. Both tracks use the same two
  # names (upes-de-… is historical — see PROGRAM.md §6).
  for zone in raw clean; do
    bucket="gs://upes-de-$me-$zone"
    if ! gcloud storage buckets describe "$bucket" >/dev/null 2>&1; then
      run gcloud storage buckets create "$bucket" --location="$REGION" \
        --uniform-bucket-level-access --quiet
    fi
    run gcloud storage buckets add-iam-policy-binding "$bucket" \
      --member="user:$email" --role="roles/storage.admin" --quiet
  done
done

echo
echo "done."
echo "Now sign in as ONE test student per track and run these end to end:"
echo "  DE: Lab 1.1, DE 3.4 (Dataform), DE 4.2, DE 4.4"
echo "  ML: Lab 1.1, ML 3.1 (free Colab sign-in), ML 3.4 (Vision+Translate), ML 4.2, ML 5.1"
echo "Your own admin account will not hit the permission errors the students will."
