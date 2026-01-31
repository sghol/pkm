
# Postgres start
## Prompt
```

OK. I think i like this option that you suggest at Alternative: Simpler Start (Recommended). here is my project structure I didn't create all the files and folder you suggest because I can create them when I code those part
[saeed@pc lms-back]$ tree . -F --dirsfirst
./
├── cmd/
│   └── api/
│       └── main.go
├── internal/
│   ├── config/
│   │   └── config.go
│   ├── database/
│   │   ├── migrations/
│   │   ├── postgres/
│   │   │   ├── course.go
│   │   │   ├── grade.go
│   │   │   ├── message.go
│   │   │   ├── student.go
│   │   │   ├── subscription.go
│   │   │   ├── teacher.go
│   │   │   └── user.go
│   │   └── db.go
│   ├── domain/
│   │   ├── classroom.go
│   │   ├── course.go
│   │   ├── grade.go
│   │   ├── message.go
│   │   ├── notification.go
│   │   ├── school.go
│   │   ├── student.go
│   │   ├── subscription.go
│   │   ├── teacher.go
│   │   └── user.go
│   ├── handler/
│   │   ├── response.go
│   │   └── router.go
│   ├── middleware/
│   │   ├── auth.go
│   │   ├── cors.go
│   │   └── tenant.go
│   └── service/
│       ├── auth/
│       │   ├── jwt.go
│       │   ├── password.go
│       │   └── service.go
│       ├── manager/
│       │   └── service.go
│       ├── student/
│       └── teacher/
├── go.mod
└── go.sum

I have some question:

- In our lms system we have admin user which control everything. the admin have access to information of any school, any teacher and any student.
- When a school manager bought a subscription we gave him/her a panel, i don't know what name choice for this panel he is kind of admin too. school manager or any body that subscribe to our service can create and manager students and teachers basically whole shcool. this user can even create other manager level user to manage school too if he/she wasn't in school.
- The Admin, manager(s), students and teachers have their own panel.  
    so based on this information I want you to help me to design the system but not whole system lets go step by step. First I like you to help me create postgres database for this project. I don't know anything about postgres I've just used sqlite before. Then I would like you to help me to create anything I need for logging I like to every user to redirect to it's panel. do everything is nessassary please be careful and be mindful this is real project with real customer. Thank you
Perfect! Let's build this step by step, carefully. I'll help you understand PostgreSQL and build a solid authentication system.
```
---


## Step 1: Understanding Your User Hierarchy

Let me clarify the roles:

```
Super Admin (You/Your Team)
└── Controls everything
    └── Can access ALL schools, ALL data

School (Tenant)
└── Has subscription plan
    └── School Manager(s) (School Admin)
        └── Manages their school only
        └── Can create: Teachers, Students, Other Managers
            ├── Teachers (belong to this school)
            └── Students (belong to this school)
```

**Roles in the system:**

1. `super_admin` - Your admin (god mode, sees everything)
2. `school_manager` - School owner/principal (manages one school)
3. `teacher` - Teacher (belongs to one school)
4. `student` - Student (belongs to one school)

---

## Step 2: PostgreSQL Setup

### Install PostgreSQL (if not installed)

**On Arch Linux:**

```bash
sudo pacman -S postgresql
sudo systemctl enable postgresql
sudo systemctl start postgresql

# Initialize database cluster (first time only)
sudo -u postgres initdb -D /var/lib/postgres/data
```

### Create Database and User

```bash
# Switch to postgres user
sudo -u postgres psql

# In PostgreSQL prompt:
CREATE DATABASE lms_db;
CREATE USER lms_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE lms_db TO lms_user;

# Grant schema permissions (PostgreSQL 15+)
\c lms_db
GRANT ALL ON SCHEMA public TO lms_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO lms_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO lms_user;

# Exit
\q
```

### Test Connection

```bash
psql -U lms_user -d lms_db -h localhost
# Enter password when prompted
# If connected, type \q to exit
```

---

## Step 3: Database Schema Design

### Key Decisions:

1. **Multi-tenancy:** Each school is isolated by `school_id`
2. **Single users table:** All users (admin, manager, teacher, student) in one table
3. **Role-based access:** `role` column determines permissions
4. **School isolation:** Super admin has `school_id = NULL`, others have specific school

### Migration Files

**`internal/database/migrations/001_create_schools.sql`:**

```sql
-- Schools table (tenants)
CREATE TABLE schools (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,  -- URL-friendly name
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
    subscription_id INTEGER,  -- Link to subscription (we'll create later)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_schools_slug ON schools(slug);
CREATE INDEX idx_schools_status ON schools(status);

-- Example data (optional)
-- INSERT INTO schools (name, slug, email) VALUES ('Demo School', 'demo-school', 'demo@school.com');
```

**`internal/database/migrations/002_create_users.sql`:**

```sql
-- Users table (all user types)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    school_id INTEGER REFERENCES schools(id) ON DELETE CASCADE,  -- NULL for super_admin
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('super_admin', 'school_manager', 'teacher', 'student')),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT check_super_admin_no_school CHECK (
        (role = 'super_admin' AND school_id IS NULL) OR 
        (role != 'super_admin' AND school_id IS NOT NULL)
    )
);

-- Indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_school_id ON users(school_id);
CREATE INDEX idx_users_role ON users(role);
CREATE UNIQUE INDEX idx_users_email_lower ON users(LOWER(email));  -- Case-insensitive email

-- Example super admin (password: admin123 - CHANGE IN PRODUCTION!)
-- Password hash for 'admin123' using bcrypt cost 14
-- You'll need to generate this properly in your code
-- INSERT INTO users (email, password_hash, first_name, last_name, role, school_id) 
-- VALUES ('admin@lms.com', '$2a$14$...hash...', 'Super', 'Admin', 'super_admin', NULL);
```

**`internal/database/migrations/003_create_refresh_tokens.sql`:**

```sql
-- Refresh tokens for JWT authentication
CREATE TABLE refresh_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_refresh_tokens_token ON refresh_tokens(token);
CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_expires_at ON refresh_tokens(expires_at);

-- Auto-delete expired tokens (PostgreSQL doesn't have TTL, you'll need a cron job or do it in code)
```

**`internal/database/migrations/004_create_students.sql`:**

```sql
-- Extended student information
CREATE TABLE students (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    school_id INTEGER NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    student_number VARCHAR(50) UNIQUE NOT NULL,
    date_of_birth DATE,
    parent_name VARCHAR(200),
    parent_phone VARCHAR(20),
    parent_email VARCHAR(255),
    enrollment_date DATE DEFAULT CURRENT_DATE,
    grade_level VARCHAR(20),  -- e.g., "Grade 10", "Year 1"
    section VARCHAR(50),       -- e.g., "A", "B"
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_students_user_id ON students(user_id);
CREATE INDEX idx_students_school_id ON students(school_id);
CREATE INDEX idx_students_student_number ON students(student_number);
```

**`internal/database/migrations/005_create_teachers.sql`:**

```sql
-- Extended teacher information
CREATE TABLE teachers (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    school_id INTEGER NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    employee_id VARCHAR(50) UNIQUE NOT NULL,
    hire_date DATE DEFAULT CURRENT_DATE,
    department VARCHAR(100),
    specialization VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_teachers_user_id ON teachers(user_id);
CREATE INDEX idx_teachers_school_id ON teachers(school_id);
CREATE INDEX idx_teachers_employee_id ON teachers(employee_id);
```

---

## Step 4: Run Migrations

### Manual Method (for now)

```bash
# Connect to database
psql -U lms_user -d lms_db -h localhost

# Run each migration file
\i internal/database/migrations/001_create_schools.sql
\i internal/database/migrations/002_create_users.sql
\i internal/database/migrations/003_create_refresh_tokens.sql
\i internal/database/migrations/004_create_students.sql
\i internal/database/migrations/005_create_teachers.sql

# Verify tables were created
\dt

# Exit
\q
```

---

## Step 5: Core Configuration Files

### `.env` File

```bash
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USER=lms_user
DB_PASSWORD=your_secure_password
DB_NAME=lms_db

# JWT
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters-long
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=168h

# Server
PORT=8080
ENVIRONMENT=development
```

### `internal/config/config.go`

```go
package config

import (
    "log"
    "os"
    "time"

    "github.com/joho/godotenv"
)

type Config struct {
    // Database
    DBHost     string
    DBPort     string
    DBUser     string
    DBPassword string
    DBName     string

    // JWT
    JWTSecret        string
    JWTAccessExpiry  time.Duration
    JWTRefreshExpiry time.Duration

    // Server
    Port        string
    Environment string
}

func Load() *Config {
    // Load .env file in development
    if err := godotenv.Load(); err != nil {
        log.Println("No .env file found")
    }

    cfg := &Config{
        DBHost:           getEnv("DB_HOST", "localhost"),
        DBPort:           getEnv("DB_PORT", "5432"),
        DBUser:           getEnv("DB_USER", "postgres"),
        DBPassword:       getEnv("DB_PASSWORD", ""),
        DBName:           getEnv("DB_NAME", "lms_db"),
        JWTSecret:        getEnv("JWT_SECRET", ""),
        JWTAccessExpiry:  parseDuration(getEnv("JWT_ACCESS_EXPIRY", "15m")),
        JWTRefreshExpiry: parseDuration(getEnv("JWT_REFRESH_EXPIRY", "168h")),
        Port:             getEnv("PORT", "8080"),
        Environment:      getEnv("ENVIRONMENT", "development"),
    }

    // Validate critical config
    if cfg.JWTSecret == "" {
        log.Fatal("JWT_SECRET is required")
    }
    if len(cfg.JWTSecret) < 32 {
        log.Fatal("JWT_SECRET must be at least 32 characters")
    }

    return cfg
}

func getEnv(key, defaultValue string) string {
    if value := os.Getenv(key); value != "" {
        return value
    }
    return defaultValue
}

func parseDuration(s string) time.Duration {
    d, err := time.ParseDuration(s)
    if err != nil {
        log.Fatalf("Invalid duration: %s", s)
    }
    return d
}
```

---

## Step 6: Database Connection

### `internal/database/db.go`

```go
package database

import (
    "database/sql"
    "fmt"
    "log"
    "time"

    _ "github.com/lib/pq"
)

type DB struct {
    *sql.DB
}

func Connect(host, port, user, password, dbname string) (*DB, error) {
    // Connection string
    connStr := fmt.Sprintf(
        "host=%s port=%s user=%s password=%s dbname=%s sslmode=disable",
        host, port, user, password, dbname,
    )

    // Open connection
    sqlDB, err := sql.Open("postgres", connStr)
    if err != nil {
        return nil, fmt.Errorf("error opening database: %w", err)
    }

    // Configure connection pool
    sqlDB.SetMaxOpenConns(25)                 // Maximum open connections
    sqlDB.SetMaxIdleConns(5)                  // Maximum idle connections
    sqlDB.SetConnMaxLifetime(5 * time.Minute) // Maximum connection lifetime

    // Test connection
    if err := sqlDB.Ping(); err != nil {
        return nil, fmt.Errorf("error connecting to database: %w", err)
    }

    log.Println("✓ Database connected successfully")

    return &DB{sqlDB}, nil
}

// Close closes the database connection
func (db *DB) Close() error {
    return db.DB.Close()
}
```

---

## Step 7: Domain Models

### `internal/domain/user.go`

```go
package domain

import "time"

type User struct {
    ID           int       `json:"id"`
    SchoolID     *int      `json:"school_id"` // NULL for super_admin
    Email        string    `json:"email"`
    PasswordHash string    `json:"-"` // Never send to frontend
    FirstName    string    `json:"first_name"`
    LastName     string    `json:"last_name"`
    Role         UserRole  `json:"role"`
    Status       string    `json:"status"`
    CreatedAt    time.Time `json:"created_at"`
    UpdatedAt    time.Time `json:"updated_at"`
}

type UserRole string

const (
    RoleSuperAdmin   UserRole = "super_admin"
    RoleSchoolManager UserRole = "school_manager"
    RoleTeacher      UserRole = "teacher"
    RoleStudent      UserRole = "student"
)

// For login response
type LoginResponse struct {
    AccessToken  string `json:"access_token"`
    RefreshToken string `json:"refresh_token"`
    User         *User  `json:"user"`
}
```

### `internal/domain/school.go`

```go
package domain

import "time"

type School struct {
    ID             int       `json:"id"`
    Name           string    `json:"name"`
    Slug           string    `json:"slug"`
    Email          string    `json:"email"`
    Phone          string    `json:"phone"`
    Address        string    `json:"address"`
    Status         string    `json:"status"`
    SubscriptionID *int      `json:"subscription_id"`
    CreatedAt      time.Time `json:"created_at"`
    UpdatedAt      time.Time `json:"updated_at"`
}
```

---

## Next Steps

Now you have:

- ✅ PostgreSQL installed and configured
- ✅ Database schema designed
- ✅ Migrations created
- ✅ Configuration setup
- ✅ Database connection ready
- ✅ Domain models defined

**Next, I'll help you build:**

1. Repository layer (database queries)
2. Auth service (password hashing, JWT)
3. Auth handlers (login endpoint)
4. Middleware (protect routes by role)
5. Router setup

**Would you like me to continue with the repository layer and auth service?** Let me know when you're ready for the next step!
