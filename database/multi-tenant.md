This is a fascinating multi-tenancy problem with significant domain complexity. You're essentially building a platform that needs to support fundamentally different educational models. Let me break down the key strategies and approaches:

## 1. **Core Architectural Patterns**

### **Single-Tenant vs Multi-Tenant Database Architecture**

You have three main options:

**a) Database per Organization (Isolated Tenant)**
- Each school/university/academy gets its own database schema
- **Pros:** Complete isolation, easy customization, better performance isolation
- **Cons:** Harder to maintain, expensive at scale, complex cross-tenant analytics

**b) Shared Database, Shared Schema (Pure Multi-Tenancy)**
- All organizations share the same tables with `organization_id` discriminator
- **Pros:** Cost-effective, easier maintenance, simpler deployment
- **Cons:** Must handle all variations in same schema, potential performance issues

**c) Hybrid: Shared Database, Schema per Tenant**
- One database, but each organization gets its own schema namespace
- **Pros:** Balance between isolation and efficiency
- **Cons:** Schema management complexity

**My Recommendation:** Start with **shared database, shared schema** (option b) with extensibility mechanisms. It's the most scalable for your use case.

## 2. **Handling Organizational Type Differences**

### **The Organization Type Strategy**

Create an organization hierarchy:

```
organizations
├── id
├── name
├── type (ENUM: school, university, academy)
├── configuration (JSONB/JSON column)
└── status
```

The `configuration` field stores type-specific settings:
- Grading scale (0-20, A-F, 0-100)
- Academic structure (year-only, semester, trimester)
- Custom business rules

### **Polymorphic Design Pattern**

Use a combination of:

1. **Base tables** with common attributes across all types
2. **Type-specific tables** for unique attributes
3. **Configuration tables** for flexible metadata

Example:
```
courses (base table)
├── Common: id, organization_id, name, description

course_extensions (polymorphic details)
├── course_id
├── organization_id
├── type-specific fields stored as JSONB
   OR separate tables:
   ├── university_course_details (units, prerequisites, codes)
   ├── school_course_details (simple structure)
   └── academy_course_details (custom attributes)
```

## 3. **The Grading System Challenge**

This is critical. You need **grade normalization** and **flexible evaluation**.

### **Strategy: Abstract Grading System**

**Option A: Normalized Storage with Display Transformation**
```
grades
├── id
├── student_id
├── course_id
├── normalized_score (0.0 to 1.0 or 0-100)
├── original_value (what teacher entered)
├── display_format (references org's grading scale)
```

**Option B: Grading Scale Definition Tables**
```
grading_scales
├── id
├── organization_id
├── name
├── scale_type (numeric, letter, custom)

grading_scale_ranges
├── scale_id
├── min_value
├── max_value
├── display_value (e.g., "A", "18-20", "Excellent")
├── normalized_score
```

Then grades reference the scale:
```
grades
├── student_id
├── assessment_id
├── raw_score
├── grading_scale_id
├── normalized_score (computed)
```

**Why this works:** You can convert between systems, generate transcripts, and do analytics while preserving the original grading intent.

## 4. **Academic Structure Flexibility**

### **Hierarchical Time Periods**

Use a nested set or adjacency list model:

```
academic_periods
├── id
├── organization_id
├── parent_id (null for top level)
├── period_type (year, semester, term, quarter, module)
├── name
├── start_date
├── end_date
├── sort_order
```

For schools: `2023-2024 Academic Year` (no parent)
For universities: `2023-2024 Academic Year` → `Fall 2023 Semester`
For academies: `2024 Spring Session` → `Module 1`, `Module 2`

This allows infinite nesting and flexibility.

## 5. **Course Complexity Management**

### **Entity-Attribute-Value (EAV) Pattern with Constraints**

Create a course attribute system:

```
courses (core table)
├── id
├── organization_id
├── code (nullable for schools)
├── name
├── course_type

course_attributes
├── id
├── organization_id
├── attribute_name (units, prerequisites, corequisites, etc.)
├── attribute_type (text, number, reference, boolean)
├── required_for_org_types (array: [university, academy])

course_attribute_values
├── course_id
├── attribute_id
├── value (JSONB or text)
```

**Alternative: Conditional Fields**
Just add all possible fields to the course table and make them nullable:
```
courses
├── Common fields (id, name, description)
├── code (universities/academies only)
├── units (universities only)
├── prerequisite_course_ids (universities only, array)
├── skill_level (academies only)
```

Use application-layer validation to enforce which fields are required based on organization type.

## 6. **User Role & Permission System**

### **Role-Based Access Control (RBAC) with Organization Context**

```
users
├── id
├── email
├── name

organization_users
├── user_id
├── organization_id
├── role_id
├── status

roles
├── id
├── name (admin, manager, teacher, student, instructor)
├── organization_type (null for global, or specific type)
├── level (system, organization, department)

permissions
├── id
├── resource (students, grades, courses, etc.)
├── action (create, read, update, delete)

role_permissions
├── role_id
├── permission_id
├── organization_id (for customization)
```

**Key insight:** A user can have different roles in different organizations. Your system admin is a global role; manager/teacher/student are org-specific.

## 7. **Extensibility Strategies**

### **Plugin/Module Architecture**

Design your database to support optional modules:

```
organization_modules
├── organization_id
├── module_name (attendance, library, transportation, etc.)
├── enabled
├── configuration (JSONB)
```

This way, you can add features specific to certain types without cluttering the core schema.

### **Custom Fields System**

Allow organizations to define their own fields:

```
custom_field_definitions
├── id
├── organization_id
├── entity_type (student, course, teacher)
├── field_name
├── field_type
├── validation_rules (JSONB)

custom_field_values
├── entity_id
├── field_definition_id
├── value
```

This gives managers flexibility without code changes.

## 8. **Data Integrity Strategies**

### **Constraints Based on Organization Type**

Use database triggers or application-layer validation:

```sql
-- Example: Enforce semester for universities
CREATE TRIGGER enforce_university_semester
BEFORE INSERT ON enrollments
FOR EACH ROW
EXECUTE FUNCTION check_university_requires_semester();
```

Or use CHECK constraints with JSON validation (Postgres):
```sql
ALTER TABLE courses
ADD CONSTRAINT university_courses_need_units
CHECK (
  organization_type != 'university' OR 
  (configuration->>'units') IS NOT NULL
);
```

## 9. **Recommended Database Schema Strategy**

Here's my recommended hybrid approach:

### **Core Shared Tables** (Used by all org types)
- organizations
- users
- organization_users
- roles & permissions
- academic_periods (flexible hierarchy)
- courses (with nullable type-specific fields)
- enrollments
- assessments (exams, assignments, etc.)

### **Flexible/Polymorphic Tables**
- grading_scales (defines how each org grades)
- grades (stores with reference to scale)
- course_attributes & values (for complex course metadata)

### **Configuration-Driven**
- organization.configuration (JSONB for org-specific settings)
- grading_scales (per-organization grade definitions)
- custom_field_definitions (org-specific extensions)

### **Type-Specific Tables** (Only when absolutely necessary)
- university_course_prerequisites
- academy_skill_assessments
- school_class_assignments

## 10. **Implementation Recommendations**

1. **Start Simple, Extend Gradually**
   - Begin with the shared core schema
   - Add type-specific features as JSON/JSONB first
   - Promote frequently-used JSON fields to columns later
   - Extract to separate tables only when querying becomes complex

2. **Use Database Features Wisely**
   - **Postgres JSONB** for flexible attributes (indexed, queryable)
   - **ENUMs** for type safety on fixed lists
   - **Partial indexes** for type-specific queries
   - **Views** to present type-specific schemas to applications

3. **Implement a Strong Configuration Layer**
   - Each organization type has a "profile" or "template"
   - New organizations inherit the template and can customize
   - Validation rules enforced at API/application layer

4. **Version Your Schema**
   - Use migration tools (Flyway, Liquibase, Alembic)
   - Each organization might evolve differently
   - Track schema version per organization if using customization

5. **Plan for Reporting**
   - Create materialized views for cross-organization analytics
   - Normalize grades for comparison
   - Use data warehouse patterns if reporting gets complex

## 11. **Specific Challenge Solutions**

**Grades:** Normalized storage + scale definitions
**Academic periods:** Hierarchical tree structure
**Courses:** Base table + optional attributes (JSONB or EAV)
**Prerequisites:** Self-referential table or array column
**Different user types:** RBAC with org context
**Transcripts:** Template system per org type

---

The key philosophical approach: **Design for the common case, configure for the edge cases, and extend for the exceptions**. Your core schema should be lean and shared, with well-defined extension points for organizational differences.

Would you like me to elaborate on any specific area, such as the grading system design, the academic period hierarchy, or the role/permission system?


# 4 db org isolated 
Ah! This changes everything and actually makes it much **simpler and better**! You're doing **multi-tenancy with shared databases** (one DB per organization **type**, not per customer). This is a much more elegant approach for your use case.

Let me clarify the architecture first, then dive into project structure:

## **Your Actual Architecture**

```
Central DB (authentication & tenant registry)
├── users (global user directory)
├── user_tenants (which schools/universities user belongs to)
└── tenants (all customers: school_1, school_2, university_1, etc.)

School DB (shared by ALL school customers)
├── All tables have `tenant_id` column
├── school_1's students (tenant_id = 'school_1')
├── school_2's students (tenant_id = 'school_2')
├── school_100's students (tenant_id = 'school_100')

University DB (shared by ALL university customers)
├── All tables have `tenant_id` column
├── university_1's students
├── university_2's students

Academy DB (shared by ALL academy customers)
├── All tables have `tenant_id` column
├── academy_1's students
├── academy_2's students
```

This is **brilliant** because:

- ✅ Simpler than database-per-customer
- ✅ Still allows different schemas per organization type
- ✅ Cost-effective (only 4 databases total)
- ✅ Easy cross-tenant analytics within same type
- ✅ Can still migrate incrementally (school DB first)

---

## **CRITICAL: The Tenant Isolation Strategy**

Every query MUST include `tenant_id`. This is **security-critical**.

### **Database Level: Row-Level Security (PostgreSQL)**

```sql
-- Every table in school_db, university_db, academy_db
CREATE TABLE students (
    id UUID PRIMARY KEY,
    tenant_id VARCHAR(100) NOT NULL,  -- CRITICAL!
    name VARCHAR(255),
    email VARCHAR(255),
    ...
);

-- Index for performance
CREATE INDEX idx_students_tenant_id ON students(tenant_id);

-- PostgreSQL Row-Level Security (extra safety layer)
ALTER TABLE students ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_policy ON students
    USING (tenant_id = current_setting('app.current_tenant')::text);
```

### **Application Level: Middleware Protection**

Every request must:

1. Authenticate user → get `user_id`
2. Extract tenant → get `tenant_id` (from token, header, subdomain)
3. Verify user belongs to tenant → query central DB
4. Set tenant context for entire request
5. ALL queries automatically include `WHERE tenant_id = ?`

---

## **First Steps: What to Build First**

### **Phase 1: Foundation (Week 1-2)**

**Priority Order:**

1. **Central Database Setup**
    - Authentication tables
    - Tenant registry
    - User-tenant mappings
2. **School Database Setup**
    - Core tables with `tenant_id`
    - Migration system
3. **Authentication System**
    - Login flow that determines tenant
    - JWT with tenant context
    - Tenant verification middleware
4. **Tenant Isolation Middleware**
    - Extract tenant from request
    - Verify user access
    - Set tenant context
5. **Database Connection Manager**
    - Route to correct DB based on tenant type
    - Connection pooling

### **Phase 2: Core Features (Week 3-4)**

6. **User Management**
    
    - CRUD for students, teachers
    - Role-based access
7. **School/Class Management**
    
    - Create classes
    - Assign teachers/students
8. **Basic API Endpoints**
    
    - RESTful structure
    - Proper error handling

---

## **Revised Project Structure for Multi-Tenancy**

Based on your current structure, here's what you need to change/add:

```
./
├── cmd/
│   └── api/
│       └── main.go
│
├── internal/
│   ├── config/
│   │   └── config.go                    # Add DB connection configs for all DBs
│   │
│   ├── database/
│   │   ├── migrations/
│   │   │   ├── central/                 # NEW: Central DB migrations
│   │   │   │   ├── 001_create_tenants.sql
│   │   │   │   ├── 002_create_users.sql
│   │   │   │   ├── 003_create_user_tenants.sql
│   │   │   │   └── 004_create_refresh_tokens.sql
│   │   │   │
│   │   │   ├── school/                  # School DB migrations
│   │   │   │   ├── 001_create_students.sql
│   │   │   │   ├── 002_create_teachers.sql
│   │   │   │   ├── 003_create_courses.sql
│   │   │   │   ├── 004_create_classrooms.sql
│   │   │   │   ├── 005_create_grades.sql
│   │   │   │   └── 006_create_messages.sql
│   │   │   │
│   │   │   ├── university/              # NEW: University DB migrations (future)
│   │   │   │   └── ...
│   │   │   │
│   │   │   └── academy/                 # NEW: Academy DB migrations (future)
│   │   │       └── ...
│   │   │
│   │   ├── connection/                  # NEW: Database connection management
│   │   │   ├── manager.go               # Manages connections to all DBs
│   │   │   ├── central.go               # Central DB connection
│   │   │   ├── school.go                # School DB connection
│   │   │   ├── university.go            # University DB connection (future)
│   │   │   └── academy.go               # Academy DB connection (future)
│   │   │
│   │   ├── repository/                  # NEW: Replace "postgres" folder
│   │   │   ├── central/                 # Central DB repositories
│   │   │   │   ├── tenant.go
│   │   │   │   ├── user.go
│   │   │   │   └── user_tenant.go
│   │   │   │
│   │   │   └── school/                  # School DB repositories
│   │   │       ├── student.go
│   │   │       ├── teacher.go
│   │   │       ├── course.go
│   │   │       ├── classroom.go
│   │   │       ├── grade.go
│   │   │       └── message.go
│   │   │
│   │   └── db.go                        # Remove or make generic
│   │
│   ├── domain/
│   │   ├── tenant.go                    # NEW: Tenant entity (from central DB)
│   │   ├── user.go                      # User entity (from central DB)
│   │   ├── user_tenant.go               # NEW: User-tenant mapping
│   │   ├── student.go
│   │   ├── teacher.go
│   │   ├── course.go
│   │   ├── classroom.go
│   │   ├── grade.go
│   │   ├── message.go
│   │   ├── notification.go
│   │   └── school.go                    # Remove? Or keep as metadata?
│   │
│   ├── handler/
│   │   ├── auth/                        # NEW: Auth handlers
│   │   │   ├── login.go
│   │   │   ├── register.go
│   │   │   └── refresh.go
│   │   │
│   │   ├── student/                     # NEW: Student handlers
│   │   │   ├── create.go
│   │   │   ├── list.go
│   │   │   ├── get.go
│   │   │   ├── update.go
│   │   │   └── delete.go
│   │   │
│   │   ├── teacher/                     # NEW: Teacher handlers
│   │   │   └── ...
│   │   │
│   │   ├── course/                      # NEW: Course handlers
│   │   │   └── ...
│   │   │
│   │   ├── classroom/                   # NEW: Classroom handlers
│   │   │   └── ...
│   │   │
│   │   ├── grade/                       # NEW: Grade handlers
│   │   │   └── ...
│   │   │
│   │   ├── response.go                  # Keep
│   │   └── router.go                    # Keep
│   │
│   ├── middleware/
│   │   ├── auth.go                      # Verify JWT
│   │   ├── tenant.go                    # CRITICAL: Extract & verify tenant
│   │   ├── cors.go
│   │   ├── logger.go                    # NEW: Request logging
│   │   └── recovery.go                  # NEW: Panic recovery
│   │
│   ├── service/
│   │   ├── auth/
│   │   │   ├── service.go               # Login, register, token management
│   │   │   ├── jwt.go
│   │   │   └── password.go
│   │   │
│   │   ├── tenant/                      # NEW: Tenant service
│   │   │   └── service.go               # Get tenant info, verify user access
│   │   │
│   │   ├── student/
│   │   │   └── service.go               # Student business logic
│   │   │
│   │   ├── teacher/
│   │   │   └── service.go
│   │   │
│   │   ├── course/
│   │   │   └── service.go
│   │   │
│   │   ├── classroom/
│   │   │   └── service.go
│   │   │
│   │   ├── grade/
│   │   │   └── service.go
│   │   │
│   │   └── manager/
│   │       └── service.go               # Manager/admin operations
│   │
│   ├── context/                         # NEW: Request context management
│   │   └── tenant_context.go            # Store tenant info in request context
│   │
│   └── utils/                           # NEW: Utility functions
│       ├── validator.go
│       ├── pagination.go
│       └── errors.go
│
├── pkg/                                 # NEW: Reusable packages (optional)
│   └── ...
│
├── scripts/                             # NEW: Utility scripts
│   ├── migrate.sh                       # Run migrations
│   └── seed.sh                          # Seed test data
│
├── docs/                                # NEW: Documentation
│   ├── api/                             # API documentation
│   └── architecture.md
│
├── .env.example                         # NEW: Example environment variables
├── Makefile                             # NEW: Common commands
├── go.mod
└── go.sum
```

---

## **Key Architectural Changes Needed**

### **1. Database Connection Manager**

You need to manage **4 separate database connections**:

```
internal/database/connection/manager.go
```

**Responsibilities:**

- Initialize all database connections on startup
- Provide methods to get the right DB based on tenant type
- Handle connection pooling
- Health checks

**Conceptual Structure:**

```go
type DBManager struct {
    Central    *sql.DB
    School     *sql.DB
    University *sql.DB  // future
    Academy    *sql.DB  // future
}

func (m *DBManager) GetTenantDB(tenantType string) *sql.DB {
    switch tenantType {
    case "school":
        return m.School
    case "university":
        return m.University
    case "academy":
        return m.Academy
    }
}
```

### **2. Tenant Context Pattern**

Every request must carry tenant information:

```
internal/context/tenant_context.go
```

**Flow:**

1. Middleware extracts tenant from JWT/header/subdomain
2. Middleware queries central DB to verify user has access
3. Middleware stores tenant info in request context
4. All downstream handlers/services access tenant from context

**Conceptual:**

```go
type TenantContext struct {
    TenantID   string
    TenantType string  // "school", "university", "academy"
    UserID     string
    Role       string
}

// Store in request context
ctx := context.WithValue(r.Context(), "tenant", tenantContext)

// Retrieve in handlers/services
tenant := ctx.Value("tenant").(*TenantContext)
```

### **3. Repository Pattern with Tenant Filtering**

**Every repository method MUST include tenant_id in queries:**

```
internal/database/repository/school/student.go
```

**All queries look like:**

```
SELECT * FROM students 
WHERE tenant_id = $1 AND id = $2
```

**Never:**

```
SELECT * FROM students WHERE id = $1  // DANGEROUS! Cross-tenant leak!
```

### **4. Service Layer Architecture**

Services should:

- Accept tenant context
- Call repositories with tenant_id
- Implement business logic
- Be tenant-aware but not tenant-coupled

---

## **Critical Files to Create First**

### **Priority 1: Foundation**

1. **internal/database/connection/manager.go**
    
    - Initialize all DB connections
    - Provide GetCentralDB(), GetSchoolDB() methods
2. **internal/domain/tenant.go**
    
    - Define Tenant entity
    - Fields: ID, Name, Type, Status, Config (JSONB)
3. **internal/database/repository/central/tenant.go**
    
    - GetTenantByID()
    - GetTenantBySubdomain()
    - ListTenants()
4. **internal/database/repository/central/user_tenant.go**
    
    - GetUserTenants(userID)
    - VerifyUserAccess(userID, tenantID)
    - CreateUserTenant()
5. **internal/middleware/tenant.go**
    
    - Extract tenant from request
    - Verify user access
    - Set tenant context
6. **internal/context/tenant_context.go**
    
    - Helper functions to set/get tenant from context

### **Priority 2: Authentication**

7. **internal/service/auth/service.go**
    
    - Login (check central DB, return orgs user belongs to)
    - SelectTenant (verify and create session with tenant)
    - RefreshToken
8. **internal/handler/auth/login.go**
    
    - POST /auth/login
    - POST /auth/select-tenant
    - POST /auth/refresh

### **Priority 3: Core School Features**

9. **internal/database/repository/school/student.go**
    
    - Create, Read, Update, Delete with tenant_id
    - List students by tenant
10. **internal/service/student/service.go**
    
    - Business logic for student management
11. **internal/handler/student/*.go**
    
    - REST endpoints for students

---

## **Authentication Flow Design**

### **Step 1: Initial Login**

```
POST /auth/login
{
    "email": "teacher@example.com",
    "password": "password123"
}

Response:
{
    "user": {
        "id": "user-123",
        "email": "teacher@example.com",
        "name": "John Doe"
    },
    "tenants": [
        {
            "id": "school-1",
            "name": "Lincoln High School",
            "type": "school"
        },
        {
            "id": "school-2",
            "name": "Washington Academy",
            "type": "school"
        }
    ]
}
```

### **Step 2: Select Tenant**

```
POST /auth/select-tenant
{
    "tenant_id": "school-1"
}

Response:
{
    "access_token": "eyJ...",
    "refresh_token": "eyJ...",
    "tenant": {
        "id": "school-1",
        "name": "Lincoln High School",
        "type": "school"
    },
    "role": "teacher"
}
```

### **JWT Token Structure**

```json
{
  "user_id": "user-123",
  "tenant_id": "school-1",
  "tenant_type": "school",
  "role": "teacher",
  "exp": 1234567890
}
```

### **Step 3: API Requests**

```
GET /api/students
Headers:
  Authorization: Bearer eyJ...

Middleware extracts tenant from JWT → "school-1"
Middleware verifies user has access
Middleware sets tenant context
Handler calls service
Service calls repository with tenant_id
Repository queries: SELECT * FROM students WHERE tenant_id = 'school-1'
```

---

## **Database Schema Design**

### **Central Database**

```sql
-- Tenants table (all customers)
CREATE TABLE tenants (
    id VARCHAR(100) PRIMARY KEY,  -- 'school-1', 'university-1', etc.
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL,    -- 'school', 'university', 'academy'
    subdomain VARCHAR(100) UNIQUE,  -- 'lincoln.yourlms.com'
    config JSONB,                 -- Type-specific configuration
    status VARCHAR(50) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Users table (global user directory)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255),
    phone VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User-Tenant mappings
CREATE TABLE user_tenants (
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    tenant_id VARCHAR(100) REFERENCES tenants(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL,  -- 'manager', 'teacher', 'student'
    local_user_id UUID,  -- ID in the tenant's database
    status VARCHAR(50) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, tenant_id)
);

-- Refresh tokens
CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    tenant_id VARCHAR(100) REFERENCES tenants(id) ON DELETE CASCADE,
    token VARCHAR(500) UNIQUE NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### **School Database**

```sql
-- Students (ALL schools' students)
CREATE TABLE students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(100) NOT NULL,  -- CRITICAL!
    user_id UUID,  -- References central.users (nullable for students without login)
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    student_number VARCHAR(100),
    grade_level INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT unique_student_number_per_tenant UNIQUE (tenant_id, student_number)
);

CREATE INDEX idx_students_tenant ON students(tenant_id);

-- Teachers
CREATE TABLE teachers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(100) NOT NULL,
    user_id UUID NOT NULL,  -- References central.users
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    subject VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT unique_teacher_per_tenant UNIQUE (tenant_id, user_id)
);

CREATE INDEX idx_teachers_tenant ON teachers(tenant_id);

-- Courses
CREATE TABLE courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(100) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    grade_level INT,
    created_by UUID,  -- teacher_id
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_courses_tenant ON courses(tenant_id);

-- Classrooms (class sections)
CREATE TABLE classrooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(100) NOT NULL,
    course_id UUID REFERENCES courses(id),
    teacher_id UUID REFERENCES teachers(id),
    name VARCHAR(255),
    academic_year VARCHAR(50),
    capacity INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_classrooms_tenant ON classrooms(tenant_id);

-- Classroom enrollments
CREATE TABLE classroom_enrollments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(100) NOT NULL,
    classroom_id UUID REFERENCES classrooms(id),
    student_id UUID REFERENCES students(id),
    enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT unique_enrollment UNIQUE (tenant_id, classroom_id, student_id)
);

CREATE INDEX idx_enrollments_tenant ON classroom_enrollments(tenant_id);

-- Grades
CREATE TABLE grades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(100) NOT NULL,
    student_id UUID REFERENCES students(id),
    classroom_id UUID REFERENCES classrooms(id),
    grade_value NUMERIC(5,2),  -- Can store 0-20, 0-100, or convert A-F to numbers
    grade_type VARCHAR(50),  -- 'midterm', 'final', 'quiz', etc.
    graded_by UUID,  -- teacher_id
    graded_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT check_grade_range CHECK (grade_value >= 0 AND grade_value <= 100)
);

CREATE INDEX idx_grades_tenant ON grades(tenant_id);
CREATE INDEX idx_grades_student ON grades(tenant_id, student_id);

-- Messages
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(100) NOT NULL,
    sender_id UUID NOT NULL,
    receiver_id UUID NOT NULL,
    subject VARCHAR(500),
    body TEXT,
    read_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_messages_tenant ON messages(tenant_id);
CREATE INDEX idx_messages_receiver ON messages(tenant_id, receiver_id);
```

---

## **First Implementation Steps (Practical Order)**

### **Week 1: Database & Auth Foundation**

**Day 1-2: Database Setup**

1. Create 2 databases: `central_db`, `school_db`
2. Write migration files for central DB
3. Write migration files for school DB
4. Create migration runner script

**Day 3-4: Connection Manager**

1. Implement `internal/database/connection/manager.go`
2. Initialize connections in `main.go`
3. Test connections with ping

**Day 5-7: Authentication System**

1. Implement user repository (central DB)
2. Implement tenant repository (central DB)
3. Implement user_tenant repository (central DB)
4. Implement auth service (login, JWT generation)
5. Implement auth handlers
6. Test login flow

### **Week 2: Tenant Middleware & Core Entities**

**Day 8-10: Tenant Middleware**

1. Implement tenant extraction from JWT
2. Implement tenant verification
3. Implement tenant context storage
4. Test middleware with sample requests

**Day 11-12: Student Management**

1. Implement student repository (school DB)
2. Implement student service
3. Implement student handlers
4. Test CRUD operations with tenant isolation

**Day 13-14: Teacher & Classroom**

1. Implement teacher repository
2. Implement classroom repository
3. Basic CRUD for both
4. Test tenant isolation

---

## **Performance Optimization Strategies**

### **1. Database Indexing**

- Index ALL `tenant_id` columns (critical for multi-tenant queries)
- Composite indexes: `(tenant_id, frequently_queried_column)`
- Example: `CREATE INDEX idx_students_tenant_name ON students(tenant_id, name);`

### **2. Connection Pooling**

```
Central DB:  Max 50 connections (low traffic)
School DB:   Max 200 connections (high traffic)
University:  Max 100 connections
Academy:     Max 100 connections
```

### **3. Query Optimization**

- Use prepared statements
- Avoid N+1 queries (use JOINs or batch queries)
- Pagination for list endpoints
- Limit result sets

### **4. Caching Strategy**

- Cache tenant metadata (rarely changes)
- Cache user-tenant mappings
- Cache course/classroom metadata
- Use Redis for session storage

### **5. No ORM (Per Your Requirement)**

- Write raw SQL for performance
- Use `database/sql` directly
- Create reusable query builder if needed
- Benchmark all queries

---

## **Minimal Dependency Strategy**

Based on your "no dependency" preference, here's what you **absolutely need** vs. what you can avoid:

### **Must Have:**

- `database/sql` (standard library)
- `lib/pq` (PostgreSQL driver) OR `pgx` (faster alternative)
- `golang-jwt/jwt` (JWT handling) - **can write your own if needed**

### **Can Avoid:**

- ❌ ORM (Gorm, Ent) - write raw SQL
- ❌ Web framework (Gin, Echo) - use `net/http`
- ❌ Validator libraries - write custom validation
- ❌ Serialization libraries - use `encoding/json`

### **Recommended Minimal Stack:**

```
Runtime: Go standard library
Database: pgx (low-level, high-performance PostgreSQL driver)
Auth: Custom JWT or minimal jwt library
Router: net/http or chi (very lightweight)
Validation: Custom functions
```

---

## **Summary: Your Action Plan**

**Immediate First Steps (This Week):**

1. ✅ Set up 2 databases (central + school)
2. ✅ Create migration files
3. ✅ Implement connection manager
4. ✅ Build auth system (login with tenant selection)
5. ✅ Implement tenant middleware
6. ✅ Create student CRUD with tenant isolation

**Next Steps (Next 2 Weeks):**

7. Teacher, classroom, course management
8. Grade system
9. Manager/admin panel
10. Basic reporting

**Future (After MVP):**

11. University database & features
12. Academy database & features
13. Advanced features (messaging, notifications, etc.)

---

Does this clarify the architecture? Should I dive deeper into any specific part like:

- The tenant middleware implementation strategy?
- The repository pattern with tenant filtering?
- The authentication flow in detail?
- Migration strategy across multiple databases?