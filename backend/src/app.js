//  app.js only sets up Express (no server.listen) so Supertest can test it.
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const mongoSanitize = require("mongo-sanitize");
const routes = require("./routes/routes");
const errorHandler = require("./middleware/errorHandler");

const app = express();
app.set("trust proxy", 1); // Render sits behind a proxy

app.use(helmet()); // safe HTTP headers
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true })); // credentials = allow cookie
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 })); // 100 requests / 15 min / IP
app.use(express.json());
app.use(cookieParser());

app.get("/", (_req, res) => res.send("Shop Billing API is running"));

// Blocks NoSQL injection like { "email": { "$gt": "" } }
app.use((req, res, next) => {
  req.body = mongoSanitize(req.body);
  req.query = mongoSanitize(req.query);
  next();
});

app.use("/api", routes);
app.use(errorHandler); // must be LAST
module.exports = app;
