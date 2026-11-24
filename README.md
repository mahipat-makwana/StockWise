# StockWise

**Smart Inventory & Expiry Management System**

StockWise is a MERN-based inventory management application designed to help small and medium-sized businesses manage products, monitor stock levels, track expiry dates and make better inventory decisions.

## Project Objectives

- Digitize product and inventory records.
- Monitor stock quantities and low-stock products.
- Track product batches and expiry dates.
- Maintain stock-in, stock-out and adjustment history.
- Generate inventory and expiry reports.

## Planned Technology Stack

- **Frontend:** React.js, Vite
- **Backend:** Node.js, Express.js
- **Database:** MongoDB, Mongoose
- **Version Control:** Git and GitHub

## Development Approach

StockWise will initially be developed as a complete MERN full-stack application.

Python and AI-powered features are planned as a future enhancement after the core application is completed and tested.

## Environment Setup

The example files are demo templates only. Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`, then set values for the environment you are running. Keep real database credentials and JWT secrets in the ignored `.env` files or your deployment provider's secret store; never place them in `VITE_*` variables.

The backend needs `MONGODB_URI`, distinct `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values, both JWT expiry settings, and `CLIENT_URL`. `CLIENT_URL` is the exact frontend origin and may contain a comma-separated allowlist. Tests use `MONGODB_TEST_URI`, which must point to a separate test database.

Run the backend from `backend/` with `npm run dev`, and the frontend from `frontend/` with `npm run dev`. The local frontend origin is `http://localhost:5173` and the local API base is `http://localhost:5000/api/v1`. Production configuration and the staging rehearsal checklist are in [`docs/release-readiness.md`](docs/release-readiness.md).

## Project Status

Currently in development.

## Future Enhancements

- AI-powered inventory insights
- Demand trend analysis
- Intelligent replenishment suggestions
- Invoice data extraction
