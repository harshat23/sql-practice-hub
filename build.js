// Builds every HTML page from the files in data/. Run: node tools/build.js
// It needs only Node.js 18 or newer. There is nothing to install.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const config = JSON.parse(read('site.config.json'));
if (config.siteUrl && !/^https?:\/\/[^\s]+$/.test(config.siteUrl)) throw new Error('siteUrl in site.config.json must start with https://');
if (config.adsenseClient && !/^ca-pub-\d+$/.test(config.adsenseClient)) throw new Error('adsenseClient must look like ca-pub-1234567890123456');

const { createLayout, md, plain, codeBlock, embed, esc, highlight } = require('./layout.js');
const { slugify } = require('./slug.js');
const layout = createLayout(config);
const lessons = require('../data/lessons.js');
const questions = require('../data/questions.js');
const challenges = require('../data/challenges.js');
const interview = require('../data/interview.js');
const mcqs = require('../data/mcqs.js');
const examples = require('../data/examples.js');
const createStaticPages = require('./static-pages.js');
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const interviewCount = interview.reduce((n, t) => n + t.items.length, 0);

require('./engine.js')().then(core => {
  const pages = [];
  const add = p => pages.push(p);

  // Every table on the site is real output from the SQL engine.
  function runOrStop(sql, opts, where) {
    const r = core.run(sql, opts);
    if (r.error) throw new Error(where + ': ' + r.error);
    return r;
  }
  function grid(result, caption, max = 10, cols) {
    const keep = result.columns.map((c, i) => i).filter(i => !cols || cols.includes(result.columns[i]));
    const rows = result.values.slice(0, max);
    const more = result.values.length > max ? `, showing the first ${max}` : '';
    const n = result.values.length;
    const cell = v => v === null ? '<td class="null">NULL</td>' : typeof v === 'number' ? `<td class="num">${+v.toFixed(6)}</td>` : `<td>${esc(v)}</td>`;
    return `<p class="grid-note">${esc(caption)}: ${n} ${n === 1 ? 'row' : 'rows'}${more}</p>
<div class="grid-wrap" tabindex="0" role="region" aria-label="${esc(caption)}"><table class="grid"><thead><tr>${keep.map(i => `<th scope="col"${rows.some(r => typeof r[i] === 'number') ? ' class="num"' : ''}>${esc(result.columns[i])}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${keep.map(i => cell(r[i])).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  const last = r => r.results[r.results.length - 1];
  const tableTypes = {};
  for (const t of core.tables()) tableTypes[t.name] = t.columns;
  const schema = (name, max = 4) => `<div class="schema"><p><b>${name}</b> (${tableTypes[name].map(c => `${c.name}&nbsp;${c.type}`).join(', ')})</p>${grid(last(runOrStop('SELECT * FROM ' + name, {}, name)), `Sample data in ${name}`, max)}</div>`;

  let consoles = 0;
  function editor({ label, start = '', task, check, note, result = '' }) {
    const id = 'sql-' + ++consoles;
    const rows = '<noscript><p class="status bad">Turn on JavaScript to run queries on this page.</p></noscript>';
    return `<div class="console"${task && task.consoleId ? ` id="${task.consoleId}"` : ''}>
<div class="console-top"><label for="${id}">${esc(label)}</label><span>${note || 'SQLite'}</span></div>
<div class="editor"><pre aria-hidden="true"><code>${highlight(start)}</code></pre><textarea id="${id}" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-describedby="${id}-s">${esc(start)}</textarea></div>
<div class="actions"><button type="button" class="${check ? '' : 'primary'}" data-run>Run</button>${check ? '<button type="button" class="primary" data-check>Check answer</button>' : ''}<button type="button" data-reset>Reset</button></div>
<p class="status" id="${id}-s" role="status"></p>${rows}
<div class="results">${result}</div>
${embed('', task || {})}
</div>`;
  }
  const SQL_JS = ['highlight', 'sql-client', 'editor'];
  const reveal = (title, body) => `<details class="reveal"><summary>${title}</summary><div>${body}</div></details>`;
  const lv = l => `<span class="level ${l}">${l}</span>`;
  const expected = (q, where) => {
    const r = runOrStop(q.sql, { after: q.after }, where);
    return grid(q.after ? r.after : last(r), q.after ? 'The data after a correct answer' : 'Expected output', 12);
  };

  /* ---------- Lessons ---------- */
  const lessonLink = (l, base, current) => `<li><a href="${base}learn/${l.slug}.html"${current === l ? ' aria-current="page"' : ''} data-done="lessons|${l.slug}">${esc(l.title)} <span class="done-note"></span></a></li>`;
  const lessonGroups = (base, current, h) => LEVELS.map(v => `<${h}>${v}</${h}><ol>${lessons.filter(l => l.level === v).map(l => lessonLink(l, base, current)).join('')}</ol>`).join('');

  lessons.forEach((l, i) => {
    const prev = lessons[i - 1], next = lessons[i + 1];
    const where = 'Lesson ' + l.slug;
    const tryId = 'try-' + l.slug;
    const related = questions.filter(q => q.topic === RELATED[l.slug]).slice(0, 4);
    const body = `<div class="with-side">
<nav class="side" aria-label="Lessons">${lessonGroups('../', l, 'h2')}</nav>
<article class="prose">
<details class="reveal side-mobile"><summary>All lessons</summary><div>${lessonGroups('../', l, 'h3')}</div></details>
<h1>${esc(l.title)}</h1>
<p class="meta">${lv(l.level)}<span>Lesson ${l.number} of ${lessons.length}</span></p>
<p class="lead">${md(l.desc)}</p>
<section>${l.intro.map(p => `<p>${md(p)}</p>`).join('')}</section>
<section><h2>Syntax</h2>${codeBlock(l.syntax)}</section>
${l.note ? `<section class="note"><p><strong>Differences between databases.</strong> ${md(l.note)}</p></section>` : ''}
<section><h2>Sample data</h2><p>The examples use ${l.tables.length === 1 ? 'this table' : 'these tables'}.</p>${l.tables.map(t => schema(t, 5)).join('')}</section>
${layout.adSpace('lesson')}
<section><h2>${l.examples.length === 1 ? 'Example' : 'Examples'}</h2>${l.examples.map(e => `<div class="example"><h3>${esc(e.title)}</h3><p>${md(e.text)}</p>${codeBlock(e.sql)}<div class="actions"><button type="button" class="small" data-try="${tryId}">Try it below</button></div>${grid(last(runOrStop(e.sql, {}, where)), 'Output', 12, e.cols)}</div>`).join('')}
${editor({ label: 'Try it yourself', start: l.examples[0].sql, task: { consoleId: tryId }, note: 'Sample data returns to normal after each run' })}</section>
<section><h2>Common mistakes</h2><ul>${l.mistakes.map(m => `<li>${md(m)}</li>`).join('')}</ul></section>
<section><h2>Practice</h2>${l.practice.map((p, n) => `<div class="example"><h3>Exercise ${n + 1}</h3><p>${md(p.q)}</p>
${reveal('Show expected output', expected(p, where))}
${editor({ label: 'Your query', check: true, task: { group: 'lessonTasks', id: l.slug + ':' + (n + 1), solution: p.sql, after: p.after, ordered: p.ordered } })}
${reveal('Show hint', `<p>${md(p.hint)}</p>`)}${reveal('Show solution', codeBlock(p.sql))}</div>`).join('')}</section>
${related.length ? `<section><h2>More questions on this topic</h2><ul>${related.map(q => `<li><a href="../practice/${q.slug}.html">${esc(q.title)}</a></li>`).join('')}</ul></section>` : ''}
<p style="margin-top:32px"><button type="button" class="primary" id="lesson-done" data-lesson="${l.slug}">Mark lesson as complete</button></p>
<nav class="pager" aria-label="Previous and next lesson">${prev ? `<a href="${prev.slug}.html"><span>Previous lesson</span>${esc(prev.title)}</a>` : ''}${next ? `<a class="next" href="${next.slug}.html"><span>Next lesson</span>${esc(next.title)}</a>` : `<a class="next" href="../practice.html"><span>You reached the last lesson</span>Go to the practice questions</a>`}</nav>
</article></div>`;
    add({
      path: `learn/${l.slug}.html`, section: 'learn.html', type: 'article', body, scripts: [...SQL_JS, 'lessons'],
      title: `${l.title}${/sql/i.test(l.title) ? '' : ' in SQL'}: lesson with examples | SQL Practice Hub`, desc: plain(l.desc),
      crumbs: [['index.html', 'Home'], ['learn.html', 'Learn SQL'], ['', l.title]],
      data: [{ '@type': 'LearningResource', name: l.title, description: plain(l.desc), learningResourceType: 'Lesson', educationalLevel: l.level, inLanguage: 'en', isAccessibleForFree: true, teaches: l.title }]
    });
  });
  add({
    path: 'learn.html', title: 'Learn SQL: 30 free lessons from beginner to advanced | SQL Practice Hub',
    desc: 'A free SQL course with 30 short lessons. Each one has an explanation, examples with real output, common mistakes and exercises you can run.',
    crumbs: [['index.html', 'Home'], ['', 'Learn SQL']],
    data: [{ '@type': 'ItemList', name: 'SQL lessons', itemListElement: lessons.map(l => ({ '@type': 'ListItem', position: l.number, name: l.title, ...(layout.site ? { url: layout.site + 'learn/' + l.slug + '.html' } : {}) })) }],
    body: `<h1>Learn SQL</h1><p class="lead">Thirty short lessons, in order. Every example shows real output, and you can change and run each query on the page.</p>
${LEVELS.map(v => `<section aria-labelledby="${v}"><h2 id="${v}" class="${v}" style="margin-top:36px">${v}</h2><ul class="rows">${lessons.filter(l => l.level === v).map(l => `<li data-done="lessons|${l.slug}"><span class="n num">${l.number}</span><span><a href="learn/${l.slug}.html">${esc(l.title)}</a><br><span class="muted">${md(l.desc)}</span></span><span class="topic"></span><span class="done-note"></span></li>`).join('')}</ul></section>`).join('')}`
  });

  /* ---------- Practice questions and challenges ---------- */
  function taskPage(q, i, all, cfg) {
    const prev = all[i - 1], next = all[i + 1];
    const lesson = lessons.find(l => l.slug === LESSON_FOR[q.topic]);
    add({
      path: `${cfg.dir}/${q.slug}.html`, section: cfg.list, type: 'article', scripts: SQL_JS,
      title: `${q.title}: SQL ${cfg.word} on ${q.topic} | SQL Practice Hub`, desc: shorten(plain(q.desc)),
      crumbs: [['index.html', 'Home'], [cfg.list, cfg.name], ['', q.title]],
      data: [{ '@type': 'LearningResource', name: q.title, description: plain(q.desc), learningResourceType: cfg.word === 'challenge' ? 'Challenge' : 'Practice problem', educationalLevel: q.level, inLanguage: 'en', isAccessibleForFree: true, teaches: q.topic }],
      body: `<h1>${esc(q.title)}</h1>
<p class="meta" data-done="${cfg.group}|${q.id}">${lv(q.level)}<span>${esc(q.topic)}</span>${q.points ? `<span>${q.points} points</span>` : `<span>Question ${q.number} of ${all.length}</span>`}<span class="done-note"></span></p>
<div class="task"><div>
<p>${md(q.desc)}</p>${q.ordered ? '<p>The order of the rows matters.</p>' : ''}
<h2>Tables</h2>${q.tables.map(t => schema(t)).join('')}
<h2>${q.after ? 'Expected data' : 'Expected output'}</h2>${expected(q, cfg.word + ' ' + q.slug)}
</div><div class="work"><h2 class="sr">Your answer</h2>
${editor({ label: 'Your query', check: true, task: { group: cfg.group, id: q.id, points: q.points, solution: q.sql, after: q.after, ordered: q.ordered } })}
${reveal('Show hint', `<p>${md(q.hint)}</p>`)}
${reveal(cfg.word === 'challenge' ? 'Show solution and explanation' : 'Show solution', codeBlock(q.sql) + `<p>${md(q.why)}</p>`)}
${lesson ? `<p>Need a reminder? Read the lesson on <a href="../learn/${lesson.slug}.html">${esc(lesson.title)}</a>.</p>` : ''}
</div></div>
<nav class="pager" aria-label="Previous and next ${cfg.word}">${prev ? `<a href="${prev.slug}.html"><span>Previous ${cfg.word}</span>${esc(prev.title)}</a>` : ''}${next ? `<a class="next" href="${next.slug}.html"><span>Next ${cfg.word}</span>${esc(next.title)}</a>` : ''}</nav>`
    });
  }
  questions.forEach((q, i) => taskPage(q, i, questions, { dir: 'practice', list: 'practice.html', name: 'Practice', word: 'question', group: 'practice' }));
  challenges.forEach((q, i) => taskPage(q, i, challenges, { dir: 'challenges', list: 'challenges.html', name: 'Challenges', word: 'challenge', group: 'challenges' }));

  const topics = [...new Set(questions.map(q => q.topic))];
  const row = (q, dir, group, right) => `<li data-level="${q.level}" data-topic="${esc(q.topic)}" data-id="${q.id}" data-done="${group}|${q.id}"><span class="n num">${q.number}</span><span><a href="${dir}/${q.slug}.html">${esc(q.title)}</a></span><span class="topic muted">${esc(q.topic)}${right ? right(q) : ''}</span><span class="done-note"></span></li>`;
  add({
    path: 'practice.html', title: '100 SQL practice questions with solutions | SQL Practice Hub', scripts: ['practice'],
    desc: 'Practise SQL with 100 original questions for beginner, intermediate and advanced level. Write a query, run it and check your answer in the browser.',
    crumbs: [['index.html', 'Home'], ['', 'Practice']],
    body: `<h1>SQL practice questions</h1><p class="lead">${questions.length} original questions. Write your query, run it on real tables and check the answer. Every question has a hint and a solution.</p>
<form class="filters" onsubmit="return false" aria-label="Filter questions">
<div><label for="f-level">Level</label><select id="f-level"><option value="">All levels</option>${LEVELS.map(v => `<option>${v}</option>`).join('')}</select></div>
<div><label for="f-topic">Topic</label><select id="f-topic"><option value="">All topics</option>${topics.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join('')}</select></div>
<div><label for="f-state">Status</label><select id="f-state"><option value="">All</option><option value="open">Not solved</option><option value="done">Solved</option></select></div>
<div><label for="f-text">Search titles</label><input type="search" id="f-text" autocomplete="off"></div>
<button type="button" id="f-clear">Clear filters</button></form>
<p class="muted" id="f-count" role="status">${questions.length} questions</p>
${LEVELS.map((v, i) => `<section data-group aria-labelledby="g-${v}"><h2 id="g-${v}" class="${v}">${v}</h2><ol class="rows">${questions.filter(q => q.level === v).map(q => row(q, 'practice', 'practice')).join('')}</ol></section>${i === 0 ? layout.adSpace('practice') : ''}`).join('')}`
  });

  const challengeList = embed('challenge-list', challenges.map(c => ({ id: c.id, slug: c.slug, title: c.title, level: c.level, topic: c.topic, points: c.points, text: plain(c.desc) })));
  const daily = h => `<div class="daily"><div><${h}>Today's challenge: <span id="daily-title">${esc(challenges[0].title)}</span></${h}><p class="muted" id="daily-info">${challenges[0].level}, ${esc(challenges[0].topic)}, ${challenges[0].points} points</p><p id="daily-text">${esc(plain(challenges[0].desc))}</p></div><a class="button primary" id="daily-link" href="challenges/${challenges[0].slug}.html">Solve this challenge</a></div>`;
  add({
    path: 'challenges.html', title: 'SQL challenges with daily challenge and streak | SQL Practice Hub', scripts: ['challenges'],
    desc: 'Solve 30 SQL challenges with full explanations. Try the daily challenge, collect points and keep your streak. No account is needed.',
    crumbs: [['index.html', 'Home'], ['', 'Challenges']], embeds: [challengeList],
    body: `<h1>SQL challenges</h1><p class="lead">Each challenge is a small work story and takes more thought than a practice question. A new one is picked every day.</p>
${daily('h2')}
<dl class="tally"><div><dt>Points</dt><dd><span id="score">0</span> <small>of ${challenges.reduce((a, c) => a + c.points, 0)}</small></dd></div><div><dt>Challenges solved</dt><dd><span id="solved">0</span> <small>of ${challenges.length}</small></dd></div><div><dt>Streak in days</dt><dd id="streak">0</dd></div></dl>
<p class="muted">Your streak grows on each day when you solve something, finish a lesson or take a quiz. It is saved in this browser only.</p>
${LEVELS.map(v => `<section aria-labelledby="c-${v}"><h2 id="c-${v}" class="${v}" style="margin-top:32px">${v}</h2><ol class="rows">${challenges.filter(c => c.level === v).map(c => row(c, 'challenges', 'challenges', c => ', ' + c.points + ' points')).join('')}</ol></section>`).join('')}`
  });

  /* ---------- Interview, quiz, playground, dashboard ---------- */
  let qn = 0;
  interview.forEach(t => t.items.forEach(i => { if (/^\s*(SELECT|EXPLAIN)/.test(i[2] || '') && !/customers|enrol/.test(i[2])) runOrStop(i[2], {}, i[0]); }));
  add({
    path: 'interview.html', title: '100 SQL interview questions and answers | SQL Practice Hub', scripts: ['interview'],
    desc: 'Prepare for SQL interviews with 100 questions and clear answers on joins, keys, indexes, transactions, normalization and window functions.',
    crumbs: [['index.html', 'Home'], ['', 'Interview Questions']],
    body: `<h1>SQL interview questions</h1><p class="lead">${interviewCount} questions that test real understanding, with answers you can say in your own words. Try to answer before you open one.</p>
<ul class="jump">${interview.map(t => `<li><a href="#${slugify(t.topic)}">${esc(t.topic)}</a> <span class="muted">${t.items.length}</span></li>`).join('')}</ul>
<div class="search-row"><div><label for="qa-search">Search questions and answers</label><input type="search" id="qa-search" autocomplete="off"></div><button type="button" id="qa-all" aria-pressed="false">Show all answers</button></div>
<p class="muted" id="qa-count" role="status"></p>
${interview.map(t => `<section class="qa-topic" id="${slugify(t.topic)}"><h2>${esc(t.topic)}</h2>${t.items.map(([q, a, sql]) => `<details class="qa"><summary><span class="muted num">${++qn}</span><h3>${esc(q)}</h3></summary><div><p>${md(a)}</p>${sql ? codeBlock(sql) : ''}</div></details>`).join('')}</section>`).join('')}
<p style="margin-top:36px">Ready to write queries? Go to the <a href="practice.html">practice questions</a> or take the <a href="quiz.html">quiz</a>.</p>`
  });

  const quizTopics = [...new Set(mcqs.map(m => m[0]))];
  add({
    path: 'quiz.html', title: 'SQL quiz: multiple-choice test with explanations | SQL Practice Hub', scripts: ['highlight', 'quiz'],
    desc: `Test your SQL knowledge with ${mcqs.length} multiple-choice questions. Choose a topic and length, get your score and read an explanation for every answer.`,
    crumbs: [['index.html', 'Home'], ['', 'Quiz']],
    embeds: [embed('quiz-data', mcqs.map(([topic, question, answer, wrong, why, sql]) => ({ topic, question, answer, wrong, why, sql })))],
    body: `<div class="quiz"><h1>SQL quiz</h1>
<noscript><p class="bad">Turn on JavaScript to take the quiz.</p></noscript>
<section id="quiz-start"><p class="lead">${mcqs.length} multiple-choice questions. The questions and answers are mixed every time.</p>
<div class="quiz-form"><div><label for="quiz-topic">Topic</label><select id="quiz-topic"><option value="">All topics</option>${quizTopics.map(t => `<option>${esc(t)}</option>`).join('')}</select></div>
<div><label for="quiz-size">Number of questions</label><select id="quiz-size"><option value="10">10</option><option value="25">25</option><option value="all">All</option></select></div></div>
<p class="muted" id="quiz-available" role="status"></p><button type="button" class="primary" id="quiz-begin">Start test</button></section>
<section id="quiz-run" hidden><h2 id="quiz-heading" tabindex="-1">Question 1</h2><progress id="quiz-bar" value="1" max="10" aria-labelledby="quiz-heading"></progress>
<div id="quiz-question"></div>
<div class="actions"><button type="button" id="quiz-prev">Previous</button><button type="button" id="quiz-next">Next</button><button type="button" class="primary" id="quiz-submit">Submit test</button></div><p class="warning" id="quiz-warning" role="status"></p></section>
<section id="quiz-end" hidden><h2 id="quiz-score" tabindex="-1">Your score</h2><div class="actions"><button type="button" class="primary" id="quiz-restart">Restart test</button><button type="button" id="quiz-new">Change topic or length</button><a class="button" href="dashboard.html">See my progress</a></div><ol class="review" id="quiz-review"></ol></section></div>`
  });

  examples.forEach(e => runOrStop(e.sql, {}, 'Example ' + e.title));
  add({
    path: 'playground.html', title: 'SQL playground: run SQL online in your browser | SQL Practice Hub', scripts: [...SQL_JS, 'playground'],
    desc: 'A free online SQL editor with sample tables. Practise SELECT, JOIN, GROUP BY, INSERT, UPDATE and DELETE without installing anything.',
    crumbs: [['index.html', 'Home'], ['', 'Playground']], embeds: [embed('example-list', examples.map(e => e.sql))],
    body: `<h1>SQL playground</h1><p class="lead">Write any SQL and run it. Your changes stay until you restore the sample data or close the page, so experiment freely.</p>
<div class="play"><section aria-labelledby="tables-h"><h2 id="tables-h" style="font-size:1.35rem">Tables</h2><div id="table-list"><p class="muted">Loading the sample database…</p></div><button type="button" id="restore" style="margin-top:16px">Restore sample data</button></section>
<section aria-label="Editor"><div class="example-pick"><label for="example">Load an example</label><select id="example"><option value="">Choose an example query</option>${examples.map((e, i) => `<option value="${i}">${esc(e.title)}</option>`).join('')}</select></div>
${editor({ label: 'SQL editor', start: examples[0].sql, task: { keep: true, consoleId: 'playground' }, note: 'Ctrl + Enter runs the query' })}
<h2>This playground uses SQLite</h2><p>SQLite runs inside your browser. Nothing you type is sent to a server. Most SQL is the same everywhere, but these parts differ:</p>
<div class="grid-wrap" tabindex="0" role="region" aria-label="Differences between databases"><table class="grid wide"><thead><tr><th scope="col">Task</th><th scope="col">SQLite, used here</th><th scope="col">Other databases</th></tr></thead><tbody>
${[['Create a database', 'One file is one database', 'CREATE DATABASE name'], ['Get the year of a date', "strftime('%Y', d)", 'MySQL: YEAR(d), PostgreSQL: EXTRACT(YEAR FROM d)'], ['Join text', "a || ' ' || b", "MySQL: CONCAT(a, ' ', b)"], ['Limit rows', 'LIMIT 5', 'SQL Server: TOP 5, Oracle: FETCH FIRST 5 ROWS ONLY'], ['Empty a table', 'DELETE FROM t', 'TRUNCATE TABLE t'], ['RIGHT and FULL JOIN', 'From version 3.39', 'MySQL has no FULL JOIN'], ['Column types', 'Flexible, most types accept any value', 'Strict in most databases']].map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}
</tbody></table></div></section></div>`
  });

  const small = list => list.map(x => ({ id: x.id || x.slug, slug: x.slug, title: x.title, level: x.level, points: x.points }));
  add({
    path: 'dashboard.html', title: 'My progress | SQL Practice Hub', scripts: ['dashboard'], noindex: true,
    desc: 'See your finished lessons, solved questions, quiz scores and streak.',
    crumbs: [['index.html', 'Home'], ['', 'My progress']], embeds: [embed('site-data', { lessons: small(lessons), practice: small(questions), challenges: small(challenges) })],
    body: `<h1>My progress</h1><p class="lead">Your progress is saved in this browser. Clearing the browser data deletes it, and it does not follow you to another device.</p>
<dl class="tally"><div><dt>Lessons</dt><dd><span id="d-lessons">0</span> <small>of ${lessons.length}</small></dd></div><div><dt>Questions</dt><dd><span id="d-practice">0</span> <small>of ${questions.length}</small></dd></div><div><dt>Challenges</dt><dd><span id="d-challenges">0</span> <small>of ${challenges.length}</small></dd></div><div><dt>Challenge points</dt><dd id="d-score">0</dd></div><div><dt>Streak in days</dt><dd id="d-streak">0</dd></div></dl>
<h2>Continue</h2><ul class="next-list" id="d-next"></ul>
<div class="board"><section aria-labelledby="h-l"><h2 id="h-l">Lessons</h2><div id="b-lessons"></div></section><section aria-labelledby="h-p"><h2 id="h-p">Practice questions</h2><div id="b-practice"></div></section><section aria-labelledby="h-c"><h2 id="h-c">Challenges</h2><div id="b-challenges"></div></section></div>
<h2>Quiz scores</h2><p id="q-empty">You have not taken a quiz yet. <a href="quiz.html">Take the SQL quiz</a>.</p>
<table class="plain" id="q-table" hidden><thead><tr><th scope="col">Date</th><th scope="col">Topic</th><th scope="col">Score</th><th scope="col">Percent</th></tr></thead><tbody id="q-rows"></tbody></table>
<div style="margin-top:44px"><button type="button" id="clear">Clear my progress</button><div class="confirm" id="clear-ask" hidden><p>Delete all saved progress in this browser? You cannot undo this.</p><div class="actions"><button type="button" id="clear-yes">Yes, delete it</button><button type="button" id="clear-no">Keep it</button></div></div><p id="clear-done" role="status" class="ok"></p></div>`
  });

  /* ---------- Homepage and text pages ---------- */
  createStaticPages({ add, config, layout, editor, grid, last, runOrStop, daily, challengeList, lessons, questions, challenges, interviewCount, mcqs, LEVELS, SQL_JS, esc });

  /* ---------- Write files ---------- */
  for (const dir of ['learn', 'practice', 'challenges']) fs.rmSync(path.join(root, dir), { recursive: true, force: true });
  for (const p of pages) {
    const file = path.join(root, p.path);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, layout.render(p));
  }
  const address = layout.site || 'https://YOUR-SITE-ADDRESS/';
  const urls = pages.filter(p => !p.noindex).map(p => `  <url><loc>${esc(address + (p.path === 'index.html' ? '' : p.path))}</loc><lastmod>${config.lastUpdated}</lastmod></url>`);
  fs.writeFileSync(path.join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(root, 'robots.txt'), `User-agent: *\nAllow: /\n${layout.site ? `\nSitemap: ${layout.site}sitemap.xml\n` : ''}`);
  const adsTxt = path.join(root, 'ads.txt');
  if (config.adsenseClient) fs.writeFileSync(adsTxt, `google.com, ${config.adsenseClient.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`);
  else fs.rmSync(adsTxt, { force: true });

  console.log(`Built ${pages.length} pages: ${lessons.length} lessons, ${questions.length} questions, ${challenges.length} challenges, ${interviewCount} interview questions, ${mcqs.length} quiz questions.`);
  if (!layout.site) console.log('Reminder: set "siteUrl" in site.config.json before you publish, then build again.');
  if (!config.contactEmail) console.log('Reminder: set "contactEmail" in site.config.json before you publish, then build again.');
}).catch(e => { console.error('The build stopped. ' + e.message); process.exit(1); });

// Search engines show about 155 characters of a description.
function shorten(s) {
  if (s.length <= 155) return s;
  return s.slice(0, 152).replace(/\s+\S*$/, '').replace(/[,.;:]$/, '') + '…';
}

// Which practice topic belongs to which lesson, in both directions.
const RELATED = {
  'select': 'SELECT', 'where': 'WHERE', 'and-or-not': 'AND, OR, NOT', 'order-by': 'ORDER BY', 'distinct': 'DISTINCT', 'limit': 'LIMIT',
  'insert-into': 'INSERT', 'create-database-and-create-table': 'CREATE TABLE', 'update': 'UPDATE', 'delete': 'DELETE',
  'aggregate-functions': 'Aggregate functions', 'group-by': 'GROUP BY', 'having': 'HAVING', 'sql-joins': 'Self join', 'inner-join': 'INNER JOIN',
  'left-join': 'LEFT JOIN', 'right-join': 'RIGHT and FULL JOIN', 'subqueries': 'Subqueries', 'ctes': 'CTEs', 'window-functions': 'Window functions',
  'row-number': 'ROW_NUMBER', 'rank-and-dense-rank': 'RANK and DENSE_RANK', 'case-statements': 'CASE', 'indexes': 'Indexes', 'views': 'Views', 'transactions': 'Transactions'
};
const LESSON_FOR = {
  ...Object.fromEntries(Object.entries(RELATED).map(([a, b]) => [b, a])),
  'Text functions': 'select', 'LIKE': 'where', 'NULL values': 'where', 'Date functions': 'where', 'UNION': 'select', 'JOIN': 'inner-join',
  'Recursive CTEs': 'ctes', 'Pivot with CASE': 'case-statements', 'Date reports': 'group-by', 'Advanced subqueries': 'subqueries', 'Gaps and islands': 'row-number'
};
