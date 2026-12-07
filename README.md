# Stockwise Shop Inventory & Billing

A single shop inventory and billing app built as a small MERN project. It is designed to be easy to run and explain in a fresher interview.

## What the app includes

- Admin and staff login, registration, logout, short lived access JWT, and a 7 day refresh token in an httpOnly cookie.
- Admin product management; staff can view products and create bills.
- Product search, sort, and pagination with one consistent query pattern.
- Customers, categories, suppliers, and stock-in records.
- GST invoice creation, discount, stock check, payment status, and a printer friendly invoice.
- Dashboard cards and two charts, report date filters, and simple live Socket.IO notifications.
- Express validation, role middleware, one error handler, Helmet, CORS, rate limit, and Mongo input sanitizing.

## Folder map

```text
backend/src/
  controllers/  # Request logic and calculations
  middleware/   # Access token, role check, and errors
  models/       # Mongoose collections
  routes/       # REST endpoints and input validation
  utils/        # ApiError for readable HTTP errors
frontend/src/
  api/          # Axios client and token refresh
  components/   # Shared form, table, state, and navigation pieces
  hooks/        # useAuth and useDebounce
  pages/        # Login plus shop screens
  store/        # auth, products, invoices Redux slices
```

## Run locally

Requirements: Node.js 22.12 or newer and a MongoDB Atlas database (or local MongoDB).

1. In Atlas, create a database user, allow your development IP in Network Access, and copy the connection string. Replace `<username>`, `<password>`, and `<cluster>` in the URI.
2. In `backend`, copy `.env.example` to `.env`. Set `MONGO_URI`, `ACCESS_SECRET`, and `REFRESH_SECRET` to your own values. Keep the two secrets different and do not commit `.env`.
3. In `frontend`, copy `.env.example` to `.env`. The local API URL is already set to `http://localhost:5000/api`.
4. Install and start the backend:

   ```sh
   cd backend
   npm install
   npm run dev
   ```

5. In another terminal, install and start the frontend:

   ```sh
   cd frontend
   npm install
   npm run dev
   ```

6. Open `http://localhost:5173/register`. The first account becomes Admin; later accounts are Staff. Add products and suppliers, then record stock-in before billing.

## Roles

| Action | Admin | Staff |
| --- | --- | --- |
| View products and create invoices | Yes | Yes |
| Add, edit, delete products and adjust stock | Yes | No |
| Manage customers, categories, and suppliers | Yes | View only |
| Receive stock from a supplier | Yes | No |
| View dashboard, invoices, and reports | Yes | Yes |

The first registered account is convenient for a learning project. For a real shop, registration should be invite only so a stranger cannot claim the first admin account.

## API and Postman

Import [`postman/Shopwise.postman_collection.json`](postman/Shopwise.postman_collection.json) into Postman and set `baseUrl` to `http://localhost:5000/api`. Sign in, copy the returned `accessToken` into the collection's `token` variable, then try Products and Invoices. The browser stores the refresh cookie automatically; Postman may need its cookie jar enabled.

Main routes:

- `GET /` or `GET /health` to confirm the API is running
- `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`
- `GET|POST /products`, `PUT|DELETE /products/:id`, `PATCH /products/:id/stock`
- `GET|POST|PUT|DELETE /customers`, `/categories`, `/suppliers`
- `POST /purchases` to add received stock
- `GET|POST /invoices`, `GET /invoices/:id`, `PATCH /invoices/:id/pay`
- `GET /dashboard`, `GET /reports?from=YYYY-MM-DD&to=YYYY-MM-DD`

Product and invoice lists accept `page`, `limit`, `search`, and `sortBy`, for example `GET /products?page=1&limit=10&search=tea&sortBy=createdAt`.

The project defines three query indexes: unique product SKU, unique invoice number, and product name plus category for catalogue filters. This is a single shop, so there is no company field to include in the third index.

## Tests and build

```sh
cd backend && npm test
cd frontend && npm test
cd frontend && npm run build
```

The backend suite has five Supertest cases for login, product creation, and invoice stock behavior. The frontend suite has two focused tests for the shared Button and Login flow.

## Screenshots

Add screenshots here before publishing your portfolio: Dashboard, Product list, New Bill, and Printed Invoice.

## Deploy in simple steps

### MongoDB Atlas

Create a free cluster, add a database user, allow the backend host through Network Access, and use the connection URI as `MONGO_URI`.

### Backend on Render

Create a Web Service from the Git repository. Set Root Directory to `backend`, Build Command to `npm install`, and Start Command to `npm start`. Add every variable from `backend/.env.example`. Set `NODE_ENV=production`, a strong pair of secrets, the Atlas URI, and `CLIENT_URL` to the deployed frontend origin.

### Frontend on Vercel

Import the repository as a Vite project and set Root Directory to `frontend`. Add `VITE_API_URL` with the Render API URL ending in `/api`, for example `https://your-shop-api.onrender.com/api`. Deploy, then put the final Vercel origin in Render's `CLIENT_URL` and redeploy the backend.

The refresh cookie uses `Secure` and `SameSite=None` in production, so use HTTPS on both deployed apps.

## Resume bullets

- Built a responsive single-shop inventory and billing app with React, Redux Toolkit, Express, MongoDB, and JWT authentication.
- Added role-based admin/staff access, product search and pagination, stock-in, GST invoices, partial payments, and printable bills.
- Added dashboard charts, low-stock and invoice notifications with Socket.IO, API validation, and focused Jest/Supertest and UI tests.

## Interview questions and short answers

1. **Why use React?** It lets the interface update from state, so product and invoice screens stay organized into reusable pieces.
2. **What does Vite do?** It runs the React development server and builds optimized static files for deployment.
3. **Why use Redux Toolkit?** It keeps shared login, product, and invoice state in one predictable store.
4. **What does Express do?** It receives HTTP requests, runs middleware, and calls the matching route handler.
5. **What is MVC here?** Models describe MongoDB data, controllers handle app logic, and routes connect URLs to controllers.
6. **Why MongoDB and Mongoose?** MongoDB stores shop records as documents; Mongoose adds schemas, validation, and convenient queries.
7. **What is a JWT?** A signed token that lets API middleware identify a logged in user without a server session lookup on every request.
8. **Why two tokens?** The access token expires quickly; the longer refresh token is held in an httpOnly cookie to request a new access token.
9. **What is RBAC?** Role Based Access Control: middleware allows an action only when the logged in user's role has permission.
10. **Why bcrypt?** It hashes passwords with a salt so the database never stores the original password.
11. **Why use `lean()`?** It returns plain objects for read-only lists and avoids extra Mongoose document behavior.
12. **Why search and paginate?** The API returns a small matching page instead of loading every product or invoice at once.
13. **How is invoice GST calculated?** The app applies 18% to the subtotal after discount and stores the calculated values with the invoice.
14. **How do you avoid selling more than available stock?** The invoice handler checks the requested total quantity for every product before reducing stock.
15. **What does Socket.IO add?** It sends a small live message when a new invoice is created or an item reaches its low-stock level.
