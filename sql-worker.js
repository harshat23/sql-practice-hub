// Runs SQL away from the page, so a heavy query can be stopped without freezing the tab.
importScripts('../assets/vendor/sql-wasm.js', 'sample-db.js', 'sql-core.js');
const core = initSqlJs({ locateFile: () => '../assets/vendor/sql-wasm.wasm' })
  .then(SQL => SPHCore.createCore(SQL, SPH_SEED, SPH_ALT));
core.then(() => postMessage({ ready: true }), e => postMessage({ failed: String(e.message || e) }));
onmessage = async e => {
  const { id, op, args } = e.data;
  try {
    postMessage({ id, value: (await core)[op](...args) });
  } catch (err) {
    postMessage({ id, value: { error: String(err.message || err) } });
  }
};
