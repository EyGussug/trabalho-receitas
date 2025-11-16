const path = require('path');
require('dotenv').config(); // carrega .env na raiz do backend

const env = process.env.NODE_ENV || 'development';
const port = parseInt(process.env.PORT || '3000', 10);
const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:3000';
const sessionSecret = process.env.SESSION_SECRET || 'dev-secret';
const databaseUrl = process.env.DATABASE_URL || null;

module.exports = { env, port, corsOrigin, sessionSecret, databaseUrl };
