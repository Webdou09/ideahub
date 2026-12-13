const form = document.getElementById('login-form');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  showError('form-error');
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });

    if (res.ok) location.href = 'profile.html';
    else if (res.status === 401) showError('form-error', 'wrong user name or password');
    else showError('form-error', 'something went wrong');
  } catch {
    showError('form-error', 'something went wrong');
  }
});