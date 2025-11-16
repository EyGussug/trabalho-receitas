// backend/app/controles/AuthController.js
const bcrypt = require('bcryptjs');
const User = require('../modelos/User');

const ONE_DAY = 24 * 60 * 60 * 1000;
const THIRTY_DAYS = 30 * ONE_DAY;

const AuthController = {
  // Controlador pra autenticação
  async register(req, res, next) {
    try {
      const { name, email, password } = (req.bodySanitized || req.body || {});
      if (!name || !email || !password) {
        return res.status(400).json({ message: 'Campos obrigatórios ausentes.' });
      }
      const exists = await User.findByEmail(String(email).toLowerCase().trim());
      if (exists) {
        return res.status(409).json({ message: 'E-mail já cadastrado.' });
      }
      const passwordHash = await bcrypt.hash(password, 12);
      const user = await User.create({ name, email: String(email).toLowerCase().trim(), passwordHash, role: 'user' });
      return res.status(201).json(User.toPublic(user));
    } catch (err) {
      if (err && err.code === '23505') {
        return res.status(409).json({ message: 'E-mail já cadastrado.' });
      }
      if (err && (err.code === '42P01' || err.code === '42703')) {
        return res.status(500).json({ message: 'Esquema de banco inconsistente. Rode as migrações.' });
      }
      return next(err);
    }
  },

  // NOVO: grava sessão corretamente
  async login(req, res, next) {
    try {
      const { email, password, remember } = req.body || {};
      if (!email || !password) {
        return res.status(400).json({ message: 'Informe e-mail e senha.' });
      }
      const u = await User.findByEmail(String(email).toLowerCase().trim());
      if (!u) return res.status(401).json({ message: 'Credenciais inválidas.' });

      const ok = await bcrypt.compare(String(password), u.passwordHash || '');
      if (!ok) return res.status(401).json({ message: 'Credenciais inválidas.' });

      // evita fixation: renova o ID da sessão antes de popular
      req.session.regenerate((err) => {
        if (err) return next(err);

        // respeita "manter conectado" --> cookie persistente por 30 dias
        if (remember) {
          req.session.cookie.maxAge = THIRTY_DAYS;
        } else {
          // cookie de sessão (fecha ao encerrar o navegador)
          req.session.cookie.expires = false;
        }

        req.session.user = User.toPublic(u);
        // salva e responde
        req.session.save((err2) => {
          if (err2) return next(err2);
          return res.status(200).json({ user: req.session.user });
        });
      });
    } catch (err) {
      return next(err);
    }
  },

  // retorna usuário logado
  async me(req, res) {
    if (req.session?.user) return res.status(200).json(req.session.user);
    return res.status(401).json({ message: 'Não autenticado.' });
  },

  // destrói a sessão
  async logout(req, res, next) {
    try {
      req.session.destroy((err) => {
        if (err) return next(err);
        // opcional: instruir o browser a descartar o cookie
        res.clearCookie('sid');
        return res.status(200).json({ ok: true });
      });
    } catch (err) {
      return next(err);
    }
  }
};

module.exports = AuthController;
