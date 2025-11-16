// backend/server.js
/* eslint-disable no-console */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const fs = require('fs');
const http = require('http');
const https = require('https');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const session = require('express-session');
const SQLiteStoreFactory = require('connect-sqlite3');
const csurf = require('csurf');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const { pool } = require('./config/db');

// rotas extras da sua base
const ratingRoutes = require('./app/rotas/ratings.routes');
const commentRoutes = require('./app/rotas/comments.routes');
const notifRoutes = require('./app/rotas/notifications.routes');
const aiInsightsRoutes = require('./app/rotas/aiInsights.routes');
const aiRoutes = require('./app/rotas/ai.routes'); // RAG/insights API (/api/ai/*)
const userRoutes = require('./app/rotas/user.routes'); 

const app = express();
const SQLiteStore = SQLiteStoreFactory(session);

// ======= Config =======
const env = process.env.NODE_ENV || 'development';
const HTTP_PORT  = Number(process.env.PORT || 3000);
const HTTPS_PORT = Number(process.env.HTTPS_PORT || 3443);
const sessionSecret = process.env.SESSION_SECRET || 'dev-secret';

// ======= Segurança (CSP) =======
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      "default-src": ["'self'"],
      "script-src": ["'self'"],
      "script-src-attr": ["'none'"],
      "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      "font-src": ["'self'", "https://fonts.gstatic.com", "data:"],
      "img-src": ["'self'", "data:"],
      "connect-src": ["'self'"],
      "object-src": ["'none'"],
      "base-uri": ["'self'"],
      "frame-ancestors": ["'none'"]
    }
  },
  referrerPolicy: { policy: 'no-referrer' },
  crossOriginEmbedderPolicy: false
}));

app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ======= Sessão (antes de qualquer rota) =======
const sessionsDir = path.join(__dirname, '..', 'var', 'sessions');
fs.mkdirSync(sessionsDir, { recursive: true });

app.use(session({
  name: 'sid',
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  store: new SQLiteStore({ db: 'sessions.sqlite3', dir: sessionsDir }),
  cookie: { httpOnly: true, sameSite: 'lax', secure: env === 'production' }
}));

// ======= CSRF (antes das rotas) =======
app.use(csurf());
app.get('/api/csrf',       (req, res) => res.json({ csrfToken: req.csrfToken() }));
app.get('/api/csrf-token', (req, res) => res.json({ csrfToken: req.csrfToken() })); // alias

// ======= Router da API (users/auth) =======
const router = express.Router();
const AuthController = require('./app/controles/AuthController');

// Auth
router.post('/auth/register', AuthController.register);
router.get('/auth/me', AuthController.me);
router.post('/auth/login', AuthController.login);
router.post('/auth/logout', AuthController.logout);

// guards
function requireAuth(req, res, next) {
  if (req.session && req.session.user) return next();
  return res.status(401).json({ message: 'Não autenticado.' });
}
function requireAdmin(req, res, next) {
  if (req.session?.user?.role === 'admin') return next();
  return res.status(403).json({ message: 'Acesso restrito a administradores.' });
}

// Esqueci/reset de senha
router.post('/auth/forgot', async (req, res, next) => {
  try {
    const email = (req.body?.email || '').trim().toLowerCase();
    if (!email) return res.status(400).json({ message: 'Informe um e-mail.' });

    const u = await pool.query('SELECT id FROM users WHERE email=$1 LIMIT 1', [email]);
    let devLink = null;

    if (u.rowCount) {
      const userId = u.rows[0].id;
      const token = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

      await pool.query(
        `INSERT INTO password_resets (id, user_id, token_hash, expires_at)
         VALUES (gen_random_uuid(), $1, $2, NOW() + INTERVAL '30 minutes')`,
        [userId, tokenHash]
      );

      if (process.env.NODE_ENV !== 'production') {
        const host = req.get('host');
        devLink = `${req.protocol}://${host}/reset.html?token=${token}`;
      }
    }
    return res.status(200).json({ ok: true, devLink });
  } catch (e) { next(e); }
});

router.post('/auth/reset', async (req, res, next) => {
  try {
    const { token, password } = req.body || {};
    if (!token || !password || password.length < 6) {
      return res.status(400).json({ message: 'Token ou senha inválidos.' });
    }
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const r = await pool.query(
      `SELECT pr.id, pr.user_id
         FROM password_resets pr
        WHERE pr.token_hash=$1
          AND pr.used_at IS NULL
          AND pr.expires_at > NOW()
        LIMIT 1`,
      [tokenHash]
    );
    if (!r.rowCount) return res.status(400).json({ message: 'Link inválido ou expirado.' });

    const hash = await bcrypt.hash(password, 12);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('UPDATE users SET password_hash=$1, updated_at=NOW() WHERE id=$2', [hash, r.rows[0].user_id]);
      await client.query('UPDATE password_resets SET used_at=NOW() WHERE id=$1', [r.rows[0].id]);
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK'); throw e;
    } finally {
      client.release();
    }

    return res.status(200).json({ ok: true });
  } catch (e) { next(e); }
});

// ======= Mount das rotas =======
// API (users/auth)
app.use('/api', router);

// RAG/Insights (já exige sessão/CSRF via middlewares internos)
app.use('/api/ai', aiRoutes);

// API de usuários (MVC)
app.use('/api/users', userRoutes);

// Demais rotas modulares (já definem seus próprios caminhos)
app.use(ratingRoutes);
app.use(commentRoutes);
app.use(notifRoutes);
app.use(aiInsightsRoutes);

// Healthcheck
app.get('/api/health', (req, res) => res.json({ ok: true }));
// favicon "vazio": evita 404/COEP/CORP no DevTools
app.get('/favicon.ico', (req, res) => res.status(204).end());

// Arquivos estáticos do front
app.use(express.static(path.join(__dirname, '..', 'public')));

// 404 e erro
app.use((req, res) => res.status(404).json({ error: true, message: 'Not Found' }));
app.use((err, req, res, next) => {
  console.error('[ERR]', err.code, err.message, '\n', err.stack);
  if (err.code === 'EBADCSRFTOKEN') {
    return res.status(403).json({ error: true, code: 'CSRF_FAILED', message: 'CSRF inválido' });
  }
  res.status(500).json({ error: true, message: 'Erro interno' });
});

// ======= HTTPS opcional + HTTP =======
const CERT_DIR = path.join(__dirname, 'certs');
const keyPath  = path.join(CERT_DIR, 'localhost-key.pem');
const certPath = path.join(CERT_DIR, 'localhost.pem');

let startedHttps = false;
if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
  try {
    const creds = { key: fs.readFileSync(keyPath), cert: fs.readFileSync(certPath) };
    https.createServer(creds, app).listen(HTTPS_PORT, () => {
      console.log(`HTTPS ativo em https://localhost:${HTTPS_PORT}`);
    });
    startedHttps = true;
  } catch (e) {
    console.error('Falha ao iniciar HTTPS, seguindo só com HTTP:', e.message);
  }
}

if (startedHttps && process.env.REDIRECT_HTTP_TO_HTTPS === '1') {
  http.createServer((req, res) => {
    const host = (req.headers.host || '').replace(/:\d+$/, `:${HTTPS_PORT}`);
    res.writeHead(308, { Location: `https://${host}${req.url}` });
    res.end();
  }).listen(HTTP_PORT, () => {
    console.log(`HTTP redirecionando para HTTPS na porta http://localhost:${HTTP_PORT}`);
  });
} else {
  app.listen(HTTP_PORT, () => {
    console.log(`HTTP ativo em http://localhost:${HTTP_PORT}`);
  });
}

module.exports = app;
