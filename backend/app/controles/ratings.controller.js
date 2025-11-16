const { upsertRating, getUserRating, recomputeMetrics, getMetrics } = require('../modelos/ratingsModel');
const { pushNotification } = require('../modelos/notificationsModel');

async function postRate(req, res, next) {
  try {
    const user = req.session.user;
    if (!user) return res.status(401).json({ error: 'Auth required' });

    const recipeId = parseInt(req.params.id, 10);
    const stars = parseInt(req.body.stars, 10);
    if (!(stars >=1 && stars <=5)) return res.status(400).json({ error: 'stars 1..5' });

    await upsertRating({ recipeId, userKey: user.email, stars });
    const metrics = await recomputeMetrics(recipeId);

    if (metrics.ratings_count >= 10) {
      const crowd = metrics.avg_stars;
      if ((stars <=2 && crowd >=4.2) || (stars >=5 && crowd <=2.5)) {
        await pushNotification({
          userKey: user.email,
          type: 'contrarian',
          payload: { recipeId, yourStars: stars, crowdAvg: crowd }
        });
      }
    }

    res.json({ ok: true, metrics });
  } catch (e) { next(e); }
}

async function getRating(req, res, next) {
  try {
    const user = req.session.user || { email: null };
    const recipeId = parseInt(req.params.id, 10);
    const [mine, metrics] = await Promise.all([
      user.email ? getUserRating({ recipeId, userKey: user.email }) : null,
      getMetrics(recipeId)
    ]);
    res.json({ mine: mine?.stars || null, metrics });
  } catch (e) { next(e); }
}

module.exports = { postRate, getRating };
