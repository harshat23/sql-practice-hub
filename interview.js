// Search and "show all" on the interview page.
(function () {
  const items = [...document.querySelectorAll('.qa')];
  const box = document.getElementById('qa-search');
  const all = document.getElementById('qa-all');
  const count = document.getElementById('qa-count');
  box.addEventListener('input', () => {
    const t = box.value.trim().toLowerCase();
    let n = 0;
    items.forEach(d => { d.hidden = !d.textContent.toLowerCase().includes(t); if (!d.hidden) n++; });
    document.querySelectorAll('.qa-topic').forEach(s => { s.hidden = !s.querySelector('.qa:not([hidden])'); });
    count.textContent = t ? (n ? n + ' of ' + items.length + ' questions' : 'No question matches. Try a shorter word.') : '';
  });
  all.addEventListener('click', () => {
    const open = all.getAttribute('aria-pressed') !== 'true';
    items.forEach(d => { d.open = open; });
    all.setAttribute('aria-pressed', open);
    all.textContent = open ? 'Hide all answers' : 'Show all answers';
  });
})();
