# SBCMP Comprehensive Test Cases Specification (Assignment 4)

## 1. Unit Test Cases (Vitest & React Testing Library)

### 1.1 Backend Unit Tests (`server/tests/unit/`)

| Test ID | Module | Function / Component | Test Scenario | Expected Result | Status |
|---|---|---|---|---|---|
| UT-BE-01 | `utils/routeHelpers.js` | `parsePagination` | Empty query & out-of-bounds clamping & allowed sort fields | Bounded defaults and safe sort fallback | Pass |
| UT-BE-02 | `utils/routeHelpers.js` | `buildListCacheKey`, `pickFields`, `normalizeOptionalRef` | Deterministic keys, whitelisting, optional ref handling | Clean normalized payloads | Pass |
| UT-BE-03 | `utils/routeHelpers.js` | `validateObjectId` | Valid Mongo ObjectId vs invalid string | `next()` vs `400 Invalid id format` | Pass |
| UT-BE-04 | `config/redis.js` | `CacheService` | `get/set`, hit/miss stats, TTL expiry, wildcard `del`, `flushAll` | Accurate hit rate, expiry, and pattern invalidation | Pass |
| UT-BE-05 | `middleware/auth.js` | `generateToken`, `protect`, `adminOnly`, `authorize` | Valid/missing/invalid JWT & role enforcement | `401`/`403` rejections and `next()` on valid access | Pass |
| UT-BE-06 | `utils/twoFactor.js` | `toBase32/fromBase32`, `generateTOTP`, `verifyTOTP`, `buildOtpAuthUri`, `generateBackupCodes` | Base32 roundtrip, ±1 TOTP time window, `otpauth://` URI, backup hashes | 6-digit TOTP verified and invalid characters rejected | Pass |

### 1.2 Frontend Unit Tests (`client/src/tests/unit/components.test.jsx`)

| Test ID | Component | Test Scenario | Expected Result | Status |
|---|---|---|---|---|
| UT-FE-01 | `ProtectedRoute` | Loading spinner, unauthenticated redirect to `/login`, authenticated render | Guards protected routes accurately | Pass |
| UT-FE-02 | `Navbar` | Renders page title, user name, role, 2FA badge, and omits Redis widget | Redis UI pill absent; user & 2FA badge visible | Pass |
| UT-FE-03 | `Sidebar` | Renders Admin Dashboard, Businesses, Content, Customers, User Management, Security & Profile, and Sign Out | No Redis menu link; logout callback triggered | Pass |

---

## 2. Integration Test Cases (Supertest + Vitest)

### 2.1 Backend API + Database Integration (`server/tests/integration/api.test.js`)

| Test ID | Endpoint / Area | Test Scenario | Expected Result | Status |
|---|---|---|---|---|
| IT-BE-01 | `/api/health`, `/api/docs.json`, `404` | Server health, OpenAPI 3.0 spec, unknown route | `200 OK` (DB connected) & `404 JSON` | Pass |
| IT-BE-02 | `/api/auth` & `/api/users` | Register, duplicate/weak password `400`, login, `/me`, RBAC `403`, update role, block self-delete | All auth & RBAC rules enforced | Pass |
| IT-BE-03 | `/api/auth/2fa/*` | `setup` -> `enable` -> 2-step `login` (`tempToken` blocked on `/me`) -> `verify-login` (backup code) -> `disable` | Complete 2FA lifecycle passes | Pass |
| IT-BE-04 | `/api/businesses` | Create, single-record cache MISS -> HIT, update, `/stats`, malformed ID `400` | `201`, cache transitions, `400` validation | Pass |
| IT-BE-05 | `/api/content`, `/api/customers` | Create content/customer, increment `views` & `PATCH /like`, detail cache MISS -> HIT | All CRUD & engagement counts updated | Pass |
| IT-BE-06 | `/api/dashboard/stats`, `/api/redis/*` | Dashboard cache MISS -> HIT, `/warm`, `/benchmark` (100 ops), `/stats`, `DELETE /keys/:key` | All `200 OK` | Pass |

### 2.2 Frontend Page + API Integration (`client/src/tests/integration/pages.test.jsx`)

| Test ID | Flow | Test Scenario | Expected Result | Status |
|---|---|---|---|---|
| IT-FE-01 | `Auth` + `AuthContext` | Demo autofill login, 2-step 2FA verification flow, invalid login alert | Stores JWT on success/2FA; displays `401` error | Pass |
| IT-FE-02 | `Dashboard` | Fetch `/dashboard/stats` | Renders KPIs without displaying Redis widgets | Pass |
| IT-FE-03 | `Businesses` | Load list, validate empty modal form, create business | Shows required error then calls `POST /businesses` | Pass |
| IT-FE-04 | `Settings` & `Users` | 2FA setup & enable flow displaying backup codes; admin users list rendering | `2fa/setup`, `2fa/enable`, and `/users` rendered | Pass |
| IT-FE-05 | `Content` & `Customers` | Like button (`PATCH /content/:id/like`) & VIP customer metrics | Updates like count to `8`; displays `$48,500` | Pass |

---

## 3. End-to-End Test Cases (Playwright — `e2e/app.spec.js`)

| Test ID | Workflow | Description | Mocking Applied |
|---|---|---|---|
| E2E-01 | Auth Guard & Dashboard | Visit `/dashboard` unauthenticated -> `/login` -> Autofill & login -> verify Dashboard & zero Redis widgets | None (live full-stack) |
| E2E-02 | Business CRUD Lifecycle | Navigate to `/businesses` -> validate empty modal -> create business -> verify card -> delete business | None (live full-stack) |
| E2E-03 | Users, Security & 2FA UI | Visit `/users` (admin list) -> visit `/settings` (2FA TOTP setup card) -> Sign Out | None (live full-stack) |
| E2E-04 | Mocked Error & Empty States | Intercept `/api/content` with empty list and `/api/dashboard/stats` with `500` error | Playwright `page.route()` mocking |
