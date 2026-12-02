# StockWise

StockWise is a multi-warehouse inventory management application for tracking products, batches, stock movements, purchase orders, transfers, alerts, reporting, and audit activity. It is built with MongoDB, Express, Node.js, and React, and can run locally or as one Render Web Service.

## Contents

- [Features](#features)
- [Roles and access](#roles-and-access)
- [Technology and structure](#technology-and-structure)
- [Requirements](#requirements)
- [Local setup](#local-setup)
- [Demo data](#demo-data)
- [Tests](#tests)
- [Deploy one Render Web Service](#deploy-one-render-web-service)
- [Project documents](#project-documents)

## Features

- Business-scoped data with warehouses and assigned managers.
- Product catalog with categories, reorder levels, units, and expiry tracking.
- Batch stock-in, stock-out, adjustments, stock history, and FEFO stock issue.
- Purchase order drafting, submission, approval, partial receipt, complete receipt, and cancellation.
- Transfers between warehouses.
- Low-stock, near-expiry, and expired-stock alerts.
- Dashboard charts and operational reports.
- Audit log with integrity verification and CSV export.
- Account registration, sign-in, refresh sessions, staff management, and password changes.
- Supplier management and supplier references have been removed. Legacy supplier collections, if present in MongoDB, are left untouched and require separate database maintenance to remove.

The API is mounted under `/api/v1`. The frontend uses hash-based routes, for example `/#/login`.

## Roles and access

| Role    | Access                                                                                                                           |
| ------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Owner   | Business-wide access; manages warehouses and users; creates, approves, receives, and cancels purchase orders; creates transfers. |
| Manager | Assigned to exactly one warehouse; manages its inventory and can submit, approve, and record delivery for its purchase orders.   |
| Staff   | Inventory operations and purchase order drafting/submission; cannot approve or receive purchase orders.                          |
| Auditor | Read-only operational and report access, audit log, verification, and CSV export.                                                |

The API enforces role, business, and warehouse access. Frontend route restrictions are for navigation and are not the security boundary.

## Technology and structure

- **Frontend:** React, Vite, React Router, Tailwind CSS, TanStack Query.
- **Backend:** Node.js, Express, Mongoose, JWT sessions, HTTP-only refresh cookies.
- **Database:** MongoDB. Transactions are used for inventory and related record updates, so the MongoDB deployment must support transactions (a replica set or sharded cluster).
- **Production serving:** Express serves the built React app from `frontend/dist` and serves API routes from the same origin.

```text
.
├── backend/
│   ├── scripts/       # Demo data seed
│   ├── src/           # Express app, API, models, services, middleware
│   └── tests/         # Node test suite
├── docs/              # Technical report and release checklist
├── frontend/
│   ├── src/           # React pages, components, routes, API client
│   └── public/        # Static frontend assets
├── .node-version      # Node version used by Render
├── package.json       # Root build and start scripts
└── README.md
```

## Requirements

- Node.js **24.22.1** (also declared through `.node-version`; supported range in the root package is `>=22.12.0 <25`).
- npm (included with Node.js).
- MongoDB configured as a replica set for local development, tests, and production transactions. MongoDB Atlas is suitable when configured with transaction support.
- Git for cloning and deployment.

## Local setup

1. Start a local MongoDB replica set named `rs0` and initialize it once, for example with `rs.initiate()` in `mongosh`.
2. Copy `backend/.env.example` to `backend/.env` and set local database values and two different random JWT secrets of at least 32 bytes each. Keep `.env` files out of Git.

   PowerShell:

   ```powershell
   Copy-Item backend/.env.example backend/.env
   ```

   macOS/Linux:

   ```sh
   cp backend/.env.example backend/.env
   ```

3. Install dependencies from each package lockfile:

   ```sh
   cd backend
   npm ci
   cd ../frontend
   npm ci
   ```

4. Start the API and frontend in separate terminals from the repository root:

   ```sh
   npm --prefix backend run dev
   ```

   ```sh
   npm --prefix frontend run dev
   ```

   The backend defaults to `http://localhost:5000`; Vite defaults to `http://localhost:5173`. The frontend development API URL is in `frontend/.env.example`. For local development, copy that file to `frontend/.env` if needed.

### Environment variables

`backend/.env.example` documents the backend variables. The application requires `MONGODB_URI`. In production it also requires:

| Variable                 | Purpose                                                                                  |
| ------------------------ | ---------------------------------------------------------------------------------------- |
| `NODE_ENV`               | Set to `production` on the hosting service.                                              |
| `MONGODB_URI`            | Connection string for the StockWise database.                                            |
| `JWT_ACCESS_SECRET`      | Unique random secret, at least 32 bytes.                                                 |
| `JWT_REFRESH_SECRET`     | A different unique random secret, at least 32 bytes.                                     |
| `JWT_ACCESS_EXPIRES_IN`  | Access-token lifetime, normally `15m`.                                                   |
| `JWT_REFRESH_EXPIRES_IN` | Refresh-token lifetime, normally `7d`.                                                   |
| `CLIENT_URL`             | Exact frontend origin; no path or trailing slash. Comma-separated origins are supported. |
| `PORT`                   | Set automatically by Render. Locally it defaults to `5000`.                              |

`MONGODB_TEST_URI` is for tests and must point to a separate test database. Do not use production data for tests. The app connects directly to the database named in `MONGODB_URI`; deployment does not copy or transform database records.

For the one-service deployment, leave `VITE_API_BASE_URL` unset so the frontend calls `/api/v1` on the same origin. Do not put secrets in `VITE_*` variables because they are embedded in the browser build.

## Demo data

To create the sample business in a local development database:

```sh
cd backend
npm run seed:demo
```

Set `NODE_ENV=development` and point `MONGODB_URI` to the intended local replica-set database first. The script is transactional, refuses to run in production, and exits without changing data if its demo seed marker already exists. It creates two warehouses, an owner, two managers, an auditor, sample products/categories, batches, stock movements, purchase orders, alerts, a transfer, and audit entries. It prints the demo account credentials when it completes; use them only with the local demo database.

## Tests

The backend uses Node's built-in test runner. Configure `MONGODB_TEST_URI` to a dedicated test MongoDB database, then run:

```sh
cd backend
npm test
```

Never point `MONGODB_TEST_URI` at a production database. The tests may create and modify records in the configured test database.

## Deploy one Render Web Service

Deploy the repository as **one Web Service**. Do not create separate frontend and backend services for this setup.

1. In Render, create or use the Web Service connected to this GitHub repository and the `main` branch. Enable automatic deploys if desired.
2. Leave **Root Directory** blank so Render runs from the repository root.
3. Configure these commands:

   | Setting           | Value            |
   | ----------------- | ---------------- |
   | Build Command     | `npm run build`  |
   | Start Command     | `npm start`      |
   | Health Check Path | `/api/v1/health` |

   The root build script installs backend production dependencies, installs frontend dependencies including Vite, and builds the React app into `frontend/dist`. The start script runs the Express server, which serves both the frontend and API.

4. Add these environment variables in the Render service settings:

   | Variable                 | Value                                                                      |
   | ------------------------ | -------------------------------------------------------------------------- |
   | `NODE_ENV`               | `production`                                                               |
   | `MONGODB_URI`            | MongoDB Atlas or other transaction-capable MongoDB connection string.      |
   | `JWT_ACCESS_SECRET`      | Unique random value of at least 32 bytes.                                  |
   | `JWT_REFRESH_SECRET`     | A different unique random value of at least 32 bytes.                      |
   | `JWT_ACCESS_EXPIRES_IN`  | `15m`                                                                      |
   | `JWT_REFRESH_EXPIRES_IN` | `7d`                                                                       |
   | `CLIENT_URL`             | The exact HTTPS origin, for example `https://stockwise-hupe.onrender.com`. |

   Render supplies `PORT`; do not hardcode it. Keep secrets in Render's environment settings. Do not set `VITE_API_BASE_URL` for this single-origin setup. Keep `MONGODB_TEST_URI` out of production unless it is needed for a separate test process.

5. Configure MongoDB network access to allow connections from Render as appropriate for your MongoDB provider. Use a database user restricted to the StockWise database, and keep database backups enabled.
6. Wait for Render to report a successful deploy, then verify:
   - `https://<your-service>.onrender.com/` shows the StockWise sign-in screen.
   - `https://<your-service>.onrender.com/api/v1/health` returns HTTP 200 with a success response.
   - Render logs show a MongoDB connection and a running server.

Render free instances may sleep when idle; the first request after inactivity can take longer.

## Project documents

- [Technical report](docs/StockWise_Technical_Report.docx)
- [Release readiness checklist](docs/release-readiness.md)
