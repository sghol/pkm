Good pattern to want to kill — and I'd flag two smaller bugs while we're here:

- `UpdateClassroom` falls back to raw `http.Error(...)`, breaking your
  `{success, error, code}` envelope again (same issue as
  `RequireRole`/`RequireTenant` last time).
- The error *code* is inconsistent for the same failure:
  `CreateClassroom`/`ListClassrooms` use different codes (`CodeValidation` vs
  `CodeContextRequired`) for "no tenant in context." Your frontend's
  `errorMessages.js` keys off these codes, so this divergence means the same
  failure shows different Persian messages depending on which endpoint hit it.

**The real fix: push this into a handler wrapper, not a helper function**

A plain "extract or return ok" helper function would remove some duplication,
but you'd still repeat the wrapper-calling boilerplate in every handler. Since
you just built `router.Route` with a typed `Handler http.HandlerFunc` field,
the cleaner move is a decorator that extracts tenant/term once and hands them
to the handler as typed arguments — same shape as `RequireRole`, but it also
*passes data forward*, which `func(http.Handler) http.Handler` middleware can't
do cleanly.

```go
// internal/platform/appctx/scope.go

package appctx

type Scope struct {
    TenantID int
    TermID   int
}
```

```go
// internal/platform/middleware/scope.go

package middleware

import (
    "net/http"

    "github.com/sghol/lms/internal/platform/appctx"
    "github.com/sghol/lms/internal/platform/response"
)

type ScopedHandlerFunc func(w http.ResponseWriter, r *http.Request, scope appctx.Scope)

// WithScope extracts tenant + active term from context and passes them to the
// handler directly, so handlers stop re-deriving them and stop disagreeing on
// the error code when they're missing.
func WithScope(next ScopedHandlerFunc) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        tenantID, err := appctx.GetTenantID(r.Context())
        if err != nil {
            response.WriteError(w, http.StatusBadRequest, "tenant context required", response.CodeContextRequired)
            return
        }
        termID, err := appctx.GetTermID(r.Context())
        if err != nil {
            response.WriteError(w, http.StatusBadRequest, "active term required", response.CodeContextRequired)
            return
        }
        next(w, r, appctx.Scope{TenantID: tenantID, TermID: termID})
    }
}
```

Handlers shrink to just their actual logic:

```go
func (h *handler) CreateClassroom(w http.ResponseWriter, r *http.Request, scope appctx.Scope) {
    var req CreateClassroomRequest
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        response.WriteError(w, http.StatusBadRequest, "invalid request body", response.CodeInvalidJSON)
        return
    }
    // use scope.TenantID, scope.TermID directly
}

func (h *handler) ListClassrooms(w http.ResponseWriter, r *http.Request, scope appctx.Scope) {
    include := r.URL.Query().Get("include")
    wantsDetail := strings.Contains(include, "detail")
    // use scope.TenantID, scope.TermID
}
```

And it plugs straight into `router.Route` since `Handler` is just `http.HandlerFunc`:

```go
router.Register(mux, []router.Route{
    {
        Method:  "POST",
        Path:    "/classrooms",
        Handler: middleware.WithScope(m.handler.CreateClassroom),
        Roles:   []role.UserRole{role.Manager, role.Staff},
    },
    {
        Method:  "GET",
        Path:    "/classrooms",
        Handler: middleware.WithScope(m.handler.ListClassrooms),
    },
})
```

A few things worth deciding before you roll this across every module:

1. **Not every route needs a term.** Some tenant-scoped resources (settings, maybe agents) might not care about the active term. You'll want a `WithTenant` variant too:

```go
type TenantHandlerFunc func(w http.ResponseWriter, r *http.Request, tenantID int)

func WithTenant(next TenantHandlerFunc) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        tenantID, err := appctx.GetTenantID(r.Context())
        if err != nil {
            response.WriteError(w, http.StatusBadRequest, "tenant context required", response.CodeContextRequired)
            return
        }
        next(w, r, tenantID)
    }
}
```

Now you have `WithTenant` and `WithScope` as two explicit, named building blocks — no flags, no magic, just pick the one that matches what the route needs.

2. **This overlaps a little with `RequireTenant` middleware.** `RequireTenant` only *gates* (rejects system scope), it doesn't hand you the value. `WithScope`/`WithTenant` do both — gate and extract. Once you adopt these, `RequireTenant` becomes redundant for any route that also uses `WithScope`/`WithTenant`, since a missing/system-scope tenant will already fail inside the wrapper. I'd keep `RequireTenant` only for routes that need to *reject* system scope but don't actually need the tenant ID value in the handler body (rare, but possible).

3. **Standardize on one error code.** Pick `CodeContextRequired` (it's more accurate than `CodeValidation` — this isn't a request-validation failure, it's a missing-context failure) and use it everywhere this wrapper fires. That's now automatic since it's centralized in one function instead of copy-pasted per handler.

This is a bigger refactor than the router change (you'll touch every handler signature), but it's a mechanical one — compiler will tell you exactly where you forgot to update a call site.
