**Step 1: Install PostgreSQL**
```shell
# Install PostgreSQL
sudo pacman -S postgresql

# Check version (should be 16.x or 17.x)
postgres --version
```

**Step 2: Initialize Database Cluster**
```shell
# Initialize the database cluster
sudo -u postgres initdb -D /var/lib/postgres/data

# Start PostgreSQL service
sudo systemctl start postgresql

# Enable it to start on boot (optional)
sudo systemctl enable postgresql

# Check status
sudo systemctl status postgresql
```
You should see "active (running)" in green.

**Step 3: Create Database User & Databases**
```sql
-- Create a user for your app
CREATE USER lms_user WITH PASSWORD 'your_secure_password';

-- Create the 4 databases
CREATE DATABASE central_db OWNER lms_user;
CREATE DATABASE school_db OWNER lms_user;
CREATE DATABASE university_db OWNER lms_user;
CREATE DATABASE academy_db OWNER lms_user;

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE central_db TO lms_user;
GRANT ALL PRIVILEGES ON DATABASE school_db TO lms_user;
GRANT ALL PRIVILEGES ON DATABASE university_db TO lms_user;
GRANT ALL PRIVILEGES ON DATABASE academy_db TO lms_user;

-- List databases to verify (optional)
\l

-- Exit
\q
```

**Step 4: Test Connection**
```shell
# Test connection to central_db
psql -U lms_user -d central_db -h localhost

# If it asks for password, enter: your_secure_password
# You should see: central_db=>

# Exit
\q
```