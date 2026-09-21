-- DE 4.5 — live Wikipedia edits. Source: Wikimedia Foundation EventStreams.
-- In the console replace bhooklagi_ME with your dataset; from Cloud Shell use the README's bq commands.

-- Edits per minute (IST)
SELECT FORMAT_TIMESTAMP('%H:%M', TIMESTAMP_TRUNC(event_ts, MINUTE), 'Asia/Kolkata') AS minute_ist,
       COUNT(*) AS edits
FROM bhooklagi_ME.wiki_edits
GROUP BY minute_ist
ORDER BY minute_ist;

-- Bots vs humans
SELECT IF(is_bot, 'bot', 'human') AS who,
       COUNT(*) AS edits,
       ROUND(100 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS pct,
       ROUND(AVG(change_size), 0) AS avg_bytes_changed
FROM bhooklagi_ME.wiki_edits
GROUP BY who;

-- Busiest wikis
SELECT wiki, COUNT(*) AS edits
FROM bhooklagi_ME.wiki_edits
GROUP BY wiki
ORDER BY edits DESC
LIMIT 10;

-- Hindi Wikipedia, latest edits
SELECT FORMAT_TIMESTAMP('%H:%M:%S', event_ts, 'Asia/Kolkata') AS at_ist, title, is_bot, change_size
FROM bhooklagi_ME.wiki_edits
WHERE wiki = 'hiwiki'
ORDER BY event_ts DESC
LIMIT 10;

-- Freshness
SELECT COUNT(*) AS edits,
       TIMESTAMP_DIFF(CURRENT_TIMESTAMP(), MAX(event_ts), SECOND) AS seconds_since_last_edit
FROM bhooklagi_ME.wiki_edits;

-- Boss level: largest single addition on hiwiki, and the share of minor edits
SELECT title, change_size, is_bot
FROM bhooklagi_ME.wiki_edits
WHERE wiki = 'hiwiki'
ORDER BY change_size DESC
LIMIT 1;

SELECT ROUND(100 * COUNTIF(is_minor) / COUNT(*), 1) AS minor_pct
FROM bhooklagi_ME.wiki_edits
WHERE wiki = 'hiwiki';
