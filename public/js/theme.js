// js/theme.js
document.addEventListener('DOMContentLoaded', () => {
  const KEY = 'theme'; // 'auto' | 'dark' | 'light'
  const root = document.documentElement;
  const btn = document.getElementById('theme-toggle');

  const sysPrefersDark = () => window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const getSaved = () => localStorage.getItem(KEY) || 'auto';

  function apply(theme) {
    // 'auto' = deixa o @media do CSS decidir; removemos o data-theme
    if (theme === 'auto') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', theme);
    }
    updateButton(theme);
  }

  function currentEffective(theme) {
    if (theme === 'auto') return sysPrefersDark() ? 'dark' : 'light';
    return theme;
  }

  function updateButton(theme) {
    if (!btn) return;
    const eff = currentEffective(theme);
    btn.setAttribute('aria-pressed', eff === 'dark' ? 'true' : 'false');
    btn.title = theme === 'auto' ? `Tema: auto (${eff})` : `Tema: ${theme}`;
    // ícone: mostra o oposto do estado efetivo (para indicar a ação)
    btn.textContent = eff === 'dark' ? '☀️' : '🌙';
  }

  btn?.addEventListener('click', () => {
    const curr = getSaved();
    const next = curr === 'auto' ? 'dark' : (curr === 'dark' ? 'light' : 'auto');
    localStorage.setItem(KEY, next);
    apply(next);
  });

  // aplicar ao carregar
  apply(getSaved());

  // se o usuário estiver em 'auto', refletir mudanças do SO em tempo real
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (getSaved() === 'auto') apply('auto');
    });
  }
});
