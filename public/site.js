// Scripts utilizados no site /public/site.js
(function () {
  // A) Ajuste de fonte
  let scale = 1;
  function aplicarFonte() {
    document.documentElement.style.fontSize = `${Math.round(16 * scale)}px`;
  }
  window.ajustarFonte = function (delta) {
    scale = Math.min(1.6, Math.max(0.8, +(scale + (Number(delta) || 0)).toFixed(2)));
    aplicarFonte();
  };

  // B) Sessão & navegação dinâmica
  async function csrf() {
    try {
      const r = await fetch('/api/csrf-token', { credentials: 'include' });
      if (!r.ok) return null;
      return (await r.json()).csrfToken;
    } catch { return null; }
  }
  async function getMe() {
    try {
      const r = await fetch('/api/auth/me', { credentials: 'include' });
      if (!r.ok) return null;
      return await r.json();
    } catch { return null; }
  }
  async function doLogout() {
    const token = await csrf();
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: token ? { 'X-CSRF-Token': token } : {}
    });
    location.href = 'index.html';
  }

  document.addEventListener('DOMContentLoaded', async () => {
    // botões A+/A− (se existirem na página)
    const plus  = document.getElementById('btn-font-plus');
    const minus = document.getElementById('btn-font-minus');
    plus?.addEventListener('click', () => window.ajustarFonte(+0.1));
    minus?.addEventListener('click', () => window.ajustarFonte(-0.1));

    // nav dinâmica
    const nav = document.querySelector('.nav-list');
    if (!nav) return;

    const me = await getMe();
    if (me) {
      // remove "Entrar"
      [...nav.querySelectorAll('a[href="login.html"]')].forEach(a => a.closest('li')?.remove());

      // "Olá, Nome"
      const liHello = document.createElement('li');
      liHello.textContent = `Olá, ${me.name?.split(' ')[0] || 'usuário'}`;
      nav.appendChild(liHello);

      // Admin
      if (me.role === 'admin') {
        const liAdmin = document.createElement('li');
        const aAdmin = document.createElement('a');
        aAdmin.href = 'admin.html';
        aAdmin.textContent = 'Admin';
        liAdmin.appendChild(aAdmin);
        nav.appendChild(liAdmin);
      }

      // Sair
      const liOut = document.createElement('li');
      const aOut = document.createElement('a');
      aOut.href = '#';
      aOut.textContent = 'Sair';
      aOut.addEventListener('click', (e) => { e.preventDefault(); doLogout(); });
      liOut.appendChild(aOut);
      nav.appendChild(liOut);
    }
  });
})();
