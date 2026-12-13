const form = document.getElementById('signup-form');

form.addEventListener('submit', async (event) => {
  event.preventDefault();


  ['username', 'email', 'confirm', 'form'].forEach((name) => showError(`${name}-error`));


  const { confirm, ...user } = Object.fromEntries(new FormData(form));

  if (user.password !== confirm) {
    showError('confirm-error', 'passwords do not match');
    return;
  }

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user),
    });

    if (res.ok) {
      location.href = 'login.html';
      return;
    }

    const data = await res.json();
    showError('username-error', data.errors?.username);
    showError('email-error', data.errors?.email);
    if (!data.errors) showError('form-error', data.error || 'something went wrong');
  } catch {
    showError('form-error', 'something went wrong');
  }
});