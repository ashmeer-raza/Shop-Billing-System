const router = require("express").Router();
const { body, validationResult } = require("express-validator");
const auth = require("../middleware/auth");
const checkRole = require("../middleware/checkRole");
const A = require("../controllers/authController");
const P = require("../controllers/productController");
const I = require("../controllers/invoiceController");
const S = require("../controllers/shopController");

// Fresher Note: Runs after validation rules; stops the request if any rule failed.
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, message: errors.array()[0].msg });
  next();
};

// Public readiness check, useful when confirming the backend is running.
router.get("/", (_req, res) => res.json({ success: true, message: "Shop billing API is ready" }));
router.get("/health", (_req, res) => res.json({ success: true, message: "API is healthy" }));

// ---- Auth (public) ----
router.post("/auth/register", [body("name").notEmpty().withMessage("Name required"),
  body("email").isEmail().withMessage("Valid email required").normalizeEmail(),
  body("password").isLength({ min: 6 }).withMessage("Password min 6 chars")], validate, A.register);
router.post("/auth/login", [body("email").isEmail().withMessage("Valid email required").normalizeEmail(),
  body("password").notEmpty().withMessage("Password required")], validate, A.login);
router.post("/auth/refresh", A.refresh);
router.post("/auth/logout", A.logout);

// ---- Products: staff can VIEW, only admin can change ----
router.get("/products", auth, P.getProducts);
router.post("/products", auth, checkRole("admin"), [body("name").notEmpty().withMessage("Name required"),
  body("sku").notEmpty().withMessage("SKU required"),
  body("sellingPrice").isNumeric().withMessage("Selling price must be a number")], validate, P.createProduct);
router.put("/products/:id", auth, checkRole("admin"), P.updateProduct);
router.delete("/products/:id", auth, checkRole("admin"), P.deleteProduct);
router.patch("/products/:id/stock", auth, checkRole("admin"), P.adjustStock);

// Admin manages shop setup and stock-in; staff can view products and create bills.
router.get("/dashboard", auth, checkRole("admin"), S.dashboard);
router.get("/reports", auth, checkRole("admin"), S.reports);
router.get("/categories", auth, checkRole("admin"), S.categories.list);
router.post("/categories", auth, checkRole("admin"), S.categories.create);
router.put("/categories/:id", auth, checkRole("admin"), S.categories.update);
router.delete("/categories/:id", auth, checkRole("admin"), S.categories.remove);
router.get("/suppliers", auth, checkRole("admin"), S.suppliers.list);
router.post("/suppliers", auth, checkRole("admin"), S.suppliers.create);
router.put("/suppliers/:id", auth, checkRole("admin"), S.suppliers.update);
router.delete("/suppliers/:id", auth, checkRole("admin"), S.suppliers.remove);
router.get("/customers", auth, S.customers.list);
router.post("/customers", auth, checkRole("admin"), S.customers.create);
router.put("/customers/:id", auth, checkRole("admin"), S.customers.update);
router.delete("/customers/:id", auth, checkRole("admin"), S.customers.remove);
router.post("/purchases", auth, checkRole("admin"), S.createPurchase);

// ---- Invoices: admin AND staff (billing) ----
router.post("/invoices", auth, checkRole("admin", "staff"), I.createInvoice);
router.get("/invoices", auth, I.getInvoices);
router.get("/invoices/:id", auth, I.getInvoice);
router.patch("/invoices/:id/pay", auth, I.recordPayment);

module.exports = router;
