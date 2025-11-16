// js/auth-nav.js
const NAV_API = {
  me: '/api/auth/me',
  logout: '/api/auth/logout',
  csrf: '/api/csrf-token'
};

let NAV_CSRF = null;

async function navEnsureCsrf() {
  if (NAV_CSRF) return NAV_CSRF;
  try {
    const r = await fetch(NAV_API.csrf, { credentials: 'include' });
    if (r.ok) {
      const j = await r.json();
      NAV_CSRF = j.csrfToken;
    }
  } catch (e) {
    console.error('Falha ao obter CSRF para logout:', e);
  }
  return NAV_CSRF;
}

async function navLogout() {
  try {
    await navEnsureCsrf();
    await fetch(NAV_API.logout, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': NAV_CSRF || ''
      },
      body: JSON.stringify({})
    });
  } catch (e) {
    console.error('Erro ao sair:', e);
  }
  location.href = '/login.html';
}

function cleanupNav(navList) {
  if (!navList) return;

  const items = Array.from(navList.children);

  items.forEach(li => {
    // itens criados dinamicamente antes
    if (li.dataset.navDynamic === '1') {
      li.remove();
      return;
    }

    const text = li.textContent.trim();

    // QUALQUER "Olá, ..." velho
    if (text.startsWith('Olá')) {
      li.remove();
      return;
    }

    const spanHello = li.querySelector('.nav-hello');
    const a = li.querySelector('a');

    if (spanHello) {
      li.remove();
      return;
    }

    if (!a) return;

    const href = a.getAttribute('href') || '';
    const aText = a.textContent.trim();

    // links antigos de auth
    if (
      href.endsWith('login.html') ||
      href.endsWith('admin.html') ||
      aText === 'Entrar' ||
      aText === 'Sair'
    ) {
      li.remove();
    }
  });
}

function applyNavForUser(user) {
  const navList = document.querySelector('.nav-list');
  const loginBtn = document.querySelector('a.btn-login'); // usado nas páginas de receita
  const displayName = user.name || user.email || 'Usuário';

  // 1) Navbar principal (index, doces, salgadas, etc.)
  if (navList) {
    cleanupNav(navList);

    const liHello = document.createElement('li');
    liHello.dataset.navDynamic = '1';
    liHello.innerHTML = `<span class="nav-hello">Olá, ${displayName}</span>`;
    navList.appendChild(liHello);

    if (user.role === 'admin') {
      const liAdmin = document.createElement('li');
      liAdmin.dataset.navDynamic = '1';
      liAdmin.innerHTML = `<a href="admin.html">Admin</a>`;
      navList.appendChild(liAdmin);
    }

    const liLogout = document.createElement('li');
    liLogout.dataset.navDynamic = '1';
    liLogout.innerHTML = `<a href="#" id="nav-logout">Sair</a>`;
    navList.appendChild(liLogout);

    liLogout.querySelector('#nav-logout').addEventListener('click', (ev) => {
      ev.preventDefault();
      navLogout();
    });
  }

  // 2) Páginas de receita: cabeçalho com .btn-login
  if (loginBtn) {
    const container = loginBtn.parentElement;

    // coloca "Olá, fulano" antes do botão, se ainda não existir
    if (container && !container.querySelector('.nav-hello')) {
      const span = document.createElement('span');
      span.className = 'nav-hello';
      span.textContent = `Olá, ${displayName}`;
      container.insertBefore(span, loginBtn);
    }

    loginBtn.textContent = 'Sair';
    loginBtn.removeAttribute('href');
    loginBtn.addEventListener('click', (ev) => {
      ev.preventDefault();
      navLogout();
    });
  }
}

async function initAuthNav() {
  try {
    const r = await fetch(NAV_API.me, { credentials: 'include' });
    if (!r.ok) return;
    const user = await r.json();
    if (!user || !user.email) return;
    applyNavForUser(user);
  } catch (e) {
    // sem sessão, não mexe em nada
  }
}

document.addEventListener('DOMContentLoaded', initAuthNav);
