// Example queries in the playground menu. The first one is shown at the start.
module.exports = [
  { title: 'SELECT with WHERE and ORDER BY', sql: "SELECT name, city, marks\nFROM students\nWHERE marks >= 60\nORDER BY marks DESC;" },
  { title: 'GROUP BY with HAVING', sql: "SELECT city, COUNT(*) AS students\nFROM students\nGROUP BY city\nHAVING COUNT(*) > 1;" },
  { title: 'INNER JOIN of two tables', sql: "SELECT e.name, d.name AS department\nFROM employees AS e\nJOIN departments AS d\n  ON d.department_id = e.department_id;" },
  { title: 'LEFT JOIN to find missing rows', sql: "SELECT p.name AS never_ordered\nFROM products AS p\nLEFT JOIN orders AS o\n  ON o.product_id = p.product_id\nWHERE o.order_id IS NULL;" },
  { title: 'INSERT a new student', sql: "INSERT INTO students (name, city, course, marks, admission_year)\nVALUES ('Meghna Rao', 'Mysuru', 'Commerce', 81, 2024);\n\nSELECT * FROM students ORDER BY student_id DESC LIMIT 3;" },
  { title: 'UPDATE prices in one category', sql: "UPDATE products\nSET price = ROUND(price * 1.05, 2)\nWHERE category = 'Home';\n\nSELECT name, price FROM products WHERE category = 'Home';" },
  { title: 'DELETE cancelled orders', sql: "DELETE FROM orders\nWHERE status = 'Cancelled';\n\nSELECT status, COUNT(*) AS orders FROM orders GROUP BY status;" },
  { title: 'Window function: rank salaries', sql: "SELECT name, department_id, salary,\n       RANK() OVER (PARTITION BY department_id ORDER BY salary DESC) AS place\nFROM employees\nWHERE department_id IS NOT NULL;" },
  { title: 'CTE: spend by customer', sql: "WITH spend AS (\n  SELECT o.customer_name, SUM(o.quantity * p.price) AS total\n  FROM orders AS o\n  JOIN products AS p ON p.product_id = o.product_id\n  GROUP BY o.customer_name\n)\nSELECT * FROM spend ORDER BY total DESC;" }
];
