Perfect! Let's take it slow and steady. First step: **PostgreSQL setup on Arch Linux**.

---

## **Step 1: Install PostgreSQL**

```bash
# Install PostgreSQL
sudo pacman -S postgresql

# Check version (should be 16.x or 17.x)
postgres --version
```

---

## **Step 2: Initialize Database Cluster**

```bash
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

---

## **Step 3: Create Database User & Databases**

```bash
# Switch to postgres user
sudo -u postgres psql

# You're now in PostgreSQL shell (postgres=#)
```

**In the PostgreSQL shell, run these commands:**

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

---

## **Step 4: Test Connection**

```bash
# Test connection to central_db
psql -U lms_user -d central_db -h localhost

# If it asks for password, enter: your_secure_password
# You should see: central_db=>

# Exit
\q
```

---

## **Step 5: Create `.env` File for Your App**

In your project root:

```bash
# Create .env file
cat > .env << 'EOF'
# Database URLs
CENTRAL_DB_URL=postgres://lms_user:your_secure_password@localhost:5432/central_db?sslmode=disable
SCHOOL_DB_URL=postgres://lms_user:your_secure_password@localhost:5432/school_db?sslmode=disable
UNIVERSITY_DB_URL=postgres://lms_user:your_secure_password@localhost:5432/university_db?sslmode=disable
ACADEMY_DB_URL=postgres://lms_user:your_secure_password@localhost:5432/academy_db?sslmode=disable

# Server
PORT=8080

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
EOF
```

**Replace `your_secure_password` with your actual password!**

---

## **Step 6: Create First Migration (Central DB - Tenants Table)**

```bash
# Create the migration file
cat > internal/tenant/database/migrations/001_create_tenants.sql << 'EOF'
-- Create tenants table
CREATE TABLE IF NOT EXISTS tenants (
    id VARCHAR(100) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('school', 'university', 'academy')),
    subdomain VARCHAR(100) UNIQUE,
    config JSONB DEFAULT '{}',
    status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index on type for faster queries
CREATE INDEX idx_tenants_type ON tenants(type);
CREATE INDEX idx_tenants_status ON tenants(status);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger
CREATE TRIGGER update_tenants_updated_at
    BEFORE UPDATE ON tenants
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
EOF
```

---

## **Step 7: Run the Migration Manually (For Now)**

```bash
# Run the migration
psql -U lms_user -d central_db -h localhost -f internal/tenant/database/migrations/001_create_tenants.sql

# Verify the table was created
psql -U lms_user -d central_db -h localhost -c "\dt"
```

You should see `tenants` table listed.

---

## **Step 8: Insert Test Data**

```bash
# Insert a test school tenant
psql -U lms_user -d central_db -h localhost << 'EOF'
INSERT INTO tenants (id, name, type, subdomain, status)
VALUES 
    ('school-1', 'Lincoln High School', 'school', 'lincoln', 'active'),
    ('school-2', 'Washington Academy', 'school', 'washington', 'active');
EOF

# Verify
psql -U lms_user -d central_db -h localhost -c "SELECT * FROM tenants;"
```

You should see your 2 test schools.

---

## **Verification Checklist**

✅ PostgreSQL installed and running  
✅ 4 databases created (central_db, school_db, university_db, academy_db)  
✅ lms_user created with access to all databases  
✅ `.env` file created with connection strings  
✅ First migration created (tenants table)  
✅ Migration ran successfully  
✅ Test data inserted

---

## **What We Accomplished**

1. ✅ Installed PostgreSQL
2. ✅ Created database user
3. ✅ Created 4 databases (one central, three for tenant types)
4. ✅ Created first table: `tenants`
5. ✅ Added test data

---

## **Next Step Preview**

The next tiny step will be:

- Create the `users` table in central_db
- Create the `user_tenants` mapping table

**But don't do anything yet!** Let me know:

- Did all the commands work?
- Can you see the test data?
- Any errors?

Once you confirm this step is working, we'll move to the next one. 🚀