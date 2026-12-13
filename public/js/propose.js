const form = document.getElementById('idea-form');
const id = new URLSearchParams(location.search).get('id'); // موجود عند التعديل فقط

// الصفحة للأعضاء فقط
fetch('/api/users/me').then((res) => {
  if (res.status === 401) location.replace('login.html');
});

// عند التعديل: نملأ الحقول بالفكرة الحالية
if (id) fetch('/api/ideas/mine').then((r) => r.json()).then((ideas) => {
  const idea = ideas.find((i) => String(i.id) === id);
  if (idea) ['title', 'category', 'description'].forEach((k) => { form.elements[k].value = idea[k]; });
});

form.addEventListener('submit', async (e) => {
  e.preventDefault(); // لا تُعد تحميل الصفحة

  const res = await fetch(id ? `/api/ideas/${id}` : '/api/ideas', {
    method: id ? 'PUT' : 'POST', // تعديل أو إنشاء
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(Object.fromEntries(new FormData(form))),
  });

  if (res.status === 401) return location.replace('login.html');
  if (!res.ok) return showError('form-error', 'something went wrong');
  if (!id) form.reset();
  showError('form-error', 'your idea is waiting for review');
});