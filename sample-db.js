// The sample database. The browser, the build script and the tests all use this one file.
(function (root) {
  const SEED_SQL = `
PRAGMA foreign_keys = ON;
CREATE TABLE departments (
  department_id INTEGER PRIMARY KEY,
  name          TEXT NOT NULL UNIQUE,
  city          TEXT NOT NULL,
  budget        INTEGER NOT NULL
);
CREATE TABLE employees (
  employee_id   INTEGER PRIMARY KEY,
  name          TEXT NOT NULL,
  department_id INTEGER REFERENCES departments(department_id),
  job_title     TEXT NOT NULL,
  salary        INTEGER NOT NULL CHECK (salary > 0),
  hire_date     TEXT NOT NULL,
  manager_id    INTEGER REFERENCES employees(employee_id)
);
CREATE TABLE students (
  student_id     INTEGER PRIMARY KEY,
  name           TEXT NOT NULL,
  city           TEXT NOT NULL,
  course         TEXT NOT NULL,
  marks          INTEGER,
  admission_year INTEGER NOT NULL,
  email          TEXT
);
CREATE TABLE products (
  product_id INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  category   TEXT NOT NULL,
  price      REAL NOT NULL,
  stock      INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE orders (
  order_id      INTEGER PRIMARY KEY,
  customer_name TEXT NOT NULL,
  product_id    INTEGER NOT NULL REFERENCES products(product_id),
  quantity      INTEGER NOT NULL,
  order_date    TEXT NOT NULL,
  status        TEXT NOT NULL
);
INSERT INTO departments VALUES
  (1,'Engineering','Bengaluru',900000),
  (2,'Sales','Mumbai',500000),
  (3,'Finance','Mumbai',420000),
  (4,'Support','Pune',260000),
  (5,'Legal','Delhi',180000);
INSERT INTO employees VALUES
  (1,'Meera Nair',1,'Engineering Manager',145000,'2016-03-14',NULL),
  (2,'Arjun Rao',1,'Senior Developer',112000,'2018-07-02',1),
  (3,'Sana Qureshi',1,'Developer',84000,'2021-01-18',2),
  (4,'David Mathew',1,'Developer',84000,'2022-06-06',2),
  (5,'Kavya Reddy',1,'Test Engineer',68000,'2023-02-20',1),
  (6,'Rohan Mehta',2,'Sales Manager',98000,'2017-11-09',NULL),
  (7,'Priya Shah',2,'Sales Executive',56000,'2020-08-24',6),
  (8,'Imran Ali',2,'Sales Executive',52000,'2022-01-10',6),
  (9,'Neha Joshi',2,'Sales Executive',61000,'2019-05-13',6),
  (10,'Vikram Singh',3,'Finance Manager',105000,'2015-09-01',NULL),
  (11,'Anita Das',3,'Accountant',64000,'2019-12-16',10),
  (12,'Joseph Paul',3,'Accountant',59000,'2023-04-03',10),
  (13,'Lakshmi Iyer',4,'Support Lead',72000,'2018-02-26',NULL),
  (14,'Karan Patel',4,'Support Agent',41000,'2022-10-17',13),
  (15,'Fatima Khan',4,'Support Agent',43000,'2021-07-05',13),
  (16,'Tara Bose',NULL,'Consultant',90000,'2023-08-28',NULL);
INSERT INTO students VALUES
  (1,'Aarav Sharma','Hyderabad','Computer Science',88,2022,'aarav@example.com'),
  (2,'Diya Menon','Chennai','Computer Science',93,2023,'diya@example.com'),
  (3,'Kabir Khan','Hyderabad','Electronics',71,2022,NULL),
  (4,'Ishita Roy','Kolkata','Mathematics',79,2021,'ishita@example.com'),
  (5,'Rahul Verma','Delhi','Electronics',45,2023,'rahul@example.com'),
  (6,'Sneha Pillai','Chennai','Mathematics',93,2022,NULL),
  (7,'Aditya Rao','Hyderabad','Computer Science',62,2021,'aditya@example.com'),
  (8,'Zoya Sheikh','Mumbai','Commerce',84,2023,'zoya@example.com'),
  (9,'Manish Gupta','Delhi','Commerce',38,2022,'manish@example.com'),
  (10,'Pooja Kulkarni','Pune','Electronics',77,2021,NULL),
  (11,'Nikhil Jain','Mumbai','Commerce',NULL,2023,'nikhil@example.com'),
  (12,'Anjali Das','Kolkata','Computer Science',55,2022,'anjali@example.com');
INSERT INTO products VALUES
  (1,'Wireless Mouse','Electronics',799,120),
  (2,'Mechanical Keyboard','Electronics',3499,35),
  (3,'USB-C Cable','Electronics',299,300),
  (4,'Notebook Pack','Stationery',180,500),
  (5,'Gel Pen Set','Stationery',120,650),
  (6,'Desk Lamp','Home',1299,40),
  (7,'Water Bottle','Home',449,0),
  (8,'Laptop Stand','Electronics',1599,22),
  (9,'Backpack','Travel',2199,18),
  (10,'Travel Mug','Travel',649,75);
INSERT INTO orders VALUES
  (101,'Asha',1,2,'2025-01-05','Delivered'),
  (102,'Bilal',4,10,'2025-01-09','Delivered'),
  (103,'Asha',2,1,'2025-01-21','Delivered'),
  (104,'Chitra',6,1,'2025-02-02','Cancelled'),
  (105,'Dev',9,1,'2025-02-11','Delivered'),
  (106,'Bilal',5,6,'2025-02-14','Delivered'),
  (107,'Esha',3,4,'2025-02-27','Shipped'),
  (108,'Asha',8,1,'2025-03-03','Delivered'),
  (109,'Dev',1,1,'2025-03-08','Cancelled'),
  (110,'Farhan',10,3,'2025-03-15','Delivered'),
  (111,'Chitra',4,5,'2025-03-19','Delivered'),
  (112,'Bilal',2,1,'2025-04-01','Shipped'),
  (113,'Esha',9,2,'2025-04-07','Pending'),
  (114,'Asha',3,3,'2025-04-12','Pending'),
  (115,'Dev',6,2,'2025-04-18','Shipped');
`;
  // Small data changes for the second check. They catch answers that only repeat
  // the expected output instead of calculating it.
  const ALT_SQL = `
INSERT INTO departments VALUES (6,'Research','Chennai',610000);
INSERT INTO employees VALUES
  (17,'Omar Faruk',6,'Research Lead',118000,'2020-02-03',NULL),
  (18,'Gita Rani',6,'Analyst',57000,'2022-03-21',17),
  (19,'Sunil Kapoor',2,'Sales Executive',99500,'2021-09-30',6),
  (20,'Maya Thomas',1,'Developer',91000,'2019-10-11',2);
INSERT INTO students VALUES
  (13,'Sameer Naik','Pune','Mathematics',96,2023,NULL),
  (14,'Ananya Sen','Hyderabad','Commerce',35,2021,'ananya@example.com'),
  (15,'Ritu Sharma','Chennai','Electronics',81,2022,'ritu@example.com');
INSERT INTO products VALUES
  (11,'Sticky Notes','Stationery',95,0),
  (12,'Webcam','Electronics',2499,14);
INSERT INTO orders VALUES
  (116,'Gauri',12,1,'2025-01-28','Delivered'),
  (117,'Asha',9,1,'2025-04-20','Delivered'),
  (118,'Farhan',2,2,'2025-02-19','Shipped'),
  (119,'Chitra',1,3,'2025-03-27','Pending');
UPDATE employees SET salary = salary + 1500 WHERE employee_id IN (3, 11);
UPDATE products SET stock = 9 WHERE product_id = 6;
`;
  root.SPH_SEED = SEED_SQL;
  root.SPH_ALT = ALT_SQL;
  if (typeof module !== 'undefined') module.exports = { SEED_SQL, ALT_SQL };
})(typeof self !== 'undefined' ? self : globalThis);
