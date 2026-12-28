// Runs SQL and checks answers. No page code here, so it works in a Web Worker,
// in the page itself (when opened from disk) and in Node for the build and tests.
(function (root) {
  const ROW_LIMIT = 1000;

  function createCore(SQL, seed, alt) {
    let playground = null;

    function freshDb(extra) {
      const db = new SQL.Database();
      db.exec(seed);
      if (extra) db.exec(extra);
      return db;
    }

    // Runs every statement and stops reading a result at ROW_LIMIT rows.
    function execAll(db, sql) {
      const totalChanges = () => db.exec('SELECT total_changes()')[0].values[0][0];
      const before = totalChanges();
      const results = [];
      let statements = 0;
      for (const st of db.iterateStatements(sql)) {
        statements++;
        const columns = st.getColumnNames();
        const values = [];
        let truncated = false;
        while (st.step()) {
          if (values.length >= ROW_LIMIT) { truncated = true; break; }
          values.push(st.get());
        }
        if (columns.length) results.push({ columns, values, truncated });
      }
      return { results, statements, changes: totalChanges() - before };
    }

    function run(sql, opts = {}) {
      if (!String(sql).replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/[;\s]/g, '')) {
        return { error: 'Write a query first. The editor is empty.' };
      }
      const db = opts.keep ? (playground || (playground = freshDb())) : freshDb(opts.alt ? alt : '');
      try {
        const out = execAll(db, sql);
        if (opts.after) out.after = execAll(db, opts.after).results.pop() || null;
        return out;
      } catch (e) {
        return { error: explain(String(e.message || e)) };
      } finally {
        if (!opts.keep) db.close();
      }
    }

    function reset() {
      if (playground) playground.close();
      playground = null;
      return { ok: true };
    }

    function tables() {
      const db = playground || (playground = freshDb());
      const list = db.exec("SELECT name, type FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY type, name");
      return (list[0] ? list[0].values : []).map(([name, type]) => {
        const id = '"' + name.replace(/"/g, '""') + '"';
        try {
          const cols = db.exec('PRAGMA table_info(' + id + ')');
          const n = db.exec('SELECT COUNT(*) FROM ' + id)[0].values[0][0];
          return { name, type, rows: n, columns: cols[0] ? cols[0].values.map(c => ({ name: c[1], type: c[2] })) : [] };
        } catch (e) {
          // A view can point at a table that was dropped.
          return { name, type, rows: null, columns: [] };
        }
      });
    }

    // task: { solution, after, ordered }
    function check(sql, task) {
      const mine = run(sql, { after: task.after });
      if (mine.error) return { pass: false, error: mine.error };
      const goal = run(task.solution, { after: task.after });
      const pick = r => (task.after ? r.after : r.results[r.results.length - 1]);
      const verdict = compare(pick(mine), pick(goal), task);
      const out = { pass: !verdict, message: verdict, results: mine.results, changes: mine.changes, after: mine.after };
      if (out.pass && alt) {
        const a = run(sql, { after: task.after, alt: true });
        const b = run(task.solution, { after: task.after, alt: true });
        if (!b.error && (a.error || compare(pick(a), pick(b), task))) {
          out.pass = false;
          out.message = 'This matches the rows you can see, but it gives a wrong answer when the data changes. Look for a fixed value that the query should calculate or filter.';
        }
      }
      return out;
    }

    return { run, check, reset, tables };
  }

  function cell(v) {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'number') return 'n:' + (Math.round((v + Number.EPSILON) * 100) / 100);
    if (v instanceof Uint8Array) return 'b:' + Array.from(v).join(',');
    return 's:' + v;
  }

  // Returns '' when the results match, or a sentence that helps the learner.
  function compare(mine, goal, task) {
    if (!goal) return 'The expected result is missing. Please report this question.';
    if (!mine) return 'Your query ran, but it did not return a table. Finish with a SELECT.';
    const n = (x, w) => x + ' ' + w + (x === 1 ? '' : 's');
    if (mine.columns.length !== goal.columns.length) {
      return 'Expected ' + n(goal.columns.length, 'column') + ' but your query returned ' + mine.columns.length + '.';
    }
    if (mine.values.length !== goal.values.length) {
      return 'Expected ' + n(goal.values.length, 'row') + ' but ' + (task.after ? 'the table now shows ' : 'your query returned ') + mine.values.length + '.';
    }
    const key = row => row.map(cell).join('\u0001');
    const a = mine.values.map(key), b = goal.values.map(key);
    if (a.join('\u0002') === b.join('\u0002')) return '';
    const sameRows = a.slice().sort().join('\u0002') === b.slice().sort().join('\u0002');
    if (sameRows) return task.ordered ? 'The rows are right, but the order is not. Check your ORDER BY.' : '';
    const bag = row => row.map(cell).sort().join('\u0001');
    if (mine.values.map(bag).sort().join('\u0002') === goal.values.map(bag).sort().join('\u0002')) {
      return 'The values are right, but the columns are in a different order from the expected output.';
    }
    return 'The size of the result is right, but some values are different. Compare it with the expected output.';
  }

  // Adds a plain-language tip to the most common SQLite errors.
  function explain(msg) {
    const tips = [
      [/near "(.+?)": syntax error/, 'Check the spelling and the comma or keyword just before this word.'],
      [/incomplete input/, 'The query stops too early. Look for a missing bracket, quote or keyword.'],
      [/no such table/, 'The tables here are students, employees, departments, products and orders.'],
      [/no such column/, 'Check the column name. Text values need single quotes, like \'Pune\'.'],
      [/ambiguous column name/, 'Two tables have this column. Write the table name first, like e.name.'],
      [/misuse of aggregate/, 'Use HAVING, not WHERE, to filter on COUNT, SUM or AVG.'],
      [/FOREIGN KEY constraint/, 'Another table still points at this row, or the row you point at does not exist.'],
      [/UNIQUE constraint/, 'This value already exists in a column that must be unique.'],
      [/NOT NULL constraint/, 'This column must have a value.'],
      [/CHECK constraint/, 'The value breaks a rule on this column.'],
      [/unrecognized token/, 'Look for a quote that is not closed or a symbol that does not belong.']
    ];
    const hit = tips.find(t => t[0].test(msg));
    return hit ? msg + '. ' + hit[1] : msg + '.';
  }

  root.SPHCore = { createCore, compare, ROW_LIMIT };
  if (typeof module !== 'undefined') module.exports = root.SPHCore;
})(typeof self !== 'undefined' ? self : globalThis);
