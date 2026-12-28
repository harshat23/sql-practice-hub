// Shared by every page: saved progress, theme button and mobile menu.
(function () {
  const KEY = 'sql-practice-hub';
  const EMPTY = { lessons: {}, practice: {}, challenges: {}, lessonTasks: {}, quiz: [], days: [] };
  let memory = null;

  const isObject = x => x && typeof x === 'object' && !Array.isArray(x);
  function read() {
    if (memory) return memory;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* storage is blocked or damaged: start empty */ }
    memory = structuredClone(EMPTY);
    if (isObject(saved)) {
      for (const k of ['lessons', 'practice', 'challenges', 'lessonTasks']) if (isObject(saved[k])) memory[k] = saved[k];
      if (Array.isArray(saved.quiz)) memory.quiz = saved.quiz.filter(isObject);
      if (Array.isArray(saved.days)) memory.days = saved.days.filter(d => typeof d === 'string');
    }
    return memory;
  }
  function write() {
    try { localStorage.setItem(KEY, JSON.stringify(memory)); return true; } catch (e) { return false; }
  }
  const pad = n => String(n).padStart(2, '0');
  const dayOf = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => dayOf(new Date());

  // Group is lessons, practice, challenges or lessonTasks. Returns true the first time.
  function complete(group, id) {
    const p = read(), first = !p[group][id];
    if (first) p[group][id] = today();
    if (!p.days.includes(today())) p.days.push(today());
    write();
    document.dispatchEvent(new CustomEvent('progress'));
    return first;
  }
  function undo(group, id) {
    delete read()[group][id];
    write();
    document.dispatchEvent(new CustomEvent('progress'));
  }
  // Days in a row, up to today. A streak is still alive if the last active day was yesterday.
  function streak() {
    const days = new Set(read().days), d = new Date();
    d.setHours(12, 0, 0, 0);
    if (!days.has(dayOf(d))) d.setDate(d.getDate() - 1);
    let n = 0;
    while (days.has(dayOf(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  // The same challenge for everyone on the same calendar day.
  function dailyIndex(count) {
    const n = new Date();
    return Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5) % count;
  }
  function addQuiz(result) {
    const p = read();
    p.quiz.push({ date: today(), ...result });
    p.quiz = p.quiz.slice(-50);
    if (!p.days.includes(today())) p.days.push(today());
    write();
  }
  function clear() { memory = structuredClone(EMPTY); write(); }

  const json = id => JSON.parse(document.getElementById(id).textContent);
  window.Hub = { read, complete, undo, streak, dailyIndex, addQuiz, clear, today, json };

  // Ticks beside finished items, on any page that lists them.
  function mark() {
    const p = read();
    document.querySelectorAll('[data-done]').forEach(el => {
      const [group, id] = el.dataset.done.split('|');
      const done = !!p[group][id];
      el.classList.toggle('is-done', done);
      const note = el.querySelector('.done-note');
      if (note) note.textContent = done ? 'Done' : '';
    });
  }
  mark();
  document.addEventListener('progress', mark);

  // Theme. The first choice is made by a small script in the page head.
  const themeButton = document.getElementById('theme');
  const html = document.documentElement;
  const label = () => { themeButton.setAttribute('aria-label', html.dataset.theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'); };
  label();
  themeButton.addEventListener('click', () => {
    html.dataset.theme = html.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem(KEY + ':theme', html.dataset.theme); } catch (e) { /* the choice lasts for this page only */ }
    label();
  });

  const menuButton = document.getElementById('menu-button');
  const menu = document.getElementById('menu');
  const setMenu = open => {
    menu.classList.toggle('open', open);
    menuButton.setAttribute('aria-expanded', open);
  };
  menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuButton.focus(); }
  });
})();
