# StockWise Next

An isolated MERN implementation of the approved multi-warehouse StockWise scope. The original StockWise app and the PHP reference remain separate and untouched.

## Features in this build

- Business-scoped warehouses; owner, staff, manager, and auditor roles. Each manager has exactly one assigned warehouse, selected by the owner when creating that account.
- Warehouse-scoped batch inventory, FEFO stock issue, stock movements, purchase receiving, transfers, and reorder reporting.
- Purchase order draft, submit, approve, partial receipt, complete receipt, and cancel states.
- A hash-chained audit log with verification and CSV export.
- Migrator for existing StockWise MongoDB collections, retaining document IDs and assigning existing stock to a default Main Warehouse.

## Setup

Use Node.js compatible with the project dependencies and MongoDB configured as a replica set. MongoDB transactions are used so stock, purchase order, movement, and audit writes commit or roll back together.

1. Start local MongoDB with replica set name `rs0` and initialize it once with `rs.initiate()` in `mongosh`.
2. Copy `backend/.env.example` to `backend/.env` and set unique JWT secrets. The example database is `stockwise_next`.
3. Install dependencies in `backend/` and `frontend/` with `npm install`.
4. Start the API (`npm run dev` in `backend/`) and Vite (`npm run dev` in `frontend/`).

## Deploy one Render Web Service

The repository root now provides the Render build and start scripts. Create one **Web Service** connected to this repository and leave **Root Directory** blank:

- Build Command: `npm run build`
- Start Command: `npm start`
- Health Check Path: `/api/v1/health`

The build script installs the backend production dependencies and all frontend dependencies (including Vite, which is a development dependency), then builds the app into `frontend/dist`. In production, Express serves that directory and falls back to `index.html` for client-side routes. The API remains under `/api/v1`.

Set these variables on the Render service:

- `NODE_ENV=production`
- `MONGODB_URI` to a MongoDB replica-set connection string (Atlas is suitable; the app uses transactions)
- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` to different random values of at least 32 bytes each
- `JWT_ACCESS_EXPIRES_IN=15m`
- `JWT_REFRESH_EXPIRES_IN=7d`
- `CLIENT_URL` to the exact HTTPS origin of the Render service, without a trailing slash or path

Render supplies `PORT`; do not hardcode a production port. Leave `VITE_API_BASE_URL` unset for this single-domain deployment so the frontend uses `/api/v1` on the same service. Allow the Render service's outbound IP ranges in the MongoDB Atlas IP access list. After deployment, `/` should load StockWise and `/api/v1/health` should return the API health response.

## Current data migration status

The backend package still declares a `migrate:data` command, but `backend/scripts/migrate-stockwise-data.js` is not present in this checkout. Do not run `npm run migrate:data` or assume deployment copies existing StockWise data automatically. Before switching to an existing production dataset, restore and verify the migration utility, or point the app only at a database whose data is already compatible with this application.

## Demo data

For local development, set `NODE_ENV=development` and point `backend/.env` at a development MongoDB replica set, then run `npm run seed:demo` from `backend/`. The script creates an isolated **StockWise Demo Distribution** business with Ahmedabad and Gandhinagar warehouses, one owner, two warehouse managers, an auditor, sample products and categories, near-expiry/expired batches, reorder alerts, purchase orders in several states, a transfer, and audit history. It is transactional, refuses to run in production, and safely exits without changing data when its seed marker is already present.

Demo logins:

| Role | Email | Password |
| --- | --- | --- |
| Owner | `admin@demo.com` | `admin123` |
| Ahmedabad manager | `manager1@demo.com` | `manager123` |
| Gandhinagar manager | `manager2@demo.com` | `manager123` |
| Auditor | `auditor@demo.com` | `auditor123` |

Use these accounts only with the local demo database. Do not point the seed command at production.

## Remove legacy supplier data

Supplier management, supplier ledger, and supplier references have been removed from the application. Existing MongoDB records are left untouched until explicitly cleaned. To permanently remove supplier references and the legacy `suppliers`, `supplierledgerentries`, and `supplierratings` collections, back up the database first, then run `npm run remove:supplier-data` from `backend/` with `CONFIRM_SUPPLIER_DATA_PURGE` set to the exact database name. For production databases, also set `ALLOW_PRODUCTION_DATA_PURGE=YES`. This cleanup cannot be undone without restoring a backup.

## Role rules

| Role | Access |
| --- | --- |
| Owner | All warehouses; administer warehouses and users; create, approve, receive, and cancel purchase orders; create transfers. |
| Manager | One assigned warehouse; receive/issue/adjust stock and submit, approve, and record delivery for orders at that warehouse. |
| Staff | Inventory operations and purchase order drafting/submission. |
| Auditor | Read-only operational/report access plus audit log, verification, and CSV export. |

Every server route enforces role and business/warehouse scope. Client-side route hiding is for navigation only and is not the security boundary.

## Project notes

The transformation plan and approved decisions are in [`TRANSFORMATION_PLAN.md`](TRANSFORMATION_PLAN.md). API routes use the existing `/api/v1` prefix. Production hosting settings and the existing StockWise release guidance are under `docs/`.
