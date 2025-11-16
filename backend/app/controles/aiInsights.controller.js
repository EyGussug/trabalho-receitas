const db = require('../../config/dbClient');

async function listInsights(req, res, next){
  try{
    const { rows } = await db.query(
      `SELECT i.recipe_id, r.title, r.slug,
              i.health_score, i.ratings_count, i.avg_stars, i.wilson_lower,
              i.last7_avg, i.last28_avg, i.delta_7d_28d, i.sentiment_30d, i.toxicity_rate_30d,
              i.stars_hist, i.intent_counts, i.computed_at
       FROM recipe_insights i
       JOIN recipes r ON r.id = i.recipe_id
       WHERE r.slug = ANY($1::text[])
       ORDER BY i.health_score DESC NULLS LAST, i.ratings_count DESC`,
      [[
        'bolo-de-cenoura','brigadeiro','crepioca','fricasse','linguica',
        'macarrao','mousse','panqueca','pave-oreo','strogonoff'
      ]]
    );
    res.json({ items: rows });
  } catch(e){ next(e); }
}

async function getInsight(req, res, next){
  try{
    const id = parseInt(req.params.id,10);
    const q = await db.query(
      `SELECT i.*, r.title, r.slug
       FROM recipe_insights i JOIN recipes r ON r.id=i.recipe_id
       WHERE i.recipe_id=$1`, [id]
    );
    if(!q.rows.length) return res.status(404).json({ error:'not found' });
    res.json(q.rows[0]);
  } catch(e){ next(e); }
}

module.exports = { listInsights, getInsight };
