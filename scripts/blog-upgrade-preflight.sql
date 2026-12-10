BEGIN READ ONLY;
SET LOCAL row_security = off;

WITH normalized AS (
  SELECT
    id,
    status,
    nullif(regexp_replace(replace(title, E'\r\n', E'\n'), '^[[:space:]]+|[[:space:]]+$', '', 'g'), '') AS title,
    nullif(regexp_replace(replace(summary, E'\r\n', E'\n'), '^[[:space:]]+|[[:space:]]+$', '', 'g'), '') AS summary,
    cover_path,
    nullif(regexp_replace(replace(cover_alt, E'\r\n', E'\n'), '^[[:space:]]+|[[:space:]]+$', '', 'g'), '') AS cover_alt,
    author_id,
    topic,
    nullif(regexp_replace(replace(body, E'\r\n', E'\n'), '^[[:space:]]+|[[:space:]]+$', '', 'g'), '') AS body
  FROM public.blog_posts
  WHERE status <> 'draft'
), failures AS (
  SELECT id, status, array_remove(ARRAY[
    CASE WHEN (char_length(title) >= 3) IS NOT TRUE THEN 'title' END,
    CASE WHEN (char_length(summary) >= 10) IS NOT TRUE THEN 'summary' END,
    CASE WHEN cover_path IS NULL THEN 'cover_path' END,
    CASE WHEN (char_length(cover_alt) >= 3) IS NOT TRUE THEN 'cover_alt' END,
    CASE WHEN author_id IS NULL THEN 'author_id' END,
    CASE WHEN topic IS NULL THEN 'topic' END,
    CASE WHEN (char_length(body) >= 200) IS NOT TRUE THEN 'body' END
  ], NULL) AS offending_fields
  FROM normalized
)
SELECT id, status, offending_fields
FROM failures
WHERE cardinality(offending_fields) > 0
ORDER BY status, id;

ROLLBACK;
