const filters = document.getElementById('filters');
const list = document.getElementById('list');
let latest = 0;

async function load() {
  const current = ++latest;
  const res = await fetch(`/api/ideas?${new URLSearchParams(new FormData(filters))}`);
  if (!res.ok) return showError('form-error', 'something went wrong');
  const ideas = await res.json();
  if (current !== latest) return; 
  list.replaceChildren();
  if (!ideas.length) list.textContent = 'no ideas found';

  ideas.forEach((idea) => {
    const card = document.createElement('article');
    card.className = 'item';
    const add = (tag, text) => {
      const element = document.createElement(tag);
      element.textContent = text;
      card.append(element);
      return element;
    };
    add('h2', (idea.is_featured ? '★ ' : '') + idea.title);
    add('p', `${idea.category} · votes: ${idea.votes} · comments: ${idea.comments}`);
    add('a', 'details').href = `idea.html?id=${idea.id}`;
    list.append(card);
  });
}

filters.addEventListener('input', load);
filters.addEventListener('submit', (e) => e.preventDefault());
load();