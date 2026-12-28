// The homepage and the text pages: About, Contact, Privacy, Terms, Disclaimer and 404.
module.exports = function ({ add, config, layout, editor, grid, last, runOrStop, daily, challengeList, lessons, questions, challenges, interviewCount, mcqs, LEVELS, SQL_JS, esc }) {
  const crumbs = name => [['index.html', 'Home'], ['', name]];
  const heroSql = "SELECT name, course, marks\nFROM students\nWHERE marks > 75\nORDER BY marks DESC;";
  const topics = [
    ['sql-joins', 'JOINs', 'Combine rows from two tables'], ['group-by', 'GROUP BY', 'One summary line for each group'],
    ['where', 'WHERE', 'Keep only the rows you need'], ['subqueries', 'Subqueries', 'A query inside another query'],
    ['window-functions', 'Window functions', 'Totals beside every row'], ['having', 'HAVING', 'Filter groups, not rows'],
    ['ctes', 'CTEs', 'Break long queries into steps'], ['indexes', 'Indexes', 'Make searches fast']
  ];
  const faq = [
    ['Is SQL Practice Hub free?', 'Yes. All lessons, questions, challenges and quizzes are free, and you do not need an account.'],
    ['Do I need to install a database?', 'No. The site loads a small SQL engine called SQLite into your browser. You can write and run queries on a computer, tablet or phone.'],
    ['Which kind of SQL do you teach?', 'The queries run in SQLite. Most of them also work in MySQL, PostgreSQL and SQL Server. Where the syntax is different, the lesson says so.'],
    ['How is my answer checked?', 'Your query runs on the sample tables, and its result is compared with the result of our solution. Then both run again on slightly different data. Any correct query passes, even if it does not look like ours.'],
    ['Where is my progress saved?', 'Only in this browser. It is not sent to us. If you clear your browser data or change device, the progress is lost.'],
    ['I am new to SQL. Where do I start?', 'Start with the first lesson, Introduction to SQL. Do its two exercises, then continue in order. After the ten beginner lessons, try the beginner practice questions.']
  ];
  const counts = { columns: ['lessons', 'practice_questions', 'challenges', 'interview_questions'], values: [[lessons.length, questions.length, challenges.length, interviewCount]] };

  add({
    path: 'index.html', wide: true, scripts: [...SQL_JS, 'challenges'], embeds: [challengeList],
    title: 'SQL Practice Hub: learn SQL with lessons, exercises and a live editor',
    desc: 'Learn SQL for free with 30 lessons, 100 practice questions, daily challenges and interview answers. Run every query in your browser.',
    data: [{ '@type': 'WebSite', name: 'SQL Practice Hub', description: 'Free SQL lessons and practice in the browser.', inLanguage: 'en', ...(layout.site ? { url: layout.site } : {}) },
      { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
    body: `<section class="hero"><div class="wrap"><div>
<h1>Master SQL Through Practice</h1>
<p>Learn SQL with interactive examples and exercises. Write a query, run it on real tables and see the result at once. Nothing to install.</p>
<div class="actions"><a class="button primary" href="practice.html">Start Practising</a><a class="button" href="learn.html">Learn SQL</a></div></div>
${editor({ label: 'Change this query and run it', start: heroSql, result: grid(last(runOrStop(heroSql, {}, 'Homepage')), 'Result') })}
</div></section>
<section class="band alt stats" aria-labelledby="stats-h"><div class="wrap"><h2 id="stats-h">What is on this site</h2>
<div class="grid-wrap" tabindex="0" role="region" aria-label="Number of lessons, questions and challenges"><table class="grid wide"><thead><tr>${counts.columns.map(c => `<th scope="col">${c.replace('_', '_<wbr>')}</th>`).join('')}</tr></thead><tbody><tr>${counts.values[0].map(c => `<td>${c}</td>`).join('')}</tr></tbody></table></div></div></section>
<section class="band" aria-labelledby="topics-h"><div class="wrap"><h2 id="topics-h">Popular SQL topics</h2>
<ul class="topics">${topics.map(([slug, t, d]) => `<li><a href="learn/${slug}.html"><b>${esc(t)}</b><span>${esc(d)}</span></a></li>`).join('')}</ul></div></section>
<section class="band alt"><div class="wrap">${daily('h2')}</div></section>
<div class="wrap">${layout.adSpace('homepage')}</div>
<section class="band" aria-labelledby="road-h"><div class="wrap"><h2 id="road-h">Your learning roadmap</h2><p class="muted">Follow the lessons in order. Each step uses only what you already know.</p>
<div class="road">${LEVELS.map(v => { const l = lessons.filter(x => x.level === v); return `<div><h3 class="${v}">${v}</h3><ol start="${l[0].number}">${l.map(x => `<li><a href="learn/${x.slug}.html">${esc(x.title)}</a></li>`).join('')}</ol></div>`; }).join('')}</div></div></section>
<section class="band alt" aria-labelledby="faq-h"><div class="wrap faq" style="margin-inline:auto"><h2 id="faq-h">Frequently asked questions</h2>${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><div><p>${esc(a)}</p></div></details>`).join('')}</div></section>`
  });

  const mail = config.contactEmail;
  const contact = mail ? `<a href="mailto:${esc(mail)}">${esc(mail)}</a>` : '[contact email]';
  const updated = `<p class="muted">Last updated: ${esc(config.lastUpdated)}</p>`;
  const text = (path, name, title, desc, body) => add({ path, title: `${title} | SQL Practice Hub`, desc, crumbs: crumbs(name), body: `<div class="prose"><h1>${name}</h1>${body}</div>` });

  text('about.html', 'About us', 'About us', 'Why SQL Practice Hub exists, how the lessons are made, and how your answers are checked.',
    `<p class="lead">SQL Practice Hub helps students and job seekers learn SQL by writing it.</p>
<p>Reading about SQL is easy. Writing a correct query in an exam or an interview is harder, and it takes practice. Many people never get that practice, because installing a database is a hurdle. Here, the database runs inside the page.</p>
<h2>What you will find</h2>
<ul><li><a href="learn.html">${lessons.length} lessons</a> that go from the first <code>SELECT</code> to window functions and transactions.</li>
<li><a href="practice.html">${questions.length} practice questions</a> with hints and solutions.</li>
<li><a href="challenges.html">${challenges.length} challenges</a>, with a new one picked every day.</li>
<li><a href="interview.html">${interviewCount} interview questions</a> with clear answers.</li>
<li><a href="quiz.html">A quiz</a> with ${mcqs.length} multiple-choice questions.</li>
<li><a href="playground.html">A free playground</a> for your own queries.</li></ul>
<h2>How the content is made</h2>
<p>The lessons and questions were written for this site, with help from an AI assistant. Each result table is produced by running the query in a real database, so the output you see is what the query returns. The people, companies and orders in the sample data are invented.</p>
<p>Mistakes are still possible. If you find one, please <a href="contact.html">tell us</a>.</p>`);

  text('contact.html', 'Contact us', 'Contact us', 'Report a mistake, suggest a question or ask about SQL Practice Hub.',
    `<p class="lead">Did you find a mistake, or do you have an idea for a new question? We would like to hear it.</p>
<p>Email: <strong>${contact}</strong></p>
<h2>Before you write</h2>
<ul><li>For a mistake, include the page address and the query you ran.</li><li>For a question about your progress, please read the <a href="index.html#faq-h">frequently asked questions</a> first. Your progress is saved only in your browser, so we cannot see or restore it.</li><li>Please do not send passwords or other private information.</li></ul>`);

  const adsOn = !!config.adsenseClient;
  text('privacy-policy.html', 'Privacy policy', 'Privacy policy', 'What SQL Practice Hub saves in your browser, what the hosting service can see, and how advertising is handled.',
    `${updated}
<p class="lead">You can use this site without an account. We do not ask for your name or email address.</p>
<h2>Data saved in your browser</h2>
<p>The site uses local storage, which is a small storage area in your browser. It keeps your finished lessons, solved questions, quiz scores, active days, theme choice and your last playground query. This data stays on your device and is not sent to us. You can delete it on the <a href="dashboard.html">progress page</a> or in your browser settings.</p>
<h2>Your queries</h2>
<p>SQL that you write runs inside your browser. It is not sent to a server.</p>
<h2>Hosting</h2>
<p>The site is made to be hosted on GitHub Pages. Like most hosting services, GitHub can log technical data such as your IP address for security. Read the <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub privacy statement</a> for details.</p>
<h2>Advertising and cookies</h2>
${adsOn ? `<p>This site shows ads from Google AdSense. Google and other vendors use cookies to show ads based on your earlier visits to this site or other sites. Google's advertising cookies let Google and its partners show you ads based on those visits.</p>
<p>You can switch off personalised ads in <a href="https://www.google.com/settings/ads">Google Ads Settings</a>. You can read <a href="https://policies.google.com/technologies/partner-sites">how Google uses data from sites that use its services</a>.</p>`
      : `<p>This site currently shows no ads and sets no advertising cookies. We may add Google AdSense later. If we do, we will update this page first, and explain which cookies are used and how you can control them.</p>`}
<h2>Children</h2><p>The site is meant for students and job seekers. We do not knowingly collect personal information from anyone, including children.</p>
<h2>If you email us</h2><p>We use your email address and message only to answer you.</p>
<h2>Changes and contact</h2><p>We will change the date at the top when this policy changes. Questions about privacy can go to ${contact}.</p>`);

  text('terms.html', 'Terms and conditions', 'Terms and conditions', 'The rules for using SQL Practice Hub and its lessons, questions and playground.',
    `${updated}
<p class="lead">By using SQL Practice Hub, you agree to these terms. If you do not agree, please do not use the site.</p>
<h2>What you may do</h2><p>You may use the site for free to learn and to teach. You may use the SQL examples in your own projects. You may link to any page.</p>
<h2>What you may not do</h2><ul><li>Copy whole lessons or question sets and publish them as your own.</li><li>Try to damage the site or disturb other visitors.</li><li>Copy the site automatically in a way that overloads it.</li></ul>
<h2>Our content</h2><p>The text and questions belong to SQL Practice Hub unless a page says otherwise. The site also uses open-source work: sql.js under the MIT license, SQLite, which is in the public domain, and the IBM Plex fonts under the SIL Open Font License.</p>
<h2>No warranty</h2><p>We try to keep the content correct and the site available, but we cannot promise it. You use the site at your own risk. As far as the law allows, we are not responsible for loss that results from using it.</p>
<h2>Your progress</h2><p>Progress is saved in your browser. We have no copy and cannot restore it.</p>
<h2>Links</h2><p>We are not responsible for the content of other websites that we link to.</p>
<h2>Changes and contact</h2><p>We may update these terms, and the date at the top shows the latest version. Questions can go to ${contact}.</p>`);

  text('disclaimer.html', 'Disclaimer', 'Disclaimer', 'Important limits of the lessons, solutions and sample data on SQL Practice Hub.',
    `${updated}
<p class="lead">The content on this site is for learning.</p>
<h2>Accuracy</h2><p>We test the queries in SQLite. Other databases can behave differently, and products change over time. Check the official documentation of your database before you use a query in real work.</p>
<h2>Real databases</h2><p>Commands such as <code>UPDATE</code>, <code>DELETE</code> and <code>DROP</code> change data permanently. Make a backup and test on a copy first. We are not responsible for data you lose in your own systems.</p>
<h2>Exams and jobs</h2><p>Practising here can help you prepare, but we do not promise exam results, interview success or employment.</p>
<h2>Sample data</h2><p>All names, companies, salaries and orders are invented. Any match with real people is a coincidence.</p>
<h2>Trademarks</h2><p>MySQL, PostgreSQL, Oracle, SQL Server and other product names belong to their owners. This site is not connected with them.</p>
<h2>Advertising</h2><p>${adsOn ? 'The site shows ads from Google AdSense. An ad is not a recommendation from us.' : 'The site currently shows no ads. If ads are added later, they will be labelled, and an ad is not a recommendation from us.'}</p>`);

  add({
    path: '404.html', title: 'Page not found | SQL Practice Hub', desc: 'This page does not exist.', noindex: true,
    // GitHub Pages serves this file at any address, so links need a fixed starting point.
    headFirst: `<script>(function(){var b=document.createElement('base'),p=location.pathname.split('/');b.href=/\\.github\\.io$/.test(location.hostname)&&p.length>2?'/'+p[1]+'/':location.protocol==='file:'?'./':'/';document.head.append(b)})()</script>\n`,
    body: `<h1>Page not found</h1><p class="lead">The address may be wrong, or the page has moved.</p><div class="actions"><a class="button primary" href="index.html">Go to the homepage</a><a class="button" href="learn.html">See all lessons</a><a class="button" href="practice.html">See all questions</a></div>`
  });
};
