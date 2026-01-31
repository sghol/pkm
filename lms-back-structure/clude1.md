Perfect! Let me create a clean, practical starting point that's maintainable without being overwhelming.

## Final Frontend Structure

```
lms-web/
├── index.html                      # Main entry point
├── serve.go                        # Development server
│
├── assets/
│   ├── images/
│   │   └── logo.png
│   └── fonts/
│
├── css/
│   ├── main.css                    # Global styles, variables, reset
│   ├── layout.css                  # Grid, containers, spacing
│   └── components.css              # Reusable component styles
│
├── templates/
│   ├── components/                 # Reusable UI pieces
│   │   ├── navbar.html
│   │   ├── sidebar.html
│   │   └── notification.html
│   │
│   └── pages/                      # Full page templates
│       ├── login.html
│       ├── register.html
│       ├── student-dashboard.html
│       ├── teacher-dashboard.html
│       └── manager-dashboard.html
│
└── js/
    ├── main.js                     # App entry point
    ├── config.js                   # Configuration
    │
    ├── router/
    │   └── router.js               # Client-side routing
    │
    ├── api/
    │   ├── client.js               # Base API client
    │   └── auth.js                 # Auth endpoints
    │
    ├── pages/
    │   ├── login.js                # Login page controller
    │   ├── student-dashboard.js    # Student dashboard controller
    │   ├── teacher-dashboard.js    # Teacher dashboard controller
    │   └── manager-dashboard.js    # Manager dashboard controller
    │
    ├── components/
    │   └── navbar.js               # Navbar behavior
    │
    └── utils/
        ├── storage.js              # localStorage wrapper
        ├── auth.js                 # Auth helpers
        └── templates.js            # Template loader with cache
```

**Total:** 6 folders, ~20 files to start. Clean and focused.

---

## Core Files - Let's Build Them

### 1. `index.html` - The Shell

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>LMS - Learning Management System</title>
    
    <!-- Stylesheets -->
    <link rel="stylesheet" href="/css/main.css">
    <link rel="stylesheet" href="/css/layout.css">
    <link rel="stylesheet" href="/css/components.css">
</head>
<body>
    <!-- Main application container -->
    <div id="app">
        <div class="loading">Loading...</div>
    </div>
    
    <!-- Main application script -->
    <script type="module" src="/js/main.js"></script>
</body>
</html>
```

---

### 2. `js/config.js` - Configuration

```javascript
// Configuration - Single source of truth
const config = {
    // API Configuration
    API_BASE_URL: 'http://localhost:8080/api/v1',
    
    // Storage Keys
    ACCESS_TOKEN_KEY: 'access_token',
    USER_KEY: 'user_data',
    
    // Token Settings
    TOKEN_REFRESH_INTERVAL: 14 * 60 * 1000, // 14 minutes (refresh before 15min expiry)
    
    // App Settings
    ITEMS_PER_PAGE: 20,
};

export default config;
```

---

### 3. `js/utils/storage.js` - localStorage Wrapper

```javascript
// Simple localStorage wrapper with error handling
export const storage = {
    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            console.error('Storage set error:', error);
        }
    },
    
    get(key) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : null;
        } catch (error) {
            console.error('Storage get error:', error);
            return null;
        }
    },
    
    remove(key) {
        localStorage.removeItem(key);
    },
    
    clear() {
        localStorage.clear();
    }
};
```

---

### 4. `js/utils/templates.js` - Template Loader

```javascript
// Template loader with caching
const cache = {};

export async function loadTemplate(path) {
    // Return from cache if available
    if (cache[path]) {
        return cache[path];
    }
    
    try {
        const response = await fetch(`/templates/${path}`);
        
        if (!response.ok) {
            throw new Error(`Template not found: ${path}`);
        }
        
        const html = await response.text();
        cache[path] = html;
        return html;
        
    } catch (error) {
        console.error('Template loading error:', error);
        return '<div class="error">Failed to load page</div>';
    }
}

// Clear cache if needed (useful during development)
export function clearTemplateCache() {
    Object.keys(cache).forEach(key => delete cache[key]);
}
```

---

### 5. `js/utils/auth.js` - Auth Helpers

```javascript
// Authentication utility functions
import { storage } from './storage.js';
import config from '../config.js';

export const auth = {
    // Check if user is logged in
    isAuthenticated() {
        return !!storage.get(config.ACCESS_TOKEN_KEY);
    },
    
    // Get current user data
    getCurrentUser() {
        return storage.get(config.USER_KEY);
    },
    
    // Get user role
    getUserRole() {
        const user = this.getCurrentUser();
        return user ? user.role : null;
    },
    
    // Check if user has specific role
    hasRole(role) {
        return this.getUserRole() === role;
    },
    
    // Clear auth data
    clearAuth() {
        storage.remove(config.ACCESS_TOKEN_KEY);
        storage.remove(config.USER_KEY);
    }
};
```

---

### 6. `js/api/client.js` - Base API Client

```javascript
// Base API client with authentication
import config from '../config.js';
import { storage } from '../utils/storage.js';

class APIClient {
    constructor(baseURL) {
        this.baseURL = baseURL;
    }
    
    async request(endpoint, options = {}) {
        const token = storage.get(config.ACCESS_TOKEN_KEY);
        
        const requestConfig = {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...(token && { 'Authorization': `Bearer ${token}` }),
                ...options.headers
            }
        };
        
        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, requestConfig);
            
            // Handle 401 - token expired
            if (response.status === 401) {
                const refreshed = await this.refreshToken();
                if (refreshed) {
                    // Retry with new token
                    return this.request(endpoint, options);
                } else {
                    // Redirect to login
                    window.location.href = '/login';
                    return null;
                }
            }
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'Request failed');
            }
            
            return data;
            
        } catch (error) {
            console.error('API error:', error);
            throw error;
        }
    }
    
    async refreshToken() {
        try {
            const response = await fetch(`${this.baseURL}/auth/refresh`, {
                method: 'POST',
                credentials: 'include'
            });
            
            if (response.ok) {
                const data = await response.json();
                storage.set(config.ACCESS_TOKEN_KEY, data.access_token);
                return true;
            }
            return false;
        } catch (error) {
            console.error('Token refresh failed:', error);
            return false;
        }
    }
    
    get(endpoint) {
        return this.request(endpoint, { method: 'GET' });
    }
    
    post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }
    
    put(endpoint, data) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }
    
    delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }
}

const apiClient = new APIClient(config.API_BASE_URL);

export default apiClient;
```

---

### 7. `js/api/auth.js` - Auth API

```javascript
// Authentication API calls
import apiClient from './client.js';
import { storage } from '../utils/storage.js';
import config from '../config.js';

export const authAPI = {
    async login(email, password) {
        const data = await apiClient.post('/auth/login', { email, password });
        
        // Store tokens and user data
        storage.set(config.ACCESS_TOKEN_KEY, data.access_token);
        storage.set(config.USER_KEY, data.user);
        
        return data;
    },
    
    async register(userData) {
        return await apiClient.post('/auth/register', userData);
    },
    
    async logout() {
        try {
            await apiClient.post('/auth/logout');
        } finally {
            storage.clear();
        }
    }
};
```

---

### 8. `js/router/router.js` - Client-side Router

```javascript
// Simple client-side router
class Router {
    constructor() {
        this.routes = {};
        this.currentPage = null;
        
        // Listen for back/forward buttons
        window.addEventListener('popstate', () => this.handleRoute());
        
        // Intercept link clicks
        document.addEventListener('click', (e) => {
            if (e.target.matches('[data-link]')) {
                e.preventDefault();
                this.navigate(e.target.getAttribute('href'));
            }
        });
    }
    
    register(path, handler) {
        this.routes[path] = handler;
    }
    
    navigate(path) {
        history.pushState(null, null, path);
        this.handleRoute();
    }
    
    async handleRoute() {
        const path = window.location.pathname;
        const handler = this.routes[path] || this.routes['/404'];
        
        if (handler) {
            const app = document.getElementById('app');
            
            // Cleanup previous page
            if (this.currentPage && this.currentPage.cleanup) {
                this.currentPage.cleanup();
            }
            
            // Load new page
            this.currentPage = await handler();
            app.innerHTML = await this.currentPage.render();
            
            // Initialize new page
            if (this.currentPage.mount) {
                this.currentPage.mount();
            }
        }
    }
    
    start() {
        this.handleRoute();
    }
}

const router = new Router();

export default router;
```

---

### 9. `templates/pages/login.html` - Login Template

```html
<div class="page-container">
    <div class="auth-card">
        <div class="auth-header">
            <h1>Welcome Back</h1>
            <p>Login to your LMS account</p>
        </div>
        
        <form id="login-form" class="auth-form">
            <div class="form-group">
                <label for="email">Email Address</label>
                <input 
                    type="email" 
                    id="email" 
                    name="email" 
                    placeholder="you@example.com"
                    required 
                    autocomplete="email"
                >
            </div>
            
            <div class="form-group">
                <label for="password">Password</label>
                <input 
                    type="password" 
                    id="password" 
                    name="password" 
                    placeholder="Enter your password"
                    required
                    autocomplete="current-password"
                >
            </div>
            
            <div id="error-message" class="error-message hidden"></div>
            
            <button type="submit" class="btn btn-primary btn-block">
                Login
            </button>
        </form>
        
        <div class="auth-footer">
            <p>Don't have an account? <a href="/register" data-link>Register here</a></p>
        </div>
    </div>
</div>
```

---

### 10. `js/pages/login.js` - Login Controller

```javascript
// Login page controller
import { loadTemplate } from '../utils/templates.js';
import { authAPI } from '../api/auth.js';
import router from '../router/router.js';

export default function LoginPage() {
    return {
        async render() {
            return await loadTemplate('pages/login.html');
        },
        
        mount() {
            const form = document.getElementById('login-form');
            const errorDiv = document.getElementById('error-message');
            
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                
                // Get form data
                const email = document.getElementById('email').value;
                const password = document.getElementById('password').value;
                
                // Hide previous errors
                errorDiv.classList.add('hidden');
                
                try {
                    // Call API
                    const data = await authAPI.login(email, password);
                    
                    // Redirect based on role
                    const role = data.user.role;
                    if (role === 'student') {
                        router.navigate('/student/dashboard');
                    } else if (role === 'teacher') {
                        router.navigate('/teacher/dashboard');
                    } else if (role === 'manager') {
                        router.navigate('/manager/dashboard');
                    }
                    
                } catch (error) {
                    // Show error message
                    errorDiv.textContent = error.message || 'Login failed. Please try again.';
                    errorDiv.classList.remove('hidden');
                }
            });
        },
        
        cleanup() {
            // Clean up if needed
        }
    };
}
```

---

### 11. `templates/pages/student-dashboard.html` - Dashboard Template

```html
<div class="dashboard-layout">
    <!-- Sidebar -->
    <aside class="sidebar">
        <div class="sidebar-header">
            <h2>LMS</h2>
        </div>
        
        <nav class="sidebar-nav">
            <a href="/student/dashboard" data-link class="nav-item active">
                Dashboard
            </a>
            <a href="/student/grades" data-link class="nav-item">
                Grades
            </a>
            <a href="/student/courses" data-link class="nav-item">
                Courses
            </a>
            <a href="/student/messages" data-link class="nav-item">
                Messages
            </a>
        </nav>
        
        <div class="sidebar-footer">
            <button id="logout-btn" class="btn btn-secondary btn-block">
                Logout
            </button>
        </div>
    </aside>
    
    <!-- Main Content -->
    <main class="main-content">
        <header class="page-header">
            <h1>Dashboard</h1>
            <div class="user-info">
                <span id="user-name"></span>
                <span class="user-role">Student</span>
            </div>
        </header>
        
        <div class="content-area">
            <!-- Dashboard content will be loaded here -->
            <div class="card-grid">
                <div class="card">
                    <h3>My Courses</h3>
                    <p class="stat">5 Active</p>
                </div>
                
                <div class="card">
                    <h3>Current GPA</h3>
                    <p class="stat" id="gpa-display">Loading...</p>
                </div>
                
                <div class="card">
                    <h3>Messages</h3>
                    <p class="stat" id="message-count">Loading...</p>
                </div>
            </div>
            
            <div class="recent-activity">
                <h2>Recent Activity</h2>
                <div id="activity-list">
                    <!-- Activity items will be loaded here -->
                </div>
            </div>
        </div>
    </main>
</div>
```

---

### 12. `js/pages/student-dashboard.js` - Dashboard Controller

```javascript
// Student dashboard controller
import { loadTemplate } from '../utils/templates.js';
import { authAPI } from '../api/auth.js';
import { auth } from '../utils/auth.js';
import router from '../router/router.js';

export default function StudentDashboard() {
    return {
        async render() {
            return await loadTemplate('pages/student-dashboard.html');
        },
        
        mount() {
            // Display user name
            const user = auth.getCurrentUser();
            document.getElementById('user-name').textContent = `${user.first_name} ${user.last_name}`;
            
            // Load dashboard data
            this.loadDashboardData();
            
            // Logout button
            document.getElementById('logout-btn').addEventListener('click', async () => {
                await authAPI.logout();
                router.navigate('/login');
            });
        },
        
        async loadDashboardData() {
            // TODO: Load actual data from API
            // For now, just display placeholder
            document.getElementById('gpa-display').textContent = '3.75';
            document.getElementById('message-count').textContent = '3 Unread';
        },
        
        cleanup() {
            // Clean up event listeners if needed
        }
    };
}
```

---

### 13. `js/main.js` - Application Entry Point

```javascript
// Main application entry point
import router from './router/router.js';
import { auth } from './utils/auth.js';

// Import pages
import LoginPage from './pages/login.js';
import StudentDashboard from './pages/student-dashboard.js';
import TeacherDashboard from './pages/teacher-dashboard.js';
import ManagerDashboard from './pages/manager-dashboard.js';

// Auth middleware
function requireAuth(pageHandler) {
    return () => {
        if (!auth.isAuthenticated()) {
            router.navigate('/login');
            return null;
        }
        return pageHandler();
    };
}

// Role middleware
function requireRole(allowedRoles, pageHandler) {
    return () => {
        if (!auth.isAuthenticated()) {
            router.navigate('/login');
            return null;
        }
        
        const userRole = auth.getUserRole();
        if (!allowedRoles.includes(userRole)) {
            router.navigate('/login');
            return null;
        }
        
        return pageHandler();
    };
}

// Register routes
router.register('/', () => {
    // Redirect to appropriate dashboard if logged in
    if (auth.isAuthenticated()) {
        const role = auth.getUserRole();
        if (role === 'student') {
            router.navigate('/student/dashboard');
        } else if (role === 'teacher') {
            router.navigate('/teacher/dashboard');
        } else if (role === 'manager') {
            router.navigate('/manager/dashboard');
        }
    } else {
        router.navigate('/login');
    }
    return null;
});

router.register('/login', LoginPage);

router.register('/student/dashboard', 
    requireAuth(requireRole(['student'], StudentDashboard))
);

router.register('/teacher/dashboard', 
    requireAuth(requireRole(['teacher'], TeacherDashboard))
);

router.register('/manager/dashboard', 
    requireAuth(requireRole(['manager'], ManagerDashboard))
);

// 404 page
router.register('/404', () => ({
    render: () => '<div class="error-page"><h1>404 - Page Not Found</h1></div>'
}));

// Start the application
router.start();
```

---

### 14. `css/main.css` - Global Styles

```css
/* CSS Reset and Global Styles */
*,
*::before,
*::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
}

:root {
    /* Colors */
    --color-primary: #3b82f6;
    --color-primary-dark: #2563eb;
    --color-success: #10b981;
    --color-danger: #ef4444;
    --color-warning: #f59e0b;
    
    /* Backgrounds */
    --bg-page: #f9fafb;
    --bg-card: #ffffff;
    --bg-sidebar: #1f2937;
    
    /* Text */
    --text-primary: #111827;
    --text-secondary: #6b7280;
    --text-light: #ffffff;
    
    /* Borders */
    --border-color: #e5e7eb;
    --border-radius: 0.5rem;
    
    /* Spacing */
    --spacing-xs: 0.25rem;
    --spacing-sm: 0.5rem;
    --spacing-md: 1rem;
    --spacing-lg: 1.5rem;
    --spacing-xl: 2rem;
    
    /* Shadows */
    --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
    --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
}

body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
    line-height: 1.6;
    color: var(--text-primary);
    background-color: var(--bg-page);
}

a {
    color: var(--color-primary);
    text-decoration: none;
}

a:hover {
    text-decoration: underline;
}

/* Utility Classes */
.hidden {
    display: none !important;
}

.loading {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 100vh;
    font-size: 1.25rem;
    color: var(--text-secondary);
}

.error-message {
    padding: var(--spacing-md);
    margin-bottom: var(--spacing-md);
    background-color: #fee2e2;
    color: var(--color-danger);
    border-radius: var(--border-radius);
    font-size: 0.875rem;
}
```

---

### 15. `css/layout.css` - Layout Styles

```css
/* Layout Styles */

/* Page Container */
.page-container {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--spacing-lg);
}

/* Dashboard Layout */
.dashboard-layout {
    display: grid;
    grid-template-columns: 250px 1fr;
    min-height: 100vh;
}

/* Sidebar */
.sidebar {
    background-color: var(--bg-sidebar);
    color: var(--text-light);
    display: flex;
    flex-direction: column;
}

.sidebar-header {
    padding: var(--spacing-lg);
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.sidebar-header h2 {
    font-size: 1.5rem;
    font-weight: 600;
}

.sidebar-nav {
    flex: 1;
    padding: var(--spacing-md);
}

.nav-item {
    display: block;
    padding: var(--spacing-md);
    color: var(--text-light);
    border-radius: var(--border-radius);
    margin-bottom: var(--spacing-sm);
    transition: background-color 0.2s;
}

.nav-item:hover {
    background-color: rgba(255, 255, 255, 0.1);
    text-decoration: none;
}

.nav-item.active {
    background-color: var(--color-primary);
}

.sidebar-footer {
    padding: var(--spacing-md);
    border-top: 1px solid rgba(255, 255, 255, 0.1);
}

/* Main Content */
.main-content {
    background-color: var(--bg-page);
    overflow-y: auto;
}

.page-header {
    background-color: var(--bg-card);
    padding: var(--spacing-lg);
    border-bottom: 1px solid var(--border-color);
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.page-header h1 {
    font-size: 1.875rem;
    font-weight: 600;
}

.user-info {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
}

.user-role {
    font-size: 0.875rem;
    color: var(--text-secondary);
}

.content-area {
    padding: var(--spacing-xl);
}

/* Card Grid */
.card-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    gap: var(--spacing-lg);
    margin-bottom: var(--spacing-xl);
}

.card {
    background-color: var(--bg-card);
    padding: var(--spacing-lg);
    border-radius: var(--border-radius);
    box-shadow: var(--shadow-md);
}

.card h3 {
    font-size: 1rem;
    color: var(--text-secondary);
    margin-bottom: var(--spacing-sm);
}

.stat {
    font-size: 2rem;
    font-weight: 600;
    color: var(--color-primary);
}

/* Recent Activity */
.recent-activity {
    background-color: var(--bg-card);
    padding: var(--spacing-lg);
    border-radius: var(--border-radius);
    box-shadow: var(--shadow-md);
}

.recent-activity h2 {
    font-size: 1.25rem;
    margin-bottom: var(--spacing-md);
}
```

---

### 16. `css/components.css` - Component Styles

```css
/* Component Styles */

/* Auth Card */
.auth-card {
    background-color: var(--bg-card);
    padding: var(--spacing-xl);
    border-radius: var(--border-radius);
    box-shadow: var(--shadow-lg);
    width: 100%;
    max-width: 400px;
}

.auth-header {
    text-align: center;
    margin-bottom: var(--spacing-xl);
}

.auth-header h1 {
    font-size: 1.875rem;
    margin-bottom: var(--spacing-sm);
}

.auth-header p {
    color: var(--text-secondary);
}

.auth-footer {
    text-align: center;
    margin-top: var(--spacing-lg);
    color: var(--text-secondary);
}

/* Forms */
.auth-form {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-lg);
}

.form-group {
    display: flex;
    flex-direction: column;
}

.form-group label {
    margin-bottom: var(--spacing-sm);
    font-weight: 500;
    color: var(--text-primary);
}

.form-group input {
    padding: var(--spacing-md);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius);
    font-size: 1rem;
    transition: border-color 0.2s;
}

.form-group input:focus {
    outline: none;
    border-color: var(--color-primary);
}

/* Buttons */
.btn {
    padding: var(--spacing-md) var(--spacing-lg);
    border: none;
    border-radius: var(--border-radius);
    font-size: 1rem;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 0.2s;
}

.btn-primary {
    background-color: var(--color-primary);
    color: var(--text-light);
}

.btn-primary:hover {
    background-color: var(--color-primary-dark);
}

.btn-secondary {
    background-color: var(--text-secondary);
    color: var(--text-light);
}

.btn-secondary:hover {
    background-color: #4b5563;
}

.btn-block {
    width: 100%;
}
```

---

### 17. `serve.go` - Development Server

```go
package main

import (
    "fmt"
    "log"
    "net/http"
)

func main() {
    // Serve static files
    fs := http.FileServer(http.Dir("."))
    
    // Handle all routes - serve index.html for SPA routing
    http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
        // Serve actual files (CSS, JS, templates, assets)
        if r.URL.Path == "/" || 
           r.URL.Path == "/login" || 
           r.URL.Path == "/register" ||
           r.URL.Path == "/student/dashboard" ||
           r.URL.Path == "/teacher/dashboard" ||
           r.URL.Path == "/manager/dashboard" {
            http.ServeFile(w, r, "index.html")
        } else {
            fs.ServeHTTP(w, r)
        }
    })
    
    fmt.Println("Frontend server running on http://localhost:3000")
    log.Fatal(http.ListenAndServe(":3000", nil))
}
```

---

## How to Use This Structure

### 1. Create the folder structure:

```bash
mkdir -p lms-web/{assets/{images,fonts},css,templates/{components,pages},js/{router,api,pages,components,utils}}
```

### 2. Add the files I provided above

### 3. Run the development server:

```bash
cd lms-web
go run serve.go
```

### 4. Open browser:

```
http://localhost:3000
```

---

## How to Add New Pages

**Step 1:** Create HTML template
```bash
# templates/pages/grades.html
```

**Step 2:** Create page controller
```bash
# js/pages/grades.js
```

**Step 3:** Register route in `main.js`
```javascript
import GradesPage from './pages/grades.js';
router.register('/student/grades', requireAuth(requireRole(['student'], GradesPage)));
```

Done! That's the pattern for every new page.

---

## Summary

**What you have:**
- ✅ Clean folder structure (6 folders, ~20 files)
- ✅ HTML templates separate from JavaScript
- ✅ Reusable API client with auth
- ✅ Simple routing system
- ✅ Auth middleware for protected pages
- ✅ Role-based access control
- ✅ Template caching for performance
- ✅ Ready to build more features

**Next steps:**
1. Build your Go backend
2. Connect this frontend to real API
3. Add more pages following the same pattern

Would you like me to explain any part in more detail, or should we move to the backend structure next?

Perfect! Let me create a clean, practical starting point that's maintainable without being overwhelming.

## Final Frontend Structure

```
lms-web/
├── index.html                      # Main entry point
├── serve.go                        # Development server
│
├── assets/
│   ├── images/
│   │   └── logo.png
│   └── fonts/
│
├── css/
│   ├── main.css                    # Global styles, variables, reset
│   ├── layout.css                  # Grid, containers, spacing
│   └── components.css              # Reusable component styles
│
├── templates/
│   ├── components/                 # Reusable UI pieces
│   │   ├── navbar.html
│   │   ├── sidebar.html
│   │   └── notification.html
│   │
│   └── pages/                      # Full page templates
│       ├── login.html
│       ├── register.html
│       ├── student-dashboard.html
│       ├── teacher-dashboard.html
│       └── manager-dashboard.html
│
└── js/
    ├── main.js                     # App entry point
    ├── config.js                   # Configuration
    │
    ├── router/
    │   └── router.js               # Client-side routing
    │
    ├── api/
    │   ├── client.js               # Base API client
    │   └── auth.js                 # Auth endpoints
    │
    ├── pages/
    │   ├── login.js                # Login page controller
    │   ├── student-dashboard.js    # Student dashboard controller
    │   ├── teacher-dashboard.js    # Teacher dashboard controller
    │   └── manager-dashboard.js    # Manager dashboard controller
    │
    ├── components/
    │   └── navbar.js               # Navbar behavior
    │
    └── utils/
        ├── storage.js              # localStorage wrapper
        ├── auth.js                 # Auth helpers
        └── templates.js            # Template loader with cache
```

**Total:** 6 folders, ~20 files to start. Clean and focused.

---

## Core Files - Let's Build Them

### 1. `index.html` - The Shell

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>LMS - Learning Management System</title>
    
    <!-- Stylesheets -->
    <link rel="stylesheet" href="/css/main.css">
    <link rel="stylesheet" href="/css/layout.css">
    <link rel="stylesheet" href="/css/components.css">
</head>
<body>
    <!-- Main application container -->
    <div id="app">
        <div class="loading">Loading...</div>
    </div>
    
    <!-- Main application script -->
    <script type="module" src="/js/main.js"></script>
</body>
</html>
```

---

### 2. `js/config.js` - Configuration

```javascript
// Configuration - Single source of truth
const config = {
    // API Configuration
    API_BASE_URL: 'http://localhost:8080/api/v1',
    
    // Storage Keys
    ACCESS_TOKEN_KEY: 'access_token',
    USER_KEY: 'user_data',
    
    // Token Settings
    TOKEN_REFRESH_INTERVAL: 14 * 60 * 1000, // 14 minutes (refresh before 15min expiry)
    
    // App Settings
    ITEMS_PER_PAGE: 20,
};

export default config;
```

---

### 3. `js/utils/storage.js` - localStorage Wrapper

```javascript
// Simple localStorage wrapper with error handling
export const storage = {
    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            console.error('Storage set error:', error);
        }
    },
    
    get(key) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : null;
        } catch (error) {
            console.error('Storage get error:', error);
            return null;
        }
    },
    
    remove(key) {
        localStorage.removeItem(key);
    },
    
    clear() {
        localStorage.clear();
    }
};
```

---

### 4. `js/utils/templates.js` - Template Loader

```javascript
// Template loader with caching
const cache = {};

export async function loadTemplate(path) {
    // Return from cache if available
    if (cache[path]) {
        return cache[path];
    }
    
    try {
        const response = await fetch(`/templates/${path}`);
        
        if (!response.ok) {
            throw new Error(`Template not found: ${path}`);
        }
        
        const html = await response.text();
        cache[path] = html;
        return html;
        
    } catch (error) {
        console.error('Template loading error:', error);
        return '<div class="error">Failed to load page</div>';
    }
}

// Clear cache if needed (useful during development)
export function clearTemplateCache() {
    Object.keys(cache).forEach(key => delete cache[key]);
}
```

---

### 5. `js/utils/auth.js` - Auth Helpers

```javascript
// Authentication utility functions
import { storage } from './storage.js';
import config from '../config.js';

export const auth = {
    // Check if user is logged in
    isAuthenticated() {
        return !!storage.get(config.ACCESS_TOKEN_KEY);
    },
    
    // Get current user data
    getCurrentUser() {
        return storage.get(config.USER_KEY);
    },
    
    // Get user role
    getUserRole() {
        const user = this.getCurrentUser();
        return user ? user.role : null;
    },
    
    // Check if user has specific role
    hasRole(role) {
        return this.getUserRole() === role;
    },
    
    // Clear auth data
    clearAuth() {
        storage.remove(config.ACCESS_TOKEN_KEY);
        storage.remove(config.USER_KEY);
    }
};
```

---

### 6. `js/api/client.js` - Base API Client

```javascript
// Base API client with authentication
import config from '../config.js';
import { storage } from '../utils/storage.js';

class APIClient {
    constructor(baseURL) {
        this.baseURL = baseURL;
    }
    
    async request(endpoint, options = {}) {
        const token = storage.get(config.ACCESS_TOKEN_KEY);
        
        const requestConfig = {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...(token && { 'Authorization': `Bearer ${token}` }),
                ...options.headers
            }
        };
        
        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, requestConfig);
            
            // Handle 401 - token expired
            if (response.status === 401) {
                const refreshed = await this.refreshToken();
                if (refreshed) {
                    // Retry with new token
                    return this.request(endpoint, options);
                } else {
                    // Redirect to login
                    window.location.href = '/login';
                    return null;
                }
            }
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'Request failed');
            }
            
            return data;
            
        } catch (error) {
            console.error('API error:', error);
            throw error;
        }
    }
    
    async refreshToken() {
        try {
            const response = await fetch(`${this.baseURL}/auth/refresh`, {
                method: 'POST',
                credentials: 'include'
            });
            
            if (response.ok) {
                const data = await response.json();
                storage.set(config.ACCESS_TOKEN_KEY, data.access_token);
                return true;
            }
            return false;
        } catch (error) {
            console.error('Token refresh failed:', error);
            return false;
        }
    }
    
    get(endpoint) {
        return this.request(endpoint, { method: 'GET' });
    }
    
    post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }
    
    put(endpoint, data) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }
    
    delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }
}

const apiClient = new APIClient(config.API_BASE_URL);

export default apiClient;
```

---

### 7. `js/api/auth.js` - Auth API

```javascript
// Authentication API calls
import apiClient from './client.js';
import { storage } from '../utils/storage.js';
import config from '../config.js';

export const authAPI = {
    async login(email, password) {
        const data = await apiClient.post('/auth/login', { email, password });
        
        // Store tokens and user data
        storage.set(config.ACCESS_TOKEN_KEY, data.access_token);
        storage.set(config.USER_KEY, data.user);
        
        return data;
    },
    
    async register(userData) {
        return await apiClient.post('/auth/register', userData);
    },
    
    async logout() {
        try {
            await apiClient.post('/auth/logout');
        } finally {
            storage.clear();
        }
    }
};
```

---

### 8. `js/router/router.js` - Client-side Router

```javascript
// Simple client-side router
class Router {
    constructor() {
        this.routes = {};
        this.currentPage = null;
        
        // Listen for back/forward buttons
        window.addEventListener('popstate', () => this.handleRoute());
        
        // Intercept link clicks
        document.addEventListener('click', (e) => {
            if (e.target.matches('[data-link]')) {
                e.preventDefault();
                this.navigate(e.target.getAttribute('href'));
            }
        });
    }
    
    register(path, handler) {
        this.routes[path] = handler;
    }
    
    navigate(path) {
        history.pushState(null, null, path);
        this.handleRoute();
    }
    
    async handleRoute() {
        const path = window.location.pathname;
        const handler = this.routes[path] || this.routes['/404'];
        
        if (handler) {
            const app = document.getElementById('app');
            
            // Cleanup previous page
            if (this.currentPage && this.currentPage.cleanup) {
                this.currentPage.cleanup();
            }
            
            // Load new page
            this.currentPage = await handler();
            app.innerHTML = await this.currentPage.render();
            
            // Initialize new page
            if (this.currentPage.mount) {
                this.currentPage.mount();
            }
        }
    }
    
    start() {
        this.handleRoute();
    }
}

const router = new Router();

export default router;
```

---

### 9. `templates/pages/login.html` - Login Template

```html
<div class="page-container">
    <div class="auth-card">
        <div class="auth-header">
            <h1>Welcome Back</h1>
            <p>Login to your LMS account</p>
        </div>
        
        <form id="login-form" class="auth-form">
            <div class="form-group">
                <label for="email">Email Address</label>
                <input 
                    type="email" 
                    id="email" 
                    name="email" 
                    placeholder="you@example.com"
                    required 
                    autocomplete="email"
                >
            </div>
            
            <div class="form-group">
                <label for="password">Password</label>
                <input 
                    type="password" 
                    id="password" 
                    name="password" 
                    placeholder="Enter your password"
                    required
                    autocomplete="current-password"
                >
            </div>
            
            <div id="error-message" class="error-message hidden"></div>
            
            <button type="submit" class="btn btn-primary btn-block">
                Login
            </button>
        </form>
        
        <div class="auth-footer">
            <p>Don't have an account? <a href="/register" data-link>Register here</a></p>
        </div>
    </div>
</div>
```

---

### 10. `js/pages/login.js` - Login Controller

```javascript
// Login page controller
import { loadTemplate } from '../utils/templates.js';
import { authAPI } from '../api/auth.js';
import router from '../router/router.js';

export default function LoginPage() {
    return {
        async render() {
            return await loadTemplate('pages/login.html');
        },
        
        mount() {
            const form = document.getElementById('login-form');
            const errorDiv = document.getElementById('error-message');
            
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                
                // Get form data
                const email = document.getElementById('email').value;
                const password = document.getElementById('password').value;
                
                // Hide previous errors
                errorDiv.classList.add('hidden');
                
                try {
                    // Call API
                    const data = await authAPI.login(email, password);
                    
                    // Redirect based on role
                    const role = data.user.role;
                    if (role === 'student') {
                        router.navigate('/student/dashboard');
                    } else if (role === 'teacher') {
                        router.navigate('/teacher/dashboard');
                    } else if (role === 'manager') {
                        router.navigate('/manager/dashboard');
                    }
                    
                } catch (error) {
                    // Show error message
                    errorDiv.textContent = error.message || 'Login failed. Please try again.';
                    errorDiv.classList.remove('hidden');
                }
            });
        },
        
        cleanup() {
            // Clean up if needed
        }
    };
}
```

---

### 11. `templates/pages/student-dashboard.html` - Dashboard Template

```html
<div class="dashboard-layout">
    <!-- Sidebar -->
    <aside class="sidebar">
        <div class="sidebar-header">
            <h2>LMS</h2>
        </div>
        
        <nav class="sidebar-nav">
            <a href="/student/dashboard" data-link class="nav-item active">
                Dashboard
            </a>
            <a href="/student/grades" data-link class="nav-item">
                Grades
            </a>
            <a href="/student/courses" data-link class="nav-item">
                Courses
            </a>
            <a href="/student/messages" data-link class="nav-item">
                Messages
            </a>
        </nav>
        
        <div class="sidebar-footer">
            <button id="logout-btn" class="btn btn-secondary btn-block">
                Logout
            </button>
        </div>
    </aside>
    
    <!-- Main Content -->
    <main class="main-content">
        <header class="page-header">
            <h1>Dashboard</h1>
            <div class="user-info">
                <span id="user-name"></span>
                <span class="user-role">Student</span>
            </div>
        </header>
        
        <div class="content-area">
            <!-- Dashboard content will be loaded here -->
            <div class="card-grid">
                <div class="card">
                    <h3>My Courses</h3>
                    <p class="stat">5 Active</p>
                </div>
                
                <div class="card">
                    <h3>Current GPA</h3>
                    <p class="stat" id="gpa-display">Loading...</p>
                </div>
                
                <div class="card">
                    <h3>Messages</h3>
                    <p class="stat" id="message-count">Loading...</p>
                </div>
            </div>
            
            <div class="recent-activity">
                <h2>Recent Activity</h2>
                <div id="activity-list">
                    <!-- Activity items will be loaded here -->
                </div>
            </div>
        </div>
    </main>
</div>
```

---

### 12. `js/pages/student-dashboard.js` - Dashboard Controller

```javascript
// Student dashboard controller
import { loadTemplate } from '../utils/templates.js';
import { authAPI } from '../api/auth.js';
import { auth } from '../utils/auth.js';
import router from '../router/router.js';

export default function StudentDashboard() {
    return {
        async render() {
            return await loadTemplate('pages/student-dashboard.html');
        },
        
        mount() {
            // Display user name
            const user = auth.getCurrentUser();
            document.getElementById('user-name').textContent = `${user.first_name} ${user.last_name}`;
            
            // Load dashboard data
            this.loadDashboardData();
            
            // Logout button
            document.getElementById('logout-btn').addEventListener('click', async () => {
                await authAPI.logout();
                router.navigate('/login');
            });
        },
        
        async loadDashboardData() {
            // TODO: Load actual data from API
            // For now, just display placeholder
            document.getElementById('gpa-display').textContent = '3.75';
            document.getElementById('message-count').textContent = '3 Unread';
        },
        
        cleanup() {
            // Clean up event listeners if needed
        }
    };
}
```

---

### 13. `js/main.js` - Application Entry Point

```javascript
// Main application entry point
import router from './router/router.js';
import { auth } from './utils/auth.js';

// Import pages
import LoginPage from './pages/login.js';
import StudentDashboard from './pages/student-dashboard.js';
import TeacherDashboard from './pages/teacher-dashboard.js';
import ManagerDashboard from './pages/manager-dashboard.js';

// Auth middleware
function requireAuth(pageHandler) {
    return () => {
        if (!auth.isAuthenticated()) {
            router.navigate('/login');
            return null;
        }
        return pageHandler();
    };
}

// Role middleware
function requireRole(allowedRoles, pageHandler) {
    return () => {
        if (!auth.isAuthenticated()) {
            router.navigate('/login');
            return null;
        }
        
        const userRole = auth.getUserRole();
        if (!allowedRoles.includes(userRole)) {
            router.navigate('/login');
            return null;
        }
        
        return pageHandler();
    };
}

// Register routes
router.register('/', () => {
    // Redirect to appropriate dashboard if logged in
    if (auth.isAuthenticated()) {
        const role = auth.getUserRole();
        if (role === 'student') {
            router.navigate('/student/dashboard');
        } else if (role === 'teacher') {
            router.navigate('/teacher/dashboard');
        } else if (role === 'manager') {
            router.navigate('/manager/dashboard');
        }
    } else {
        router.navigate('/login');
    }
    return null;
});

router.register('/login', LoginPage);

router.register('/student/dashboard', 
    requireAuth(requireRole(['student'], StudentDashboard))
);

router.register('/teacher/dashboard', 
    requireAuth(requireRole(['teacher'], TeacherDashboard))
);

router.register('/manager/dashboard', 
    requireAuth(requireRole(['manager'], ManagerDashboard))
);

// 404 page
router.register('/404', () => ({
    render: () => '<div class="error-page"><h1>404 - Page Not Found</h1></div>'
}));

// Start the application
router.start();
```

---

### 14. `css/main.css` - Global Styles

```css
/* CSS Reset and Global Styles */
*,
*::before,
*::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
}

:root {
    /* Colors */
    --color-primary: #3b82f6;
    --color-primary-dark: #2563eb;
    --color-success: #10b981;
    --color-danger: #ef4444;
    --color-warning: #f59e0b;
    
    /* Backgrounds */
    --bg-page: #f9fafb;
    --bg-card: #ffffff;
    --bg-sidebar: #1f2937;
    
    /* Text */
    --text-primary: #111827;
    --text-secondary: #6b7280;
    --text-light: #ffffff;
    
    /* Borders */
    --border-color: #e5e7eb;
    --border-radius: 0.5rem;
    
    /* Spacing */
    --spacing-xs: 0.25rem;
    --spacing-sm: 0.5rem;
    --spacing-md: 1rem;
    --spacing-lg: 1.5rem;
    --spacing-xl: 2rem;
    
    /* Shadows */
    --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
    --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
}

body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
    line-height: 1.6;
    color: var(--text-primary);
    background-color: var(--bg-page);
}

a {
    color: var(--color-primary);
    text-decoration: none;
}

a:hover {
    text-decoration: underline;
}

/* Utility Classes */
.hidden {
    display: none !important;
}

.loading {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 100vh;
    font-size: 1.25rem;
    color: var(--text-secondary);
}

.error-message {
    padding: var(--spacing-md);
    margin-bottom: var(--spacing-md);
    background-color: #fee2e2;
    color: var(--color-danger);
    border-radius: var(--border-radius);
    font-size: 0.875rem;
}
```

---

### 15. `css/layout.css` - Layout Styles

```css
/* Layout Styles */

/* Page Container */
.page-container {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--spacing-lg);
}

/* Dashboard Layout */
.dashboard-layout {
    display: grid;
    grid-template-columns: 250px 1fr;
    min-height: 100vh;
}

/* Sidebar */
.sidebar {
    background-color: var(--bg-sidebar);
    color: var(--text-light);
    display: flex;
    flex-direction: column;
}

.sidebar-header {
    padding: var(--spacing-lg);
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.sidebar-header h2 {
    font-size: 1.5rem;
    font-weight: 600;
}

.sidebar-nav {
    flex: 1;
    padding: var(--spacing-md);
}

.nav-item {
    display: block;
    padding: var(--spacing-md);
    color: var(--text-light);
    border-radius: var(--border-radius);
    margin-bottom: var(--spacing-sm);
    transition: background-color 0.2s;
}

.nav-item:hover {
    background-color: rgba(255, 255, 255, 0.1);
    text-decoration: none;
}

.nav-item.active {
    background-color: var(--color-primary);
}

.sidebar-footer {
    padding: var(--spacing-md);
    border-top: 1px solid rgba(255, 255, 255, 0.1);
}

/* Main Content */
.main-content {
    background-color: var(--bg-page);
    overflow-y: auto;
}

.page-header {
    background-color: var(--bg-card);
    padding: var(--spacing-lg);
    border-bottom: 1px solid var(--border-color);
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.page-header h1 {
    font-size: 1.875rem;
    font-weight: 600;
}

.user-info {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
}

.user-role {
    font-size: 0.875rem;
    color: var(--text-secondary);
}

.content-area {
    padding: var(--spacing-xl);
}

/* Card Grid */
.card-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    gap: var(--spacing-lg);
    margin-bottom: var(--spacing-xl);
}

.card {
    background-color: var(--bg-card);
    padding: var(--spacing-lg);
    border-radius: var(--border-radius);
    box-shadow: var(--shadow-md);
}

.card h3 {
    font-size: 1rem;
    color: var(--text-secondary);
    margin-bottom: var(--spacing-sm);
}

.stat {
    font-size: 2rem;
    font-weight: 600;
    color: var(--color-primary);
}

/* Recent Activity */
.recent-activity {
    background-color: var(--bg-card);
    padding: var(--spacing-lg);
    border-radius: var(--border-radius);
    box-shadow: var(--shadow-md);
}

.recent-activity h2 {
    font-size: 1.25rem;
    margin-bottom: var(--spacing-md);
}
```

---

### 16. `css/components.css` - Component Styles

```css
/* Component Styles */

/* Auth Card */
.auth-card {
    background-color: var(--bg-card);
    padding: var(--spacing-xl);
    border-radius: var(--border-radius);
    box-shadow: var(--shadow-lg);
    width: 100%;
    max-width: 400px;
}

.auth-header {
    text-align: center;
    margin-bottom: var(--spacing-xl);
}

.auth-header h1 {
    font-size: 1.875rem;
    margin-bottom: var(--spacing-sm);
}

.auth-header p {
    color: var(--text-secondary);
}

.auth-footer {
    text-align: center;
    margin-top: var(--spacing-lg);
    color: var(--text-secondary);
}

/* Forms */
.auth-form {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-lg);
}

.form-group {
    display: flex;
    flex-direction: column;
}

.form-group label {
    margin-bottom: var(--spacing-sm);
    font-weight: 500;
    color: var(--text-primary);
}

.form-group input {
    padding: var(--spacing-md);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius);
    font-size: 1rem;
    transition: border-color 0.2s;
}

.form-group input:focus {
    outline: none;
    border-color: var(--color-primary);
}

/* Buttons */
.btn {
    padding: var(--spacing-md) var(--spacing-lg);
    border: none;
    border-radius: var(--border-radius);
    font-size: 1rem;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 0.2s;
}

.btn-primary {
    background-color: var(--color-primary);
    color: var(--text-light);
}

.btn-primary:hover {
    background-color: var(--color-primary-dark);
}

.btn-secondary {
    background-color: var(--text-secondary);
    color: var(--text-light);
}

.btn-secondary:hover {
    background-color: #4b5563;
}

.btn-block {
    width: 100%;
}
```

---

### 17. `serve.go` - Development Server

```go
package main

import (
    "fmt"
    "log"
    "net/http"
)

func main() {
    // Serve static files
    fs := http.FileServer(http.Dir("."))
    
    // Handle all routes - serve index.html for SPA routing
    http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
        // Serve actual files (CSS, JS, templates, assets)
        if r.URL.Path == "/" || 
           r.URL.Path == "/login" || 
           r.URL.Path == "/register" ||
           r.URL.Path == "/student/dashboard" ||
           r.URL.Path == "/teacher/dashboard" ||
           r.URL.Path == "/manager/dashboard" {
            http.ServeFile(w, r, "index.html")
        } else {
            fs.ServeHTTP(w, r)
        }
    })
    
    fmt.Println("Frontend server running on http://localhost:3000")
    log.Fatal(http.ListenAndServe(":3000", nil))
}
```

---

## How to Use This Structure

### 1. Create the folder structure:

```bash
mkdir -p lms-web/{assets/{images,fonts},css,templates/{components,pages},js/{router,api,pages,components,utils}}
```

### 2. Add the files I provided above

### 3. Run the development server:

```bash
cd lms-web
go run serve.go
```

### 4. Open browser:

```
http://localhost:3000
```

---

## How to Add New Pages

**Step 1:** Create HTML template
```bash
# templates/pages/grades.html
```

**Step 2:** Create page controller
```bash
# js/pages/grades.js
```

**Step 3:** Register route in `main.js`
```javascript
import GradesPage from './pages/grades.js';
router.register('/student/grades', requireAuth(requireRole(['student'], GradesPage)));
```

Done! That's the pattern for every new page.

---

## Summary

**What you have:**
- ✅ Clean folder structure (6 folders, ~20 files)
- ✅ HTML templates separate from JavaScript
- ✅ Reusable API client with auth
- ✅ Simple routing system
- ✅ Auth middleware for protected pages
- ✅ Role-based access control
- ✅ Template caching for performance
- ✅ Ready to build more features

**Next steps:**
1. Build your Go backend
2. Connect this frontend to real API
3. Add more pages following the same pattern

Would you like me to explain any part in more detail, or should we move to the backend structure next?
