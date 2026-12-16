# Stockwise Demo Environment

The demo backend must use a separate Atlas cluster and database. The backend fails to start with `DEMO_MODE=true` unless its MongoDB URI uses a hostname containing `demo`, the database is exactly `shop_billing_demo`, and the configured access/refresh secrets are distinct generated values. The seeder has an additional explicit confirmation flag.

The local `backend/.env` points to an Atlas database without a demo/test name. Its environment could not be classified as production or development from this repository, so it was not used or modified.

## 1. Create a separate deployment

1. Create a new MongoDB Atlas project and cluster named with `demo` (for example `stockwise-demo`). Use a dedicated database user and keep the cluster empty of production data. Set the database name in the URI to `shop_billing_demo`.
2. Configure Atlas Network Access to allow only the demo Render service's current outbound IP ranges. Do not allow all IP addresses.
3. Create a separate Render Web Service from this repository with root directory `backend`, build command `npm install`, and start command `npm start`.
4. Create a separate Vercel project from the same repository with root directory `frontend`, build command `npm run build`, output directory `dist`, and the Vercel SPA rewrite already in `frontend/vercel.json`.
5. Set the demo Render variables from `backend/.env.demo.example`, except `DEMO_STAFF_PASSWORD`, which is seeder-only and must not be configured on Render. Generate new, distinct `ACCESS_SECRET` and `REFRESH_SECRET` values (at least 32 characters), set `DEMO_MODE=true`, `DEMO_DATABASE_NAME=shop_billing_demo`, and `DEMO_STAFF_EMAIL=demo@yourdomain.com`. Set `MONGO_URI` to the new demo cluster. Never reuse production settings. Do not set `INITIAL_ADMIN_SETUP_KEY` in the public demo service.
6. Set Vercel's `VITE_API_URL` to the new Render URL ending in `/api` and `VITE_DEMO_MODE=true`. Once Vercel provides its demo origin, set Render's `CLIENT_URL` to that exact HTTPS origin. Redeploy after changing environment variables.

Render stores service environment variables outside source control and lists service outbound IP ranges in its dashboard; Vercel environment variable changes apply to new deployments. See [Render environment variables](https://render.com/docs/configure-environment-variables), [Render outbound IPs](https://render.com/docs/outbound-ip-addresses), and [Vercel environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables).

## 2. Seed fictional data

For local seeding, copy `backend/.env.demo.example` to `backend/.env.demo`, then fill in the demo cluster URI and generated secrets. Generate a unique `DEMO_STAFF_PASSWORD` with a password manager; it is hashed by the seeder and is not used by the credential-free demo login endpoint. Keep `.env.demo` private; it is ignored by Git.

To run locally without reading or replacing the ordinary `backend/.env`, use `cd backend && npm run dev:demo`. For the frontend, copy `frontend/.env.demo.example` to `frontend/.env.demo` and run `cd frontend && npm run dev:demo`. Both demo files are ignored by Git. The frontend's demo flag hides the Admin bootstrap link and route; the backend remains the security boundary.

From `backend`, run:

```bash
npm run seed:demo -- --confirm-demo-database
```

The script loads only `.env.demo`; it will not fall back to the ordinary `.env`. It checks demo mode, the exact database name, a demo-named MongoDB host, and the connected database before writing. It refuses to run without the explicit flag. It creates or preserves one Staff account, two categories, three fictional products, two fictional suppliers, one fictional customer, and two sample invoices. Re-running it leaves existing records and the staff password unchanged. If a sample account with the configured email already has a non-Staff role, seeding stops.

After seeding, configure the Render service with the same demo `MONGO_URI`, `DEMO_MODE`, database name, staff email, and token secrets. `DEMO_STAFF_PASSWORD` is needed only for the local seeder and should not be configured on Render.

## 3. Demo login

When the demo backend starts with a valid demo configuration, recruiters can call:

```http
POST /api/auth/demo-login
```

No password or account identifier is accepted from the request. The backend looks up only `DEMO_STAFF_EMAIL` with `role: "staff"`, then uses the existing session path to issue a short-lived JWT and HTTP-only rotating refresh cookie. If `DEMO_MODE` is not exactly `true`, the endpoint returns `404`. The endpoint uses the existing API rate limit.

The existing `/api/auth/login`, `/api/auth/refresh`, `/api/auth/logout`, bcrypt hashing, and role middleware remain in place. Admin setup is disabled in demo mode. Session responses include `isDemo` so the frontend can restore the demo banner after a refresh.

## Demo Staff permissions

Backend middleware permits Staff to view products, use billing customer lookup, create invoices (which deduct stock transactionally), list/view invoices, and record payments. Staff cannot create/edit/delete products, adjust stock directly, manage customers/categories/suppliers/users, record purchases, access the dashboard, or view reports. There is no invoice-delete route. These restrictions are the same backend role rules used outside demo mode.

All demo users share this account and can see invoices and billing customer records created by other visitors in the demo database. Only enter fictional data. This demo database and backend must not contain or connect to production business data.

## Tests

From `backend`, run `npm test`. Tests cover enabled/disabled demo login, cookie refresh/logout/revocation, Staff role restrictions, invoice creation, configuration rejection for non-demo targets, and seeder repeat runs without duplicate records. Seeder tests use an in-memory model adapter; the script has not been run against an Atlas cluster by this change.
