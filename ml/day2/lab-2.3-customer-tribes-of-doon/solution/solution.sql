-- ML 2.3 — The customer tribes of Doon — finished SQL
-- Prerequisite: Step 0's bq load has run and the order_features view exists (see ML 2.1 solution for the view).
-- Run from Cloud Shell:
--   sed 's/\$ME/'"$ME"'/g' solution.sql | bq query --use_legacy_sql=false
-- A script shows only the last statement's result; run the SELECTs one by one to see each.

-- Step 1: one row per customer
CREATE OR REPLACE TABLE bhooklagi_$ME.customer_features AS
WITH area_rank AS (
  SELECT customer_id, area,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY COUNT(*) DESC, area) AS rk
  FROM bhooklagi_$ME.order_features
  GROUP BY customer_id, area
)
SELECT
  f.customer_id,
  COUNT(*)                                                      AS orders,
  ROUND(AVG(f.amount), 0)                                       AS avg_amount,
  ROUND(AVG(f.item_count), 2)                                   AS avg_items,
  ROUND(COUNTIF(f.is_match_day AND f.hour >= 19) / COUNT(*), 3) AS match_night_share,
  ROUND(COUNTIF(f.hour >= 22 OR f.hour < 4) / COUNT(*), 3)      AS late_night_share,
  ROUND(COUNTIF(f.used_promo) / COUNT(*), 3)                    AS promo_share,
  ROUND(COUNTIF(f.is_veg_only) / COUNT(*), 3)                   AS veg_share,
  ANY_VALUE(a.area)                                             AS favourite_area
FROM bhooklagi_$ME.order_features AS f
JOIN area_rank AS a ON a.customer_id = f.customer_id AND a.rk = 1
GROUP BY f.customer_id;

-- Step 2: k = 4
CREATE OR REPLACE MODEL bhooklagi_$ME.customer_tribes
OPTIONS (model_type = 'KMEANS', num_clusters = 4, kmeans_init_method = 'KMEANS++', standardize_features = TRUE) AS
SELECT * EXCEPT (customer_id) FROM bhooklagi_$ME.customer_features;

-- Step 3: k = 3 and k = 5, then compare
CREATE OR REPLACE MODEL bhooklagi_$ME.customer_tribes_k3
OPTIONS (model_type = 'KMEANS', num_clusters = 3, kmeans_init_method = 'KMEANS++', standardize_features = TRUE) AS
SELECT * EXCEPT (customer_id) FROM bhooklagi_$ME.customer_features;

CREATE OR REPLACE MODEL bhooklagi_$ME.customer_tribes_k5
OPTIONS (model_type = 'KMEANS', num_clusters = 5, kmeans_init_method = 'KMEANS++', standardize_features = TRUE) AS
SELECT * EXCEPT (customer_id) FROM bhooklagi_$ME.customer_features;

SELECT 3 AS k, ROUND(davies_bouldin_index, 3) AS davies_bouldin, ROUND(mean_squared_distance, 3) AS msd FROM ML.EVALUATE(MODEL bhooklagi_$ME.customer_tribes_k3)
UNION ALL
SELECT 4, ROUND(davies_bouldin_index, 3), ROUND(mean_squared_distance, 3) FROM ML.EVALUATE(MODEL bhooklagi_$ME.customer_tribes)
UNION ALL
SELECT 5, ROUND(davies_bouldin_index, 3), ROUND(mean_squared_distance, 3) FROM ML.EVALUATE(MODEL bhooklagi_$ME.customer_tribes_k5)
ORDER BY k;

-- Step 4: profiles
SELECT centroid_id AS tribe, COUNT(*) AS customers, ROUND(AVG(orders), 1) AS avg_orders,
       ROUND(AVG(avg_amount), 0) AS avg_amount, ROUND(AVG(match_night_share), 3) AS match_night_share,
       ROUND(AVG(late_night_share), 3) AS late_night_share, ROUND(AVG(promo_share), 3) AS promo_share,
       ROUND(AVG(veg_share), 3) AS veg_share, APPROX_TOP_COUNT(favourite_area, 1)[OFFSET(0)].value AS top_area
FROM ML.PREDICT(MODEL bhooklagi_$ME.customer_tribes, TABLE bhooklagi_$ME.customer_features)
GROUP BY tribe
ORDER BY tribe;

-- standardize argument: VERIFY-ON-GCP
SELECT centroid_id, feature, ROUND(numerical_value, 2) AS value
FROM ML.CENTROIDS(MODEL bhooklagi_$ME.customer_tribes, STRUCT(TRUE AS standardize))
WHERE numerical_value IS NOT NULL
ORDER BY centroid_id, feature;

-- Step 5: names (edit to match your profiles)
CREATE OR REPLACE TABLE bhooklagi_$ME.tribe_names AS
SELECT * FROM UNNEST([
  STRUCT(1 AS tribe, 'Match-Night Crew' AS name, 'MATCHDAY combo push at 7 PM on match days' AS promo),
  STRUCT(2, 'Rename me', 'Promo idea here'),
  STRUCT(3, 'Rename me', 'Promo idea here'),
  STRUCT(4, 'Rename me', 'Promo idea here')
]);

-- Step 6: tag every customer
CREATE OR REPLACE TABLE bhooklagi_$ME.customer_tribe_labels AS
SELECT p.customer_id, p.centroid_id AS tribe, n.name AS tribe_name, n.promo
FROM ML.PREDICT(MODEL bhooklagi_$ME.customer_tribes, TABLE bhooklagi_$ME.customer_features) AS p
LEFT JOIN bhooklagi_$ME.tribe_names AS n ON n.tribe = p.centroid_id;

SELECT tribe_name, COUNT(*) AS customers
FROM bhooklagi_$ME.customer_tribe_labels
GROUP BY tribe_name
ORDER BY customers DESC;

-- Boss level: behaviour only, no geography
CREATE OR REPLACE MODEL bhooklagi_$ME.customer_tribes_noarea
OPTIONS (model_type = 'KMEANS', num_clusters = 4, kmeans_init_method = 'KMEANS++', standardize_features = TRUE) AS
SELECT * EXCEPT (customer_id, favourite_area) FROM bhooklagi_$ME.customer_features;

SELECT ROUND(davies_bouldin_index, 3) AS davies_bouldin FROM ML.EVALUATE(MODEL bhooklagi_$ME.customer_tribes_noarea);

-- Clean up
DROP MODEL IF EXISTS bhooklagi_$ME.customer_tribes_k3;
DROP MODEL IF EXISTS bhooklagi_$ME.customer_tribes_k5;
DROP MODEL IF EXISTS bhooklagi_$ME.customer_tribes_noarea;
