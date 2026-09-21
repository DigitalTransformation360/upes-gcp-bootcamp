-- DE 2.4 Boss level - which file holds the most rows?
-- Run in Cloud Shell:
--   bq query --use_legacy_sql=false "$(sed "s/[$]ME/$ME/g" boss-file-name.sql)"
-- Expect: orders_2026-05-31.csv on top with 5200 rows (the final - same as DE 2.1 step 4),
-- then two match days with 3823 rows each (8 and 16 May).

SELECT _FILE_NAME AS file_name, COUNT(*) AS orders
FROM bhooklagi_$ME.orders_ext
GROUP BY file_name
ORDER BY orders DESC
LIMIT 3;
