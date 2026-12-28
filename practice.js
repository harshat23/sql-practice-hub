// Filters for the list of practice questions.
(function () {
  const $ = id => document.getElementById(id);
  const rows = [...document.querySelectorAll('[data-level]')];
  const fields = ['f-level', 'f-topic', 'f-state', 'f-text'].map($);
  // Topic links from other pages look like practice.html?topic=LEFT+JOIN
  const wanted = new URLSearchParams(location.search).get('topic');
  if ([...$('f-topic').options].some(o => o.value === wanted)) $('f-topic').value = wanted;

  function apply() {
    const [level, topic, state, text] = fields.map(f => f.value.trim());
    let n = 0;
    rows.forEach(r => {
      const done = !!Hub.read().practice[r.dataset.id];
      const show = (!level || r.dataset.level === level) && (!topic || r.dataset.topic === topic) &&
        (!state || (state === 'done') === done) && (!text || r.textContent.toLowerCase().includes(text.toLowerCase()));
      r.hidden = !show;
      if (show) n++;
    });
    document.querySelectorAll('[data-group]').forEach(g => { g.hidden = !g.querySelector('[data-level]:not([hidden])'); });
    $('f-count').textContent = n ? n + ' of ' + rows.length + ' questions' : 'No question matches. Change or clear the filters.';
  }
  fields.forEach(f => f.addEventListener('input', apply));
  $('f-clear').addEventListener('click', () => { fields.forEach(f => { f.value = ''; }); apply(); });
  apply();
})();
