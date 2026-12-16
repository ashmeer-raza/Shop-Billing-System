const router = require("express").Router();
const { body, validationResult } = require("express-validator");
const auth = require("../middleware/auth");
const checkRole = require("../middleware/checkRole");
const A = require("../controllers/authController");
const P = require("../controllers/productController");
const I = require("../controllers/invoiceController");
const S = require("../controllers/shopController");

const admin = checkRole("admin");
const shopUser = checkRole("admin", "staff");
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res
      .status(400)
      .json({ success: false, message: errors.array()[0].msg });
  next();
};

const validName = (field = "name") =>
  body(field)
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage(`${field} is required`);
// Fresher Note: reject empty updates and bodies containing only fields this route ignores.
const requireOneField = (fields) => (req, res, next) => {
  const hasAcceptedField = fields.some((field) =>
    Object.prototype.hasOwnProperty.call(req.body || {}, field),
  );
  if (!hasAcceptedField)
    return res.status(400).json({
      success: false,
      message: "Provide at least one field to update",
    });
  next();
};
const validEmail = () =>
  body("email").isEmail().withMessage("Valid email required").normalizeEmail();
const validPassword = () =>
  body("password")
    .isLength({ min: 6, max: 72 })
    .withMessage("Password must be 6 to 72 characters");
const productCreateRules = [
  validName(),
  body("sku")
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage("SKU is required"),
  body("category").optional().trim().isLength({ max: 80 }),
  body("purchasePrice")
    .isFloat({ min: 0 })
    .withMessage("Purchase price must be zero or more")
    .toFloat(),
  body("sellingPrice")
    .isFloat({ min: 0 })
    .withMessage("Selling price must be zero or more")
    .toFloat(),
  body("stock")
    .optional()
    .isInt({ min: 0 })
    .withMessage("Stock must be a whole number")
    .toInt(),
  body("reorderLevel")
    .optional()
    .isInt({ min: 0 })
    .withMessage("Reorder level must be a whole number")
    .toInt(),
];
const productUpdateRules = [
  body("name").optional().trim().isLength({ min: 1, max: 100 }),
  body("sku").optional().trim().isLength({ min: 1, max: 50 }),
  body("category").optional().trim().isLength({ max: 80 }),
  body("purchasePrice").optional().isFloat({ min: 0 }).toFloat(),
  body("sellingPrice").optional().isFloat({ min: 0 }).toFloat(),
  body("stock").optional().isInt({ min: 0 }).toInt(),
  body("reorderLevel").optional().isInt({ min: 0 }).toInt(),
];
const contactRules = (required) => [
  ...(required
    ? [validName()]
    : [body("name").optional().trim().isLength({ min: 1, max: 100 })]),
  body("phone").optional().trim().isLength({ max: 30 }),
  body("address").optional().trim().isLength({ max: 300 }),
];

router.get("/", (_req, res) =>
  res.json({ success: true, message: "Shop billing API is ready" }),
);
router.get("/health", (_req, res) =>
  res.json({ success: true, message: "API is healthy" }),
);

// Bootstrap requires a private key from the server environment. There is no public sign-up.
router.post(
  "/auth/setup-admin",
  [
    body("setupKey").isString().notEmpty(),
    validName(),
    validEmail(),
    validPassword(),
  ],
  validate,
  A.setupAdmin,
);
router.post(
  "/auth/login",
  [validEmail(), body("password").notEmpty()],
  validate,
  A.login,
);
router.post("/auth/demo-login", A.demoLogin);
router.post("/auth/refresh", A.refresh);
router.post("/auth/logout", A.logout);

// Admin-only staff management. The controller always assigns the staff role.
router.get("/users", auth, admin, A.listUsers);
router.post(
  "/users",
  auth,
  admin,
  [validName(), validEmail(), validPassword()],
  validate,
  A.createStaff,
);

router.get("/products", auth, shopUser, P.getProducts);
router.post(
  "/products",
  auth,
  admin,
  productCreateRules,
  validate,
  P.createProduct,
);
router.put(
  "/products/:id",
  auth,
  admin,
  requireOneField([
    "name",
    "sku",
    "category",
    "purchasePrice",
    "sellingPrice",
    "stock",
    "reorderLevel",
  ]),
  productUpdateRules,
  validate,
  P.updateProduct,
);
router.delete("/products/:id", auth, admin, P.deleteProduct);
router.patch(
  "/products/:id/stock",
  auth,
  admin,
  [body("change").isInt().toInt()],
  validate,
  P.adjustStock,
);

router.get("/dashboard", auth, admin, S.dashboard);
router.get("/reports", auth, admin, S.reports);
router.get("/categories", auth, admin, S.categories.list);
router.post(
  "/categories",
  auth,
  admin,
  [validName()],
  validate,
  S.categories.create,
);
router.put(
  "/categories/:id",
  auth,
  admin,
  requireOneField(["name"]),
  [body("name").optional().trim().isLength({ min: 1, max: 100 })],
  validate,
  S.categories.update,
);
router.delete("/categories/:id", auth, admin, S.categories.remove);
router.get("/suppliers", auth, admin, S.suppliers.list);
router.post(
  "/suppliers",
  auth,
  admin,
  contactRules(true),
  validate,
  S.suppliers.create,
);
router.put(
  "/suppliers/:id",
  auth,
  admin,
  contactRules(false),
  validate,
  S.suppliers.update,
);
router.delete("/suppliers/:id", auth, admin, S.suppliers.remove);
router.get("/customers", auth, admin, S.customers.list);
router.get("/billing/customers", auth, shopUser, S.customers.list);
router.post(
  "/customers",
  auth,
  admin,
  contactRules(true),
  validate,
  S.customers.create,
);
router.put(
  "/customers/:id",
  auth,
  admin,
  contactRules(false),
  validate,
  S.customers.update,
);
router.delete("/customers/:id", auth, admin, S.customers.remove);
router.post(
  "/purchases",
  auth,
  admin,
  [
    body("supplierId").isMongoId().withMessage("Valid supplier required"),
    body("productId").isMongoId().withMessage("Valid product required"),
    body("quantity")
      .isInt({ min: 1 })
      .withMessage("Quantity must be a positive whole number")
      .toInt(),
    body("purchasePrice")
      .isFloat({ min: 0 })
      .withMessage("Purchase price must be zero or more")
      .toFloat(),
  ],
  validate,
  S.createPurchase,
);

router.post(
  "/invoices",
  auth,
  shopUser,
  [
    body("customerId")
      .optional()
      .isMongoId()
      .withMessage("Valid customer required"),
    body("customerName").optional().trim().isLength({ max: 100 }),
    body("discount")
      .optional()
      .isFloat({ min: 0 })
      .withMessage("Discount must be zero or more")
      .toFloat(),
    body("paidAmount")
      .optional()
      .isFloat({ min: 0 })
      .withMessage("Payment must be zero or more")
      .toFloat(),
    body("paymentMethod").optional().isIn(["Cash", "UPI", "Card", "Other"]),
    body("items").isArray({ min: 1 }).withMessage("Add at least one product"),
    body("items.*.productId").isMongoId().withMessage("Valid product required"),
    body("items.*.qty")
      .isInt({ min: 1 })
      .withMessage("Quantity must be a positive whole number")
      .toInt(),
  ],
  validate,
  I.createInvoice,
);
router.get("/invoices", auth, shopUser, I.getInvoices);
router.get("/invoices/:id", auth, shopUser, I.getInvoice);
router.patch(
  "/invoices/:id/pay",
  auth,
  shopUser,
  [
    body("amount")
      .isFloat({ gt: 0 })
      .withMessage("Payment must be greater than zero")
      .toFloat(),
  ],
  validate,
  I.recordPayment,
);

module.exports = router;
