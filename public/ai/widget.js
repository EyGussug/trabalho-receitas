// public/ai/widget.js
export function mountRecipeChat(sel, { endpoint = '/api/ai/chat' } = {}) {
  const root = document.querySelector(sel);
  if (!root) return console.error('[widget] container não encontrado:', sel);

  root.innerHTML = `
    <div class="box history" aria-live="polite" aria-busy="false"></div>
    <div class="input">
      <input id="q" placeholder="Pergunte algo (ex.: como faço bolo de cenoura?)" aria-label="Pergunta" />
      <button id="send" aria-label="Enviar pergunta">Enviar</button>
    </div>
    <small class="muted">Dica: pergunte sobre receitas do site. O assistente usa RAG local.</small>
  `;

  const hist = root.querySelector('.history');
  const q    = root.querySelector('#q');
  const btn  = root.querySelector('#send');

  let busy = false;

  function addUser(text) {
    const el = document.createElement('div');
    el.className = 'box user';
    el.innerHTML = `<strong>Você</strong><br>${escapeHtml(text).replace(/\n/g,'<br>')}`;
    hist.appendChild(el); hist.scrollTop = hist.scrollHeight;
  }

  function addBot(html) {
    const el = document.createElement('div');
    el.className = 'box bot';
    el.innerHTML = `<strong>Assistente</strong><br>${html}`;
    hist.appendChild(el); hist.scrollTop = hist.scrollHeight;
    return el;
  }

  function addNotice(msg) {
    const el = document.createElement('div');
    el.className = 'box';
    el.innerHTML = `<small class="muted">${escapeHtml(msg)}</small>`;
    hist.appendChild(el); hist.scrollTop = hist.scrollHeight;
  }

  function escapeHtml(s){ return String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
  const basename = p => p.split('/').pop() || p;
  const tidyName = p => {
    const file = basename(p).replace(/\.(html?|xhtml)$/i,'');
    // se só temos "bolodecenoura", ao menos capitaliza
    return file.replace(/[-_]+/g,' ').replace(/\b\w/g, m => m.toUpperCase());
  };
  const fixUrl = p => p.replace(/^\.\.\/public\//, '/');

  async function ask(question) {
    if (!question || busy) return;
    busy = true;
    hist.setAttribute('aria-busy','true');
    addUser(question);

    let res;
    try {
      res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type':'application/json' },
        body: JSON.stringify({ question, k: 3 })
      });
    } catch (e) {
      addNotice('Falha ao conectar no /api/ai/chat. Verifique se o servidor Node está rodando.');
      busy = false; hist.setAttribute('aria-busy','false'); return;
    }

    if (!res.ok || !res.body) {
      addNotice(`Erro do servidor: ${res.status} ${res.statusText}`);
      busy = false; hist.setAttribute('aria-busy','false'); return;
    }

    const bot = addBot('');
    const reader  = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let sources = [];
    let showedSources = false; // ← só mostra no fim

    function sourcesHtml() {
      if (!sources.length) return '';
      const links = sources.map((s,i)=>{
        const label = (s.title && s.title !== 'Gussug cozinha') ? s.title : tidyName(s.path);
        const url   = fixUrl(s.path);
        return `<a href="${url}" target="_blank">[${i+1}] ${escapeHtml(label)}</a>`;
      }).join(' ');
      return `<div class="sources">${links}</div>`;
    }

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream:true });
        const lines = buffer.split('\n'); buffer = lines.pop() || '';
        for (const line of lines) {
          const t = line.trim();
          if (!t.startsWith('data:')) continue;
          const data = t.slice(5).trim();
          if (!data) continue;
          const ev = JSON.parse(data);
          if (ev.type === 'meta') {
            sources = ev.contexts || [];
            // não renderiza aqui — só no final
          } else if (ev.type === 'chunk') {
            bot.insertAdjacentHTML('beforeend', ev.text.replace(/\n/g,'<br>'));
          } else if (ev.type === 'done') {
            if (!showedSources) {
              bot.insertAdjacentHTML('beforeend', sourcesHtml());
              showedSources = true;
            }
          } else if (ev.type === 'error') {
            bot.insertAdjacentHTML('beforeend', `<div class="sources">Erro: ${escapeHtml(ev.error)}</div>`);
          }
        }
      }
    } catch (e) {
      bot.insertAdjacentHTML('beforeend', `<div class="sources">Conexão encerrada.</div>`);
    } finally {
      busy = false;
      hist.setAttribute('aria-busy','false');
    }
  }

  btn.onclick = () => { const v = q.value.trim(); if (v) { q.value=''; ask(v); } };
  q.addEventListener('keydown', e => { if (e.key === 'Enter') btn.click(); });

  addNotice('Pronto! Faça sua pergunta acima. Se nada aparecer, verifique erros no console (F12).');
}
