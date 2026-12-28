// Draws the progress page from the data saved in this browser.
(function () {
  const $ = id => document.getElementById(id);
  const site = Hub.json('site-data');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

  function bars(box, items, done) {
    box.replaceChildren(...['Beginner', 'Intermediate', 'Advanced'].map(level => {
      const mine = items.filter(x => x.level === level), n = mine.filter(x => done[x.id]).length;
      const row = el('div', 'bar-row'), id = box.id + '-' + level;
      const l = el('label', '', level);
      l.htmlFor = id;
      const p = el('progress');
      p.id = id; p.max = mine.length; p.value = n;
      row.append(l, p, el('span', 'num', n + ' of ' + mine.length));
      return row;
    }));
  }
  function draw() {
    const p = Hub.read();
    const count = (items, done) => items.filter(x => done[x.id]).length;
    $('d-lessons').textContent = count(site.lessons, p.lessons);
    $('d-practice').textContent = count(site.practice, p.practice);
    $('d-challenges').textContent = count(site.challenges, p.challenges);
    $('d-score').textContent = site.challenges.filter(c => p.challenges[c.id]).reduce((a, c) => a + c.points, 0);
    $('d-streak').textContent = Hub.streak();
    bars($('b-lessons'), site.lessons, p.lessons);
    bars($('b-practice'), site.practice, p.practice);
    bars($('b-challenges'), site.challenges, p.challenges);

    const next = $('d-next');
    next.replaceChildren(...[['lessons', 'learn', 'Next lesson'], ['practice', 'practice', 'Next question'], ['challenges', 'challenges', 'Next challenge']].map(([k, dir, label]) => {
      const x = site[k].find(i => !p[k][i.id]);
      const li = el('li');
      li.append(el('span', 'muted', label));
      if (x) { const a = el('a', '', x.title); a.href = dir + '/' + x.slug + '.html'; li.append(a); }
      else li.append(el('span', 'ok', 'All done'));
      return li;
    }));

    $('q-empty').hidden = p.quiz.length > 0;
    $('q-table').hidden = !p.quiz.length;
    $('q-rows').replaceChildren(...p.quiz.slice().reverse().slice(0, 10).map(q => {
      const tr = el('tr');
      tr.append(el('td', '', q.date), el('td', '', q.topic), el('td', 'num', q.score + ' of ' + q.total), el('td', 'num', Math.round(100 * q.score / q.total) + '%'));
      return tr;
    }));
  }
  draw();

  const ask = $('clear-ask');
  $('clear').addEventListener('click', () => { ask.hidden = false; $('clear-no').focus(); });
  $('clear-no').addEventListener('click', () => { ask.hidden = true; $('clear').focus(); });
  $('clear-yes').addEventListener('click', () => { Hub.clear(); ask.hidden = true; draw(); $('clear-done').textContent = 'Your progress was cleared.'; $('clear').focus(); });
})();
