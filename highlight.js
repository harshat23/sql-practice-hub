// Colours SQL text. Used by the build for code samples and by the live editor.
(function (root) {
  const WORDS = new Set(('ADD ALL ALTER AND ANY AS ASC BEGIN BETWEEN BY CASCADE CASE CHECK COLUMN COMMIT CONFLICT CONSTRAINT CREATE CROSS CURRENT DATABASE DEFAULT DELETE DESC DISTINCT DO DROP ELSE END EXCEPT EXISTS EXPLAIN FILTER FIRST FOREIGN FROM FULL GROUP HAVING IF IN INDEX INNER INSERT INTERSECT INTO IS JOIN KEY LAST LEFT LIKE LIMIT NOT NULL NULLS OFFSET ON OR ORDER OUTER OVER PARTITION PLAN PRECEDING PRIMARY QUERY RECURSIVE REFERENCES RETURNING RIGHT ROLLBACK ROW ROWS SAVEPOINT SELECT SET TABLE THEN TO TRANSACTION UNION UNIQUE UPDATE USING VALUES VIEW WHEN WHERE WITH INTEGER TEXT REAL').split(' '));
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TOKEN = /(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:[^']|'')*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z_0-9]*)(\s*\()?|([\s\S])/g;
  function highlight(sql) {
    return String(sql).replace(TOKEN, (m, comment, str, num, word, call, other) => {
      if (comment) return '<i class="c">' + esc(comment) + '</i>';
      if (str) return '<i class="s">' + esc(str) + '</i>';
      if (num) return '<i class="n">' + num + '</i>';
      if (word) {
        const kind = WORDS.has(word.toUpperCase()) ? 'k' : call ? 'f' : '';
        return (kind ? '<i class="' + kind + '">' + word + '</i>' : word) + (call || '');
      }
      return esc(other);
    });
  }
  root.SPHHighlight = highlight;
  if (typeof module !== 'undefined') module.exports = { highlight, esc };
})(typeof self !== 'undefined' ? self : globalThis);
