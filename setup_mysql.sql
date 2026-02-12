-- Create database and sample table for NL2SQL
CREATE DATABASE IF NOT EXISTS nl2sql_db;
USE nl2sql_db;

CREATE TABLE IF NOT EXISTS EMPLOYEES (
    EMPLOYEE_ID INT PRIMARY KEY AUTO_INCREMENT,
    EMPLOYEE_NAME VARCHAR(100),
    DEPARTMENT VARCHAR(50),
    JOB_TITLE VARCHAR(50),
    SALARY DECIMAL(10,2),
    HIRE_DATE DATE,
    LOCATION VARCHAR(50)
);

-- Insert sample data
INSERT INTO EMPLOYEES (EMPLOYEE_NAME, DEPARTMENT, JOB_TITLE, SALARY, HIRE_DATE, LOCATION) VALUES
('John Doe', 'Engineering', 'Software Engineer', 75000.00, '2023-01-15', 'New York'),
('Jane Smith', 'Marketing', 'Marketing Manager', 65000.00, '2022-06-20', 'San Francisco'),
('Bob Johnson', 'Engineering', 'Senior Developer', 85000.00, '2021-03-10', 'Austin'),
('Alice Williams', 'Sales', 'Sales Representative', 55000.00, '2023-05-12', 'Chicago'),
('Charlie Brown', 'Engineering', 'DevOps Engineer', 80000.00, '2022-11-08', 'Seattle');
