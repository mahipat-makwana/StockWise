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

## Migrate current StockWise data

Migration is a one-time copy into a fresh target database. It does not modify the source database. Stop writes to the old app during the copy to get a consistent snapshot, take a normal database backup first, then set:

- `MONGODB_SOURCE_URI`: URI for the existing StockWise database.
- `MONGODB_URI`: URI for the new, empty `stockwise_next` database.

Run from `backend/` with `npm run migrate:data`. The script preserves IDs and existing collections, creates one `MAIN` warehouse per business, assigns imported batches and stock movements to it, and builds a verifiable legacy audit baseline. Refresh-token sessions are intentionally not copied; users sign in again in the new app. If an import is interrupted, rerun with `MIGRATION_RESUME=true` before anyone writes to the target; do not use resume mode against a database that has begun serving the new app. Review imported document counts and sign in to the new app before switching users over. Keep the old database and app available as rollback until acceptance.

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
| Owner | All warehouses; administer warehouses and users; create, approve, receive, and cancel purchase orders. |
| Manager | One assigned warehouse; receive/issue/adjust stock, submit and receive orders for that warehouse, and initiate transfers out of it. |
| Staff | Inventory operations and purchase order drafting/submission. |
| Auditor | Read-only operational/report access plus audit log, verification, and CSV export. |

Every server route enforces role and business/warehouse scope. Client-side route hiding is for navigation only and is not the security boundary.

## Project notes

The transformation plan and approved decisions are in [`TRANSFORMATION_PLAN.md`](TRANSFORMATION_PLAN.md). API routes use the existing `/api/v1` prefix. Production hosting settings and the existing StockWise release guidance are under `docs/`.
