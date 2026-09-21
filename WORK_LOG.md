# Work Log — Municipality_Eservices_ThirdParty

---

## Deployment 2026-09-21

### ThirdParty portal deployed to production

- Git repo created: https://github.com/Abednehme-coder/third_party.git
- Cloned on server: `/srv/saida_municipality/Municipality_Eservices_ThirdParty`
- `docker-compose.yml` on server: added `third-party-frontend` service on port 5175
- `update.sh` on server: added `[Municipality_Eservices_ThirdParty]=third-party-frontend` to REPO_SVC map
- Local `docker-compose.yml` + `deploy.sh` updated to match
- Container: `saida_municipality-third-party-frontend-1` — healthy, `0.0.0.0:5175->80/tcp`

---

## Session 2026-09-21

### Task 0 — Pre-session gap fixes (from HANDOVER.md)

**Date:** 2026-09-21

**Changes:**
- `src/app/lib/api/client.ts` — 401 response now clears token + redirects to `/login`
- `Dockerfile` — new file, mirrors employee frontend (node:20-slim builder → nginx:alpine)
- `nginx.conf` — new file, SPA fallback + /api proxy + security headers (no WS block — not needed)
- `src/app/pages/DashboardPage.tsx` — split `loading` into `initialLoad` + `searching`; added `Loader2` spinner inside search input; cards stay visible during re-fetch

**Affected files:**
- `Municipality_Eservices_ThirdParty/src/app/lib/api/client.ts`
- `Municipality_Eservices_ThirdParty/Dockerfile` (new)
- `Municipality_Eservices_ThirdParty/nginx.conf` (new)
- `Municipality_Eservices_ThirdParty/src/app/pages/DashboardPage.tsx`

**Services affected:** ThirdParty frontend only

---

## Task 1 — JWT exp claim (tokens never expired)

**Date:** 2026-09-21

**Problem:** `ThirdPartyLoginView` issued HS256 tokens with no `exp` claim — a stolen token was valid indefinitely until `SECRET_KEY` rotated.

**Changes:**
- `Municipality_Eservices_Backend/health/views.py` — added `exp: now + THIRD_PARTY_TOKEN_LIFETIME_DAYS` to JWT payload; added `from datetime import timedelta`
- `Municipality_Eservices_Backend/municipality_saida/settings/__init__.py` — added `THIRD_PARTY_TOKEN_LIFETIME_DAYS = int(os.getenv(..., "7"))`
- `Municipality_Eservices_Backend/.env.example` — documented `THIRD_PARTY_TOKEN_LIFETIME_DAYS=7`

**Affected files:**
- `Municipality_Eservices_Backend/health/views.py`
- `Municipality_Eservices_Backend/municipality_saida/settings/__init__.py`
- `Municipality_Eservices_Backend/.env.example`

**Services affected:** Backend only. Frontend unaffected (already handles 401 → redirect from Task 0).

**Frontend sync needed:** None — the 401 auto-redirect already handles expired tokens gracefully.

---

## Task 2 — Rate-limit ThirdPartyLoginView (brute-force protection)

**Date:** 2026-09-21

**Problem:** Login endpoint had no throttle — unlimited password attempts possible.

**Changes:**
- `Municipality_Eservices_Backend/health/views.py` — added `throttle_scope = "third_party_login"` to `ThirdPartyLoginView`
- `Municipality_Eservices_Backend/municipality_saida/settings/__init__.py` — added `"third_party_login": "5/min"` to `DEFAULT_THROTTLE_RATES`

**Affected files:**
- `Municipality_Eservices_Backend/health/views.py`
- `Municipality_Eservices_Backend/municipality_saida/settings/__init__.py`

**Services affected:** Backend only. Throttle only active in non-DEBUG (follows existing `DEFAULT_THROTTLE_CLASSES` pattern — empty tuple in DEBUG).

**Frontend sync needed:** None. DRF returns 429 on throttle; frontend already shows `ApiError.message` via sonner toast on failed login.

---

## Task 3 — Audit logging for login, handover, mark-paid

**Date:** 2026-09-21

**Problem:** No record of pharmacy actions. Health compliance requires audit trails for all data-mutating operations.

**Changes:**
- `Municipality_Eservices_Backend/health/views.py` — added `audit_logger`, `_client_ip()`, `_audit()` helper; wired calls into `ThirdPartyLoginView` (success + failure), `ThirdPartyHandoverView` (success per item_type), `ThirdPartyMarkPaidView` (success per item_type); added `import json`
- `Municipality_Eservices_Backend/municipality_saida/settings/__init__.py` — added explicit `health.audit` logger to `LOGGING` config (propagate=False, console handler)

**Affected files:**
- `Municipality_Eservices_Backend/health/views.py`
- `Municipality_Eservices_Backend/municipality_saida/settings/__init__.py`

**Services affected:** Backend only. Audit logs go to stdout → captured by Docker log rotation already in place.

**Log events emitted:**
- `tp_login_success` — third_party_id, third_party_name, ip
- `tp_login_failed` — username, ip
- `tp_handover` — third_party_id, item_type, item_id, payment_mode, ip
- `tp_mark_paid` — third_party_id, item_type, item_id, ip

**Frontend sync needed:** None.

---

## Tasks 5–10 batch (2026-09-21)

### Task 5 — CSP header
- `Municipality_Eservices_ThirdParty/nginx.conf` — added `Content-Security-Policy` header: `default-src 'self'`, `script-src 'self'`, `connect-src 'self'`, `img-src 'self' data:`, `style-src 'self' 'unsafe-inline'`, `font-src 'self' data:`, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`

### Task 6 — .dockerignore
- `Municipality_Eservices_ThirdParty/.dockerignore` (new) — excludes `node_modules`, `dist`, `.env*`, `.git`, `.DS_Store`, `coverage`, `*.md` docs

### Task 7 — React error boundary
- `Municipality_Eservices_ThirdParty/src/app/App.tsx` — added `ErrorBoundary` class component wrapping entire app tree; shows "Something went wrong" + reload button on uncaught render error

### Task 8 — Session expired toast
- `Municipality_Eservices_ThirdParty/src/app/lib/api/client.ts` — 401 redirect now goes to `/login?expired=1`
- `Municipality_Eservices_ThirdParty/src/app/contexts/LanguageContext.tsx` — added `sessionExpired` key to `LOGIN_STRINGS` (AR/EN/FR)
- `Municipality_Eservices_ThirdParty/src/app/pages/LoginPage.tsx` — `useEffect` detects `?expired=1` and fires `toast.warning(s.sessionExpired)`

### Task 9 — Pagination
- `Municipality_Eservices_Backend/health/views.py` — `ThirdPartyAssignmentsView` now uses `BasePagination`; response shape is `{count, next, previous, results}`; added `from core.pagination import BasePagination`
- `Municipality_Eservices_ThirdParty/src/app/lib/api/assignments.ts` — `listAssignments` now handles paginated response, fetches all pages (page_size=100 per request)

### Task 10 — Provider password change
- `Municipality_Eservices_Backend/health/views.py` — new `ThirdPartyChangePasswordView`: `POST /api/health/third-party/auth/change-password/` requiring `IsThirdPartyUser`, validates current_password, enforces 8-char minimum, hashes new password, emits audit log
- `Municipality_Eservices_Backend/health/urls.py` — wired new view
- `Municipality_Eservices_ThirdParty/src/app/lib/api/assignments.ts` — added `changePassword()` function
- `Municipality_Eservices_ThirdParty/src/app/contexts/LanguageContext.tsx` — added `changePassword`, `changePasswordTitle`, `currentPassword`, `newPassword`, `changePasswordSubmit`, `changePasswordSuccess` to `DASHBOARD_STRINGS` (AR/EN/FR)
- `Municipality_Eservices_ThirdParty/src/app/pages/DashboardPage.tsx` — added `ChangePasswordModal` component + `KeyRound` icon button in header

**Affected files (batch):**
- `Municipality_Eservices_ThirdParty/nginx.conf`
- `Municipality_Eservices_ThirdParty/.dockerignore`
- `Municipality_Eservices_ThirdParty/src/app/App.tsx`
- `Municipality_Eservices_ThirdParty/src/app/lib/api/client.ts`
- `Municipality_Eservices_ThirdParty/src/app/lib/api/assignments.ts`
- `Municipality_Eservices_ThirdParty/src/app/contexts/LanguageContext.tsx`
- `Municipality_Eservices_ThirdParty/src/app/pages/LoginPage.tsx`
- `Municipality_Eservices_ThirdParty/src/app/pages/DashboardPage.tsx`
- `Municipality_Eservices_Backend/health/views.py`
- `Municipality_Eservices_Backend/health/urls.py`

---

## Task 4 — Timing attack fix on login

**Date:** 2026-09-21

**Problem:** When username not found, `check_password` was skipped → response returned faster → attacker could enumerate valid usernames by measuring response time.

**Changes:**
- `Municipality_Eservices_Backend/health/views.py` — added module-level `_DUMMY_HASH = make_password("__dummy__")`; login now always calls `check_password(password, stored_hash)` where `stored_hash` falls back to `_DUMMY_HASH` when `tp` is `None`

**Affected files:**
- `Municipality_Eservices_Backend/health/views.py`

**Services affected:** Backend only.

**Frontend sync needed:** None.

---
