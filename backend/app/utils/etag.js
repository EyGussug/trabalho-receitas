const crypto = require('crypto');
function weakEtag(obj) {
  const s = typeof obj === 'string' ? obj : JSON.stringify(obj);
  const h = crypto.createHash('sha1').update(s).digest('hex');
  return 'W/"' + h + '"';
}
module.exports = { weakEtag };
