// The free playground. Changes stay until the page closes or the data is restored.
(function () {
  const DRAFT = 'sql-practice-hub:draft';
  const c = document.getElementById('playground');
  const list = document.getElementById('table-list');
  const area = c.querySelector('textarea');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

  try { const d = localStorage.getItem(DRAFT); if (d) c.hub.set(d); } catch (e) { /* no saved draft */ }
  const save = () => { try { localStorage.setItem(DRAFT, area.value); } catch (e) { /* the draft is not kept */ } };
  area.addEventListener('input', save);

  async function tables() {
    const t = await SQLHub.tables();
    if (!Array.isArray(t)) { list.replaceChildren(el('p', 'bad', t.error)); return; }
    list.replaceChildren(...t.map(x => {
      const d = el('details');
      const s = el('summary');
      s.append(el('b', '', x.name), el('span', 'muted', x.type === 'view' ? 'view' : x.rows + (x.rows === 1 ? ' row' : ' rows')));
      const ul = el('ul', 'columns');
      x.columns.forEach(k => { const li = el('li'); li.append(el('span', '', k.name), el('span', 'type', k.type)); ul.append(li); });
      const b = el('button', 'small', 'Show rows');
      b.type = 'button';
      b.setAttribute('aria-label', 'Show rows of ' + x.name);
      b.addEventListener('click', () => { c.hub.set('SELECT *\nFROM "' + x.name.replace(/"/g, '""') + '"\nLIMIT 50;'); save(); c.hub.run(); });
      d.append(s, ul, b);
      return d;
    }));
  }
  c.addEventListener('ran', tables);
  c.querySelector('[data-reset]').addEventListener('click', save);
  document.getElementById('example').addEventListener('change', e => {
    if (!e.target.value) return;
    c.hub.set(Hub.json('example-list')[e.target.value]);
    save();
    c.hub.run();
  });
  document.getElementById('restore').addEventListener('click', async () => {
    const r = await SQLHub.reset();
    c.hub.box.replaceChildren();
    c.hub.say(r.error || 'The original sample data is back.', r.error ? 'bad' : 'ok');
    tables();
  });
  tables();
})();
