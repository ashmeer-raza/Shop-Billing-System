# Stockwise — Shop Inventory & Billing System

Stockwise is a shop inventory and billing application I built to bring common shop operations into one place. It covers product and stock management, customer records, billing, invoice tracking, and reports.

The project uses the MERN stack. I focused on keeping the workflow straightforward for shop staff while separating Admin and Staff permissions on the backend.

## What you can do with Stockwise

- **Manage products and stock:** Admins can add and update products, organize them by category, manage suppliers, and record incoming stock.
- **Create bills:** Staff and Admins can search for products, add items to a bill, apply a discount, calculate GST, and create an invoice.
- **Track customers and payments:** Customer details are stored with invoices, and invoices can be marked paid or have payments recorded.
- **Review shop activity:** The dashboard shows summary cards and charts. Reports can be filtered by date.
- **Get live updates:** Socket.IO is used for notifications such as new invoices and low-stock items.
- **Control access:** Admins manage the shop and create Staff accounts. Staff can access the billing workflow without access to shop-management screens.

## Tech stack

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, Redux Toolkit |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT access tokens, rotating refresh tokens, HTTP-only cookies |
| Real-time updates | Socket.IO |
| API protection | Express validation, role middleware, Helmet, CORS, rate limiting, Mongo input sanitizing |
| Testing | Jest, Supertest |

## How the workflow works

1. An Admin account is created through the protected, one-time setup process.
2. The Admin adds products, categories, suppliers, and Staff accounts.
3. When new stock arrives, the Admin records it through the stock-in workflow.
4. Staff or Admins create bills by selecting products and quantities.
5. The application checks available stock, calculates the discount and GST, and saves the invoice.
6. The invoice can be opened and printed. Payment status can be tracked from the invoice record.

## Screenshots and sample invoice

The project media bundle contains screenshots of the dashboard, product list, billing screen, reports, and other shop-management pages, along with a sample invoice PDF.

To display these files directly on GitHub, add the images and PDF to the repository (for example, under `docs/screenshots/` and `docs/invoices/`) and link them here. The uploaded media bundle is not yet stored in the repository, so I have not added image links that would appear broken to visitors.

## A few implementation details

### Authentication and roles

The first Admin is created using the `INITIAL_ADMIN_SETUP_KEY`. The setup endpoint is disabled once an Admin exists. Admin-created accounts are assigned the Staff role by the backend.

Access tokens are short-lived. Refresh tokens are rotated when used, and the database stores a SHA-256 hash of the current refresh token rather than the raw token. Logging out removes that hash so the token can no longer be used.

### Consistent stock updates

Invoice creation, payment recording, and supplier stock-in run inside MongoDB transactions. When an invoice is created, stock is reduced using an atomic condition that checks the available quantity. This helps prevent two simultaneous bills from selling more items than are in stock.

### Search and pagination

Product and invoice lists support search, sorting, and pagination. This keeps list requests manageable instead of loading every record at once.

## Project structure

```text
backend/
  src/
    controllers/   # Request handling and business logic
    middleware/    # Authentication, role checks, and error handling
    models/        # Mongoose models
    routes/        # API routes and validation
    utils/         # Shared utilities and API errors

frontend/
  src/
    api/           # Axios client and token refresh handling
    components/    # Shared UI components
    hooks/         # Custom React hooks
    pages/         # Authentication and shop screens
    store/         # Redux slices and application state
```

## Getting started

### Prerequisites

- Node.js 22.12 or newer
- MongoDB Atlas, or a local MongoDB instance configured as a replica set

> MongoDB transactions require a replica set. A standalone local MongoDB server will not support the transaction workflows used by this project.

### 1. Clone the repository

```bash
git clone https://github.com/ashmeer-raza/Shop-Billing-System.git
cd Shop-Billing-System
```

### 2. Configure the backend

Create a `.env` file in the `backend` directory using `.env.example` as a reference.

Set the following values:

```env
MONGO_URI=your_mongodb_connection_string
ACCESS_SECRET=your_access_token_secret
REFRESH_SECRET=your_refresh_token_secret
INITIAL_ADMIN_SETUP_KEY=your_one_time_setup_key
```

Use different strong values for the access and refresh secrets. Do not commit your `.env` file.

### 3. Configure the frontend

Create a `.env` file in the `frontend` directory. The local API URL is:

```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Start the backend

```bash
cd backend
npm install
npm run dev
```

### 5. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

### 6. Create the Admin account

Open [http://localhost:5173/register](http://localhost:5173/register) and complete the one-time Admin setup using `INITIAL_ADMIN_SETUP_KEY`.

After the Admin account has been created, remove the setup key from the backend environment and restart the backend. The Admin can then create Staff accounts from the Staff Accounts page.

## Roles and permissions

| Feature | Admin | Staff |
| --- | :---: | :---: |
| View products and create invoices | Yes | Yes |
| Add, edit, and delete products | Yes | No |
| Adjust stock and record stock-in | Yes | No |
| Manage customers, categories, and suppliers | Yes | No |
| Manage Staff accounts | Yes | No |
| View dashboard, invoices, and reports | Yes | Yes |

Staff customer lookup is available as part of the billing workflow. Staff cannot access the shop-management screens.

## API overview

The project includes a Postman collection at `postman/Shopwise.postman_collection.json`. Import it into Postman and set `baseUrl` to `http://localhost:5000/api`.

Some of the main routes are:

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/health` | Check whether the API is running |
| POST | `/auth/setup-admin` | Create the first Admin account |
| POST | `/auth/login` | Sign in |
| POST | `/auth/refresh` | Refresh the access token |
| POST | `/auth/logout` | Sign out and revoke the refresh token |
| GET, POST | `/users` | List and create Staff accounts (Admin only) |
| GET, POST | `/products` | List and create products |
| PUT, DELETE | `/products/:id` | Update or delete a product |
| PATCH | `/products/:id/stock` | Adjust product stock |
| GET, POST, PUT, DELETE | `/customers` | Manage customers (Admin only) |
| GET, POST, PUT, DELETE | `/categories` | Manage categories (Admin only) |
| GET, POST, PUT, DELETE | `/suppliers` | Manage suppliers (Admin only) |
| POST | `/purchases` | Record received stock |
| GET, POST | `/invoices` | List invoices and create a bill |
| GET | `/invoices/:id` | Get invoice details |
| PATCH | `/invoices/:id/pay` | Record a payment |
| GET | `/dashboard` | Load dashboard data |
| GET | `/reports?from=YYYY-MM-DD&to=YYYY-MM-DD` | Load reports for a date range |

Product and invoice list endpoints accept `page`, `limit`, `search`, and `sortBy` query parameters.

## Running tests

Run the backend tests:

```bash
cd backend
npm test
```

Run the frontend tests and production build:

```bash
cd frontend
npm test
npm run build
```

The current test suite includes backend Supertest cases for authentication, product creation, and invoice stock behavior, plus focused frontend tests for shared UI and login behavior.

## Deployment notes

- **MongoDB Atlas:** Create a cluster and database user, configure Network Access for the backend host, and use the connection string as `MONGO_URI`.
- **Render:** Deploy the `backend` directory as a Web Service. Use `npm install` as the build command and `npm start` as the start command. Configure the production environment variables, including `CLIENT_URL`.
- **Vercel:** Deploy the `frontend` directory as a Vite project. Set `VITE_API_URL` to the deployed backend URL ending in `/api`.

Use HTTPS for both deployed applications. The refresh cookie is configured with `Secure` and `SameSite=None` in production.

## What I learned

Building Stockwise gave me practical experience connecting a React frontend to an Express API, managing shared state with Redux Toolkit, and structuring MongoDB data for a real workflow. I also worked through authentication and role-based access, transactional stock updates, invoice calculations, API validation, and testing the backend routes.

## Repository

[View the source code on GitHub](https://github.com/ashmeer-raza/Shop-Billing-System)
