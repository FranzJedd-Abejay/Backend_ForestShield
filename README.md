# ForestShield — Backend REST API

**ForestShield** is a centralized, role-based web platform for documenting, triaging, assigning, and monitoring non-emergency community forest incidents (suspected unauthorized tree cutting, waste dumping, fallen or damaged trees, and potential fire hazards).

This repository contains the **Express.js + Knex.js + MySQL 8.0** backend API designed to integrate with the **ForestShield Nuxt.js 3 Frontend**.

---

## Tech Stack

- **Runtime & Framework:** Node.js, Express.js (Controller–Service–Repository architecture)
- **Database & Query Builder:** MySQL 8.0 (`mysql2`), Knex.js (migrations, seeds, parameterized queries, ACID transactions)
- **Authentication & Security:** Stateless JWT (`15m` access token, `7d` rotating refresh token), `bcrypt` (cost 12), custom RBAC middleware, `helmet`, `cors`, `express-rate-limit`, `express-validator`
- **File Processing:** `multer` (memory storage, 5 MB/file limit, max 5 files), binary magic-byte verification, `sharp` (EXIF/GPS metadata stripping)
- **Testing & Docs:** Jest, Supertest, OpenAPI 3.0, Postman Collection

---

## Project Structure

```text
Backend_ForestShield/
├── docs/                  # ERD, OpenAPI spec, and Postman collection
├── migrations/            # Knex database schema migrations (up & down)
├── seeds/                 # Initial demo users and sample incidents
├── src/
│   ├── config/            # Fail-fast env loader, domain constants, Knex instance
│   ├── controllers/       # HTTP request parsing and JSON response envelopes
│   ├── middlewares/       # authenticateJWT, authorizeRoles, rateLimiter, uploadPhotos, errorHandler
│   ├── repositories/      # Parameterized Knex.js database queries
│   ├── routes/            # 29 RESTful /api endpoint definitions
│   ├── services/          # State machine, transactions, IDOR checks, anonymity masking
│   ├── utils/             # AppError class and FS-YYYY-XXXXXX reference generator
│   ├── validators/        # express-validator rule sets
│   ├── app.js             # Express middleware pipeline and route mounting
│   └── server.js          # Application entry point
├── tests/                 # Jest + Supertest unit and integration test suites
├── uploads/               # Local photo evidence storage (gitignored)
├── .env.example           # Environment variable template
├── knexfile.js            # Knex database connection configuration
└── package.json           # Dependencies and npm scripts
```

---

## Getting Started

### 1. Prerequisites
- **Node.js** v18+ and **npm**
- **MySQL Server** 8.0+

### 2. Clone & Install Dependencies
```bash
git clone [https://github.com/FranzJedd-Abejay/Backend_ForestShield.git](https://github.com/FranzJedd-Abejay/Backend_ForestShield.git)
cd Backend_ForestShield
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` and update `DATABASE_URL` with your local MySQL credentials:
```bash
cp .env.example .env
```

```env
PORT=5000
NODE_ENV=development
DATABASE_URL=mysql://root:your_password@localhost:3306/forestshield
TEST_DATABASE_URL=mysql://root:your_password@localhost:3306/forestshield_test
JWT_ACCESS_SECRET=replace_with_a_long_random_access_secret
JWT_REFRESH_SECRET=replace_with_a_long_random_refresh_secret
CORS_ORIGINS=http://localhost:3000
UPLOAD_DIR=uploads
```

### 4. Create the MySQL Database
Run the following SQL command in MySQL Workbench or the MySQL CLI:
```sql
CREATE DATABASE IF NOT EXISTS forestshield CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS forestshield_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 5. Run Migrations & Seed Demo Data
```bash
npx knex migrate:latest
npx knex seed:run
```

### 6. Start the Server
```bash
# Production / standard start
npm start

# Development mode with auto-reload
npm run dev
```
Verify the API is running by visiting `http://localhost:5000/api/health`.

---

## Seeded Demo Accounts

Running `npx knex seed:run` creates test accounts for all three system roles (password for all accounts: **`Forest123`**):

| Role | Name | Email | Permissions Summary |
| :--- | :--- | :--- | :--- |
| `ADMIN` | Mara Santos | `admin@forestshield.demo` | Triage reports, manage users, assign monitors, view analytics |
| `FIELD_PERSONNEL` | Luis Mendoza | `field@forestshield.demo` | View assigned incidents, update progress, post field notes |
| `FIELD_PERSONNEL` | Ramon Reyes | `monitor2@forestshield.demo` | View assigned incidents, update progress, post field notes |
| `REPORTER` | Ana Cruz | `reporter@forestshield.demo` | Submit reports, upload photos, track own report history |
| `REPORTER` | Carlo Dizon | `reporter2@forestshield.demo` | Submit reports, upload photos, track own report history |

---

## API Overview (`/api`)

All responses follow a standardized JSON envelope (`{"success": true, "data": ...}` or `{"success": false, "error": {"code": "...", "message": "..."}}`).

- **System:** `GET /api/health`
- **Authentication:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `GET /api/auth/me`
- **User Management (`ADMIN`):** `GET /api/users`, `POST /api/users`, `GET /api/users/:id`, `PATCH /api/users/:id`, `DELETE /api/users/:id`
- **Incidents:** `POST /api/incidents`, `GET /api/incidents`, `GET /api/incidents/:id`, `PATCH /api/incidents/:id`, `DELETE /api/incidents/:id`
- **Lifecycle & Audit:** `PATCH /api/incidents/:id/status`, `GET /api/incidents/:id/history`
- **Photo Evidence:** `POST /api/incidents/:id/photos`, `GET /api/incidents/:id/photos`, `DELETE /api/incidents/:id/photos/:photoId`
- **Assignments:** `POST /api/incidents/:id/assignments`, `GET /api/incidents/:id/assignments`, `PATCH /api/incidents/:id/assignments/:assignmentId`
- **Field Updates:** `POST /api/incidents/:id/updates`, `GET /api/incidents/:id/updates`, `PATCH /api/incidents/:id/updates/:updateId`, `DELETE /api/incidents/:id/updates/:updateId`
- **Dashboard Analytics:** `GET /api/dashboard/summary`

### Incident Status State Machine
- `SUBMITTED` → `UNDER_REVIEW` (`ADMIN`)
- `UNDER_REVIEW` → `ASSIGNED` | `REFERRED` | `REJECTED` | `DUPLICATE` (`ADMIN`)
- `ASSIGNED` → `IN_PROGRESS` (assigned `FIELD_PERSONNEL` / `ADMIN`) | `UNDER_REVIEW` (`ADMIN`)
- `IN_PROGRESS` → `RESOLVED` (assigned `FIELD_PERSONNEL` / `ADMIN`) | `ASSIGNED` (`ADMIN`)
- `RESOLVED`, `REFERRED`, `REJECTED`, `DUPLICATE` → **Terminal states** (illegal transitions return `409 Conflict`)

---

## Running Automated Tests

Ensure `TEST_DATABASE_URL` is configured in `.env`, then execute the Jest + Supertest suite:
```bash
npm test
```

---

## Authors & Academic Context
- **Franz Jedd M. Abejay** — Database Architecture, Migrations, State Machine & Core Services
- **Cobie Bryan Babor** — REST API Design, JWT/RBAC Security, File Uploads & Testing
- **Course:** ITE 18 — Application Development and Emerging Technologies (Caraga State University – CCIS)