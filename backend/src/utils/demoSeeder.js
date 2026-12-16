const bcrypt = require("bcryptjs");

const day = (offset) => {
  const date = new Date();
  date.setDate(date.getDate() - offset);
  return date;
};

async function upsertOnInsert(Model, key, value, fields) {
  const now = fields.createdAt || new Date();
  const record = await Model.findOneAndUpdate(
    { [key]: value },
    { $setOnInsert: { ...fields, createdAt: now, updatedAt: now } },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true, timestamps: false },
  );
  if (!record) throw new Error(`Could not seed ${key}`);
  return record;
}

async function seedDemoData({ models, email, password }) {
  if (!models || !email || !password) throw new Error("Demo seed models, email, and password are required");
  if (Buffer.byteLength(password, "utf8") < 16 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("DEMO_STAFF_PASSWORD must be 16 to 72 bytes");
  }

  const staffHash = await bcrypt.hash(password, 10);
  const staff = await upsertOnInsert(models.User, "email", email.toLowerCase(), {
    name: "Demo Staff",
    email: email.toLowerCase(),
    password: staffHash,
    role: "staff",
  });
  if (staff.role !== "staff") throw new Error("Demo staff email belongs to a non-Staff account");

  await upsertOnInsert(models.Category, "name", "Beverages", { name: "Beverages" });
  await upsertOnInsert(models.Category, "name", "Snacks", { name: "Snacks" });

  const coffee = await upsertOnInsert(models.Product, "sku", "DEMO-COF-250", {
    name: "Demo House Coffee 250g",
    sku: "DEMO-COF-250",
    category: "Beverages",
    purchasePrice: 320,
    sellingPrice: 450,
    stock: 16,
    reorderLevel: 5,
  });
  const chai = await upsertOnInsert(models.Product, "sku", "DEMO-CHAI-200", {
    name: "Demo Masala Chai 200g",
    sku: "DEMO-CHAI-200",
    category: "Beverages",
    purchasePrice: 120,
    sellingPrice: 180,
    stock: 27,
    reorderLevel: 8,
  });
  await upsertOnInsert(models.Product, "sku", "DEMO-OAT-COOK", {
    name: "Demo Oat Cookies",
    sku: "DEMO-OAT-COOK",
    category: "Snacks",
    purchasePrice: 70,
    sellingPrice: 110,
    stock: 40,
    reorderLevel: 10,
  });

  const supplier = await upsertOnInsert(models.Supplier, "name", "Fictional Harvest Foods", {
    name: "Fictional Harvest Foods",
    phone: "+91-90000-10001",
    address: "Sample Trade Park, Jaipur",
  });
  await upsertOnInsert(models.Supplier, "name", "Demo Leaf Distributors", {
    name: "Demo Leaf Distributors",
    phone: "+91-90000-10002",
    address: "Example Wholesale Road, Pune",
  });
  const customer = await upsertOnInsert(models.Customer, "name", "Aarav Demo Customer", {
    name: "Aarav Demo Customer",
    phone: "+91-90000-20001",
    address: "12 Sample Market, Jaipur",
    dueAmount: 416,
  });

  const coffeeItem = { product: coffee._id, name: coffee.name, price: 450, qty: 2 };
  const chaiOne = { product: chai._id, name: chai.name, price: 180, qty: 1 };
  await upsertOnInsert(models.Invoice, "invoiceNumber", "DEMO-INV-0001", {
    invoiceNumber: "DEMO-INV-0001",
    customer: customer._id,
    customerName: customer.name,
    items: [coffeeItem, chaiOne],
    subtotal: 1080,
    discount: 0,
    gst: 194.4,
    total: 1274.4,
    paidAmount: 1274.4,
    status: "Paid",
    paymentMethod: "UPI",
    createdAt: day(5),
  });
  await upsertOnInsert(models.Invoice, "invoiceNumber", "DEMO-INV-0002", {
    invoiceNumber: "DEMO-INV-0002",
    customer: customer._id,
    customerName: customer.name,
    items: [coffeeItem, { product: chai._id, name: chai.name, price: 180, qty: 2 }],
    subtotal: 1260,
    discount: 60,
    gst: 216,
    total: 1416,
    paidAmount: 1000,
    status: "Partial",
    paymentMethod: "Cash",
    createdAt: day(2),
  });

  return { staff, supplier, customer, products: [coffee, chai], seeded: { categories: 2, products: 3, suppliers: 2, customers: 1, invoices: 2 } };
}

module.exports = { seedDemoData };
