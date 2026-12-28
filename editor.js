// The SQL editor used on lessons, questions, challenges, the homepage and the playground.
(function () {
  const SHOW_ROWS = 200;
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

  // All values go in as text, never as HTML.
  function table(result, caption) {
    const box = el('div', 'grid-wrap');
    box.tabIndex = 0;
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', caption);
    const t = el('table', 'grid');
    t.append(el('caption', 'sr', caption));
    const numeric = i => result.values.some(r => typeof r[i] === 'number');
    const head = el('tr');
    result.columns.forEach((c, i) => { const h = el('th', numeric(i) ? 'num' : '', c); h.scope = 'col'; head.append(h); });
    const thead = el('thead');
    thead.append(head);
    const body = el('tbody');
    result.values.slice(0, SHOW_ROWS).forEach(row => {
      const tr = el('tr');
      row.forEach(v => {
        const td = el('td', v === null ? 'null' : typeof v === 'number' ? 'num' : '');
        td.textContent = v === null ? 'NULL' : v instanceof Uint8Array ? '[binary data]' : typeof v === 'number' ? String(+v.toFixed(6)) : v;
        tr.append(td);
      });
      body.append(tr);
    });
    t.append(thead, body);
    box.append(t);
    return box;
  }
  function describe(r) {
    const n = r.values.length;
    if (r.truncated) return 'The first ' + SHOW_ROWS + ' rows of more than ' + n;
    return n > SHOW_ROWS ? 'The first ' + SHOW_ROWS + ' of ' + n + ' rows' : plural(n, 'row');
  }
  function showResults(box, out) {
    box.replaceChildren();
    (out.results || []).forEach((r, i) => {
      const title = out.results.length > 1 ? 'Result ' + (i + 1) + ': ' + describe(r) : describe(r);
      box.append(el('p', 'grid-note', title), table(r, title));
    });
    if (out.after) box.append(el('p', 'grid-note', 'The data after your change: ' + describe(out.after)), table(out.after, 'The data after your change'));
  }

  function attach(root) {
    const area = root.querySelector('textarea');
    const paint = root.querySelector('.editor code');
    const status = root.querySelector('.status');
    const box = root.querySelector('.results');
    const data = root.querySelector('script[type="application/json"]');
    const task = data ? JSON.parse(data.textContent) : {};
    const start = area.defaultValue;
    let busy = false;

    const colour = () => { paint.innerHTML = SPHHighlight(area.value) + '\n'; };
    area.addEventListener('input', colour);
    colour();

    const say = (text, kind) => { status.textContent = text; status.className = 'status ' + (kind || ''); };
    async function work(job) {
      if (busy) return null;
      busy = true;
      say('Running…');
      const t = performance.now();
      const out = await job();
      busy = false;
      out.ms = Math.max(1, Math.round(performance.now() - t));
      return out;
    }

    async function run() {
      const out = await work(() => SQLHub.run(area.value, { keep: !!task.keep, after: task.after }));
      if (!out) return;
      if (out.error) { box.replaceChildren(); say(out.error, 'bad'); }
      else {
        showResults(box, out);
        const parts = [];
        if (out.changes) parts.push(plural(out.changes, 'row') + ' changed');
        if (out.results.length) parts.push(plural(out.results.reduce((a, r) => a + r.values.length, 0), 'row') + ' returned');
        say('Finished in ' + out.ms + ' ms. ' + (parts.join(', ') || 'No rows to show') + '.', 'ok');
      }
      root.dispatchEvent(new CustomEvent('ran', { detail: out }));
    }
    async function check() {
      const out = await work(() => SQLHub.check(area.value, task));
      if (!out) return;
      if (out.error) { box.replaceChildren(); return say(out.error, 'bad'); }
      showResults(box, out);
      if (!out.pass) return say('Not yet. ' + out.message, 'bad');
      const first = Hub.complete(task.group, task.id);
      say('Correct.' + (first && task.points ? ' You earned ' + task.points + ' points.' : first ? ' Your progress is saved in this browser.' : ' You had already solved this one.'), 'ok');
      root.dispatchEvent(new CustomEvent('solved', { bubbles: true }));
    }

    root.querySelector('[data-run]').addEventListener('click', run);
    const checkButton = root.querySelector('[data-check]');
    if (checkButton) checkButton.addEventListener('click', check);
    root.querySelector('[data-reset]').addEventListener('click', () => {
      area.value = start;
      colour();
      box.replaceChildren();
      say('');
      area.focus();
    });
    area.addEventListener('keydown', e => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); checkButton && e.shiftKey ? check() : run(); }
    });
    root.hub = { set: sql => { area.value = sql; colour(); }, get: () => area.value, say, box, run };
  }
  document.querySelectorAll('.console').forEach(attach);

  // "Try it" buttons beside examples open a copy in the page's own editor.
  document.querySelectorAll('[data-try]').forEach(b => b.addEventListener('click', () => {
    const c = document.getElementById(b.dataset.try);
    c.hub.set(b.closest('.example').querySelector('pre code').textContent);
    c.scrollIntoView({ block: 'center' });
    c.querySelector('textarea').focus({ preventScroll: true });
    c.hub.run();
  }));
})();
