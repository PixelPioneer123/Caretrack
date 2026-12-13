-- ============================================
-- Chronic Care Management System
-- Database Creation
-- ============================================

CREATE DATABASE IF NOT EXISTS chronic_care_db;
/*- Creates a database named chronic_care_db.
- IF NOT EXISTS prevents an error if the database already exists.
- It doesn't create any tables or insert records.*/
USE chronic_care_db;
/*- Selects chronic_care_db as the active database.
- Tells MySQL where to execute subsequent SQL commands.
- For example, when you create a table, it will be created inside this database.*/