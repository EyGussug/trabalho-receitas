const express = require('express');
const router = express.Router();

const auth = require('../middlewares/requireAuth'); // pode exportar função ou { requireAuth }
const { postRate, getRating } = require('../controles/ratings.controller');

const requireAuth = (typeof auth === 'function') ? auth : (auth && auth.requireAuth);
const pass = (req,res,next)=>next();

router.get('/api/recipes/:id/rating', getRating);
router.post('/api/recipes/:id/rate', (requireAuth || pass), postRate);

module.exports = router;
