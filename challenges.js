// The daily challenge, points and streak. Used on the homepage and the challenges page.
(function () {
  const list = Hub.json('challenge-list');
  const base = document.documentElement.dataset.base || '';
  const $ = id => document.getElementById(id);
  function show() {
    const done = Hub.read().challenges;
    const c = list[Hub.dailyIndex(list.length)];
    const link = $('daily-link');
    $('daily-title').textContent = c.title;
    $('daily-info').textContent = c.level + ', ' + c.topic + ', ' + c.points + ' points';
    $('daily-text').textContent = c.text;
    link.href = base + 'challenges/' + c.slug + '.html';
    link.textContent = done[c.id] ? 'Solved. Open it again' : 'Solve this challenge';
    if ($('score')) {
      const solved = list.filter(x => done[x.id]);
      $('score').textContent = solved.reduce((a, x) => a + x.points, 0);
      $('solved').textContent = solved.length;
      $('streak').textContent = Hub.streak();
    }
  }
  show();
})();
