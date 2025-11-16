// js/acessibilidade.js
document.addEventListener('DOMContentLoaded', () => {
  const html = document.documentElement;

  const clamp = v => Math.max(12, Math.min(28, v));
  const applySaved = () => {
    const saved = parseFloat(localStorage.getItem('fontSize') || '');
    if (!isNaN(saved)) html.style.fontSize = clamp(saved) + 'px';
  };
  const bump = (delta) => {
    const atual = parseFloat(getComputedStyle(html).fontSize);
    const novo  = clamp(atual + delta);
    html.style.fontSize = novo + 'px';
    localStorage.setItem('fontSize', String(novo));
  };

  applySaved();

  // suporta os dois padrões de IDs usados no projeto
  ['font-plus', 'btn-font-plus']
    .forEach(id => document.getElementById(id)?.addEventListener('click', () => bump(1)));
  ['font-minus', 'btn-font-minus']
    .forEach(id => document.getElementById(id)?.addEventListener('click', () => bump(-1)));
});
