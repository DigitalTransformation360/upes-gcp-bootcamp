# DE 5.2 — Hide the phone numbers

> ⏱ **40 min** · 👤 Solo · 💸 about ₹1 (one small, row-limited scan; a few tiny queries) · 📶 Medium-easy · DE Day 5 · Session 2

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

## The story

Sameer (business analyst) has shared a screenshot in the all-hands group. It is full of customers'
full phone numbers. 😬 Riya (CTO) is calm but very, very clear: "Find every column that holds
personal data. Hide it by default. Area managers see only their own area. By tonight."

**By the end you will have** a Sensitive Data Protection scan that finds phone numbers, emails and
BhookLagi's UPI IDs (with a detector *you* wrote), a masked view that is safe to share, a row access
policy that shows an area manager only their area, and your customers table labelled so anyone can
find it — and its warning label — in Knowledge Catalog.

> 🧪 **The data is synthetic** — emails end in `@example.com`, UPI IDs in `@bhookpay`, phone numbers
> are random. We treat it as real anyway. The habits are the point: in your first job, the data
> will be real.

## You will build

```mermaid
flowchart LR
  S[(shared.customers)] --> C[(bhooklagi_$ME.customers)]
  C --> D{{Sensitive Data Protection<br/>PHONE_NUMBER · EMAIL_ADDRESS<br/>+ custom BHOOKPAY_UPI_ID}}
  D --> F[(sdp_findings)]
  C --> V[customers_masked view<br/>XXXXXX3255 · a***@example.com]
  C --> R[row access policy<br/>area = Bidholi only]
  C -. label contains_pii .-> K[Knowledge Catalog search]
```

> 📝 **Names, 2026 edition.** Sensitive Data Protection was called Cloud DLP — which is why the API
> is still `dlp.googleapis.com`. Knowledge Catalog was Dataplex, so some roles and URLs still say
> `dataplex`. Same products.

## Before you start

- [ ] Cloud Shell is open and `echo $ME $PROJECT_ID $REGION` prints three values
- [ ] `bq ls bhooklagi_$ME` works
- [ ] `jq --version` prints a version (it is pre-installed in Cloud Shell)

## Steps

### 1. Make your own copy of the customers

```bash
bq query --use_legacy_sql=false --location=$REGION \
  'CREATE OR REPLACE TABLE bhooklagi_'$ME'.customers AS
   SELECT * REPLACE (CAST(phone AS STRING) AS phone) FROM shared.customers'
```

Phone numbers are *identifiers*, not numbers you add up — so they are text. (Autodetect loaded them
as integers. Classic.)

✅ **Check:** `bq query --use_legacy_sql=false 'SELECT COUNT(*) AS n FROM bhooklagi_'$ME'.customers'` prints **6000**.

### 2. Ask Sensitive Data Protection what it sees

A quick *content* inspection: we send two rows, it sends back what it found. Nothing is stored.

```bash
cd ~
cat > inspect-$ME.json <<'EOF'
{
  "item": {
    "table": {
      "headers": [{"name": "name"}, {"name": "phone"}, {"name": "email"}, {"name": "upi_id"}],
      "rows": [
        {"values": [{"stringValue": "Aadhya Rawat"}, {"stringValue": "7177663255"},
                    {"stringValue": "aadhya.rawat8@example.com"}, {"stringValue": "aadhya65@bhookpay"}]},
        {"values": [{"stringValue": "Ayush Rana"}, {"stringValue": "8887397974"},
                    {"stringValue": "ayush.rana7@example.com"}, {"stringValue": "ayush40@bhookpay"}]}
      ]
    }
  },
  "inspectConfig": {
    "infoTypes": [{"name": "PHONE_NUMBER"}, {"name": "EMAIL_ADDRESS"}],
    "minLikelihood": "POSSIBLE",
    "includeQuote": true
  }
}
EOF
curl -s -X POST \
  -H "Authorization: Bearer $(gcloud auth print-access-token)" \
  -H "x-goog-user-project: $PROJECT_ID" \
  -H "Content-Type: application/json" \
  "https://dlp.googleapis.com/v2/projects/$PROJECT_ID/locations/$REGION/content:inspect" \
  -d @inspect-$ME.json | jq -r '.result.findings[] | [.infoType.name, .likelihood, .quote] | @tsv'
```

✅ **Check:** you see `EMAIL_ADDRESS` lines with the two emails and `PHONE_NUMBER` lines with the
two numbers. Now look for the UPI IDs. Built-in detectors know emails from every country; they have
never heard of BhookPay. 🤷

### 3. Teach it BhookLagi's UPI IDs (a custom infoType)

```bash
jq '.inspectConfig.customInfoTypes = [{
      "infoType": {"name": "BHOOKPAY_UPI_ID"},
      "regex": {"pattern": "[a-zA-Z0-9._-]{2,}@bhookpay"},
      "likelihood": "VERY_LIKELY"
    }]' inspect-$ME.json > inspect-upi-$ME.json
curl -s -X POST \
  -H "Authorization: Bearer $(gcloud auth print-access-token)" \
  -H "x-goog-user-project: $PROJECT_ID" \
  -H "Content-Type: application/json" \
  "https://dlp.googleapis.com/v2/projects/$PROJECT_ID/locations/$REGION/content:inspect" \
  -d @inspect-upi-$ME.json | jq -r '.result.findings[] | [.infoType.name, .likelihood, .quote] | @tsv'
```

⚠️ VERIFY-ON-GCP: custom infoType field names (`customInfoTypes[].regex.pattern`, `likelihood`).

✅ **Check:** two new lines: `BHOOKPAY_UPI_ID  VERY_LIKELY  aadhya65@bhookpay` and the same for Ayush.
You just wrote a detector. Real banks and wallets do exactly this for their own ID formats.

### 4. Scan the whole table (a storage inspection job)

Now the real thing: scan the BigQuery table and **save the findings to a table**. `rowsLimit` keeps
it small and cheap — 1,000 sampled rows is plenty to prove a column is personal data.

```bash
cat > scan-$ME.json <<EOF
{
  "inspectJob": {
    "storageConfig": {
      "bigQueryOptions": {
        "tableReference": {"projectId": "$PROJECT_ID", "datasetId": "bhooklagi_$ME", "tableId": "customers"},
        "rowsLimit": 1000,
        "sampleMethod": "RANDOM_START"
      }
    },
    "inspectConfig": {
      "infoTypes": [{"name": "PHONE_NUMBER"}, {"name": "EMAIL_ADDRESS"}],
      "customInfoTypes": [{"infoType": {"name": "BHOOKPAY_UPI_ID"},
                           "regex": {"pattern": "[a-zA-Z0-9._-]{2,}@bhookpay"},
                           "likelihood": "VERY_LIKELY"}],
      "minLikelihood": "POSSIBLE"
    },
    "actions": [{"saveFindings": {"outputConfig": {"table":
      {"projectId": "$PROJECT_ID", "datasetId": "bhooklagi_$ME", "tableId": "sdp_findings"}}}}]
  }
}
EOF
JOB=$(curl -s -X POST \
  -H "Authorization: Bearer $(gcloud auth print-access-token)" \
  -H "x-goog-user-project: $PROJECT_ID" \
  -H "Content-Type: application/json" \
  "https://dlp.googleapis.com/v2/projects/$PROJECT_ID/locations/$REGION/dlpJobs" \
  -d @scan-$ME.json | jq -r .name)
echo $JOB
```

Wait a minute or two, then ask how it is going (repeat until `DONE`):

```bash
curl -s -H "Authorization: Bearer $(gcloud auth print-access-token)" \
  -H "x-goog-user-project: $PROJECT_ID" \
  "https://dlp.googleapis.com/v2/$JOB" | jq '{state, stats: .inspectDetails.result.infoTypeStats}'
```

⚠️ VERIFY-ON-GCP: that the SDP service agent can read your dataset and write `sdp_findings` in
`asia-south1` with the roles the trainer set up.

✅ **Check:** `echo $JOB` printed `projects/.../dlpJobs/i-...`, and the status ends with `"state": "DONE"`
and counts for `EMAIL_ADDRESS`, `PHONE_NUMBER` and `BHOOKPAY_UPI_ID`.

### 5. Read the findings like an auditor

```bash
bq query --use_legacy_sql=false \
  'SELECT info_type.name AS detector,
          loc.record_location.field_id.name AS column_name,
          COUNT(*) AS findings
   FROM bhooklagi_'$ME'.sdp_findings, UNNEST(location.content_locations) AS loc
   GROUP BY detector, column_name
   ORDER BY findings DESC'
```

✅ **Check:** each detector points at the column you expect — `email`, `phone`, `upi_id` — with counts
in the hundreds (never more than 1,000, because you sampled 1,000 rows). If `PHONE_NUMBER` also shows
up somewhere odd, that is a *false positive*: normal, and exactly why humans review scans.

### 6. Build the view you are allowed to share

```bash
bq query --use_legacy_sql=false --location=$REGION \
  'CREATE OR REPLACE VIEW bhooklagi_'$ME'.customers_masked AS
   SELECT
     customer_id,
     CONCAT(SPLIT(name, " ")[OFFSET(0)], " ", LEFT(SPLIT(name, " ")[SAFE_OFFSET(1)], 1), ".") AS name,
     CONCAT("XXXXXX", RIGHT(phone, 4))                          AS phone_masked,
     CONCAT(LEFT(email, 1), "***@", SPLIT(email, "@")[OFFSET(1)]) AS email_masked,
     TO_HEX(SHA256(upi_id))                                     AS upi_token,
     area, joined_on, app_version
   FROM bhooklagi_'$ME'.customers'
bq query --use_legacy_sql=false 'SELECT * FROM bhooklagi_'$ME'.customers_masked ORDER BY customer_id LIMIT 3'
```

The `upi_token` is a hash: Sameer can still count repeat payers and join tables on it, but he
cannot read the UPI ID. (Unsalted hashes of guessable values *can* be brute-forced — the Boss level
fixes that.)

✅ **Check:** the first row reads `C00001 · Aadhya R. · XXXXXX3255 · a***@example.com · <64 hex chars> · Race Course`.

### 7. Area managers see only their area (row-level security)

Pretend you are the Bidholi area manager. Grant *yourself* a policy that filters to Bidholi:

```bash
bq query --use_legacy_sql=false --location=$REGION \
  'CREATE OR REPLACE ROW ACCESS POLICY area_manager_bidholi
   ON bhooklagi_'$ME'.customers
   GRANT TO ("user:'$(gcloud config get-value account)'")
   FILTER USING (area = "Bidholi")'
bq query --use_legacy_sql=false \
  'SELECT area, COUNT(*) AS customers FROM bhooklagi_'$ME'.customers GROUP BY area'
bq query --use_legacy_sql=false \
  'SELECT area, COUNT(*) AS customers FROM bhooklagi_'$ME'.customers_masked GROUP BY area'
```

✅ **Check:** both queries return **one row: Bidholi**. The policy follows the data into the view.
Every other area has vanished — for you. The table still has 6,000 rows.

> 🤯 **The surprise that catches everyone:** once a table has *any* row access policy, a user who is
> not named in *some* policy sees **zero rows** — not all rows. Security that fails closed. Your
> Rajpur Road manager needs their own policy (or add both areas: `area IN ("Bidholi", "Rajpur Road")`).

### 8. Column-level protection (the idea — trainer demo)

Views are great, but people can still query the base table if they have access to it. The stronger
tool is **column-level access control**: you attach a **policy tag** (say `pii.phone`) to the `phone`
column, and only people with the *Fine-Grained Reader* role on that tag can read it. Everyone else
gets an error — or, with **dynamic data masking**, a masked value like `XXXXXX3255` automatically, no
view needed. Taxonomies are an admin job, so your trainer shows this one live.

⚠️ VERIFY-ON-GCP: where policy tag taxonomies are managed in the 2026 Console (BigQuery → Policy
tags) now that Data Catalog is shut down.

✅ **Check:** you can explain, in one sentence, the difference between a masked *view* and a masked *column*.

### 9. Label it so the whole company can find it (Knowledge Catalog)

```bash
bq update \
  --set_label contains_pii:true \
  --set_label data_owner:$ME \
  --description "BhookLagi customers (synthetic). Contains PII: phone, email, UPI ID. Share customers_masked, never this table." \
  bhooklagi_$ME.customers
bq show --format=prettyjson bhooklagi_$ME.customers | jq '{labels, description}'
```

Now open the Console → search bar → **Knowledge Catalog** → **Search**, and type `bhooklagi_$ME`
(with your real handle). Click your `customers` table: the description and labels are there for the
next intern who finds it. Try filtering by the label too.

⚠️ VERIFY-ON-GCP: label filter syntax in Knowledge Catalog search, and how long a new label takes
to appear in search results.

✅ **Check:** `bq show` prints both labels and the description, and Knowledge Catalog search finds your table.

## 🧠 Why this matters

You cannot protect what you have not found — **discover** first (SDP scans, custom detectors), then
**protect in layers**: masked views for sharing, row access policies for "only your area", policy
tags for "only people allowed to see phones", IAM on datasets for everything else. And **label**
what you found, so the next person does not have to rediscover it. In India, the Digital Personal
Data Protection Act makes this more than good manners.

## 🔥 Boss level

Replace `TO_HEX(SHA256(upi_id))` with a proper de-identification: use Sensitive Data Protection's
`content:deidentify` with a `cryptoDeterministicConfig` (or `cryptoHashConfig`) transformation on
the UPI column of your three test rows. *Hint:* the transient key option needs no key management.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `PERMISSION_DENIED ... dlp.inspectFindings` / `dlp.jobs.create` | Your account lacks the Sensitive Data Protection user role | Tell a mentor your roll number |
| `jq: error ... Cannot iterate over null` | No findings came back (or an error did) | Re-run the `curl` without the `| jq ...` part and read the error |
| DLP job `state: FAILED`, error mentions BigQuery access | The SDP service agent cannot read/write your dataset | Mentor: check the service agent's roles (see TESTING.md) |
| `Unrecognized name: phone` in the view | You copied the table before Step 1 finished, or from the wrong source | Re-run Step 1, then Step 6 |
| `Syntax error ... GRANT TO` | The account e-mail did not splice into the quotes | Run `gcloud config get-value account` alone; if empty, run `gcloud auth list` |
| Every query now returns **0 rows** | A row access policy exists and you are not in it (did you edit the e-mail?) | `DROP ALL ROW ACCESS POLICIES ON bhooklagi_$ME.customers` and re-create |

## 🧹 Clean up

```bash
bq query --use_legacy_sql=false 'DROP ALL ROW ACCESS POLICIES ON bhooklagi_'$ME'.customers'
bq rm -f -t bhooklagi_$ME.sdp_findings
curl -s -X DELETE -H "Authorization: Bearer $(gcloud auth print-access-token)" \
  -H "x-goog-user-project: $PROJECT_ID" "https://dlp.googleapis.com/v2/$JOB"
rm -f ~/inspect-$ME.json ~/inspect-upi-$ME.json ~/scan-$ME.json
# keep customers + customers_masked: "protect one thing" in the capstone can build on them
```

✅ **Check:** `SELECT COUNT(*) FROM bhooklagi_$ME.customers` is back to **6000**.

## 📌 You can now say

"I found PII with Sensitive Data Protection (including a custom detector), shipped a masked view,
enforced row-level security per area, and catalogued the table in Knowledge Catalog."
Maps to: *Professional Data Engineer — Section 1: Designing data processing systems → Designing for
security and compliance* (IAM, data privacy and Sensitive Data Protection, data governance).

## Docs

- Inspect text and tables: https://cloud.google.com/sensitive-data-protection/docs/inspecting-text
- Custom regex infoTypes: https://cloud.google.com/sensitive-data-protection/docs/creating-custom-infotypes-regex
- Inspect BigQuery storage: https://cloud.google.com/sensitive-data-protection/docs/inspecting-storage
- Row-level security: https://cloud.google.com/bigquery/docs/row-level-security-intro
- Column-level access control and data masking: https://cloud.google.com/bigquery/docs/column-level-security-intro
- Knowledge Catalog search: https://cloud.google.com/dataplex/docs/search-assets

> These pages were not re-fetched while writing this guide; every command is listed in `../TESTING.md`
> for a run on the real project before class.
