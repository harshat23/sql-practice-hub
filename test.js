// Checks the content and every built page. Run after a build: node tools/test.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const lessons = require('../data/lessons.js'), questions = require('../data/questions.js');
const challenges = require('../data/challenges.js'), interview = require('../data/interview.js'), mcqs = require('../data/mcqs.js');
let passed = 0;
const failed = [];
const ok = (cond, name) => { cond ? passed++ : failed.push(name); };
const unique = a => new Set(a).size === a.length;
const count = (l, v) => l.filter(x => x.level === v).length;

(async () => {
  const core = await require('./engine.js')();

  // Amounts promised on the site
  ok(lessons.length === 30, '30 lessons');
  ok(count(questions, 'Beginner') === 30 && count(questions, 'Intermediate') === 40 && count(questions, 'Advanced') === 30, '30, 40 and 30 questions');
  ok(['Beginner', 'Intermediate', 'Advanced'].every(v => count(challenges, v) === 10), '10 challenges for each level');
  ok(interview.reduce((n, t) => n + t.items.length, 0) >= 100, '100 interview questions');
  ok(mcqs.length >= 50, '50 quiz questions');
  ok(unique(interview.flatMap(t => t.items.map(i => i[0]))) && unique(mcqs.map(m => m[1])), 'no repeated interview or quiz question');
  for (const m of mcqs) ok(new Set([m[2], ...m[3]]).size === 4 && m[4], 'quiz options: ' + m[1]);
  for (const l of lessons) ok(l.practice.length >= 2 && l.mistakes.length >= 2 && l.examples.length && l.syntax && l.tables.length, 'lesson parts: ' + l.slug);

  // Every solution runs, gives a result, and passes the checker. An unrelated answer must fail.
  const tasks = [...questions, ...challenges, ...lessons.flatMap(l => l.practice.map((p, i) => ({ ...p, slug: l.slug + ' exercise ' + (i + 1) })))];
  ok(unique([...questions, ...challenges].map(q => q.slug)), 'unique names');
  ok(unique(tasks.map(t => t.sql.replace(/\s+/g, ' ').toLowerCase())), 'no repeated solutions');
  for (const t of tasks) {
    const task = { solution: t.sql, after: t.after, ordered: t.ordered };
    const good = core.check(t.sql, task);
    ok(good.pass, 'solution passes: ' + t.slug + ' ' + (good.message || good.error || ''));
    const out = t.after ? good.after : good.results && good.results[good.results.length - 1];
    ok(out && out.values.length > 0, 'solution returns rows: ' + t.slug);
    ok(!core.check("SELECT 'wrong'", task).pass, 'wrong answer fails: ' + t.slug);
  }

  // The checker itself
  const q = s => ({ solution: s });
  ok(core.check('select NAME from students', q('SELECT name FROM students')).pass, 'capitals do not matter');
  ok(core.check('SELECT name FROM students ORDER BY name', q('SELECT name FROM students')).pass, 'order is free when not asked for');
  ok(!core.check('SELECT name FROM students ORDER BY name DESC', { solution: 'SELECT name FROM students ORDER BY name', ordered: true }).pass, 'order counts when asked for');
  ok(!core.check('SELECT 16', q('SELECT COUNT(*) FROM employees')).pass, 'typed-in answers fail');
  ok(!core.check('SELECT city, name FROM students', q('SELECT name, city FROM students')).pass, 'column order counts');
  ok(/empty/.test(core.run('').error) && /empty/.test(core.run(' -- note\n;').error), 'empty query gives a message');
  ok(/syntax error/.test(core.run('SELEC 1').error), 'syntax error gives a message');
  ok(/FOREIGN KEY/.test(core.run('DELETE FROM departments WHERE department_id = 2').error), 'foreign keys are active');
  ok(core.run('WITH RECURSIVE a(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM a) SELECT x FROM a').results[0].truncated, 'endless result is cut');
  core.run('DELETE FROM orders', { keep: true });
  ok(core.run('SELECT COUNT(*) FROM orders', { keep: true }).results[0].values[0][0] === 0, 'playground keeps changes');
  core.reset();
  ok(core.run('SELECT COUNT(*) FROM orders', { keep: true }).results[0].values[0][0] === 15, 'restore brings the data back');

  // Every page and link
  const files = [];
  const walk = d => fs.readdirSync(path.join(root, d), { withFileTypes: true }).forEach(e => {
    const p = path.posix.join(d, e.name);
    if (e.isDirectory()) { if (!['tools', 'data', '.git'].includes(e.name)) walk(p); } else if (p.endsWith('.html')) files.push(p);
  });
  walk('.');
  const html = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(root, f), 'utf8')]));
  const titles = [], descs = [];
  for (const f of files) {
    const h = html[f];
    titles.push((h.match(/<title>(.*?)<\/title>/) || [])[1]);
    descs.push((h.match(/name="description" content="(.*?)"/) || [])[1]);
    ok((h.match(/<h1[ >]/g) || []).length === 1, 'one h1: ' + f);
    const ids = [...h.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
    ok(unique(ids), 'unique ids: ' + f);
    ok(!/coming soon|lorem ipsum|undefined|\[object/i.test(h.replace(/<script[\s\S]*?<\/script>/g, '')), 'no leftover text: ' + f);
    for (const [, url] of h.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:)/.test(url)) continue;
      const [p, hash] = url.split('#');
      const target = p ? path.posix.join(path.posix.dirname(f), p.split('?')[0]) : f;
      const there = fs.existsSync(path.join(root, target));
      ok(there && (!hash || !html[target] || html[target].includes(`id="${hash}"`)), `link in ${f}: ${url}`);
    }
  }
  ok(unique(titles) && titles.every(Boolean), 'unique page titles');
  ok(unique(descs) && descs.every(Boolean), 'unique descriptions');
  const inMap = (fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8').match(/<loc>/g) || []).length;
  ok(inMap === files.length - 2, 'sitemap lists all pages except 404 and My progress');
  ok(html['index.html'].includes('AD SPACE: homepage') && html['practice.html'].includes('AD SPACE: practice') &&
    lessons.every(l => html[`learn/${l.slug}.html`].includes('AD SPACE: lesson')), 'ad places');

  console.log(`${passed} checks passed, ${failed.length} failed, ${files.length} pages.`);
  failed.slice(0, 40).forEach(f => console.log('FAILED: ' + f));
  process.exit(failed.length ? 1 : 0);
})();
