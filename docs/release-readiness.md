# StockWise release readiness

This checklist covers production settings and release checks for the current application. Keep real credentials in the hosting provider's secret store; `.env.example` files contain local development values only. StockWise is deployed as one Render Web Service from the repository root, with Express serving the React build and API.

## Required deployment settings

### Render Web Service

Use one Web Service connected to the repository root. Leave **Root Directory** blank.

| Render setting | Value |
| --- | --- |
| Build Command | `npm run build` |
| Start Command | `npm start` |
| Health Check Path | `/api/v1/health` |

Render supplies `PORT`. Do not create separate frontend and backend services for this deployment.

### Environment variables

Set these in the Render service's environment configuration:

| Variable                 | Staging/production value                                                 |
| ------------------------ | ------------------------------------------------------------------------ |
| `NODE_ENV`               | `production`                                                             |
| `PORT`                   | Supplied by Render; locally the backend defaults to `5000`                 |
| `MONGODB_URI`            | MongoDB URI for the matching staging or production database              |
| `JWT_ACCESS_SECRET`      | Unique random value with at least 32 bytes                               |
| `JWT_REFRESH_SECRET`     | A different unique random value with at least 32 bytes                   |
| `JWT_ACCESS_EXPIRES_IN`  | `15m`                                                                    |
| `JWT_REFRESH_EXPIRES_IN` | `7d`                                                                     |
| `CLIENT_URL`             | Exact HTTPS origin of the Render service; comma-separated exact origins are supported |

The backend refuses to start in production when required variables are missing, JWT keys are too short or identical, or a frontend origin is not HTTPS. `MONGODB_TEST_URI` belongs in CI/test environments and should point to a separate test database.

For this single-service deployment, leave `VITE_API_BASE_URL` unset so the frontend calls `/api/v1` on the same origin. Never put secrets in `VITE_*` variables; Vite embeds them in the browser build.

The backend marks refresh cookies `HttpOnly`, `Secure`, and `SameSite=Strict` in production.

## MongoDB Atlas

- Use a dedicated application database user with access limited to the StockWise database.
- Keep `0.0.0.0/0` only during development; before staging and production, replace it with the deployment provider's documented outbound IP ranges and the small set of administrator IPs that need access.
- Use separate databases (and preferably separate database users) for tests, staging, and production.
- Confirm automated backups and a restore procedure before the first production release.

## Staging rehearsal

1. Deploy the single Web Service to staging using the repository root, the commands above, staging-only secrets, and a staging database.
2. Confirm `GET /api/v1/health` returns HTTP 200 and the frontend can make credentialed API requests from its configured origin.
3. Run the backend suite against the staging test database, never the production database.
4. In a browser, check owner and staff login, owner-only staff/product/category controls, staff stock-in/out/adjustment, purchase-order create/approve/receive flows, alerts, reports, and change-password validation. Complete the successful password-change submission manually in the browser, then sign in with the new password.
5. Check that invalid origins receive no CORS permission, production cookies carry `HttpOnly`, `Secure`, and `SameSite=Strict`, and application logs contain no credentials or tokens.
6. Record the deployed commit, confirm backup/restore access, and document the hosting provider's rollback action before production rollout.
