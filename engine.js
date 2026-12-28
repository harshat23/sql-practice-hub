// Loads the same SQL engine in Node that visitors get in the browser.
const path = require('path');
const root = path.join(__dirname, '..');
const init = require(path.join(root, 'assets/vendor/sql-wasm.js'));
const { SEED_SQL, ALT_SQL } = require(path.join(root, 'js/sample-db.js'));
const { createCore } = require(path.join(root, 'js/sql-core.js'));
module.exports = async () => createCore(
  await init({ locateFile: () => path.join(root, 'assets/vendor/sql-wasm.wasm') }), SEED_SQL, ALT_SQL);
