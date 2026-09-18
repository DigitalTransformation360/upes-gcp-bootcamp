-- DE 2.3 Boss level - the leaderboard nested back up: one row per area, top3 is ARRAY<STRUCT>.
-- Run in Cloud Shell:
--   bq query --use_legacy_sql=false "$(sed "s/[$]ME/$ME/g" boss-top3.sql)"
-- Check: bq query --use_legacy_sql=false "SELECT area, ARRAY_LENGTH(top3) AS n FROM bhooklagi_$ME.area_top_dishes ORDER BY area"
--        -> one row per area, n = 3 on every row.

CREATE OR REPLACE TABLE bhooklagi_$ME.area_top_dishes AS
WITH per_dish AS (
  SELECT o.area, item.item_name, SUM(item.qty) AS qty_sold
  FROM bhooklagi_$ME.orders_nested AS o, UNNEST(o.items) AS item
  GROUP BY o.area, item.item_name
)
SELECT
  area,
  ARRAY_AGG(STRUCT(item_name, qty_sold) ORDER BY qty_sold DESC LIMIT 3) AS top3
FROM per_dish
GROUP BY area;
