# SBCMP Test Execution & Coverage Analysis Report (Assignment 4)

## 1. Executive Summary

| Testing Layer | Tooling Used | Test Files | Tests Passed | Status | Report / Artifact Location |
|---|---|---|---|---|---|
| **Backend Unit & Supertest Integration** | Vitest v5.1.2 + Supertest + V8 Coverage | 5 | **37 / 37** | Passed | `server/coverage/index.html` |
| **Frontend Unit & Component Integration** | Vitest + React Testing Library + jsdom + V8 Coverage | 2 | **14 / 14** | Passed | `client/coverage/index.html` |
| **End-to-End (E2E) Browser Suite** | Playwright (`@playwright/test` + Chrome + `page.route` mocks) | 1 | **4 / 4** | Passed (39.7s) | `testing/playwright-report/index.html` |
| **Frontend Production Bundle** | Vite v8.3.8 (`npm --prefix client run build`) | — | **2160 modules** | Passed (2.74s) | `client/dist/` |
| **API Testing (Manual & Automated)** | Postman Collection v2.1 + Swagger UI (OpenAPI 3.0.3) | 21 requests | Ready / Verified | Ready | `testing/postman/SBCMP_API_Collection.json`, `/api/docs` |
| **CI/CD Pipeline** | GitHub Actions (`mongo:7.0` service, Node 22) | 3 jobs | Configured | Ready | `.github/workflows/ci.yml` |

---

## 2. Backend Test Coverage Summary (`server/coverage/`)

Executed via `npm --prefix server run test:coverage`:

- **Total Statements:** `64.52%` (`511 / 792`)
- **Total Branches:** `48.26%` (`167 / 346`)
- **Total Functions:** `78.82%` (`67 / 85`)
- **Total Lines:** `66.22%` (`502 / 758`)

| File | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| `server/utils/routeHelpers.js` | **100%** | **100%** | **100%** | **100%** |
| `server/utils/twoFactor.js` | **98.57%** | **91.30%** | **100%** | **100%** |
| `server/routes/dashboard.js` | **94.73%** | **66.66%** | **100%** | **94.73%** |
| `server/middleware/auth.js` | **84.37%** | **79.16%** | **100%** | **83.87%** |
| `server/routes/redis.js` | **80.39%** | **50.00%** | **83.33%** | **79.16%** |
| `server/app.js` | **69.23%** | **15.38%** | **66.66%** | **71.05%** |
| `server/routes/auth.js` | **68.50%** | **56.60%** | **80.00%** | **69.60%** |
| `server/config/redis.js` | **65.89%** | **55.93%** | **86.66%** | **66.40%** |
| `server/routes/users.js` | **56.81%** | **40.00%** | **75.00%** | **58.13%** |
| `server/routes/businesses.js` | **54.43%** | **31.25%** | **71.42%** | **57.53%** |
| `server/routes/customers.js` | **33.33%** | **15.15%** | **42.85%** | **36.48%** |
| `server/routes/content.js` | **32.95%** | **12.19%** | **50.00%** | **35.80%** |

### Analysis of Untested Backend Areas
1. **Live Redis Socket Branches (`server/config/redis.js`):** External Redis TCP branches remain uncovered locally without a running Redis daemon; `CacheService` exercises the In-Memory Fallback branches automatically.
2. **DB Outage & Error Handler Edge Branches (`server/app.js`):** `503 Database unavailable`, `CastError`, and `11000` duplicate-key fallback branches are unexercised in the happy/validation Supertest run.
3. **Filtered Search & Extra Endpoints (`routes/content.js`, `routes/customers.js`):** Search regex filters, `PUT/DELETE /api/content/:id`, `PUT/DELETE /api/customers/:id`, and `PUT /api/auth/profile` + `PUT /api/auth/change-password` remain open for further test expansion.

---

## 3. Frontend Test Coverage Summary (`client/coverage/`)

Executed via `npm --prefix client run test:coverage`:

- **Total Statements:** `49.47%` (`380 / 768`)
- **Total Branches:** `33.39%` (`190 / 569`)
- **Total Functions:** `33.18%` (`73 / 220`)
- **Total Lines:** `50.88%` (`374 / 735`)

| File | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| `src/components/ProtectedRoute.jsx` | **100%** | **100%** | **100%** | **100%** |
| `src/components/Navbar.jsx` | **100%** | **75.00%** | **100%** | **100%** |
| `src/components/Sidebar.jsx` | **100%** | **50.00%** | **100%** | **100%** |
| `src/pages/Dashboard.jsx` | **96.66%** | **39.58%** | **100%** | **96.66%** |
| `src/pages/Auth.jsx` | **79.59%** | **75.55%** | **50.00%** | **79.59%** |
| `src/context/AuthContext.jsx` | **68.00%** | **83.33%** | **58.33%** | **67.34%** |
| `src/pages/Businesses.jsx` | **61.98%** | **46.61%** | **34.21%** | **62.60%** |
| `src/pages/Settings.jsx` | **51.89%** | **55.26%** | **37.50%** | **52.56%** |
| `src/pages/Users.jsx` | **46.03%** | **40.00%** | **20.00%** | **48.33%** |
| `src/pages/Content.jsx` | **41.25%** | **17.17%** | **27.65%** | **43.18%** |
| `src/pages/Customers.jsx` | **38.51%** | **12.82%** | **23.25%** | **40.31%** |
| `src/api/axios.js` | **23.07%** | **16.66%** | **0.00%** | **23.07%** |
| `src/pages/RedisCache.jsx` | **0%** (unmounted) | — | — | **0%** |

### Analysis of Untested Frontend Areas
1. **Unmounted Page (`RedisCache.jsx`):** Intentionally removed from routes, Sidebar, Navbar, and Dashboard UI so Redis is not displayed on screen.
2. **Routing Shell (`App.jsx`, `Layout.jsx`) & Axios Interceptors (`axios.js`):** Covered end-to-end in Playwright (`e2e/app.spec.js`) rather than mocked unit tests.
3. **Secondary Modal Flows:** Edit/delete modals in `Content.jsx`, `Customers.jsx`, and `Users.jsx`, as well as password-change / 2FA-disable forms in `Settings.jsx`.
