const view = document.getElementById('view');
const form = document.getElementById('profile-form');
let user;

async function load() {
  const res = await fetch('/api/users/me');
  if (res.status === 401) return location.replace('login.html');
  if (!res.ok) return showError('form-error', 'something went wrong');
  user = await res.json();
  document.getElementById('username-text').textContent = user.username;
  document.getElementById('name-text').textContent = user.full_name || '';
  document.getElementById('bio-text').textContent = user.bio || 'Tell us about yourself...';
  if (user.avatar_url) document.getElementById('avatar').src = user.avatar_url;
}

document.getElementById('edit').addEventListener('click', () => {
  if (!user) return;
  ['full_name', 'username', 'avatar_url', 'bio'].forEach((k) => { form.elements[k].value = user[k] || ''; });
  view.hidden = true;
  form.hidden = false;
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const res = await fetch('/api/users/me', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(Object.fromEntries(new FormData(form))),
  });
  if (res.ok) return location.reload();
  showError('form-error', (await res.json()).error);
});

document.getElementById('logout').addEventListener('click', async (e) => {
  e.preventDefault();
  const res = await fetch('/api/auth/logout', { method: 'POST' });
  if (res.ok) location.href = 'login.html';
});

load();