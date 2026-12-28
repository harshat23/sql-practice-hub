// The page side of the SQL engine. Loads it on first use, about 700 KB.
// Hosted pages use a Web Worker. Pages opened from disk cannot, so they run it directly.
(function () {
  const base = document.documentElement.dataset.base || '';
  const LOAD_LIMIT = 60000, RUN_LIMIT = 8000;
  let engine = null;

  function startWorker() {
    return new Promise((ok, no) => {
      const worker = new Worker(base + 'js/sql-worker.js');
      const waiting = new Map();
      let next = 1;
      const fail = msg => { worker.terminate(); no(new Error(msg)); };
      const timer = setTimeout(() => fail('timeout'), LOAD_LIMIT);
      worker.onerror = () => { clearTimeout(timer); fail('worker'); };
      worker.onmessage = e => {
        if (e.data.failed) { clearTimeout(timer); return fail(e.data.failed); }
        if (e.data.ready) {
          clearTimeout(timer);
          return ok((op, args) => new Promise(done => {
            const id = next++;
            const stop = setTimeout(() => {
              worker.terminate();
              engine = null;
              waiting.forEach(w => w({ error: 'The query took more than ' + RUN_LIMIT / 1000 + ' seconds, so it was stopped. Look for a loop or a missing join condition. The playground tables are back to the original.', stopped: true }));
              waiting.clear();
            }, RUN_LIMIT);
            waiting.set(id, v => { clearTimeout(stop); done(v); });
            worker.postMessage({ id, op, args });
          }));
        }
        const w = waiting.get(e.data.id);
        if (w) { waiting.delete(e.data.id); w(e.data.value); }
      };
    });
  }

  const script = src => new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = base + src;
    s.onload = ok;
    s.onerror = () => no(new Error('Could not load ' + src));
    document.head.append(s);
  });
  async function startHere() {
    const local = location.protocol === 'file:';
    await script(local ? 'assets/vendor/sql-asm.js' : 'assets/vendor/sql-wasm.js');
    if (!window.SPH_SEED) await script('js/sample-db.js');
    if (!window.SPHCore) await script('js/sql-core.js');
    const SQL = await initSqlJs({ locateFile: () => base + 'assets/vendor/sql-wasm.wasm' });
    const core = SPHCore.createCore(SQL, SPH_SEED, SPH_ALT);
    return async (op, args) => core[op](...args);
  }

  async function call(op, ...args) {
    try {
      if (!engine) engine = location.protocol === 'file:' || !window.Worker ? startHere() : startWorker().catch(startHere);
      return await (await engine)(op, args);
    } catch (e) {
      engine = null;
      return { error: 'The SQL engine could not load. Check your internet connection and try again.' };
    }
  }
  window.SQLHub = {
    run: (sql, opts) => call('run', sql, opts),
    check: (sql, task) => call('check', sql, task),
    tables: () => call('tables'),
    reset: () => call('reset')
  };
})();
