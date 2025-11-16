(() => {
  const modeButtons = [
    document.getElementById('mode-support'),
    document.getElementById('mode-suggest'),
  ];
  const ingredientsBar   = document.getElementById('ingredients-bar');
  const ingredientsInput = document.getElementById('ingredients');
  const allowExternal    = document.getElementById('allow-external');
  const msgInput         = document.getElementById('msg');
  const sendBtn          = document.getElementById('send');
  const log              = document.getElementById('chatlog');

  let mode = 'support'; // 'support' | 'suggest'

  function setMode(next) {
    mode = next;
    modeButtons.forEach((b) => {
      const active = b.dataset.mode === next;
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    const isSuggest = next === 'suggest';
    if (ingredientsBar) ingredientsBar.hidden = !isSuggest;

    msgInput.placeholder = isSuggest
      ? 'Diga preferências ou um contexto (ex.: “sem glúten, jantar rápido, airfryer”)'
      : 'Faça uma pergunta sobre as receitas do site…';
  }

  modeButtons.forEach((b) => {
    if (!b) return;
    b.addEventListener('click', () => setMode(b.dataset.mode || 'support'));
  });

  function appendMessage(kind, text) {
    const div = document.createElement('div');
    div.className = `msg ${kind}`;
    div.innerHTML = `<div>${String(text).replace(/</g, '&lt;')}</div>`;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  }

  async function getCsrf() {
    const r = await fetch('/api/csrf-token', { credentials: 'include' });
    const j = await r.json();
    return j.csrfToken;
  }

  async function send() {
    const text = msgInput.value.trim();

    // Em modo Perguntas, não envia se estiver vazio
    if (!text && mode === 'support') return;

    // mensagem do usuário
    appendMessage('user', text || '(sem texto, só ingredientes)');
    msgInput.value = '';

    const payload = {
      message: text,
      mode,
      ingredients: (ingredientsInput?.value || '').trim(),
      includeExternal: !!allowExternal?.checked,
    };

    // indicador de processo
    appendMessage('bot', '⏳ Pensando...');

    try {
      const csrf = await getCsrf();
      const r = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrf, // mantém o header que já está funcionando no seu backend
        },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      if (!r.ok) {
        let err = null;
        try {
          err = await r.json();
        } catch (_) {}
        appendMessage(
          'bot',
          `⚠️ ${err && err.message ? err.message : 'Falha ao responder'}`
        );
        return;
      }

      let data = null;
      try {
        data = await r.json();
      } catch (_) {
        data = null;
      }

      console.log('[chat] resposta crua da API:', data);

      if (data && data.error) {
        appendMessage('bot', `⚠️ ${data.message || 'Falha no chat'}`);
        return;
      }

      if (data && typeof data.answer === 'string' && data.answer.trim()) {
        const ans = data.answer.trim();
        const srcs = Array.isArray(data.sources) ? data.sources : [];
        const srcText =
          srcs.length > 0
            ? '\n\nFontes:\n' + srcs.join('\n')
            : '';
        appendMessage('bot', ans + srcText);
      } else {
        // Se por algum motivo não veio "answer", mostra algo neutro
        appendMessage('bot', 'Não foi possível gerar uma sugestão de texto.');
      }
    } catch (e) {
      console.error(e);
      appendMessage('bot', '⚠️ Erro de rede ou de servidor.');
    }
  }

  sendBtn.addEventListener('click', send);
  msgInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  });

  // modo padrão ao carregar
  setMode('support');
})();
