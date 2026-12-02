# StockWise release readiness

This checklist covers the production settings and staging rehearsal for the current application. Keep real credentials in the hosting provider's secret store; `.env.example` files contain demo values only.

## Required deployment settings

### Backend

Set these in the backend runtime's secret/environment configuration:

| Variable                 | Staging/production value                                                 |
| ------------------------ | ------------------------------------------------------------------------ |
| `NODE_ENV`               | `production`                                                             |
| `PORT`                   | Port assigned by the hosting platform, if required                       |
| `MONGODB_URI`            | MongoDB URI for the matching staging or production database              |
| `JWT_ACCESS_SECRET`      | Unique random value with at least 32 bytes                               |
| `JWT_REFRESH_SECRET`     | A different unique random value with at least 32 bytes                   |
| `JWT_ACCESS_EXPIRES_IN`  | `15m`                                                                    |
| `JWT_REFRESH_EXPIRES_IN` | `7d`                                                                     |
| `CLIENT_URL`             | Exact HTTPS frontend origin; comma-separated exact origins are supported |

The backend refuses to start in production when required variables are missing, JWT keys are too short or identical, or a frontend origin is not HTTPS. `MONGODB_TEST_URI` belongs in CI/test environments and should point to a separate test database.

### Frontend

Build with `VITE_API_BASE_URL` set to the deployed API base URL, including `/api/v1`, for example `https://api.example.com/api/v1`. Vite embeds `VITE_*` values into the built client, so never put secrets in frontend environment variables.

Use HTTPS for both apps. Prefer frontend and API hosts under the same site (for example `app.example.com` and `api.example.com`) so the refresh cookie's `SameSite=Strict` policy works. The backend marks the refresh cookie `HttpOnly` and `Secure` in production.

## MongoDB Atlas

- Use a dedicated application database user with access limited to the StockWise database.
- Keep `0.0.0.0/0` only during development; before staging and production, replace it with the deployment provider's documented outbound IP ranges and the small set of administrator IPs that need access.
- Use separate databases (and preferably separate database users) for tests, staging, and production.
- Confirm automated backups and a restore procedure before the first production release.

## Staging rehearsal

1. Deploy the backend and frontend to staging with staging-only secrets and database access.
2. Confirm `GET /api/v1/health` returns HTTP 200 and the frontend can make credentialed API requests from its configured origin.
3. Run the backend suite against the staging test database, never the production database.
4. In a browser, check owner and staff login, owner-only staff/product/category controls, staff stock-in/out/adjustment, purchase-order create/approve/receive flows, alerts, reports, and change-password validation. Complete the successful password-change submission manually in the browser, then sign in with the new password.
5. Check that invalid origins receive no CORS permission, production cookies carry `HttpOnly`, `Secure`, and `SameSite=Strict`, and application logs contain no credentials or tokens.
6. Record the deployed commit, confirm backup/restore access, and document the hosting provider's rollback action before production rollout.

## Remaining release inputs
