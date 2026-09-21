#!/usr/bin/env bash
# DE 5.2 Boss level: deterministic, reversible-only-with-the-key tokenisation of UPI IDs.
# Uses a TRANSIENT key (generated per request) - fine for a demo; in production use a KMS-wrapped key
# so the same UPI ID gets the same token every day.
# ⚠️ VERIFY-ON-GCP: field names of cryptoDeterministicConfig / transient key.
set -euo pipefail
cat > ~/deid-$ME.json <<'EOF'
{
  "item": {"table": {
    "headers": [{"name": "customer_id"}, {"name": "upi_id"}],
    "rows": [
      {"values": [{"stringValue": "C00001"}, {"stringValue": "aadhya65@bhookpay"}]},
      {"values": [{"stringValue": "C00002"}, {"stringValue": "ayush40@bhookpay"}]}
    ]}},
  "deidentifyConfig": {"recordTransformations": {"fieldTransformations": [{
    "fields": [{"name": "upi_id"}],
    "primitiveTransformation": {"cryptoDeterministicConfig": {
      "cryptoKey": {"transient": {"name": "bhooklagi-demo-key"}},
      "surrogateInfoType": {"name": "UPI_TOKEN"}
    }}
  }]}}
}
EOF
curl -s -X POST \
  -H "Authorization: Bearer $(gcloud auth print-access-token)" \
  -H "x-goog-user-project: $PROJECT_ID" \
  -H "Content-Type: application/json" \
  "https://dlp.googleapis.com/v2/projects/$PROJECT_ID/locations/$REGION/content:deidentify" \
  -d @"$HOME/deid-$ME.json" | jq '.item.table.rows'
# Expected: upi_id values replaced by UPI_TOKEN(NN):<base64...>. Note a transient key changes every call,
# so tokens differ between runs - which is exactly why production uses a wrapped KMS key.
