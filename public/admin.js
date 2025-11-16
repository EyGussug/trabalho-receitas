// /public/admin.js
const API_ADMIN = {
  users: '/api/users',
  csrf: '/api/csrf-token',
  me: '/api/auth/me'
};

let CSRF_A = null;
async function ensureCsrfAdmin() {
  if (CSRF_A) return CSRF_A;
  try {
    const r = await fetch(API_ADMIN.csrf, { credentials: 'include' });
    if (r.ok) CSRF_A = (await r.json()).csrfToken;
  } catch {}
  return CSRF_A;
}

async function getMeAdmin() {
  const r = await fetch(API_ADMIN.me, { credentials: 'include' });
  if (!r.ok) return null;
  return await r.json();
}

async function requireAdminOrRedirect() {
  const me = await getMeAdmin();
  if (!me) return location.href = 'login.html';
  if (me.role !== 'admin') return location.href = 'index.html';
  const hello = document.getElementById('admin-hello');
  if (hello) hello.textContent = `Você já está logado como ${me.email}.`;
  return me;
}

async function listUsers(q = '') {
  const url = new URL(API_ADMIN.users, location.origin);
  if (q) url.searchParams.set('q', q);
  const r = await fetch(url, { credentials: 'include' });
  if (!r.ok) throw new Error('Falha ao listar usuários');
  return await r.json(); // { items, total }
}

function renderUsers(data) {
  const tbody = document.getElementById('users-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  (data.items || []).forEach(u => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${u.name}</td>
      <td>${u.email}</td>
      <td>${u.role}</td>
      <td>${new Date(u.created_at || u.createdAt).toLocaleString()}</td>
      <td>
        <button class="btn-edit" data-id="${u.id}">Editar</button>
        <button class="btn-del" data-id="${u.id}">Excluir</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

async function onCreate(ev) {
  ev.preventDefault();
  const f = ev.currentTarget;
  const name = f.querySelector('[name="name"]')?.value.trim();
  const email = f.querySelector('[name="email"]')?.value.trim().toLowerCase();
  const password = f.querySelector('[name="password"]')?.value;
  const role = f.querySelector('[name="role"]')?.value || 'user';
  const fb = document.getElementById('create-feedback');

  fb && (fb.hidden = true, fb.textContent = '');

  try {
    await ensureCsrfAdmin();
    const r = await fetch(API_ADMIN.users, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': CSRF_A || '' },
      body: JSON.stringify({ name, email, password, role })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.message || 'Falha ao criar usuário.');
    f.reset();
    await refresh();
  } catch (e) {
    if (fb) { fb.hidden = false; fb.textContent = e.message; }
  }
}

async function onTableClick(ev) {
  const btn = ev.target.closest('button');
  if (!btn) return;

  const id = btn.dataset.id;
  if (!id) return;

  await ensureCsrfAdmin();

  if (btn.classList.contains('btn-del')) {
    if (!confirm('Excluir este usuário?')) return;
    const r = await fetch(`${API_ADMIN.users}/${id}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: { 'X-CSRF-Token': CSRF_A || '' }
    });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      alert(j.message || 'Falha ao excluir.');
      return;
    }
    await refresh();
  }

  if (btn.classList.contains('btn-edit')) {
    const name = prompt('Novo nome (deixe vazio para manter):') || undefined;
    const email = prompt('Novo e-mail (deixe vazio para manter):') || undefined;
    const role  = prompt("Novo papel (admin/user, deixe vazio p/ manter):") || undefined;
    const password = prompt('Nova senha (opcional):') || undefined;
    const payload = {};
    if (name) payload.name = name;
    if (email) payload.email = email.toLowerCase();
    if (role) payload.role = role;
    if (password) payload.password = password;

    const r = await fetch(`${API_ADMIN.users}/${id}`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type':'application/json', 'X-CSRF-Token': CSRF_A || '' },
      body: JSON.stringify(payload)
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return alert(j.message || 'Falha ao atualizar.');
    await refresh();
  }
}

async function refresh() {
  const q = document.getElementById('search-q')?.value.trim() || '';
  const data = await listUsers(q);
  renderUsers(data);
}

document.addEventListener('DOMContentLoaded', async () => {
  await requireAdminOrRedirect();

  document.getElementById('btn-search')?.addEventListener('click', (e) => { e.preventDefault(); refresh(); });
  document.getElementById('form-create')?.addEventListener('submit', onCreate);
  document.getElementById('users-tbody')?.addEventListener('click', onTableClick);

  await refresh();
});
