// reset de senha (esquci a minha senha) /public/reset.js
const API_RESET = {
  csrf: '/api/csrf-token',
  reset: '/api/auth/reset'
};

let CSRF_RESET = null;

async function ensureCsrfReset() {
  if (CSRF_RESET) return CSRF_RESET;
  try {
    const r = await fetch(API_RESET.csrf, { credentials: 'include' });
    if (r.ok) {
      const j = await r.json();
      CSRF_RESET = j.csrfToken;
    }
  } catch (e) {
    console.error('Falha ao obter CSRF:', e);
  }
  return CSRF_RESET;
}

function getResetToken() {
  const params = new URLSearchParams(location.search);
  return params.get('token') || '';
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('form-reset');
  const pass1 = document.getElementById('reset-pass');
  const pass2 = document.getElementById('reset-pass2');
  const feedback = document.getElementById('reset-feedback');

  if (!form || !pass1 || !pass2 || !feedback) return;

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();

    feedback.hidden = true;
    feedback.textContent = '';

    const password = pass1.value || '';
    const confirm  = pass2.value || '';

    // validações básicas no cliente
    if (password.length < 6) {
      feedback.hidden = false;
      feedback.textContent = 'Senha deve ter pelo menos 6 caracteres.';
      return;
    }

    if (password !== confirm) {
      feedback.hidden = false;
      feedback.textContent = 'As senhas não coincidem.';
      return;
    }

    const token = getResetToken();
    if (!token) {
      feedback.hidden = false;
      feedback.textContent = 'Link de redefinição inválido ou expirado.';
      return;
    }

    try {
      await ensureCsrfReset();

      const r = await fetch(API_RESET.reset, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': CSRF_RESET || ''
        },
        body: JSON.stringify({ token, password })
      });

      const j = await r.json().catch(() => ({}));

      if (!r.ok || !j.ok) {
        feedback.hidden = false;
        feedback.textContent = j.message || 'Não foi possível redefinir a senha.';
        return;
      }

      // sucesso
      feedback.hidden = false;
      feedback.textContent = 'Senha redefinida com sucesso! Você já pode fazer login.';
      pass1.value = '';
      pass2.value = '';

      // opcional: redirecionar pro login depois de alguns segundos
      // setTimeout(() => { location.href = 'login.html'; }, 2500);

    } catch (e) {
      console.error(e);
      feedback.hidden = false;
      feedback.textContent = 'Erro inesperado ao comunicar com o servidor.';
    }
  });
});
