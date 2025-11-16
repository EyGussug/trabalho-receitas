const BASE = location.pathname.includes('/receitas/') ? '../' : '';

/* Catálogo das suas receitas */
const RECIPES = [
  { title: 'Bolo de Cenoura',    category: 'doces',    url: BASE + 'receitas/bolodecenoura.html',  tags: ['bolo','chocolate','cenoura'] },
  { title: 'Mousse de Leite em Pó', category: 'doces', url: BASE + 'receitas/Mousse.html',         tags: ['mousse','leite em pó','sobremesa'] },
  { title: 'Brigadeiro de colher', category: 'doces', url: BASE + 'receitas/brigadeiro.html',         tags: ['brigadeiro','colher','sobremesa'] },
  { title: 'Crepioca',    category: 'salgadas',    url: BASE + 'receitas/Crepioca.html',  tags: ['crepioca','ovo','tapioca'] },
  { title: 'Fricassê de frango', category: 'salgadas', url: BASE + 'receitas/Fricasse.html',         tags: ['fricassê','frango','batata'] },
  { title: 'Choripan', category: 'salgadas', url: BASE + 'receitas/linguica.html',         tags: ['choripan','linguiça','churrasco'] },
  { title: 'Molho branco para macarrão',    category: 'salgadas',    url: BASE + 'receitas/Macarrao.html',  tags: ['molho','cremoso','macarrão'] },
  { title: 'Panqueca americana', category: 'doces', url: BASE + 'receitas/panqueca.html',         tags: ['panqueca','baunilha','sobremesa'] },
  { title: 'Pavê de oreo', category: 'doces', url: BASE + 'receitas/PavêOreo.html',         tags: ['pavê','oreo','leite ninho'] },
  { title: 'Estrogonofe',    category: 'salgadas',    url: BASE + 'receitas/Strogonoff.html',  tags: ['estrogonofe','carne','frango'] },
];

// Normalizador de texto 
function norm(s){ return s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase(); }

// Conecta no formulário padrão da barra de pesquisas 
function attachSearch(formSelector = 'form[action="/search"]', inputSelector = '#search-bar') {
  const form  = document.querySelector(formSelector);
  const input = document.querySelector(inputSelector);
  if (!form || !input) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = norm(input.value.trim());
    if (!q) return;

    // busca simples por título ou tags
    const results = RECIPES.filter(r => {
      const hay = norm(r.title + ' ' + (r.tags||[]).join(' '));
      return hay.includes(q);
    });

    if (results.length) {
      // abre o 1º resultado 
      location.href = results[0].url;
    } else {
      alert('Nenhuma receita encontrada para: ' + input.value);
    }
  });
}

// Auto‑inicializa
document.addEventListener('DOMContentLoaded', () => attachSearch());