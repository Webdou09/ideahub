const url = `/api/ideas/${encodeURIComponent(new URLSearchParams(location.search).get('id'))}`;
const form = document.getElementById('comment-form');
let user = null;

function add(parent, tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

function button(parent, text, style, onclick) {
  Object.assign(add(parent, 'button', text), { type: 'button', className: style, onclick });
}

async function send(path, method, body) {
  showError('form-error');
  const res = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (res.status === 401) return location.assign('login.html');
  if (!res.ok) return showError('form-error', 'something went wrong');
  await load();
  return true;
}

async function load() {
  const me = await fetch('/api/users/me');
  user = me.ok ? await me.json() : null;
  const res = await fetch(url);
  if (!res.ok) return showError('form-error', 'idea not found');
  const idea = await res.json();

  const box = document.getElementById('idea');
  box.replaceChildren();
  add(box, 'h1', idea.title);
  add(box, 'p', `by ${idea.author} · ${new Date(idea.published_at).toLocaleDateString()}`);
  add(box, 'p', idea.description);
  add(box, 'p', `votes: ${idea.votes}`);
  if (user) button(box, idea.voted ? 'remove vote' : 'vote', 'button',
    () => send(`${url}/vote`, idea.voted ? 'DELETE' : 'POST'));

  const list = document.getElementById('comments');
  list.replaceChildren();
  idea.comments.forEach((comment) => {
    const card = add(list, 'article', '');
    card.className = 'item';
    add(card, 'h3', comment.username);
    add(card, 'p', comment.content);
    const mine = user?.id === comment.user_id;
    if (mine) button(card, 'edit', 'button', () => {
      const content = prompt('edit your comment', comment.content)?.trim();
      if (content) send(`/api/comments/${comment.id}`, 'PUT', { content });
    });
    if (mine || user?.role === 'admin') button(card, 'delete', 'danger', () => {
      if (confirm('delete this comment?')) send(`/api/comments/${comment.id}`, 'DELETE');
    });
  });

  form.hidden = !user;
  document.getElementById('guest').hidden = Boolean(user);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (await send(`${url}/comments`, 'POST', Object.fromEntries(new FormData(form)))) form.reset();
});

load();