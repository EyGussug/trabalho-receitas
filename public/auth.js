// /public/auth.js
const API = {
  login: '/api/auth/login',
  register: '/api/auth/register',
  me: '/api/auth/me',
  logout: '/api/auth/logout',
  csrf: '/api/csrf-token',
  forgot: '/api/auth/forgot'
};

let CSRF = null;
async function ensureCsrf() {
  if (CSRF) return CSRF;
  try {
    const r = await fetch(API.csrf, { credentials: 'include' });
    if (r.ok) CSRF = (await r.json()).csrfToken;
  } catch {}
  return CSRF;
}

function setFeedback(id, msg) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = msg || '';
  el.hidden = !msg;
}

function selectTab(which) {
  const isLogin = which === 'login';
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const panelLogin = document.getElementById('panel-login');
  const panelRegister = document.getElementById('panel-register');
  tabLogin?.setAttribute('aria-selected', String(isLogin));
  tabRegister?.setAttribute('aria-selected', String(!isLogin));
  if (panelLogin) panelLogin.hidden = !isLogin;
  if (panelRegister) panelRegister.hidden = isLogin;
  const title = document.getElementById('auth-title');
  if (title) title.textContent = isLogin ? 'Acesse sua conta ou crie uma nova' : 'Crie sua conta';
}

function wireTabs() {
  document.getElementById('tab-login')?.addEventListener('click', () => selectTab('login'));
  document.getElementById('tab-register')?.addEventListener('click', () => selectTab('register'));
}

function wirePasswordToggles() {
  document.querySelectorAll('.toggle-pass').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      if (!target) return;
      target.type = target.type === 'password' ? 'text' : 'password';
    });
  });
}

async function onLogin(ev) {
  ev.preventDefault();
  setFeedback('login-feedback', '');
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-pass').value;
  const remember = document.getElementById('login-remember')?.checked || false;

  try {
    await ensureCsrf();
    const r = await fetch(API.login, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': CSRF || '' },
      body: JSON.stringify({ email, password, remember })
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.message || 'Falha no login.');

    // confirma que a sessão persistiu
    const me = await fetch(API.me, { credentials: 'include' });
    if (!me.ok) throw new Error('Sessão não persistiu. Abra via HTTPS.');

    setFeedback('login-feedback', 'Login realizado! Redirecionando…');
    setTimeout(() => (location.href = 'index.html'), 600);
  } catch (e) {
    setFeedback('login-feedback', e.message);
  }
}

async function onRegister(ev) {
  ev.preventDefault();
  setFeedback('register-feedback', '');

  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim().toLowerCase();
  const password = document.getElementById('reg-pass').value;
  const pass2 = document.getElementById('reg-pass2').value;
  const terms = document.getElementById('reg-terms').checked;

  if (password !== pass2) return setFeedback('register-feedback', 'As senhas não conferem.');
  if (!terms) return setFeedback('register-feedback', 'Você precisa aceitar os termos.');

  try {
    await ensureCsrf();
    const r = await fetch(API.register, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': CSRF || '' },
      body: JSON.stringify({ name, email, password })
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.message || 'Falha no cadastro.');

    setFeedback('register-feedback', 'Conta criada! Você já pode fazer login.');
    document.getElementById('login-email').value = email;
    selectTab('login');
  } catch (e) {
    setFeedback('register-feedback', e.message);
  }
}

// ——— Esqueci minha senha ———
function wireForgot() {
  const link = document.getElementById('link-forgot');
  const box  = document.getElementById('forgot-box');
  const btn  = document.getElementById('btn-forgot-submit');

  link?.addEventListener('click', (e) => {
    e.preventDefault();
    if (box) box.hidden = !box.hidden;
  });

  btn?.addEventListener('click', async () => {
    const email = document.getElementById('forgot-email')?.value.trim().toLowerCase();
    setFeedback('forgot-feedback', '');
    if (!email) return setFeedback('forgot-feedback', 'Informe seu e-mail.');

    try {
      await ensureCsrf();
      const r = await fetch(API.forgot, {
        method: 'POST',
        credentials: 'include',
        headers: CSRF ? { 'Content-Type':'application/json', 'X-CSRF-Token': CSRF } : { 'Content-Type':'application/json' },
        body: JSON.stringify({ email })
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.message || 'Falha ao solicitar reset.');

      if (j.devLink) {
        setFeedback('forgot-feedback', `Link de reset (DEV): ${j.devLink}`);
      } else {
        setFeedback('forgot-feedback', 'Se o e-mail existir, enviaremos instruções.');
      }
    } catch (e) {
      setFeedback('forgot-feedback', e.message);
    }
  });
}

async function checkSession() {
  // correção erro de redirecionar automaticamente
  try {
    await fetch(API.me, { credentials: 'include' });
  } catch {}
}

async function boot() {
  wireTabs();
  wirePasswordToggles();
  wireForgot();
  selectTab('login');
  document.getElementById('form-login')?.addEventListener('submit', onLogin);
  document.getElementById('form-register')?.addEventListener('submit', onRegister);
  await checkSession();
}

document.addEventListener('DOMContentLoaded', boot);
