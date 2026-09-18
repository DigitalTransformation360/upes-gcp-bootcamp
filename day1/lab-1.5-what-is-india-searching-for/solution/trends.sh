#!/usr/bin/env bash
# Lab 1.5 — What is India searching for? Finished commands, in order.
# Data source: Google Trends. Results change every day (daily sets refresh and expire),
# so there are no fixed expected answers; the checks are about shape and bytes scanned.

T='`bigquery-public-data.google_trends.international_top_rising_terms`'
TT='`bigquery-public-data.google_trends.international_top_terms`'

# 1. schema and partitioning (free)
bq show --schema --format=prettyjson bigquery-public-data:google_trends.international_top_rising_terms
bq show --format=prettyjson bigquery-public-data:google_trends.international_top_rising_terms | grep -A3 -E '"timePartitioning"|"numBytes"'

# 2. freshest daily set
bq query --use_legacy_sql=false --dry_run \
  "SELECT MAX(refresh_date) FROM $T WHERE refresh_date >= DATE_SUB(CURRENT_DATE(), INTERVAL 3 DAY)"
LATEST=$(bq query --use_legacy_sql=false --format=csv \
  "SELECT MAX(refresh_date) FROM $T WHERE refresh_date >= DATE_SUB(CURRENT_DATE(), INTERVAL 3 DAY)" | tail -1)
echo "Freshest daily set: $LATEST"

# 3. rising across India
Q3="SELECT term, COUNT(DISTINCT region_name) AS states, MIN(rank) AS best_rank
    FROM $T WHERE refresh_date = '$LATEST' AND country_code = 'IN'
    GROUP BY term ORDER BY states DESC, best_rank LIMIT 15"
bq query --use_legacy_sql=false --dry_run "$Q3"
bq query --use_legacy_sql=false "$Q3"

# 4. Uttarakhand
Q4="SELECT DISTINCT term, rank, percent_gain
    FROM $T WHERE refresh_date = '$LATEST' AND country_code = 'IN' AND region_name = 'Uttarakhand'
    ORDER BY rank"
bq query --use_legacy_sql=false --dry_run "$Q4"
bq query --use_legacy_sql=false "$Q4"

# 5. cricket
bq query --use_legacy_sql=false \
  "SELECT term, COUNT(DISTINCT region_name) AS states, MIN(rank) AS best_rank
   FROM $T WHERE refresh_date = '$LATEST' AND country_code = 'IN'
     AND (LOWER(term) LIKE '% vs %' OR LOWER(term) LIKE '%cricket%' OR LOWER(term) LIKE '%score%')
   GROUP BY term ORDER BY states DESC LIMIT 10"

# Boss level (a): rising AND top in Uttarakhand
QB="SELECT DISTINCT r.term
    FROM $T AS r
    JOIN $TT AS t
      ON r.term = t.term AND t.refresh_date = '$LATEST' AND t.country_code = 'IN' AND t.region_name = 'Uttarakhand'
    WHERE r.refresh_date = '$LATEST' AND r.country_code = 'IN' AND r.region_name = 'Uttarakhand'"
bq query --use_legacy_sql=false --dry_run "$QB"
bq query --use_legacy_sql=false "$QB"

# Boss level (b): EXPECTED TO FAIL (US source, asia-south1 destination)
bq query --use_legacy_sql=false --destination_table=$PROJECT_ID:bhooklagi_$ME.trends_uk "$Q4"

# Clean up (the rm is only a safety net in case the boss-level write did not fail)
bq rm -f -t $PROJECT_ID:bhooklagi_$ME.trends_uk
unset LATEST
