-- DE 5.2 solution. Replace r0000001 with your handle ($ME) before running in the BigQuery console,
-- or run the bq commands in the README (they splice $ME in for you).

-- 1. Own copy, phone as text
CREATE OR REPLACE TABLE bhooklagi_r0000001.customers AS
SELECT * REPLACE (CAST(phone AS STRING) AS phone) FROM shared.customers;

-- 5. Findings summary (after the SDP job is DONE)
SELECT info_type.name AS detector,
       loc.record_location.field_id.name AS column_name,
       COUNT(*) AS findings
FROM bhooklagi_r0000001.sdp_findings, UNNEST(location.content_locations) AS loc
GROUP BY detector, column_name
ORDER BY findings DESC;

-- 6. The shareable view
CREATE OR REPLACE VIEW bhooklagi_r0000001.customers_masked AS
SELECT
  customer_id,
  CONCAT(SPLIT(name, " ")[OFFSET(0)], " ", LEFT(SPLIT(name, " ")[SAFE_OFFSET(1)], 1), ".") AS name,
  CONCAT("XXXXXX", RIGHT(phone, 4))                            AS phone_masked,
  CONCAT(LEFT(email, 1), "***@", SPLIT(email, "@")[OFFSET(1)]) AS email_masked,
  TO_HEX(SHA256(upi_id))                                       AS upi_token,
  area, joined_on, app_version
FROM bhooklagi_r0000001.customers;

-- 7. Row-level security: the Bidholi area manager (replace the e-mail with your own account)
CREATE OR REPLACE ROW ACCESS POLICY area_manager_bidholi
ON bhooklagi_r0000001.customers
GRANT TO ("user:student.one@example.com")
FILTER USING (area = "Bidholi");

-- A second manager covering two areas
CREATE OR REPLACE ROW ACCESS POLICY area_manager_north
ON bhooklagi_r0000001.customers
GRANT TO ("user:student.one@example.com")
FILTER USING (area IN ("Bidholi", "Rajpur Road"));
-- Policies add up (OR): a user in both policies sees the union of both filters.

-- Clean up
DROP ALL ROW ACCESS POLICIES ON bhooklagi_r0000001.customers;
