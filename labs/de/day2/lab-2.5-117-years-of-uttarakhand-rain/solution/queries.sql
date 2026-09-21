-- DE 2.5 - finished queries. Source: data.gov.in · Government Open Data Licence – India
-- Assumes header names SUBDIVISION, YEAR, JAN..DEC, ANNUAL (check with bq show --schema).
-- In the BigQuery console, replace $ME with your roll number first.
-- To print this file with your handle filled in:  sed "s/[$]ME/$ME/g" queries.sql

-- Step 4: 117 years, 1901-2017
SELECT COUNT(*) AS years, MIN(YEAR) AS first_year, MAX(YEAR) AS last_year
FROM bhooklagi_$ME.imd_rainfall
WHERE UPPER(TRIM(SUBDIVISION)) = 'UTTARAKHAND';

-- Step 5: the June picture (wettest = 488.9)
SELECT ROUND(AVG(SAFE_CAST(JUN AS FLOAT64)), 1) AS avg_june_mm,
       ROUND(MIN(SAFE_CAST(JUN AS FLOAT64)), 1) AS driest_june_mm,
       ROUND(MAX(SAFE_CAST(JUN AS FLOAT64)), 1) AS wettest_june_mm
FROM bhooklagi_$ME.imd_rainfall
WHERE UPPER(TRIM(SUBDIVISION)) = 'UTTARAKHAND';

-- Step 6: wettest Junes (top row 2013, 488.9 mm, about 3.0x the average)
WITH uk AS (
  SELECT YEAR AS year, SAFE_CAST(JUN AS FLOAT64) AS june_mm
  FROM bhooklagi_$ME.imd_rainfall
  WHERE UPPER(TRIM(SUBDIVISION)) = 'UTTARAKHAND'
)
SELECT year, ROUND(june_mm, 1) AS june_mm,
       ROUND(june_mm / AVG(june_mm) OVER (), 1) AS times_average
FROM uk
ORDER BY june_mm DESC
LIMIT 5;

-- Step 7: decades (12 rows, 1900..2010)
SELECT DIV(YEAR, 10) * 10 AS decade,
       ROUND(AVG(SAFE_CAST(ANNUAL AS FLOAT64)), 0) AS avg_annual_mm,
       ROUND(AVG(SAFE_CAST(JUN AS FLOAT64)), 0) AS avg_june_mm
FROM bhooklagi_$ME.imd_rainfall
WHERE UPPER(TRIM(SUBDIVISION)) = 'UTTARAKHAND'
GROUP BY decade
ORDER BY decade;
