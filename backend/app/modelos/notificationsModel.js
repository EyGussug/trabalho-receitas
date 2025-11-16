const db = require('../../config/dbClient');

async function pushNotification({ userKey, type, payload }) {
  const { rows } = await db.query(
    `INSERT INTO notifications (user_key, type, payload)
     VALUES ($1,$2,$3) RETURNING *`,
    [userKey, type, payload]
  );
  return rows[0];
}

async function listForUser(userKey, { onlyUnread=false, limit=30 } = {}) {
  const q = `
    SELECT id, type, payload, is_read, created_at
    FROM notifications
    WHERE (user_key=$1 OR user_key='*')
      ${onlyUnread ? 'AND is_read=false' : ''}
    ORDER BY created_at DESC
    LIMIT $2
  `;
  const { rows } = await db.query(q, [userKey, limit]);
  return rows;
}

async function markRead(userKey, id) {
  const { rowCount } = await db.query(
    `UPDATE notifications SET is_read=true, read_at=now()
     WHERE id=$1 AND (user_key=$2 OR user_key='*')`,
    [id, userKey]
  );
  return rowCount > 0;
}

async function markAllRead(userKey) {
  await db.query(
    `UPDATE notifications SET is_read=true, read_at=now()
     WHERE (user_key=$1 OR user_key='*') AND is_read=false`,
    [userKey]
  );
}

module.exports = { pushNotification, listForUser, markRead, markAllRead };
