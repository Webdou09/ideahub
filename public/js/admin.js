async function load() {
  const res = await fetch('/api/admin/ideas');
  if (res.status === 401) return location.replace('login.html');
  if (!res.ok) return showError('form-error', 'something went wrong');

  const list = document.getElementById('list');
  list.replaceChildren();
  (await res.json()).forEach((idea) => {
    const card = document.createElement('article');
    card.className = 'item';
    const add = (tag, text) => {
      const element = document.createElement(tag);
      element.textContent = text;
      card.append(element);
      return element;
    };
    add('h2', idea.title);
    add('p', `${idea.status} · ${idea.category}${idea.is_featured ? ' · ★ pinned' : ''}`);
    add('p', idea.description);

    const button = (action, style = 'button') => {
      const element = add('button', action);
      element.className = style;
      element.addEventListener('click', () => review(idea.id, action));
    };
    if (idea.status === 'pending') { button('approve'); button('reject', 'danger'); }
    if (idea.status === 'approved') {
      button(idea.is_featured ? 'unpin' : 'pin');
      button('archive', 'danger');
    }
    list.append(card);
  });
}

async function review(id, action) {
  let reason;
  if (action === 'reject') {
    reason = prompt('rejection reason')?.trim();
    if (!reason) return;
  }
  showError('form-error');
  const res = await fetch(`/api/admin/ideas/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, reason }),
  });
  if (!res.ok) return showError('form-error', (await res.json()).error);
  load();
}

load();