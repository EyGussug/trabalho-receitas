const db = require('../../config/dbClient');

async function createComment({ recipeId, userKey, body, sentiment, toxicity, intent }) {
  const { rows } = await db.query(
    `INSERT INTO comments (recipe_id,user_key,body,sentiment,toxicity,intent)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [recipeId, userKey, body, sentiment, toxicity, intent]
  );
  return rows[0];
}

async function listComments({ recipeId, limit=50, offset=0 }) {
  const { rows } = await db.query(
    `SELECT user_key, body, sentiment, toxicity, intent, created_at
     FROM comments WHERE recipe_id=$1
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [recipeId, limit, offset]
  );
  return rows;
}

module.exports = { createComment, listComments };
