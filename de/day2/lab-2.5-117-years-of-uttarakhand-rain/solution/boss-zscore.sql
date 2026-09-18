-- DE 2.5 Boss level - the most unusual months in Uttarakhand, 1901-2017, by z-score.
-- Source: data.gov.in · Government Open Data Licence – India
-- Run in Cloud Shell:
--   bq query --use_legacy_sql=false "$(sed "s/[$]ME/$ME/g" boss-zscore.sql)"
-- A z-score says how many standard deviations a value sits above that calendar month's
-- 117-year mean, so a wet July and a wet November are compared fairly.

WITH uk AS (
  SELECT YEAR AS year,
    SAFE_CAST(JAN AS FLOAT64) AS JAN, SAFE_CAST(FEB AS FLOAT64) AS FEB,
    SAFE_CAST(MAR AS FLOAT64) AS MAR, SAFE_CAST(APR AS FLOAT64) AS APR,
    SAFE_CAST(MAY AS FLOAT64) AS MAY, SAFE_CAST(JUN AS FLOAT64) AS JUN,
    SAFE_CAST(JUL AS FLOAT64) AS JUL, SAFE_CAST(AUG AS FLOAT64) AS AUG,
    SAFE_CAST(SEP AS FLOAT64) AS SEP, SAFE_CAST(OCT AS FLOAT64) AS OCT,
    SAFE_CAST(NOV AS FLOAT64) AS NOV, SAFE_CAST(DEC AS FLOAT64) AS DEC
  FROM bhooklagi_$ME.imd_rainfall
  WHERE UPPER(TRIM(SUBDIVISION)) = 'UTTARAKHAND'
),
long AS (
  SELECT year, month, mm
  FROM uk
  UNPIVOT (mm FOR month IN (JAN, FEB, MAR, APR, MAY, JUN, JUL, AUG, SEP, OCT, NOV, DEC))
),
stats AS (
  SELECT month, AVG(mm) AS mean_mm, STDDEV_SAMP(mm) AS sd_mm
  FROM long
  GROUP BY month
)
SELECT l.year, l.month, ROUND(l.mm, 1) AS mm,
       ROUND(s.mean_mm, 1) AS month_mean_mm,
       ROUND((l.mm - s.mean_mm) / s.sd_mm, 2) AS z_score
FROM long AS l
JOIN stats AS s ON l.month = s.month
ORDER BY z_score DESC
LIMIT 5;
