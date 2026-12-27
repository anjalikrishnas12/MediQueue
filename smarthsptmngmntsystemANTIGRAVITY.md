# ANTIGRAVITY.md
# Smart Hospital Token Management System

## 1. Project Overview

Build a simple, full-stack web application named **MediQueue – Smart Hospital Token Management System**.

The application helps patients register for a hospital consultation and receive a queue token. Hospital staff can view the queue and call the next patient.

This is an internship-level project intended to demonstrate full-stack development and DevOps practices. Keep the application simple, reliable, easy to understand, and suitable for a working demo.

## 2. Mandatory Technology Rules

- Frontend: React.js with Vite.
- Backend: Node.js with Express.js.
- Database: MongoDB using Mongoose.
- Backend module system: **CommonJS only** (`require` and `module.exports`).
- Programming language: **JavaScript only**.
- Do not use TypeScript (`.ts` or `.tsx`).
- Do not introduce a second backend framework.
- Use clear, beginner-friendly code and meaningful names.
- Keep frontend and backend in separate folders.
- Use environment variables for configuration and secrets.
- Never commit real credentials, MongoDB passwords, API keys, or production secrets.

## 3. Core Features

### 3.1 Patient Registration and Token Generation

Create a patient-facing page with a form containing:

- Patient full name
- Mobile number
- Age
- Gender (optional or selectable)
- Department
- Visit type: Walk-in

Validation:
- Name is required.
- Mobile number is required and should be validated.
- Age must be a reasonable positive number.
- Department is required.

When the form is submitted:

1. Validate the form in the frontend.
2. Send the information to the backend.
3. Validate it again on the backend.
4. Save the patient visit in MongoDB.
5. Generate a unique token number for the selected department and current date.
6. Return and display the token details.

Show a clear success screen containing:
- Token number
- Patient name
- Department
- Date and time
- Status (Waiting)

For this demo, do not implement real online payments, government patient-record access, medical records, diagnosis, or insurance. Do not collect sensitive medical information.

### 3.2 Token and Queue Management

Each token must have:
- Token number
- Patient name
- Mobile number
- Age
- Gender, if supplied
- Department
- Visit date
- Creation time
- Status

Allowed statuses:
- Waiting
- Called
- Completed
- Cancelled

The token number should be generated separately for each department and date, for example:
- General Medicine: GM-001
- Pediatrics: PED-001
- Dental: DEN-001

Do not generate duplicate token numbers for the same department and date, including when two requests arrive close together. Use a safe database-backed counter or another atomic approach. Explain the approach in the README.

### 3.3 Admin Dashboard

Create a simple staff dashboard.

The dashboard should allow authorized staff to:
- View today's tokens.
- Filter tokens by department and status.
- Search by patient name or token number.
- See token number, patient name, department, time, and status.
- Call the next waiting patient.
- Change a token to Called, Completed, or Cancelled.
- Refresh or automatically update the queue.

For the internship demo, a simple staff login is sufficient. Do not expose admin actions to unauthenticated visitors. Store passwords securely using bcrypt and protect admin routes with authentication middleware. Provide a safe way to create the first admin account using a documented seed script or environment variables; do not hardcode a real password.

### 3.4 Public Queue View

Create a page where visitors can:
- Select a department.
- See the currently called token.
- See the waiting queue.
- See the status of a token using its token number.

Do not display patients' mobile numbers or other private information on the public queue screen.

## 4. Suggested Pages

### Patient-facing pages
1. Home page
2. Generate Token page
3. Token Confirmation page
4. Check Queue page

### Staff pages
1. Staff Login page
2. Admin Dashboard
3. Token/Queue Management page

Use a clean, responsive healthcare-themed design. Make the interface work on desktop and mobile screens. Use simple navigation, readable text, clear form errors, loading states, and success/error messages.

## 5. Suggested Project Structure

Use a structure similar to this:

```text
mediqueue/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── style.css
│   ├── index.html
│   └── package.json
├── server/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── utils/
│   ├── server.js
│   └── package.json
├── .github/
│   └── workflows/
│       └── ci.yml
├── .env.example
├── .gitignore
├── docker-compose.yml
├── README.md
└── ANTIGRAVITY.md
```

You may adjust the structure if needed, but keep frontend and backend clearly separated.

## 6. Backend Requirements

Use Express.js and CommonJS.

Suggested API endpoints:

### Patient and token
- `POST /api/tokens` — create a patient visit and generate a token.
- `GET /api/tokens/:tokenNumber` — retrieve a token's status without exposing private patient information.
- `GET /api/queue/:department` — get the public queue for a department.

### Staff authentication
- `POST /api/auth/login` — staff login.
- `GET /api/auth/me` — get the authenticated staff user's basic details.

### Admin token management
- `GET /api/admin/tokens` — list and filter tokens for today.
- `PATCH /api/admin/tokens/:id/status` — update a token status.
- `GET /api/admin/summary` — return simple daily counts.

Use appropriate HTTP status codes and consistent JSON responses. Add centralized error handling and validate all incoming data on the server.

## 7. MongoDB Models

Create at least these Mongoose models:

### Token
Suggested fields:
- `tokenNumber`
- `department`
- `patientName`
- `mobileNumber`
- `age`
- `gender`
- `visitDate`
- `status`
- `createdAt`
- `updatedAt`

### Counter
Use this model (or an equivalent atomic counter strategy) to safely allocate sequential token numbers by department and date.

Suggested fields:
- `department`
- `dateKey`
- `sequence`

Add suitable indexes. Ensure token uniqueness is enforced at the database level with a unique compound index, such as department + date key + sequence, or an equivalent design.

### StaffUser
Suggested fields:
- `name`
- `email`
- `passwordHash`
- `role`

Never store plain-text passwords.

## 8. Security and Reliability

- Hash staff passwords using bcrypt.
- Protect admin APIs with authentication middleware.
- Validate and sanitize input.
- Use Helmet and a controlled CORS configuration.
- Do not return stack traces or secrets to the client.
- Keep `.env` out of Git.
- Add rate limiting to login and public token creation endpoints.
- Do not expose patient mobile numbers on public pages.
- Use database indexes and handle duplicate-key errors.
- Ensure token creation is safe under concurrent requests.
- Use UTC or a clearly documented timezone strategy for dates; display the hospital's local time consistently.
- Do not claim the demo is production-ready for real patient data without a security, privacy, and compliance review.

## 9. DevOps Requirements

This project is also intended to demonstrate DevOps fundamentals.

### Docker
- Create a Dockerfile for the frontend.
- Create a Dockerfile for the backend.
- Create a `docker-compose.yml` to run the frontend, backend, and MongoDB locally.
- Use environment variables for database connection and application configuration.
- Add persistent storage for the local MongoDB container.
- Include health checks where practical.

### GitHub Actions
Create a basic CI workflow that runs on pushes and pull requests:
- Install frontend dependencies.
- Run frontend build.
- Install backend dependencies.
- Run available backend tests or syntax checks.
- Fail the workflow if a required check fails.

Do not add deployment secrets or deploy automatically unless explicitly requested. Document how CI/CD could later deploy to a cloud VM such as AWS EC2.

## 10. Environment Variables

Provide an `.env.example` with placeholders, such as:

```env
PORT=5000
MONGODB_URI=mongodb://mongo:27017/mediqueue
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change_this_for_local_demo
```

The application must not depend on the example values being used in production. Explain local setup and secret handling in the README.

## 11. Testing and Acceptance Criteria

The project is considered complete when:

1. A patient can submit the registration form.
2. Invalid form submissions are rejected with helpful messages.
3. A valid submission is saved in MongoDB.
4. A unique department-specific token is generated.
5. Token details are displayed after successful registration.
6. A visitor can check token status without seeing private contact information.
7. Staff can log in.
8. Unauthenticated users cannot access admin APIs.
9. Staff can view and update today's queue.
10. The public queue view does not reveal private patient details.
11. The application runs locally using the documented commands.
12. Docker Compose can start the application and MongoDB.
13. The GitHub Actions workflow runs the defined checks successfully.

## 12. Development Instructions for Antigravity

1. Inspect the existing project before making changes.
2. If the folder is empty, scaffold the project using the structure above.
3. Implement the application in small, testable stages.
4. Use JavaScript only and CommonJS in all backend files.
5. Do not silently replace MongoDB with another database.
6. Do not add unnecessary features or complex architecture.
7. Do not invent real hospital details or use real patient data. Use clearly labelled sample data.
8. Create and maintain a complete README with prerequisites, installation, environment setup, run commands, Docker instructions, API overview, and troubleshooting.
9. Make sure the frontend and backend start successfully.
10. Run the available build and test checks, fix errors, and report any checks that could not be run.
11. Do not overwrite existing user files or environment values without explaining the change and obtaining approval where appropriate.
12. At completion, summarize the files created, commands to run, environment variables needed, and any remaining manual setup.

## 13. Expected Deliverable

A working, responsive Smart Hospital Token Management System with:
- Patient token registration.
- Unique token generation.
- Public queue tracking.
- Staff login and admin dashboard.
- MongoDB persistence.
- Docker-based local setup.
- GitHub Actions CI checks.
- Clear setup and project documentation.

Keep the first version focused on reliable registration and queue management. Build the foundation cleanly so payments, advance appointments, multiple hospitals, and mobile applications can be added later.
