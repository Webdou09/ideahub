
document.getElementById('back').addEventListener('click', () => history.back());


function showError(id, message) {
  const element = document.getElementById(id);
  element.textContent = message || '';
  element.hidden = !message;
}