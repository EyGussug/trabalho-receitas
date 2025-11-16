const db = require('../../config/dbClient');

async function upsertRating({ recipeId, userKey, stars }) {
  const q = `
    INSERT INTO ratings (recipe_id, user_key, stars)
    VALUES ($1,$2,$3)
    ON CONFLICT (recipe_id, user_key)
    DO UPDATE SET stars=EXCLUDED.stars, updated_at=now()
    RETURNING *;
  `;
  const { rows } = await db.query(q, [recipeId, userKey, stars]);
  return rows[0];
}

async function getUserRating({ recipeId, userKey }) {
  const { rows } = await db.query(
    `SELECT stars FROM ratings WHERE recipe_id=$1 AND user_key=$2`,
    [recipeId, userKey]
  );
  return rows[0] || null;
}

async function recomputeMetrics(recipeId) {
  const q = `
    WITH base AS (
      SELECT
        COUNT(*)::int AS n,
        AVG(stars)::float AS avg,
        SUM(CASE WHEN created_at >= now()-interval '7 days' THEN stars END)::float
          / NULLIF(SUM(CASE WHEN created_at >= now()-interval '7 days' THEN 1 END),0) AS last7,
        SUM(CASE WHEN created_at >= now()-interval '28 days' THEN stars END)::float
          / NULLIF(SUM(CASE WHEN created_at >= now()-interval '28 days' THEN 1 END),0) AS last28
      FROM ratings WHERE recipe_id=$1
    )
    INSERT INTO recipe_metrics (recipe_id, ratings_count, avg_stars, wilson_lower, last7_avg, last28_avg, updated_at)
    SELECT
      $1, n, avg,
      CASE WHEN n>0 THEN
        GREATEST(0, ((avg/5)+1.96*1.96/(2*n)-1.96*SQRT(((avg/5)*(1-avg/5)+1.96*1.96/(4*n))/n)) / (1+1.96*1.96/n))
      ELSE 0 END,
      last7, last28, now()
    FROM base
    ON CONFLICT (recipe_id) DO UPDATE SET
      ratings_count=EXCLUDED.ratings_count,
      avg_stars=EXCLUDED.avg_stars,
      wilson_lower=EXCLUDED.wilson_lower,
      last7_avg=EXCLUDED.last7_avg,
      last28_avg=EXCLUDED.last28_avg,
      updated_at=now()
    RETURNING *;
  `;
  const { rows } = await db.query(q, [recipeId]);
  return rows[0];
}

async function getMetrics(recipeId) {
  const { rows } = await db.query(`SELECT * FROM recipe_metrics WHERE recipe_id=$1`, [recipeId]);
  return rows[0] || null;
}

module.exports = { upsertRating, getUserRating, recomputeMetrics, getMetrics };
