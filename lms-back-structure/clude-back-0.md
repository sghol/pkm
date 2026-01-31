prompt
-----
OK. cool for now. I did some basic structuring and code in the front. now i
would like to focus on back-end I've installed postgresql in my computer and i
would like to design login system. as we already talk we need to use jwt. but
before going to implementing any logic I would like to discus bout bakck-end
structuring like we did for front how am i going to structure my code to be
easily maintained and at same not overwhelming. give me structure to start.

response
--------
Perfect! Let's design a clean, maintainable Go backend structure for your LMS.

## Recommended Go Backend Structure

```
lms-api/
├── cmd/
│   └── api/
│       └── main.go                 # Entry point
│
├── internal/                       # Private application code
│   ├── database/
│   │   ├── db.go                   # Database connection
│   │   └── migrations/             # SQL migration files
│   │       ├── 001_create_users.sql
│   │       ├── 002_create_students.sql
│   │       └── 003_create_refresh_tokens.sql
│   │
│   ├── models/                     # Data structures (entities)
│   │   ├── user.go
│   │   ├── student.go
│   │   ├── teacher.go
│   │   └── refresh_token.go
│   │
│   ├── repository/                 # Database queries (data access layer)
│   │   ├── user_repository.go
│   │   └── token_repository.go
│   │
│   ├── service/                    # Business logic
│   │   └── auth_service.go
│   │
│   ├── handler/                    # HTTP handlers (controllers)
│   │   └── auth_handler.go
│   │
│   ├── middleware/                 # HTTP middleware
│   │   ├── auth.go                 # JWT verification
│   │   ├── cors.go                 # CORS headers
│   │   └── logger.go               # Request logging
│   │
│   └── auth/                       # Authentication utilities
│       ├── jwt.go                  # JWT creation/validation
│       └── password.go             # Password hashing
│
├── pkg/                            # Public/reusable code
│   └── response/
│       └── response.go             # Standard API responses
│
├── config/
│   └── config.go                   # Configuration management
│
├── .env                            # Environment variables (NOT in git)
├── .env.example                    # Example env file (in git)
├── go.mod                          # Go dependencies
├── go.sum
└── README.md
```

## Explanation of Each Layer

### **cmd/api/main.go** - Entry Point
- Starts the server
- Connects to database
- Sets up routes
- Wires everything together

### **internal/** - Your Application Code
Everything in `internal/` can only be imported by this project (Go enforces this).

**internal/database/** - Database connection
- `db.go`: PostgreSQL connection pool
- `migrations/`: SQL files to create tables

**internal/models/** - Data structures
- Plain Go structs representing your data
- Example: `User`, `Student`, `Teacher`

**internal/repository/** - Database queries
- All SQL queries live here
- Example: `CreateUser()`, `FindUserByEmail()`
- Think of this as Django's ORM layer

**internal/service/** - Business logic
- Uses repositories to implement features
- Example: `Login()` calls repository to get user, verifies password, creates JWT
- Think of this as Django's views layer (logic part)

**internal/handler/** - HTTP handlers
- Receives HTTP requests
- Calls service layer
- Returns HTTP responses
- Think of this as Django's views layer (HTTP part)

**internal/middleware/** - HTTP middleware
- Code that runs before/after handlers
- Example: Check if user is authenticated

**internal/auth/** - Authentication helpers
- JWT creation and validation
- Password hashing with bcrypt

### **pkg/** - Reusable Code
Code here can be imported by other projects.

### **config/** - Configuration
- Reads environment variables
- Database URL, JWT secret, port, etc.

### **Dependency Flow**
```text
main.go (cmd/api/) → handler → service → repository → database
                      ↑          ↑          ↑
                    HTTP       Business   Data Access
                    Layer      Logic      Layer
```
---

## Let's Build the Login System - Step by Step

### Step 1: Initialize Project

```bash
mkdir lms-api
cd lms-api
go mod init github.com/yourusername/lms-api
```

### Step 2: Install Dependencies

```bash
# PostgreSQL driver
go get github.com/lib/pq

# JWT library
go get github.com/golang-jwt/jwt/v5

# Password hashing (bcrypt)
go get golang.org/x/crypto/bcrypt

# Environment variables
go get github.com/joho/godotenv
```

### Step 3: Create `.env` File

```bash
# .env (don't commit this!)
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=lms_db

JWT_SECRET=your-super-secret-key-change-this-in-production
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=168h

PORT=8080
```

### Step 4: Create `.env.example` (for git)

```bash
# .env.example (commit this as a template)
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=
DB_NAME=lms_db

JWT_SECRET=
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=168h

PORT=8080
```

---

## Core Files - Let's Build Them

### 1. `config/config.go` - Configuration

```go
package config

import (
    "log"
    "os"
    "time"

    "github.com/joho/godotenv"
)

type Config struct {
    DBHost            string
    DBPort            string
    DBUser            string
    DBPassword        string
    DBName            string
    JWTSecret         string
    JWTAccessExpiry   time.Duration
    JWTRefreshExpiry  time.Duration
    Port              string
}

func Load() *Config {
    // Load .env file
    if err := godotenv.Load(); err != nil {
        log.Println("No .env file found, using environment variables")
    }

    return &Config{
        DBHost:           getEnv("DB_HOST", "localhost"),
        DBPort:           getEnv("DB_PORT", "5432"),
        DBUser:           getEnv("DB_USER", "postgres"),
        DBPassword:       getEnv("DB_PASSWORD", ""),
        DBName:           getEnv("DB_NAME", "lms_db"),
        JWTSecret:        getEnv("JWT_SECRET", ""),
        JWTAccessExpiry:  parseDuration(getEnv("JWT_ACCESS_EXPIRY", "15m")),
        JWTRefreshExpiry: parseDuration(getEnv("JWT_REFRESH_EXPIRY", "168h")),
        Port:             getEnv("PORT", "8080"),
    }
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

### 2. `internal/database/db.go` - Database Connection

```go
package database

import (
    "database/sql"
    "fmt"
    "log"

    _ "github.com/lib/pq"
)

func Connect(host, port, user, password, dbname string) (*sql.DB, error) {
    // Connection string
    connStr := fmt.Sprintf(
        "host=%s port=%s user=%s password=%s dbname=%s sslmode=disable",
        host, port, user, password, dbname,
    )

    // Open connection
    db, err := sql.Open("postgres", connStr)
    if err != nil {
        return nil, fmt.Errorf("error opening database: %w", err)
    }

    // Test connection
    if err := db.Ping(); err != nil {
        return nil, fmt.Errorf("error connecting to database: %w", err)
    }

    // Connection pool settings
    db.SetMaxOpenConns(25)
    db.SetMaxIdleConns(5)

    log.Println("Database connected successfully")
    return db, nil
}
```

### 3. `internal/database/migrations/001_create_users.sql`

```sql
-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('student', 'teacher', 'manager', 'staff')),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index on email for faster lookups
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
```

### 4. `internal/database/migrations/002_create_refresh_tokens.sql`

```sql
-- Create refresh tokens table
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index for faster lookups
CREATE INDEX idx_refresh_tokens_token ON refresh_tokens(token);
CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
```

### 5. `internal/models/user.go` - User Model

```go
package models

import "time"

type User struct {
    ID           int       `json:"id"`
    Email        string    `json:"email"`
    PasswordHash string    `json:"-"` // Don't send to frontend
    FirstName    string    `json:"first_name"`
    LastName     string    `json:"last_name"`
    Role         string    `json:"role"`
    Status       string    `json:"status"`
    CreatedAt    time.Time `json:"created_at"`
    UpdatedAt    time.Time `json:"updated_at"`
}

type UserRole string

const (
    RoleStudent UserRole = "student"
    RoleTeacher UserRole = "teacher"
    RoleManager UserRole = "manager"
    RoleStaff   UserRole = "staff"
)
```

### 6. `internal/models/refresh_token.go`

```go
package models

import "time"

type RefreshToken struct {
    ID        int       `json:"id"`
    UserID    int       `json:"user_id"`
    Token     string    `json:"token"`
    ExpiresAt time.Time `json:"expires_at"`
    CreatedAt time.Time `json:"created_at"`
}
```

### 7. `internal/auth/password.go` - Password Hashing

```go
package auth

import (
    "golang.org/x/crypto/bcrypt"
)

// HashPassword hashes a plain text password
func HashPassword(password string) (string, error) {
    bytes, err := bcrypt.GenerateFromPassword([]byte(password), 14)
    return string(bytes), err
}

// CheckPassword compares a hashed password with a plain text password
func CheckPassword(hashedPassword, password string) bool {
    err := bcrypt.CompareHashAndPassword([]byte(hashedPassword), []byte(password))
    return err == nil
}
```

### 8. `internal/auth/jwt.go` - JWT Functions

```go
package auth

import (
    "errors"
    "time"

    "github.com/golang-jwt/jwt/v5"
)

type Claims struct {
    UserID int    `json:"user_id"`
    Email  string `json:"email"`
    Role   string `json:"role"`
    jwt.RegisteredClaims
}

// GenerateAccessToken creates a short-lived access token
func GenerateAccessToken(userID int, email, role, secret string, expiry time.Duration) (string, error) {
    claims := Claims{
        UserID: userID,
        Email:  email,
        Role:   role,
        RegisteredClaims: jwt.RegisteredClaims{
            ExpiresAt: jwt.NewNumericDate(time.Now().Add(expiry)),
            IssuedAt:  jwt.NewNumericDate(time.Now()),
        },
    }

    token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
    return token.SignedString([]byte(secret))
}

// GenerateRefreshToken creates a long-lived refresh token
func GenerateRefreshToken(userID int, secret string, expiry time.Duration) (string, error) {
    claims := jwt.RegisteredClaims{
        Subject:   string(rune(userID)),
        ExpiresAt: jwt.NewNumericDate(time.Now().Add(expiry)),
        IssuedAt:  jwt.NewNumericDate(time.Now()),
    }

    token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
    return token.SignedString([]byte(secret))
}

// ValidateToken validates and parses a JWT token
func ValidateToken(tokenString, secret string) (*Claims, error) {
    token, err := jwt.ParseWithClaims(tokenString, &Claims{}, func(token *jwt.Token) (interface{}, error) {
        return []byte(secret), nil
    })

    if err != nil {
        return nil, err
    }

    if claims, ok := token.Claims.(*Claims); ok && token.Valid {
        return claims, nil
    }

    return nil, errors.New("invalid token")
}
```

### 9. `pkg/response/response.go` - Standard Responses

```go
package response

import (
    "encoding/json"
    "net/http"
)

type Response struct {
    Success bool        `json:"success"`
    Message string      `json:"message,omitempty"`
    Data    interface{} `json:"data,omitempty"`
    Error   string      `json:"error,omitempty"`
}

// JSON sends a JSON response
func JSON(w http.ResponseWriter, data interface{}, statusCode int) {
    w.Header().Set("Content-Type", "application/json")
    w.WriteHeader(statusCode)
    
    response := Response{
        Success: statusCode >= 200 && statusCode < 300,
        Data:    data,
    }
    
    json.NewEncoder(w).Encode(response)
}

// Error sends an error response
func Error(w http.ResponseWriter, message string, statusCode int) {
    w.Header().Set("Content-Type", "application/json")
    w.WriteHeader(statusCode)
    
    response := Response{
        Success: false,
        Error:   message,
    }
    
    json.NewEncoder(w).Encode(response)
}
```

---

## Project Structure Summary

```
lms-api/
├── cmd/api/main.go              # Start here (we'll build this next)
├── config/config.go             # ✅ Configuration
├── internal/
│   ├── database/
│   │   ├── db.go                # ✅ Database connection
│   │   └── migrations/          # ✅ SQL files
│   ├── models/                  # ✅ Data structures
│   ├── auth/                    # ✅ JWT & password helpers
│   ├── repository/              # Next: Database queries
│   ├── service/                 # Next: Business logic
│   ├── handler/                 # Next: HTTP handlers
│   └── middleware/              # Next: Auth middleware
└── pkg/response/response.go     # ✅ Standard responses
```

---

## Next Steps

We have the foundation ready. Now we need to build:

1. **Repository layer** - SQL queries (CreateUser, FindUserByEmail, etc.)
2. **Service layer** - Login logic (validate credentials, create JWT)
3. **Handler layer** - HTTP endpoints (POST /auth/login)
4. **Middleware** - Protect routes (verify JWT)
5. **main.go** - Wire everything together and start server

Would you like me to continue with the repository layer next, or do you want to discuss this structure first?
