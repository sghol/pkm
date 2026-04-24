

sudo pacman -S postgres
sudo -u postgres /usr/bin/initdb --locale $LANG -E UTF8 -D '/var/lib/postgres/data'
sudo systemctl enable postgresql
sudo systemctl start postgresql
sudo systemctl status postgresql

sudo -i -u postgres

ALTER USER postgres WITH PASSWORD 'you-password';


-- create new user
CREATE ROLE lms_user WITH LOGIN PASSWORD 'StrongPassword123';

-- Allow the user to have create db permission
ALTER ROLE lms_user CREATEDB CREATEROLE;

-- create database
CREATE DATABASE lms_db OWNER lms_user;


-- psql commands
\c lms_db


## connect
```shell
# First as postgres superuser
sudo -u postgres psql

# switch user
\c - username
# connect dbname with that username
\c dbname username
```
## Useful command in psql

```
-- Connect to database
\c database_name username

-- List databases
\l

-- List tables
\dt

-- List tables with more detail
\dt+

-- List all objects (tables, views, sequences)
\d

-- Describe a specific table
\d table_name

-- List schemas
\dn

-- Show current connection info
\conninfo
```

## **ESSENTIAL SQL QUERIES IN PSQL**

```sql
-- Show current user
SELECT current_user;

-- Show current database
SELECT current_database();

-- Show active connections
SELECT * FROM pg_stat_activity;

-- Show table size
SELECT pg_size_pretty(pg_total_relation_size('table_name'));

-- Kill a process
SELECT pg_terminate_backend(pid);
```

## **QUERY & DISPLAY**
```sql
-- Execute SQL from file used for migrations.
\i path/to/file.sql

-- Toggle query execution time
\timing

-- Toggle expanded display
\x

-- Show function source code
\df+ function_name

-- Show query history
\s
```


## **OUTPUT & FORMATTING**
```sql
-- Send output to file
\o filename.txt

-- Change field separator for CSV-like output
\pset fieldsep ','

-- Show all psql settings
\pset

-- Pretty format output
\pset format wrapped
```

## run postgres command 
```shell
psql -U postgres -c "\l" | grep lms_user
```

## Connect to a db by the user
```shell
psql -U username -d dbname -h localhost
```


## Migration how to run
```shell
# Run the migration 
psql -U lms_user -d central_db -h localhost -f internal/tenant/database/migrations/001_create_tenants.sql 
# Verify the table was created 
psql -U lms_user -d central_db -h localhost -c "\dt"
```