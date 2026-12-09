# Isolated Demo Environment

This guide prepares a demo deployment without changing authentication, creating public sign-up, or touching the existing Atlas database. The demo Staff login is created only after a separate demo database and deployment are verified.

## Isolation rule

The local backend `.env` currently contains an Atlas connection whose database name does not identify it as demo or test data. That is not enough to establish whether it is production. The live Render environment cannot be inspected from this repository. Do not use that URI to create the demo user.

Create a separate MongoDB Atlas project and cluster for the demo. Keep it empty of production data and create a dedicated database user for this cluster. The project and cluster boundary ensures the demo backend has no production collections to query. Never copy actual customers, invoices, products, suppliers, or passwords.

## Deployment configuration

1. In Atlas, create a dedicated demo project and cluster. Create a database user for the demo cluster and configure Network Access for the demo Render service. Use the Render service's current outbound IP ranges; avoid opening the cluster to every IP address. Choose `shop_billing_demo` as the database name in the connection URI.
2. Create a second Render Web Service from this repository, named for the demo. Set **Root Directory** to `backend`, **Build Command** to `npm install`, and **Start Command** to `npm start`.
3. Add the variables from `backend/.env.demo.example` to that demo Render service. Set `MONGO_URI` to the new demo cluster, and generate new, different values for `ACCESS_SECRET`, `REFRESH_SECRET`, and `INITIAL_ADMIN_SETUP_KEY`. Do not reuse production values or commit real values to Git.
4. Create a separate Vercel project from this repository. Set **Root Directory** to `frontend`, build command to `npm run build`, output directory to `dist`, and set `VITE_API_URL` to the demo Render URL ending in `/api`.
5. After Vercel assigns the demo URL, set the demo Render service's `CLIENT_URL` to that exact HTTPS origin. Redeploy both projects after changing environment variables. Verify `https://<demo-backend>.onrender.com/api/health` returns a healthy response.

Use your password manager to create distinct random values for the three demo secrets. For a one-time local generator, run `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` separately for each secret. Do not paste output into source files or logs. The `.env.demo.example` files contain placeholders only; actual `.env.demo` files are ignored by Git.

## Create the private bootstrap Admin and Demo Staff

The first Admin is needed only to use the existing Admin-protected Staff Management page. It is not the visitor demo login.

1. Visit the **demo** Vercel URL at `/register` and create a private bootstrap Admin using the demo `INITIAL_ADMIN_SETUP_KEY`. Keep this Admin credential private.
2. After the Admin exists, remove `INITIAL_ADMIN_SETUP_KEY` from the demo Render service and redeploy. The backend setup endpoint then remains disabled.
3. Sign in to the demo app as that Admin, open **Staff accounts**, and create:
   - Name: `Demo Staff`
   - Email: `demo@yourdomain.com`
   - Role: assigned by the backend as `staff`
   - Password: generate a new value in a password manager (at least 6 characters and at most 72 bytes). Do not commit it or put it in frontend code. Share it with demo users through an appropriate private channel.
4. Add only fictional products, customers, suppliers, purchases, and invoices to the demo database. The application currently has no data seeder, so enter any sample data in the demo app itself.

No Demo Staff account has been created by this repository change. It must be created in the verified demo deployment using the Admin-only flow above.

## Current Staff permissions

These permissions are enforced by backend route middleware. Hiding a page or button is not the access control boundary.

| Operation | Staff access |
| --- | --- |
| View/search products | Allowed (`GET /products`) |
| Create invoices and automatically deduct stock | Allowed (`POST /invoices`) |
| List and view invoices | Allowed (`GET /invoices`, `GET /invoices/:id`) |
| Record invoice payments | Allowed (`PATCH /invoices/:id/pay`) |
| Billing customer lookup | Allowed (`GET /billing/customers`); returns customer records from that database |
| Create/edit/delete products or adjust stock directly | Denied; Admin only |
| Manage customers, categories, suppliers, purchases, or Staff users | Denied; Admin only |
| View dashboard and reports | Denied; Admin only |

The visitor account is shared, so visitors can see invoices and billing customers created by other visitors in the demo database. Keep all demo data fictional and do not use this account for production. The separate database is essential to prevent production-data access.

## Source references

- [Render environment variables](https://render.com/docs/configure-environment-variables)
- [Render outbound IP ranges](https://render.com/docs/outbound-ip-addresses)
- [Vercel environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables)
- [MongoDB database users and roles](https://www.mongodb.com/docs/manual/reference/database-users/)
