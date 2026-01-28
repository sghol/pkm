**Excellent idea!** That's actually a much better organization. Let me explain why and show you the improved structure.

## Why Nested Folders Are Better

**Your current structure:**
```
templates/pages/
├── login.html
├── register.html
├── student-dashboard.html
├── student-grades.html
├── student-courses.html
├── student-messages.html
├── teacher-dashboard.html
├── teacher-classes.html
├── teacher-grade-entry.html
├── manager-dashboard.html
├── manager-students.html
└── manager-teachers.html
```
**Problems:**
- 12+ files in one folder (gets messy)
- Hard to see what belongs to which role
- Long file names with repetitive prefixes

**Your proposed structure:**
```
templates/pages/
├── public/
│   ├── home.html
│   ├── login.html
│   └── register.html
├── student/
│   ├── dashboard.html
│   ├── grades.html
│   ├── courses.html
│   └── messages.html
├── teacher/
│   ├── dashboard.html
│   ├── classes.html
│   └── grade-entry.html
└── manager/
    ├── dashboard.html
    ├── students.html
    └── teachers.html
```
**Benefits:**
- ✅ Clear role separation
- ✅ Easy to find files (all student pages together)
- ✅ Shorter file names
- ✅ Scales well (can add more pages per role)
- ✅ Mirrors your JS structure perfectly

## Perfect Symmetry - Frontend Structure

With your approach, you get beautiful symmetry:

```
lms-web/
├── js/pages/
│   ├── public/
│   │   ├── home.js
│   │   ├── login.js
│   │   └── register.js
│   ├── student/
│   │   ├── dashboard.js
│   │   └── grades.js
│   └── teacher/
│       └── (teacher pages)
│
└── templates/pages/
    ├── public/
    │   ├── home.html        ← Loaded by home.js
    │   ├── login.html       ← Loaded by login.js
    │   └── register.html    ← Loaded by register.js
    ├── student/
    │   ├── dashboard.html   ← Loaded by dashboard.js
    │   └── grades.html      ← Loaded by grades.js
    └── teacher/
        └── (teacher templates)
```

**Perfect 1:1 mapping!** Every `.js` file has a corresponding `.html` file in the same nested location.

## Recommended Complete Structure

```
lms-web/
├── index.html
├── serve.go
│
├── assets/
│   ├── images/
│   │   └── favicon.png
│   └── fonts/
│
├── css/
│   ├── main.css
│   ├── layout.css
│   └── components.css
│
├── templates/
│   ├── components/          # Shared UI pieces
│   │   ├── navbar.html
│   │   ├── sidebar.html
│   │   └── table.html
│   │
│   └── pages/               # Full page templates
│       ├── public/          # Unauthenticated pages
│       │   ├── home.html
│       │   ├── login.html
│       │   └── register.html
│       │
│       ├── student/         # Student role pages
│       │   ├── dashboard.html
│       │   ├── grades.html
│       │   ├── courses.html
│       │   └── messages.html
│       │
│       ├── teacher/         # Teacher role pages
│       │   ├── dashboard.html
│       │   ├── classes.html
│       │   ├── grade-entry.html
│       │   └── messages.html
│       │
│       └── manager/         # Manager role pages
│           ├── dashboard.html
│           ├── students.html
│           ├── teachers.html
│           ├── courses.html
│           └── reports.html
│
└── js/
    ├── main.js
    ├── config.js
    │
    ├── router/
    │   └── router.js
    │
    ├── api/
    │   ├── client.js        # Base API client
    │   ├── auth.js          # Auth endpoints
    │   ├── students.js      # Student endpoints
    │   ├── teachers.js      # Teacher endpoints
    │   ├── courses.js       # Course endpoints
    │   ├── grades.js        # Grade endpoints
    │   └── messages.js      # Message endpoints
    │
    ├── pages/               # Page controllers (mirrors templates/pages/)
    │   ├── public/
    │   │   ├── home.js
    │   │   ├── login.js
    │   │   └── register.js
    │   │
    │   ├── student/
    │   │   ├── dashboard.js
    │   │   ├── grades.js
    │   │   ├── courses.js
    │   │   └── messages.js
    │   │
    │   ├── teacher/
    │   │   ├── dashboard.js
    │   │   ├── classes.js
    │   │   ├── grade-entry.js
    │   │   └── messages.js
    │   │
    │   └── manager/
    │       ├── dashboard.js
    │       ├── students.js
    │       ├── teachers.js
    │       ├── courses.js
    │       └── reports.js
    │
    ├── components/          # Component behaviors
    │   ├── navbar.js
    │   ├── sidebar.js
    │   └── table.js
    │
    └── utils/               # Utility functions
        ├── templates.js     # Template loader
        ├── storage.js       # localStorage wrapper
        ├── auth.js          # Auth helpers
        └── validation.js    # Form validation
```

## Updated Template Loader

With nested folders, update your template loader slightly:

**`js/utils/templates.js`:**
```javascript
// Template loader with caching
const cache = {};

export async function loadTemplate(path) {
    // path should be like: 'pages/student/dashboard.html'
    // or: 'components/navbar.html'
    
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

// Helper functions for common paths
export async function loadPageTemplate(role, page) {
    // loadPageTemplate('student', 'dashboard') 
    // → loads 'pages/student/dashboard.html'
    return loadTemplate(`pages/${role}/${page}.html`);
}

export async function loadComponentTemplate(component) {
    // loadComponentTemplate('navbar')
    // → loads 'components/navbar.html'
    return loadTemplate(`components/${component}.html`);
}

export function clearTemplateCache() {
    Object.keys(cache).forEach(key => delete cache[key]);
}
```

## Updated Page Controllers

**`js/pages/student/dashboard.js`:**
```javascript
import { loadPageTemplate } from '../../utils/templates.js';
import { auth } from '../../utils/auth.js';
import { authAPI } from '../../api/auth.js';
import router from '../../router/router.js';

export default function StudentDashboard() {
    return {
        async render() {
            // Clean way to load nested template
            return await loadPageTemplate('student', 'dashboard');
        },
        
        mount() {
            const user = auth.getCurrentUser();
            document.getElementById('user-name').textContent = 
                `${user.first_name} ${user.last_name}`;
            
            this.loadDashboardData();
            
            document.getElementById('logout-btn')?.addEventListener('click', async () => {
                await authAPI.logout();
                router.navigate('/login');
            });
        },
        
        async loadDashboardData() {
            // Load student-specific data
        },
        
        cleanup() {
            // Cleanup if needed
        }
    };
}
```

**`js/pages/public/login.js`:**
```javascript
import { loadPageTemplate } from '../../utils/templates.js';
import { authAPI } from '../../api/auth.js';
import router from '../../router/router.js';

export default function LoginPage() {
    return {
        async render() {
            return await loadPageTemplate('public', 'login');
        },
        
        mount() {
            const form = document.getElementById('login-form');
            const errorDiv = document.getElementById('error-message');
            
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                
                const email = document.getElementById('email').value;
                const password = document.getElementById('password').value;
                
                errorDiv.classList.add('hidden');
                
                try {
                    const data = await authAPI.login(email, password);
                    
                    // Redirect based on role
                    const role = data.user.role;
                    router.navigate(`/${role}/dashboard`);
                    
                } catch (error) {
                    errorDiv.textContent = error.message || 'Login failed';
                    errorDiv.classList.remove('hidden');
                }
            });
        }
    };
}
```

## Updated Main.js Routes

**`js/main.js`:**
```javascript
import router from './router/router.js';
import { auth } from './utils/auth.js';

// Import public pages
import HomePage from './pages/public/home.js';
import LoginPage from './pages/public/login.js';
import RegisterPage from './pages/public/register.js';

// Import student pages
import StudentDashboard from './pages/student/dashboard.js';
import StudentGrades from './pages/student/grades.js';

// Import teacher pages
import TeacherDashboard from './pages/teacher/dashboard.js';

// Import manager pages
import ManagerDashboard from './pages/manager/dashboard.js';

// Middleware
function requireAuth(pageHandler) {
    return () => {
        if (!auth.isAuthenticated()) {
            router.navigate('/login');
            return null;
        }
        return pageHandler();
    };
}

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

// Public routes
router.register('/', HomePage);
router.register('/login', LoginPage);
router.register('/register', RegisterPage);

// Student routes
router.register('/student/dashboard', 
    requireAuth(requireRole(['student'], StudentDashboard))
);
router.register('/student/grades', 
    requireAuth(requireRole(['student'], StudentGrades))
);

// Teacher routes
router.register('/teacher/dashboard', 
    requireAuth(requireRole(['teacher'], TeacherDashboard))
);

// Manager routes
router.register('/manager/dashboard', 
    requireAuth(requireRole(['manager'], ManagerDashboard))
);

// 404
router.register('/404', () => ({
    render: () => '<div class="error-page"><h1>404 - Page Not Found</h1></div>'
}));

// Start app
router.start();
```

## Benefits of This Structure

### 1. **Mental Model**
```
Need to add a new student page?
→ Create templates/pages/student/profile.html
→ Create js/pages/student/profile.js
→ Register route in main.js
Done!
```

### 2. **Easy to Navigate**
```
Working on teacher features?
→ All teacher templates in templates/pages/teacher/
→ All teacher controllers in js/pages/teacher/
→ All teacher API calls in js/api/teachers.js (or specific endpoints)
```

### 3. **Scales Well**
```
Adding new role (e.g., 'parent')?
→ Create templates/pages/parent/
→ Create js/pages/parent/
→ Add routes in main.js
```

### 4. **Team-Friendly**
```
Frontend developer A: Works on student pages
→ Only touches templates/pages/student/ and js/pages/student/

Frontend developer B: Works on teacher pages
→ Only touches templates/pages/teacher/ and js/pages/teacher/

No conflicts!
```

## File Naming Convention

With this structure, follow these conventions:

**Templates:** `kebab-case.html`
```
✅ dashboard.html
✅ grade-entry.html
✅ student-list.html
❌ Dashboard.html
❌ gradeEntry.html
```

**JavaScript:** `kebab-case.js`
```
✅ dashboard.js
✅ grade-entry.js
✅ student-list.js
❌ Dashboard.js
❌ gradeEntry.js
```

**Why?** URLs use kebab-case (`/student/grade-entry`), so file names should match.

## Shared Components

For components used across roles:

**`templates/components/sidebar.html`:**
```html
<aside class="sidebar" data-role="">
    <div class="sidebar-header">
        <h2>LMS</h2>
    </div>
    
    <nav class="sidebar-nav" id="sidebar-nav">
        <!-- Navigation will be injected based on role -->
    </nav>
    
    <div class="sidebar-footer">
        <button id="logout-btn" class="btn btn-secondary btn-block">
            Logout
        </button>
    </div>
</aside>
```

**`js/components/sidebar.js`:**
```javascript
import { loadComponentTemplate } from '../utils/templates.js';
import { auth } from '../utils/auth.js';
import { authAPI } from '../api/auth.js';
import router from '../router/router.js';

export async function renderSidebar(role) {
    const sidebarHTML = await loadComponentTemplate('sidebar');
    
    // Get nav items based on role
    const navItems = getNavItemsForRole(role);
    
    // Replace placeholder with nav items
    const parser = new DOMParser();
    const doc = parser.parseFromString(sidebarHTML, 'text/html');
    const nav = doc.getElementById('sidebar-nav');
    nav.innerHTML = navItems;
    
    return doc.body.innerHTML;
}

function getNavItemsForRole(role) {
    const navConfigs = {
        student: [
            { href: '/student/dashboard', label: 'Dashboard' },
            { href: '/student/grades', label: 'Grades' },
            { href: '/student/courses', label: 'Courses' },
            { href: '/student/messages', label: 'Messages' }
        ],
        teacher: [
            { href: '/teacher/dashboard', label: 'Dashboard' },
            { href: '/teacher/classes', label: 'Classes' },
            { href: '/teacher/grade-entry', label: 'Grade Entry' },
            { href: '/teacher/messages', label: 'Messages' }
        ],
        manager: [
            { href: '/manager/dashboard', label: 'Dashboard' },
            { href: '/manager/students', label: 'Students' },
            { href: '/manager/teachers', label: 'Teachers' },
            { href: '/manager/courses', label: 'Courses' }
        ]
    };
    
    const items = navConfigs[role] || [];
    return items.map(item => 
        `<a href="${item.href}" data-link class="nav-item">${item.label}</a>`
    ).join('');
}

export function initSidebar() {
    document.getElementById('logout-btn')?.addEventListener('click', async () => {
        await authAPI.logout();
        router.navigate('/login');
    });
}
```

## Summary

**Your nested folder approach is excellent because:**

1. ✅ **Better organization** - Group by role, not flat list
2. ✅ **Clear mental model** - `templates/pages/student/` contains all student pages
3. ✅ **Mirrors JS structure** - Perfect symmetry between templates and controllers
4. ✅ **Easier to find files** - No more scrolling through 30 files
5. ✅ **Team-friendly** - Developers work in isolated folders
6. ✅ **Scales well** - Easy to add new roles or pages

**Action items:**
1. Reorganize your existing templates into nested folders
2. Update `templates.js` with helper functions
3. Update page controllers to use `loadPageTemplate(role, page)`
4. Continue building!

This is a professional, maintainable structure. Good instinct! Should we move forward with this and start building out the pages, or do you want to discuss the backend structure next?
