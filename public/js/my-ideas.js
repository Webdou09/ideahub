async function load() {
  const res = await fetch('/api/ideas/mine');
  if (res.status === 401) return location.replace('login.html');
  if (!res.ok) return showError('form-error', 'something went wrong');

  const list = document.getElementById('list');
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
    add('p', `status: ${idea.status} · created: ${new Date(idea.created_at).toLocaleDateString()}`);
    add('p', `votes: ${idea.votes} · comments: ${idea.comments}`);
    if (idea.status === 'rejected') add('p', `reason: ${idea.rejection_reason}`);
    if (idea.status !== 'archived') add('a', 'edit').href = `propose.html?id=${idea.id}`;

    const remove = Object.assign(add('button', 'withdraw'), { type: 'button', className: 'danger' });
remove.addEventListener('click', async () => {
      if (!confirm('withdraw this idea?')) return;
      const result = await fetch(`/api/ideas/${idea.id}`, { method: 'DELETE' });
      if (result.ok) card.remove();
      else showError('form-error', 'something went wrong');
    });
    list.append(card);
  });
}
load();