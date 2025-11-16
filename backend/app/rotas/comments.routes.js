const express = require('express');
const router = express.Router();

const auth = require('../middlewares/requireAuth');
const { postComment, getComments } = require('../controles/comments.controller');

const requireAuth = (typeof auth === 'function') ? auth : (auth && auth.requireAuth);
const pass = (req,res,next)=>next();

router.get('/api/recipes/:id/comments', getComments);
router.post('/api/recipes/:id/comments', (requireAuth || pass), postComment);

module.exports = router;
