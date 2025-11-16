// Funções simples de sanitização para evitar XSS e whitespace
function sanitizeName(name) {
  return String(name || '')
    .trim()
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .slice(0, 60);
}
function sanitizeEmail(email) { return String(email || '').trim().toLowerCase(); }
function sanitizePassword(pass) { return String(pass || '').trim(); }
module.exports = { sanitizeName, sanitizeEmail, sanitizePassword };
