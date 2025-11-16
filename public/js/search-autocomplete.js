(() => {
  const input = document.getElementById('q');
  const list = document.getElementById('sug-list');
  const did = document.getElementById('didyou');
  let idx = -1, items = [];
  let ac = null; // AbortController
  const debounce = (fn, ms=150) => { let t; return (...a) => { clearTimeout(t); t=setTimeout(()=>fn(...a), ms);} };

  function render(sugs, didYouMean) {
    items = sugs || [];
    list.innerHTML = items.map((s, i) => `
      <li role="option" id="opt-${i}" data-slug="${s.slug}" data-id="${s.id}"
          aria-selected="${i===idx?'true':'false'}"
          style="padding:.6rem .9rem;cursor:pointer;border-top:1px solid #eee">
        <span>${s.title}</span>
        <small style="opacity:.6;"> – ${s.type}${s.score?` ${s.score.toFixed(2)}`:''}</small>
      </li>
    `).join('');
    list.style.display = items.length ? 'block' : 'none';
    input.setAttribute('aria-expanded', String(!!items.length));
    did.innerHTML = didYouMean
      ? `Você quis dizer <button type="button" id="dym" style="border:none;background:none;color:#0a7;cursor:pointer;text-decoration:underline">${didYouMean}</button>?`
      : '';
    if (didYouMean) {
      document.getElementById('dym').onclick = () => {
        input.value = didYouMean;
        input.dispatchEvent(new Event('input'));
        input.focus();
      };
    }
  }

  function move(sel) {
    if (!items.length) return;
    idx = (idx + sel + items.length) % items.length;
    [...list.children].forEach((li, i) => li.setAttribute('aria-selected', i===idx?'true':'false'));
    const active = document.getElementById(`opt-${idx}`);
    active?.scrollIntoView({ block: 'nearest' });
  }

  function go(i) {
    if (i<0 || i>=items.length) return;
    const slug = items[i].slug;
    if (slug) window.location.href = `/receitas/${slug}`; // ajuste seu path
    else window.location.href = `/busca?q=${encodeURIComponent(input.value)}`;
  }

  list.addEventListener('click', (e) => {
    const li = e.target.closest('li[role="option"]');
    if (!li) return;
    const i = [...list.children].indexOf(li);
    go(i);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown'){ move(+1); e.preventDefault(); }
    else if (e.key === 'ArrowUp'){ move(-1); e.preventDefault(); }
    else if (e.key === 'Enter'){ if (idx>=0) { go(idx); e.preventDefault(); } }
    else if (e.key === 'Escape'){ render([], null); idx=-1; }
  });

  async function fetchSuggest(q) {
    if (ac) ac.abort();
    ac = new AbortController();
    const r = await fetch(`/api/search/suggest?q=${encodeURIComponent(q)}`, { signal: ac.signal });
    if (!r.ok) return render([], null);
    const data = await r.json();
    render(data.suggestions, data.didYouMean);
    idx = -1;
  }

  input.addEventListener('input', debounce(() => {
    const q = input.value.trim();
    if (!q) return render([], null);
    fetchSuggest(q).catch(()=>{});
  }, 120));
})();
