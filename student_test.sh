
#!/bin/bash
# student_test.sh – Test all student CRUD endpoints as school_manager
# Usage: ./student_test.sh
# Requires: curl, jq

set -euo pipefail

# Configuration
BASE_URL="http://localhost:8080"
ENDPOINT="/school/students"

# Colors for output (optional)
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Global variables
TOKEN=""
STUDENT_ID=""
FIRST_NAME=""
LAST_NAME=""
NATIONAL_ID=""
PASSWORD=""
RANDOM_SUFFIX=""

# Helper: print success/failure
ok()   { echo -e "${GREEN}✅ $1${NC}"; }
fail() { echo -e "${RED}❌ $1${NC}"; exit 1; }

# Check prerequisites
check_prereqs() {
    if ! command -v jq &> /dev/null; then
        fail "jq is required but not installed."
    fi
}

# Login and set TOKEN
login() {
    echo "🔑 Logging in as school_manager (1111111111 / s111)..."
    local response
    response=$(curl -s -X POST "$BASE_URL/auth/login" \
        -H "Content-Type: application/json" \
        -d '{"national_id": "1111111111", "password": "s111"}')
    TOKEN=$(echo "$response" | jq -r '.token')
    if [ -z "$TOKEN" ] || [ "$TOKEN" = "null" ]; then
        fail "Login failed: $response"
    fi
    ok "Login successful"
}

# Generate random student data
generate_random() {
    RANDOM_SUFFIX=$(date +%s)
    FIRST_NAME="Test${RANDOM_SUFFIX}"
    LAST_NAME="User${RANDOM_SUFFIX}"
    NATIONAL_ID="TEST${RANDOM_SUFFIX}"
    PASSWORD="pass${RANDOM_SUFFIX}"
    echo "🎲 Random student: $FIRST_NAME $LAST_NAME (ID: $NATIONAL_ID)"
}

# Create a student, set STUDENT_ID
create_student() {
    echo "📝 Creating student..."
    local http_code body
    http_code=$(curl -s -w "%{http_code}" -o >(cat >&2) -X POST "$BASE_URL/api$ENDPOINT" \
        -H "Authorization: Bearer $TOKEN" \
        -H "X-Tenant-Context: 1" \
        -H "Content-Type: application/json" \
        -d "{
            \"first_name\": \"$FIRST_NAME\",
            \"last_name\": \"$LAST_NAME\",
            \"national_id\": \"$NATIONAL_ID\",
            \"password\": \"$PASSWORD\"
        }" 2>&1 > /dev/stdout)
    # Capture body from stdout
    body=$(cat)
    if [ "$http_code" -ne 201 ]; then
        fail "Create failed (HTTP $http_code): $body"
    fi
    STUDENT_ID=$(echo "$body" | jq -r '.id')
    ok "Created student with ID $STUDENT_ID"
}

# List all students and verify new student is present
list_students() {
    echo "📋 Listing all students..."
    local http_code body
    http_code=$(curl -s -w "%{http_code}" -o >(cat >&2) -X GET "$BASE_URL/api$ENDPOINT" \
        -H "Authorization: Bearer $TOKEN" \
        -H "X-Tenant-Context: 1" 2>&1 > /dev/stdout)
    body=$(cat)
    if [ "$http_code" -ne 200 ]; then
        fail "List failed (HTTP $http_code): $body"
    fi
    if echo "$body" | jq -e ".[] | select(.id == $STUDENT_ID)" > /dev/null; then
        ok "Found new student in list"
    else
        fail "New student not found in list"
    fi
}

# Get a single student by ID
get_student() {
    echo "🔍 Getting student $STUDENT_ID..."
    local http_code body
    http_code=$(curl -s -w "%{http_code}" -o >(cat >&2) -X GET "$BASE_URL/api$ENDPOINT/$STUDENT_ID" \
        -H "Authorization: Bearer $TOKEN" \
        -H "X-Tenant-Context: 1" 2>&1 > /dev/stdout)
    body=$(cat)
    if [ "$http_code" -ne 200 ]; then
        fail "Get failed (HTTP $http_code): $body"
    fi
    ok "Retrieved student"
}

# Update the student
update_student() {
    echo "✏️ Updating student $STUDENT_ID..."
    local http_code body
    local update_data="{\"first_name\":\"${FIRST_NAME}_updated\"}"
    http_code=$(curl -s -w "%{http_code}" -o >(cat >&2) -X PUT "$BASE_URL/api$ENDPOINT/$STUDENT_ID" \
        -H "Authorization: Bearer $TOKEN" \
        -H "X-Tenant-Context: 1" \
        -H "Content-Type: application/json" \
        -d "$update_data" 2>&1 > /dev/stdout)
    body=$(cat)
    if [ "$http_code" -ne 200 ]; then
        fail "Update failed (HTTP $http_code): $body"
    fi
    ok "Updated student"
}

# Delete the student
delete_student() {
    echo "🗑️ Deleting student $STUDENT_ID..."
    local http_code
    http_code=$(curl -s -w "%{http_code}" -X DELETE "$BASE_URL/api$ENDPOINT/$STUDENT_ID" \
        -H "Authorization: Bearer $TOKEN" \
        -H "X-Tenant-Context: 1" -o /dev/null)
    if [ "$http_code" -ne 204 ]; then
        fail "Delete failed (HTTP $http_code)"
    fi
    ok "Deleted student"
}

# Verify student no longer exists (should 404)
verify_deleted() {
    echo "🔎 Verifying deletion..."
    local http_code
    http_code=$(curl -s -w "%{http_code}" -X GET "$BASE_URL/api$ENDPOINT/$STUDENT_ID" \
        -H "Authorization: Bearer $TOKEN" \
        -H "X-Tenant-Context: 1" -o /dev/null)
    if [ "$http_code" -eq 404 ]; then
        ok "Student not found (expected 404)"
    else
        fail "Expected 404, got $http_code"
    fi
}

# ===== MAIN EXECUTION =====
# Comment out any lines to skip that test

main() {
    check_prereqs
    login
    generate_random
    create_student
    list_students
    get_student
    update_student
    delete_student
    verify_deleted
    echo -e "\n${GREEN}🎉 All tests passed!${NC}"
}

# Run main (or call individual functions for debugging)
main

# Example of selective testing (uncomment to use):
# check_prereqs
# login
# generate_random
# create_student
# list_students
# get_student
# update_student
# delete_student
# verify_deleted
