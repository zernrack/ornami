-- Run as a read-only operator. Only calendar days and aggregate counts leave Neon.
WITH activity AS (
  SELECT (created_at AT TIME ZONE 'Asia/Manila')::date AS day,
         'tree' AS event, NULL::uuid AS recipient
  FROM trees
  UNION ALL
  SELECT (g.contributed_at AT TIME ZONE 'Asia/Manila')::date,
         CASE WHEN p.kind = 'gift' THEN 'overflow'
              WHEN p.ornament_id = 'gift' THEN 'present'
              ELSE 'ornament' END,
         p.tree_id
  FROM sealed_greetings g
  JOIN tree_ornaments p ON p.id = g.placement_id
  UNION ALL
  SELECT (opened_at AT TIME ZONE 'Asia/Manila')::date, 'opened', NULL::uuid
  FROM sealed_greetings
  WHERE opened_at IS NOT NULL
), totals AS (
  SELECT day,
         count(*) FILTER (WHERE event = 'tree') AS trees_created,
         count(DISTINCT recipient) AS receiving_trees,
         count(recipient) AS greetings,
         count(*) FILTER (WHERE event = 'ornament') AS ornaments,
         count(*) FILTER (WHERE event = 'present') AS floor_gifts,
         count(*) FILTER (WHERE event = 'overflow') AS overflow_gifts,
         count(*) FILTER (WHERE event = 'opened') AS first_opens
  FROM activity
  GROUP BY GROUPING SETS ((day), ())
), calendar AS (
  SELECT (now() AT TIME ZONE 'Asia/Manila')::date - n AS day
  FROM generate_series(0, 29) AS n
  UNION ALL SELECT NULL::date
)
SELECT coalesce(to_char(c.day, 'YYYY-MM-DD'), 'All retained') AS manila_day,
       coalesce(trees_created, 0) AS trees_created,
       coalesce(receiving_trees, 0) AS receiving_trees,
       coalesce(greetings, 0) AS greetings,
       coalesce(ornaments, 0) AS ornaments,
       coalesce(floor_gifts, 0) AS floor_gifts,
       coalesce(overflow_gifts, 0) AS overflow_gifts,
       coalesce(first_opens, 0) AS first_opens
FROM calendar c LEFT JOIN totals t ON c.day IS NOT DISTINCT FROM t.day
ORDER BY c.day DESC NULLS FIRST;
