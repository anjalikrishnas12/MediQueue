# MediQueue – Smart Hospital Token Management System

**MediQueue** is a full-stack web application built as a project demonstrating modern web development and DevOps fundamentals. Patients can register for a walk-in consultation and receive a unique department-specific queue token, visitors can track the live queue without exposing personal contact details, and authenticated hospital staff can view, filter, and manage today's queue.

> **Disclaimer:** This project is a **demo application for educational and internship purposes only**. It is **not** production-ready for real patient data without a comprehensive security, privacy, and healthcare compliance review. Do not enter real patient records, diagnoses, or sensitive personal information.

---

## Key Features

- **Patient Walk-in Registration & Token Generation**
  - Responsive form with full name, mobile number, age, optional gender, department, and walk-in visit type.
  - Client-side and server-side validation with clear inline error messages.
  - Unique, sequential per-department, per-date tokens (e.g., `GM-001`, `PED-001`, `DEN-001`).
  - Printable confirmation ticket displaying token number, patient name, department, date/time, and status (`Waiting`).
- **Privacy-Safe Public Queue View**
  - Select any department to view the currently called token and waiting queue.
  - Look up any token's status and number of waiting tokens ahead.
  - Never exposes mobile numbers, ages, genders, or full patient names on public screens (names are masked like `R*** S***`).
  - Auto-refresh toggle (every 15 seconds) and manual refresh.
- **Staff Authentication & Admin Dashboard**
  - Secure staff login backed by `bcrypt` password hashing and JWT authentication.
  - Every `/api/admin/*` route and `/api/auth/me` is protected by authentication middleware.
  - Daily counts summary (Total, Waiting, Called, Completed, Cancelled) and department breakdown.
  - One-click **Call Next Patient** button (overall or per department).
  - Queue management page with search (patient name or token number), department/status filters, and quick status updates (`Waiting`, `Called`, `Completed`, `Cancelled`).
- **DevOps Ready**
  - Multi-stage Nginx frontend `Dockerfile` and Node.js backend `Dockerfile` with health checks.
  - `docker-compose.yml` running MongoDB (with persistent volume), backend API, and frontend SPA together.
  - GitHub Actions CI workflow running frontend build, backend CommonJS syntax checks, and automated tests.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React.js (Vite), JavaScript (JSX), React Router, Lucide Icons, Custom CSS |
| Backend | Node.js, Express.js (**CommonJS only** — `require` / `module.exports`) |
| Database | MongoDB with Mongoose |
| Security | Helmet, controlled CORS, bcrypt, JWT, express-rate-limit, input validation |
| DevOps | Docker, Docker Compose, Nginx, GitHub Actions |
| Testing | Built-in Node.js test runner (`node --test`) |

---

## Project Structure

```text
QueueEASE/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/         # Navbar, Footer, StatusBadge, ProtectedRoute, etc.
│   │   ├── context/            # AuthContext (staff session state)
│   │   ├── constants/          # Departments, statuses, date format helpers
│   │   ├── pages/              # Home, Register, Confirmation, CheckQueue, Login, Admin, ManageQueue
│   │   ├── services/           # Fetch API wrapper
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── style.css
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── server/                     # Node.js + Express + Mongoose backend (CommonJS)
│   ├── config/                 # MongoDB connection & hospital constants
│   ├── controllers/            # Token, auth, and admin controllers
│   ├── middleware/             # JWT auth, rate limiters, error handler
│   ├── models/                 # Token, Counter, StaffUser Mongoose models
│   ├── routes/                 # API route definitions
│   ├── scripts/                # seedAdmin.js, seedDemoData.js, syntaxCheck.js
│   ├── tests/                  # Unit & API tests (node --test)
│   ├── utils/                  # Date/timezone helpers & input validators
│   ├── app.js                  # Express app factory
│   ├── server.js               # Server entry point
│   ├── Dockerfile
│   └── package.json
├── .github/
│   └── workflows/
│       └── ci.yml              # GitHub Actions CI pipeline
├── .env.example                # Placeholder environment variables
├── .gitignore
├── docker-compose.yml
└── README.md
```

---

## Prerequisites

For **Docker Compose** (easiest):
- Docker Desktop (or Docker Engine + Compose plugin)

For **Local Development (without Docker)**:
- Node.js **18+** (20 LTS recommended) and npm
- MongoDB **6+** running locally (or a MongoDB Atlas connection string)

---

## Environment Variables & Secret Handling

Copy `.env.example` to `.env` at the project root:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Variables in `.env`:

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | Backend HTTP port | `5000` |
| `NODE_ENV` | Runtime mode | `development` |
| `MONGODB_URI` | MongoDB connection URI | `mongodb://127.0.0.1:27017/mediqueue` (local) / `mongodb://mongo:27017/mediqueue` (Docker) |
| `JWT_SECRET` | Secret key for signing staff JWT tokens (**replace with a long random string**) | `replace_with_a_long_random_secret` |
| `JWT_EXPIRES_IN` | Staff session duration | `1d` |
| `CLIENT_URL` | Allowed CORS origin(s), comma-separated | `http://localhost:5173` |
| `HOSPITAL_TIMEZONE` | IANA timezone for daily token resets & display | `UTC` or `Asia/Kolkata` |
| `ADMIN_NAME` | Display name for the seeded admin account | `Demo Staff Admin` |
| `ADMIN_EMAIL` | Email for the seeded admin account | `admin@example.com` |
| `ADMIN_PASSWORD` | Initial password for the seeded admin (min 8 chars) | `change_this_for_local_demo` |
| `VITE_API_URL` | Frontend API base path | `/api` |

**Never commit `.env`, real MongoDB credentials, API keys, or production passwords to Git.** Generate a strong `JWT_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## How Duplicate Tokens Are Prevented (Atomic Counter Strategy)

Token numbers must be unique per department and date even if two patients submit the form at the exact same millisecond.

MediQueue solves this with a dedicated MongoDB `Counter` collection (`server/models/Counter.js`):

1. A unique compound index `{ department: 1, dateKey: 1 }` guarantees at most one counter document per department per day.
2. When a token is requested, `Counter.findOneAndUpdate({ department, dateKey }, { $inc: { sequence: 1 } }, { new: true, upsert: true })` atomically increments and returns the next sequence number inside MongoDB.
3. If two requests race on the very first token of the day and trigger a duplicate-key error (`11000`), the helper automatically retries up to 5 times.
4. The `Token` collection also enforces uniqueness at the database level via unique compound indexes on `{ department: 1, dateKey: 1, sequence: 1 }` and `{ tokenNumber: 1, dateKey: 1 }`.

Supported department prefixes:
- General Medicine → `GM-001`
- Pediatrics → `PED-001`
- Dental → `DEN-001`
- Cardiology → `CAR-001`
- Orthopedics → `ORT-001`
- ENT → `ENT-001`

### Timezone Strategy

- Daily sequence keys (`dateKey`, formatted `YYYY-MM-DD`) are calculated using `HOSPITAL_TIMEZONE` (defaults to `UTC` if unset or invalid).
- Timestamps (`createdAt`, `calledAt`, `completedAt`, `visitDate`) are stored in UTC inside MongoDB.
- The frontend displays times consistently using the server's reported `timezone`.

---

## Running Locally (Without Docker)

1. **Install dependencies**

   ```bash
   cd server && npm install
   cd ../client && npm install
   ```

2. **Configure environment**

   Create `.env` in the repository root from `.env.example`. Set `MONGODB_URI=mongodb://127.0.0.1:27017/mediqueue`, a strong `JWT_SECRET`, and your local `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

3. **Create the first admin account (required for staff dashboard)**

   ```bash
   cd server
   npm run seed:admin
   ```

   *(Optional)* Seed clearly labelled synthetic sample tokens for today:

   ```bash
   npm run seed:demo
   ```

4. **Start the backend API**

   ```bash
   cd server
   npm run dev
   ```

   The API will run at `http://localhost:5000` (health check: `http://localhost:5000/api/health`).

5. **Start the frontend (in a new terminal)**

   ```bash
   cd client
   npm run dev
   ```

   Open `http://localhost:5173`. Vite automatically proxies `/api` requests to `http://localhost:5000`.

> **Windows PowerShell tip:** If `npm` fails with a script execution policy error (`npm.ps1 cannot be loaded`), run `npm.cmd` instead (e.g., `npm.cmd run dev`).

---

## Running with Docker Compose

1. Make sure Docker is running and copy `.env.example` to `.env`.
   For Docker Compose, use:

   ```env
   MONGODB_URI=mongodb://mongo:27017/mediqueue
   JWT_SECRET=<your-long-random-secret>
   ADMIN_EMAIL=admin@example.com
   ADMIN_PASSWORD=<your-demo-password-min-8-chars>
   ```

2. Build and start all three services (MongoDB, Express API, Nginx + React frontend):

   ```bash
   docker compose up --build -d
   ```

3. Check service health:

   ```bash
   docker compose ps
   ```

4. Seed the initial staff admin user inside the running backend container:

   ```bash
   docker compose exec server npm run seed:admin
   ```

   *(Optional)* Seed sample demo tokens:

   ```bash
   docker compose exec server npm run seed:demo
   ```

5. Open the application:
   - Frontend: `http://localhost:5173`
   - Backend health check: `http://localhost:5000/api/health`

6. Stop containers (data in the `mediqueue_mongo_data` volume is preserved):

   ```bash
   docker compose down
   ```

---

## API Overview

### Public Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check including MongoDB connection state |
| `GET` | `/api/departments` | List of supported departments and prefixes |
| `POST` | `/api/tokens` | Register a walk-in patient and generate a unique token (rate-limited) |
| `GET` | `/api/tokens/:tokenNumber` | Look up public token status (optional `?date=YYYY-MM-DD`; no private data) |
| `GET` | `/api/queue/:department` | Get currently called token, waiting queue, and counts (no private data) |

### Authentication Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Staff login (rate-limited); returns JWT and basic user info |
| `GET` | `/api/auth/me` | Get authenticated staff user's basic details (`Bearer` token required) |

### Protected Admin Endpoints (`Authorization: Bearer <token>`)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/admin/tokens` | List today's tokens (filters: `date`, `department`, `status`, `search`) |
| `POST` | `/api/admin/tokens/call-next` | Atomically mark the next `Waiting` token as `Called` (optional `department`) |
| `PATCH` | `/api/admin/tokens/:id/status` | Update a token to `Waiting`, `Called`, `Completed`, or `Cancelled` |
| `GET` | `/api/admin/summary` | Daily counts overall and grouped by department |

---

## Testing & Verification Commands

Backend syntax checks and automated tests (no external MongoDB required):

```bash
cd server
npm run check
npm test
```

Frontend production build:

```bash
cd client
npm run build
```

---

## CI Workflow & Future AWS EC2 Deployment

The repository includes `.github/workflows/ci.yml`, which automatically runs on every push and pull request to `main` / `master`:

1. **`frontend-check`**: Installs frontend dependencies (`npm ci`) and runs `npm run build`.
2. **`backend-check`**: Installs backend dependencies (`npm ci`), runs CommonJS syntax checks (`npm run check`), and executes the test suite (`npm test`).

No deployment secrets are included yet. To extend this pipeline for deployment to an **AWS EC2** VM later:
1. Provision an Ubuntu EC2 instance with Docker and Docker Compose installed and configure Security Groups (allow ports `22`, `80`, and `443`).
2. Store production environment variables (`MONGODB_URI`, strong `JWT_SECRET`, `CLIENT_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`) in a protected `.env` file on the VM or AWS Systems Manager Parameter Store.
3. Add a reverse proxy with HTTPS (Nginx + Certbot/Let's Encrypt or Caddy) in front of the app.
4. Optionally add a `deploy` job in GitHub Actions triggered only on `main` (using GitHub Environment secrets for `EC2_HOST`, `EC2_USER`, and `EC2_SSH_KEY`) that pulls the latest code or container images and runs `docker compose up -d --build`.

---

## Troubleshooting

- **Backend exits with `JWT_SECRET environment variable is required`**: Ensure `.env` exists with a non-empty `JWT_SECRET`.
- **Backend fails to connect to MongoDB locally**: Verify MongoDB is running on `127.0.0.1:27017` or update `MONGODB_URI` to match your MongoDB instance / Atlas cluster.
- **Cannot sign in as staff**: Run `npm run seed:admin` (or `docker compose exec server npm run seed:admin`) with `ADMIN_EMAIL` and `ADMIN_PASSWORD` (8+ characters) configured.
- **CORS errors**: Ensure `CLIENT_URL` in `.env` matches the exact origin you open in the browser (e.g., `http://localhost:5173`).
- **PowerShell blocks `npm`**: Use `npm.cmd` instead of `npm`, or adjust your local PowerShell execution policy.
- **Docker port already in use (`5000`, `5173`, or `27017`)**: Stop conflicting local services or change the host port mappings in `docker-compose.yml`.
#   M e d i Q u e u e  
 #   M e d i Q u e u e  
 #   M e d i Q u e u e  
 