// The quiz: choose, answer, submit, read the explanations.
(function () {
  const $ = id => document.getElementById(id);
  const all = Hub.json('quiz-data');
  let test = [], at = 0, answers = [], warned = false;
  const mix = a => {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    return b;
  };
  const only = id => ['quiz-start', 'quiz-run', 'quiz-end'].forEach(x => { $(x).hidden = x !== id; });
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  // Text with `code` marks becomes safe elements.
  const rich = (tag, cls, text) => { const e = el(tag, cls); text.split('`').forEach((t, i) => { if (t) e.append(i % 2 ? el('code', '', t) : t); }); return e; };
  const code = sql => { const p = el('pre', 'code'); p.tabIndex = 0; const c = el('code'); c.innerHTML = SPHHighlight(sql); p.append(c); return p; };

  function pool() { const t = $('quiz-topic').value; return all.filter(q => !t || q.topic === t); }
  function limits() {
    const n = pool().length;
    $('quiz-available').textContent = n + ' questions available for this choice.';
  }
  $('quiz-topic').addEventListener('input', limits);
  limits();

  function begin() {
    const size = $('quiz-size').value;
    test = mix(pool()).slice(0, size === 'all' ? undefined : +size).map(q => ({ ...q, options: mix([q.answer, ...q.wrong]) }));
    answers = test.map(() => null);
    at = 0;
    only('quiz-run');
    show();
    $('quiz-heading').focus();
  }

  function show() {
    const q = test[at];
    warned = false;
    $('quiz-warning').textContent = '';
    $('quiz-heading').textContent = 'Question ' + (at + 1) + ' of ' + test.length;
    $('quiz-bar').max = test.length;
    $('quiz-bar').value = at + 1;
    const set = el('fieldset');
    const legend = el('legend');
    legend.append(rich('span', '', q.question));
    set.append(legend);
    if (q.sql) set.append(code(q.sql));
    q.options.forEach((o, i) => {
      const l = el('label', 'option');
      const r = el('input');
      r.type = 'radio'; r.name = 'answer'; r.value = i; r.checked = answers[at] === o;
      r.addEventListener('change', () => { answers[at] = o; warned = false; $('quiz-warning').textContent = ''; });
      l.append(r, el('span', '', o));
      set.append(l);
    });
    $('quiz-question').replaceChildren(set);
    $('quiz-prev').disabled = at === 0;
    $('quiz-next').disabled = at === test.length - 1;
  }

  function submit() {
    const open = answers.filter(a => a === null).length;
    if (open && !warned) {
      warned = true;
      $('quiz-warning').textContent = open + (open === 1 ? ' question has' : ' questions have') + ' no answer. Press Submit test again to finish anyway.';
      return;
    }
    const right = test.filter((q, i) => answers[i] === q.answer).length;
    Hub.addQuiz({ score: right, total: test.length, topic: $('quiz-topic').value || 'All topics' });
    $('quiz-score').textContent = 'You got ' + right + ' of ' + test.length + ' right (' + Math.round(100 * right / test.length) + '%)';
    $('quiz-review').replaceChildren(...test.map((q, i) => {
      const good = answers[i] === q.answer;
      const li = el('li', good ? 'right' : 'wrong');
      li.append(el('p', good ? 'verdict ok' : 'verdict bad', good ? 'Correct' : answers[i] === null ? 'Not answered' : 'Incorrect'), rich('h3', '', q.question));
      if (q.sql) li.append(code(q.sql));
      if (!good && answers[i] !== null) li.append(el('p', '', 'Your answer: ' + answers[i]));
      li.append(el('p', '', 'Correct answer: ' + q.answer), rich('p', 'muted', q.why));
      return li;
    }));
    only('quiz-end');
    $('quiz-score').focus();
  }

  $('quiz-begin').addEventListener('click', begin);
  $('quiz-prev').addEventListener('click', () => { at--; show(); $('quiz-heading').focus(); });
  $('quiz-next').addEventListener('click', () => { at++; show(); $('quiz-heading').focus(); });
  $('quiz-submit').addEventListener('click', submit);
  $('quiz-restart').addEventListener('click', begin);
  $('quiz-new').addEventListener('click', () => { only('quiz-start'); $('quiz-topic').focus(); });
})();
