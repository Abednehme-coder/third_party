# Technical Documentation — Municipality_Eservices_ThirdParty

This file tracks all architectural decisions, security changes, and cross-service impacts for the ThirdParty portal.

---

## Pre-session fixes (2026-09-21)

### 1. 401 → auto logout

**File:** `src/app/lib/api/client.ts`

`apiRequest` now intercepts any 401 response, clears `tp_access` from localStorage, and hard-navigates to `/login`. Prevents silent failure when JWT expires mid-session.

**Affected services:** ThirdParty frontend only.

---

### 2. Dockerfile + nginx.conf

**Files:** `Dockerfile`, `nginx.conf`

Multi-stage build: `node:20-slim` compiles, `nginx:alpine` serves. `nginx.conf` handles SPA fallback (`try_files`), proxies `/api/` to `http://backend:8000` (passes `Authorization` header), sets `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and aggressive caching for hashed assets.

No WebSocket block (ThirdParty portal has no WS connection).

**Affected services:** ThirdParty container deployment.

---

---

## Cross-frontend sync pass (2026-09-21)

**Scope:** Verified all three frontends after tasks 1–10.

| Frontend | Impact | Action taken |
|---|---|---|
| Municipality_Eservices_ThirdParty | All 10 tasks | Changes applied throughout this session |
| Municipality_Eservices_Frontend_Employee | HOD assignments (`/api/health/hod/assignments/`) uses manual `{"results": [...]}` — unaffected by pagination change on ThirdParty view | None needed |
| Municipality_Eservices_Frontend (citizen) | No third-party references anywhere | None needed |

**Pagination shape change note:** `ThirdPartyAssignmentsView` now returns `{count, next, previous, results}`. The ThirdParty frontend `listAssignments` was updated to handle this. The HOD endpoint (`HodAssignmentsView`) still returns `{"results": [...]}` manually — the employee frontend reads this correctly and was not affected.

---

## Task 3 — Audit logging (2026-09-21)

**Files changed:**
- `Municipality_Eservices_Backend/health/views.py`
- `Municipality_Eservices_Backend/municipality_saida/settings/__init__.py`

**What:** Structured JSON audit events emitted to `health.audit` logger (stdout → Docker log rotation). Four event types: `tp_login_success`, `tp_login_failed`, `tp_handover`, `tp_mark_paid`. Each includes IP address, third_party_id, and relevant item fields.

**Why:** Health system data mutations (medication handover, payment confirmation) require a tamper-evident audit trail for compliance. Python logger to stdout avoids a new DB table or file dependency; Docker's log rotation already handles retention.

**Cross-service impact:** Backend only. No migration needed.

---

## Task 2 — Login rate limiting (2026-09-21)

**Files changed:**
- `Municipality_Eservices_Backend/health/views.py`
- `Municipality_Eservices_Backend/municipality_saida/settings/__init__.py`

**What:** `ThirdPartyLoginView` now sets `throttle_scope = "third_party_login"`. Rate: 5 requests/min per IP. Piggybacks the existing `ScopedRateThrottle` already in `DEFAULT_THROTTLE_CLASSES` — no new middleware needed.

**Why:** With no limit, an attacker could brute-force pharmacy credentials indefinitely. 5/min allows normal use (retry after a typo) while blocking automated attacks.

**Cross-service impact:**
- Frontend: DRF returns 429 with `{"detail": "Request was throttled..."}` — `extractErrorMessage` in `client.ts` already surfaces this as a toast. No frontend change needed.

---

## Task 1 — JWT token expiry (2026-09-21)

**Files changed:**
- `Municipality_Eservices_Backend/health/views.py`
- `Municipality_Eservices_Backend/municipality_saida/settings/__init__.py`
- `Municipality_Eservices_Backend/.env.example`

**What:** Added `exp` claim to third-party JWT. Tokens now expire after `THIRD_PARTY_TOKEN_LIFETIME_DAYS` days (default 7, configurable via env var).

**Why:** Previously issued tokens had no expiry — a stolen token granted permanent access until `SECRET_KEY` rotated. PyJWT automatically validates `exp` on decode in `IsThirdPartyUser.has_permission()`, so no permission-class changes needed.

**Cross-service impact:**
- Frontend: already handles 401 → clears token + redirects to `/login` (Task 0). No further change needed.
- Backend `.env` on server: `THIRD_PARTY_TOKEN_LIFETIME_DAYS` is optional (defaults to 7). No required migration.

---

### 3. Search loading feedback

**File:** `src/app/pages/DashboardPage.tsx`

Split single `loading` flag into `initialLoad` (true only on mount) and `searching` (true from keystroke until fetch resolves). `Loader2` spinner from lucide-react renders inside search input right side when `searching` is true. Existing cards remain visible during re-fetch — no full-list replacement.

**Affected services:** ThirdParty frontend only.

---
