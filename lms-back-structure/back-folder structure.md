lms-backend/
│
├── cmd/
│   ├── api/
│   │   └── main.go                    # HTTP API server entry point
│   ├── worker/
│   │   └── main.go                    # Background jobs (notifications, reports)
│   └── migrate/
│       └── main.go                    # Database migration tool
│
├── internal/                          # Private application code
│   ├── domain/                        # Core business entities (no external deps)
│   │   ├── user/
│   │   │   ├── entity.go             # User, Student, Teacher, Personnel structs
│   │   │   ├── repository.go         # Interface definitions
│   │   │   └── service.go            # Business logic interface
│   │   ├── course/
│   │   │   ├── entity.go
│   │   │   ├── repository.go
│   │   │   └── service.go
│   │   ├── class/
│   │   │   ├── entity.go
│   │   │   ├── repository.go
│   │   │   └── service.go
│   │   ├── grade/
│   │   │   ├── entity.go
│   │   │   ├── repository.go
│   │   │   └── service.go
│   │   ├── attendance/
│   │   │   ├── entity.go
│   │   │   ├── repository.go
│   │   │   └── service.go
│   │   ├── message/
│   │   │   ├── entity.go
│   │   │   ├── repository.go
│   │   │   └── service.go
│   │   ├── notification/
│   │   │   ├── entity.go
│   │   │   ├── repository.go
│   │   │   └── service.go
│   │   └── enrollment/
│   │       ├── entity.go
│   │       ├── repository.go
│   │       └── service.go
│   │
│   ├── usecase/                       # Application business logic
│   │   ├── user/
│   │   │   ├── create_user.go
│   │   │   ├── update_user.go
│   │   │   ├── delete_user.go
│   │   │   └── list_users.go
│   │   ├── course/
│   │   │   ├── create_course.go
│   │   │   ├── unlock_course.go
│   │   │   └── assign_course.go
│   │   ├── class/
│   │   │   ├── create_class.go
│   │   │   ├── enroll_student.go
│   │   │   └── assign_teacher.go
│   │   ├── grade/
│   │   │   ├── submit_grade.go
│   │   │   └── calculate_final_grade.go
│   │   ├── attendance/
│   │   │   ├── mark_attendance.go
│   │   │   └── get_attendance_report.go
│   │   ├── message/
│   │   │   ├── send_message.go
│   │   │   └── get_conversation.go
│   │   └── notification/
│   │       ├── create_notification.go
│   │       └── send_notification.go
│   │
│   ├── infrastructure/                # External dependencies implementation
│   │   ├── database/
│   │   │   ├── postgres/             # PostgreSQL implementations
│   │   │   │   ├── user_repository.go
│   │   │   │   ├── course_repository.go
│   │   │   │   ├── class_repository.go
│   │   │   │   ├── grade_repository.go
│   │   │   │   ├── attendance_repository.go
│   │   │   │   ├── message_repository.go
│   │   │   │   └── notification_repository.go
│   │   │   └── connection.go
│   │   ├── cache/
│   │   │   ├── redis/                # Optional: for sessions, rate limiting
│   │   │   │   └── cache.go
│   │   │   └── memory/               # In-memory cache (no dependency)
│   │   │       └── cache.go
│   │   ├── queue/                    # For async jobs
│   │   │   ├── channel/              # Go channels (no dependency)
│   │   │   │   └── queue.go
│   │   │   └── database/             # DB-based queue (no dependency)
│   │   │       └── queue.go
│   │   └── storage/
│   │       ├── local/                # Local file storage
│   │       │   └── storage.go
│   │       └── interface.go
│   │
│   ├── delivery/                      # Delivery mechanisms
│   │   ├── http/
│   │   │   ├── handler/
│   │   │   │   ├── user_handler.go
│   │   │   │   ├── course_handler.go
│   │   │   │   ├── class_handler.go
│   │   │   │   ├── grade_handler.go
│   │   │   │   ├── attendance_handler.go
│   │   │   │   ├── message_handler.go
│   │   │   │   ├── notification_handler.go
│   │   │   │   └── report_handler.go
│   │   │   ├── middleware/
│   │   │   │   ├── auth.go
│   │   │   │   ├── cors.go
│   │   │   │   ├── logger.go
│   │   │   │   ├── rate_limit.go
│   │   │   │   └── recovery.go
│   │   │   ├── router.go
│   │   │   └── server.go
│   │   └── websocket/                # Real-time notifications, messaging
│   │       ├── hub.go
│   │       ├── client.go
│   │       └── handler.go
│   │
│   ├── pkg/                           # Internal shared packages
│   │   ├── auth/
│   │   │   ├── jwt.go                # JWT token generation/validation
│   │   │   ├── password.go           # Password hashing
│   │   │   └── session.go
│   │   ├── validator/
│   │   │   └── validator.go          # Input validation
│   │   ├── logger/
│   │   │   └── logger.go             # Structured logging
│   │   ├── errors/
│   │   │   └── errors.go             # Custom error types
│   │   ├── pagination/
│   │   │   └── pagination.go
│   │   ├── response/
│   │   │   └── response.go           # Standard API responses
│   │   └── utils/
│   │       ├── time.go
│   │       ├── string.go
│   │       └── crypto.go
│   │
│   └── config/
│       ├── config.go                  # Configuration structure
│       └── loader.go                  # Load from env/file
│
├── migrations/                        # Database migrations
│   ├── 001_create_users_table.sql
│   ├── 002_create_courses_table.sql
│   ├── 003_create_classes_table.sql
│   └── ...
│
├── scripts/                           # Utility scripts
│   ├── seed.sh
│   └── deploy.sh
│
├── test/                              # Integration tests
│   ├── integration/
│   └── e2e/
│
├── docs/                              # API documentation
│   ├── api/
│   └── architecture/
│
├── .env.example
├── .gitignore
├── Makefile                           # Build commands
├── go.mod
├── go.sum
└── README.md