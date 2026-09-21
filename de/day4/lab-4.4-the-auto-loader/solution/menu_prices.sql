-- DE 4.4 — the clean table the auto-loader MERGEs into.
-- In the console replace bhooklagi_ME with your dataset; from Cloud Shell use the README's bq command.
CREATE TABLE IF NOT EXISTS bhooklagi_ME.menu_prices (
  item_id        STRING NOT NULL,
  restaurant_id  STRING,
  item_name      STRING,
  price          NUMERIC,
  effective_from DATE,
  source_file    STRING,
  loaded_at      TIMESTAMP
);

-- Checks
SELECT COUNT(*) AS rows_in_staging FROM bhooklagi_ME.menu_updates_staging;           -- 60
SELECT COUNT(*) AS prices, COUNT(DISTINCT item_id) AS items, MAX(loaded_at) AS last_load
FROM bhooklagi_ME.menu_prices;                                                          -- 60, 60

-- The trap MERGE saves you from: append the staging rows again and count duplicates
-- (run on a scratch copy, not on menu_prices)
-- CREATE TABLE bhooklagi_ME.menu_prices_append AS SELECT * FROM bhooklagi_ME.menu_updates_staging;
-- INSERT INTO bhooklagi_ME.menu_prices_append SELECT * FROM bhooklagi_ME.menu_updates_staging;
-- SELECT COUNT(*), COUNT(DISTINCT item_id) FROM bhooklagi_ME.menu_prices_append;       -- 120, 60
