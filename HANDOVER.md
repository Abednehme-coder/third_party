# Third-Party Portal — Handover Document

## What This Project Is

A standalone web portal for pharmacies and hospitals (third parties) registered with Saida Municipality's health e-services system. They log in with credentials set by the HOD, see all medication/examination assignments for their location, record handover to the employee, and confirm payment.

---

## Architecture Overview

```
Municipality_Eservices_ThirdParty/   ← this project (port 5175)
Municipality_Eservices_Backend/      ← shared Django backend (port 8000)
Municipality_Eservices_Frontend_Employee/  ← employee + HOD portal (port 5174)
```

All three talk to the same backend. The ThirdParty portal proxies `/api/*` to `http://127.0.0.1:8000` via Vite's dev-server proxy.

---

## Auth

**How it works:**
- HOD sets a `username` + `password` on each third party via the Service Providers page in the employee portal.
- Third party logs in at `/login` → `POST /api/health/third-party/auth/login/` with `{ username, password }`.
- Backend returns a plain HS256 JWT (not SimpleJWT) with claims: `{ third_party_id, third_party_name, token_type: "third_party" }`.
- Token stored in `localStorage` as `tp_access`.
- All subsequent requests send `Authorization: Bearer <token>`.

**Why plain JWT (not SimpleJWT):** Third parties are not Django `User` objects. Creating fake user accounts just for auth would pollute the user table. The backend's `IsThirdPartyUser` permission class decodes the token manually, checks `token_type == "third_party"`, and attaches `request.third_party_id` to the request.

**No refresh token.** If the token expires, the user is redirected to `/login`. Token expiry is configured in `settings.SIMPLE_JWT` — but since this uses plain `jwt.encode()`, expiry is whatever `exp` claim the backend sets (check `ThirdPartyLoginView` in `views.py`).

---

## Assignment Flow

Every assigned item has one of three statuses:

| Status | Condition |
|--------|-----------|
| `pending` | No `received_at` — not yet handed over to employee |
| `open` | `received_at` set + `payment_mode == cooperative` + no `paid_at` |
| `closed` | `received_at` set + (`payment_mode == insurance` OR `paid_at` set) |

**Handover step:** Pharmacy selects payment mode (Cooperative or Insurance), clicks Handover → `POST /api/health/third-party/{item_type}/{pk}/handover/` with `{ payment_mode }`. Backend sets `received_at = now()`.

**Mark paid step (cooperative only):** After handover, pharmacy clicks Mark Payment Received → `POST /api/health/third-party/{item_type}/{pk}/mark-paid/`. Backend sets `paid_at = now()`. Case becomes `closed`.

**Insurance mode:** No mark-paid step. Case closes immediately on handover.

---

## Item Types

Three types of assignments can appear in the dashboard:

| `item_type` | Source model | Reference prefix |
|-------------|-------------|-----------------|
| `prescription_medication` | `PrescriptionMedication` | `RX-XXXXXXXX` (from submission) |
| `prescription_examination` | `PrescriptionExamination` | `RX-XXXXXXXX` (from submission) |
| `direct_medication` | `HealthMedication` (entry_type=ADMIN_DIRECT) | `DM-XXXXXXXX` |

Reference numbers are 8 random uppercase alphanumeric characters, auto-generated in `model.save()` on the backend.

---

## Backend Endpoints

All third-party endpoints are under `/api/health/third-party/` and require a valid third-party JWT.

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/health/third-party/auth/login/` | Login — no auth required |
| GET | `/api/health/third-party/assignments/` | List assignments for this third party. Optional `?search=RX-...` filters by reference number substring |
| POST | `/api/health/third-party/{item_type}/{pk}/handover/` | Record handover. Body: `{ "payment_mode": "cooperative" \| "insurance" }` |
| POST | `/api/health/third-party/{item_type}/{pk}/mark-paid/` | Mark cooperative payment received |

**Response shape for assignments list:**
```json
{
  "results": [
    {
      "id": "uuid",
      "item_type": "prescription_medication",
      "reference_number": "RX-AB123456",
      "employee_name": "Full Name",
      "item_name": "Medication Name",
      "detail": "500mg",
      "payment_mode": null,
      "received_at": null,
      "paid_at": null,
      "case_status": "pending",
      "created_at": "2026-08-31T..."
    }
  ]
}
```

Note: `detail` holds dosage for medications, notes for examinations.

**Handover/mark-paid responses** return a single item object in the same shape.

---

## Employee Portal Changes Made Alongside This

These were changed in `Municipality_Eservices_Frontend_Employee` as part of the same feature:

1. **Mark-received buttons removed** from `HealthEmployeeDashboard.tsx` — the pharmacy now owns this action, not the employee.

2. **HOD ThirdParties form** (`HealthAdminDashboard.tsx → ThirdPartiesTab`) — added `Username` and `Password` fields. Editing with a blank password leaves the existing password unchanged.

3. **HOD Assignments tab** (`HealthAdminDashboard.tsx → AssignmentsTab`) — new tab showing all assignments across all third parties. Filter by provider name; sort by date or status. Uses `GET /api/health/hod/assignments/`.

4. **Second opinion feature** — HOD gets a third decision option ("رأي ثانٍ") alongside Approve/Reject. Sends item to insurance with a flag. Full backend and frontend support added.

---

## Backend Model Changes (Migration `0012_third_party_portal`)

| Model | New Fields |
|-------|-----------|
| `ThirdParty` | `username` (unique, nullable), `password` (hashed) |
| `PrescriptionSubmission` | `reference_number` (auto RX-XXXXXXXX) |
| `PrescriptionMedication` | `payment_mode`, `paid_at` |
| `PrescriptionExamination` | `payment_mode`, `paid_at` |
| `HealthMedication` | `reference_number` (auto DM-XXXXXXXX for ADMIN_DIRECT), `payment_mode`, `paid_at` |

`received_at` on PrescriptionMedication/Examination is repurposed — previously set by the employee ("mark received"), now set by the pharmacy on handover. No DB rename was needed.

For HealthMedication, `marked_received_at` is repurposed the same way.

---

## Frontend Structure

```
src/
  main.tsx                     ← entry point, BrowserRouter
  index.css                    ← Tailwind + font imports
  vite-env.d.ts                ← Vite type declarations
  app/
    App.tsx                    ← AuthProvider, Toaster, Routes
    contexts/
      AuthContext.tsx           ← auth state, login/logout, JWT decode
    lib/
      api/
        client.ts              ← fetch wrapper, ApiError, token storage
        assignments.ts         ← listAssignments, handoverItem, markPaid, thirdPartyLogin
    pages/
      LoginPage.tsx            ← username/password form
      DashboardPage.tsx        ← search + filter tabs + AssignmentCard list
    types/
      index.ts                 ← Assignment, CaseStatus, PaymentMode, ItemType, ThirdPartyTokenPayload
```

---

## Running Locally

```bash
# Backend must be running on :8000
cd Municipality_Eservices_ThirdParty
npm install
npm run dev       # http://localhost:5175

# Type check
npm run typecheck

# Build
npm run build
```

---

## Known Gaps / Next Steps

- **Token expiry handling:** Currently if the JWT expires mid-session, API calls will silently fail with 401. Should redirect to `/login` on 401 from `apiRequest`.
- **No refresh token:** Single token only. Consider setting a long expiry on the backend (`ThirdPartyLoginView`) or adding a refresh mechanism if sessions need to last days.
- **No Dockerfile yet** — add one mirroring the employee frontend's Nginx-based Dockerfile when deploying.
- **No search debounce feedback** — the search input has a 300ms debounce but no loading spinner during the re-fetch.
- **Pagination** — `listAssignments` loads all items in one call. Fine for small providers; add pagination if providers accumulate hundreds of assignments.
- **Password change by provider** — providers cannot change their own password; only the HOD can update credentials via the service providers form.
