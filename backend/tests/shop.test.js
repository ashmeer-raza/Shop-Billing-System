process.env.ACCESS_SECRET = "test-access-secret-for-jest";
process.env.REFRESH_SECRET = "test-refresh-secret-for-jest";
process.env.CLIENT_URL = "http://localhost:5173";

jest.mock("../src/models/User", () => ({
  findOne: jest.fn(),
  countDocuments: jest.fn(),
  create: jest.fn(),
  findById: jest.fn(),
}));
jest.mock("../src/models/Product", () => ({
  create: jest.fn(),
  find: jest.fn(),
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  findByIdAndDelete: jest.fn(),
  countDocuments: jest.fn(),
}));
jest.mock("../src/models/Invoice", () => ({
  create: jest.fn(),
  find: jest.fn(),
  findById: jest.fn(),
  countDocuments: jest.fn(),
}));
jest.mock("../src/models/Customer", () => ({
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  countDocuments: jest.fn(),
}));
jest.mock("../src/models/Purchase", () => ({ create: jest.fn() }));

const request = require("supertest");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const app = require("../src/app");
const User = require("../src/models/User");
const Product = require("../src/models/Product");
const Invoice = require("../src/models/Invoice");
const Customer = require("../src/models/Customer");
const Purchase = require("../src/models/Purchase");
const mongoose = require("mongoose");

const adminToken = () =>
  jwt.sign({ id: "user-1", role: "admin" }, process.env.ACCESS_SECRET, {
    expiresIn: "15m",
  });
const staffToken = () =>
  jwt.sign({ id: "user-2", role: "staff" }, process.env.ACCESS_SECRET, {
    expiresIn: "15m",
  });
const session = {
  withTransaction: jest.fn(async (work) => work()),
  endSession: jest.fn(),
};

beforeEach(() => {
  jest.clearAllMocks();
  process.env.ACCESS_SECRET = "test-access-secret-for-jest";
  process.env.REFRESH_SECRET = "test-refresh-secret-for-jest";
  delete process.env.DEMO_MODE;
  delete process.env.DEMO_DATABASE_NAME;
  delete process.env.DEMO_STAFF_EMAIL;
  delete process.env.MONGO_URI;
  delete process.env.INITIAL_ADMIN_SETUP_KEY;
  mongoose.startSession = jest.fn().mockResolvedValue(session);
  Product.updateOne = jest.fn().mockImplementation(async (filter, update) => {
    if (
      filter.stock &&
      productForUpdate &&
      productForUpdate.stock < filter.stock.$gte
    )
      return { modifiedCount: 0 };
    if (productForUpdate) productForUpdate.stock += update.$inc.stock;
    return { modifiedCount: 1 };
  });
});
let productForUpdate;

describe("shop API", () => {
  test("login returns an access token and httpOnly refresh cookie", async () => {
    const user = {
      _id: "507f1f77bcf86cd799439001",
      name: "Shop Owner",
      role: "admin",
      password: await bcrypt.hash("secret1", 4),
      save: jest.fn(),
    };
    User.findOne.mockResolvedValue(user);
    User.findById.mockResolvedValue(user);
    User.updateOne = jest.fn().mockImplementation(async (_filter, update) => {
      if (update.$set) user.refreshTokenHash = update.$set.refreshTokenHash;
      if (update.$unset) delete user.refreshTokenHash;
      return { modifiedCount: 1 };
    });
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: "owner@example.com", password: "secret1" });
    expect(response.status).toBe(200);
    expect(response.body.accessToken).toBeTruthy();
    expect(response.headers["set-cookie"][0]).toContain("HttpOnly");

    const oldCookie = response.headers["set-cookie"][0].split(";")[0];
    const rotated = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", oldCookie);
    expect(rotated.status).toBe(200);
    const newCookie = rotated.headers["set-cookie"][0].split(";")[0];
    expect(newCookie).not.toBe(oldCookie);
    expect(
      (await request(app).post("/api/auth/refresh").set("Cookie", oldCookie))
        .status,
    ).toBe(401);
    expect(
      (await request(app).post("/api/auth/logout").set("Cookie", newCookie))
        .status,
    ).toBe(200);
    expect(
      (await request(app).post("/api/auth/refresh").set("Cookie", newCookie))
        .status,
    ).toBe(401);
  });

  test("login rejects a wrong password", async () => {
    User.findOne.mockResolvedValue({
      _id: "user-1",
      password: await bcrypt.hash("secret1", 4),
      save: jest.fn(),
    });
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: "owner@example.com", password: "wrong" });
    expect(response.status).toBe(401);
    const publicSignup = await request(app).post("/api/auth/register").send({
      name: "Anyone",
      email: "anyone@example.com",
      password: "secret123",
    });
    expect(publicSignup.status).toBe(404);
  });

  test("demo login is disabled unless explicitly enabled", async () => {
    process.env.DEMO_MODE = "false";
    const response = await request(app).post("/api/auth/demo-login");
    expect(response.status).toBe(404);
    expect(User.findOne).not.toHaveBeenCalled();
  });

  test("public Admin bootstrap stays disabled in demo mode even if a setup key is configured", async () => {
    process.env.DEMO_MODE = "true";
    process.env.INITIAL_ADMIN_SETUP_KEY = "test-only-setup-key";
    const response = await request(app).post("/api/auth/setup-admin").send({
      setupKey: "test-only-setup-key",
      name: "Demo Admin",
      email: "admin@example.com",
      password: "test-password",
    });
    expect(response.status).toBe(404);
    expect(User.countDocuments).not.toHaveBeenCalled();
  });

  test("enabled demo login uses the Staff account and supports refresh and logout", async () => {
    process.env.DEMO_MODE = "true";
    process.env.DEMO_STAFF_EMAIL = "demo@yourdomain.com";
    process.env.DEMO_DATABASE_NAME = "shop_billing_demo";
    process.env.MONGO_URI = "mongodb+srv://demo:demo@stockwise-demo.example.mongodb.net/shop_billing_demo";
    process.env.ACCESS_SECRET = "demo-test-access-secret-".padEnd(48, "a");
    process.env.REFRESH_SECRET = "demo-test-refresh-secret-".padEnd(48, "b");
    const staff = {
      _id: "507f1f77bcf86cd799439002",
      name: "Demo Staff",
      email: "demo@yourdomain.com",
      role: "staff",
      save: jest.fn(),
    };
    User.findOne.mockResolvedValue(staff);
    User.findById.mockResolvedValue(staff);
    User.updateOne = jest.fn().mockImplementation(async (_filter, update) => {
      if (update.$set) staff.refreshTokenHash = update.$set.refreshTokenHash;
      if (update.$unset) delete staff.refreshTokenHash;
      return { modifiedCount: 1 };
    });

    const login = await request(app).post("/api/auth/demo-login");
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe("staff");
    expect(login.body.isDemo).toBe(true);
    expect(login.body.accessToken).toBeTruthy();
    expect(login.headers["set-cookie"][0]).toContain("HttpOnly");
    expect(User.findOne).toHaveBeenCalledWith({ email: "demo@yourdomain.com", role: "staff" });

    const cookie = login.headers["set-cookie"][0].split(";")[0];
    const refreshed = await request(app).post("/api/auth/refresh").set("Cookie", cookie);
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.isDemo).toBe(true);
    const rotatedCookie = refreshed.headers["set-cookie"][0].split(";")[0];
    expect((await request(app).post("/api/auth/logout").set("Cookie", rotatedCookie)).status).toBe(200);
    expect((await request(app).post("/api/auth/refresh").set("Cookie", rotatedCookie)).status).toBe(401);
  });

  test("Admin creates Staff, and Staff session is refreshable and restricted", async () => {
    const testPassword = require("crypto").randomBytes(24).toString("base64url");
    User.findOne.mockResolvedValue(null);
    User.create.mockResolvedValue({
      _id: "507f1f77bcf86cd799439002",
      name: "Demo Staff",
      email: "demo@yourdomain.com",
      role: "staff",
    });
    const created = await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({ name: "Demo Staff", email: "demo@yourdomain.com", password: testPassword });
    expect(created.status).toBe(201);
    expect(created.body.user.role).toBe("staff");
    expect(User.create).toHaveBeenCalledWith(expect.objectContaining({ role: "staff" }));
    const savedUser = User.create.mock.calls[0][0];
    expect(savedUser.password).not.toBe(testPassword);
    expect(await bcrypt.compare(testPassword, savedUser.password)).toBe(true);

    const staff = {
      _id: "507f1f77bcf86cd799439002",
      name: "Demo Staff",
      role: "staff",
      password: await bcrypt.hash(testPassword, 4),
      save: jest.fn(),
    };
    User.findOne.mockResolvedValue(staff);
    User.findById.mockResolvedValue(staff);
    User.updateOne = jest.fn().mockImplementation(async (_filter, update) => {
      if (update.$set) staff.refreshTokenHash = update.$set.refreshTokenHash;
      if (update.$unset) delete staff.refreshTokenHash;
      return { modifiedCount: 1 };
    });
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "demo@yourdomain.com", password: testPassword });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe("staff");
    const cookie = login.headers["set-cookie"][0].split(";")[0];
    const refreshed = await request(app).post("/api/auth/refresh").set("Cookie", cookie);
    expect(refreshed.status).toBe(200);
    const rotatedCookie = refreshed.headers["set-cookie"][0].split(";")[0];
    expect((await request(app).post("/api/auth/logout").set("Cookie", rotatedCookie)).status).toBe(200);
    expect((await request(app).post("/api/auth/refresh").set("Cookie", rotatedCookie)).status).toBe(401);

    const staffAuth = `Bearer ${login.body.accessToken}`;
    for (const url of ["/api/users", "/api/dashboard", "/api/reports", "/api/customers"]) {
      expect((await request(app).get(url).set("Authorization", staffAuth)).status).toBe(403);
    }
    expect(
      (await request(app)
        .post("/api/products")
        .set("Authorization", staffAuth)
        .send({ name: "No", sku: "NO", purchasePrice: 1, sellingPrice: 2 })).status,
    ).toBe(403);

    const adminOnlyCalls = [
      request(app).get("/api/categories"),
      request(app).get("/api/suppliers"),
      request(app).put("/api/products/507f1f77bcf86cd799439011").send({ name: "Changed" }),
      request(app).delete("/api/products/507f1f77bcf86cd799439011"),
      request(app).patch("/api/products/507f1f77bcf86cd799439011/stock").send({ change: 1 }),
      request(app).post("/api/purchases").send({}),
      request(app).post("/api/customers").send({}),
      request(app).post("/api/users").send({}),
    ];
    const forbidden = await Promise.all(adminOnlyCalls.map((call) => call.set("Authorization", staffAuth)));
    expect(forbidden.every((response) => response.status === 403)).toBe(true);

    Product.find.mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue([]),
    });
    Product.countDocuments.mockResolvedValue(0);
    expect((await request(app).get("/api/products").set("Authorization", staffAuth)).status).toBe(200);

    const invoiceForPayment = { total: 10, paidAmount: 0, status: "Due", save: jest.fn() };
    Invoice.findById.mockReturnValue(invoiceForPayment);
    expect((await request(app)
      .patch("/api/invoices/507f1f77bcf86cd799439011/pay")
      .set("Authorization", staffAuth)
      .send({ amount: 5 })).status).toBe(200);
  });

  test("admin can create a product", async () => {
    Product.create.mockResolvedValue({
      _id: "product-1",
      name: "Tea",
      sku: "TEA-1",
      sellingPrice: 20,
    });
    const response = await request(app)
      .post("/api/products")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({
        name: "Tea",
        sku: "TEA-1",
        purchasePrice: 10,
        sellingPrice: 20,
        stock: 8,
        reorderLevel: 2,
      });
    expect(response.status).toBe(201);
    expect(Product.create).toHaveBeenCalledWith(
      expect.objectContaining({ sku: "TEA-1" }),
    );

    const token = `Bearer ${adminToken()}`;
    const emptyProductUpdate = await request(app)
      .put("/api/products/507f1f77bcf86cd799439011")
      .set("Authorization", token)
      .send({});
    const unknownProductUpdate = await request(app)
      .put("/api/products/507f1f77bcf86cd799439011")
      .set("Authorization", token)
      .send({ ignored: true });
    const emptyCategoryUpdate = await request(app)
      .put("/api/categories/507f1f77bcf86cd799439011")
      .set("Authorization", token)
      .send({});
    expect(emptyProductUpdate.status).toBe(400);
    expect(unknownProductUpdate.status).toBe(400);
    expect(emptyCategoryUpdate.status).toBe(400);
  });

  test("Staff can create an invoice and stock is reduced", async () => {
    const product = {
      _id: "507f1f77bcf86cd799439011",
      name: "Tea",
      sellingPrice: 20,
      stock: 8,
      reorderLevel: 2,
      save: jest.fn(),
    };
    productForUpdate = product;
    Product.find.mockResolvedValue([product]);
    Customer.findById.mockResolvedValue(null);
    Invoice.create.mockImplementation(async ([invoice]) => [
      { _id: "invoice-1", ...invoice },
    ]);
    const response = await request(app)
      .post("/api/invoices")
      .set("Authorization", `Bearer ${staffToken()}`)
      .send({
        customerName: "Walk-in",
        items: [{ productId: "507f1f77bcf86cd799439011", qty: 2 }],
      });
    expect(response.status).toBe(201);
    expect(response.body.invoice.total).toBe(47.2);
    expect(product.stock).toBe(6);
    expect(Product.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({ stock: { $gte: 2 } }),
      { $inc: { stock: -2 } },
      { session },
    );
    expect(session.withTransaction).toHaveBeenCalledTimes(1);
  });

  test("insufficient invoice stock is rejected before any stock change", async () => {
    const product = {
      _id: "507f1f77bcf86cd799439011",
      name: "Tea",
      sellingPrice: 20,
      stock: 1,
      reorderLevel: 2,
      save: jest.fn(),
    };
    productForUpdate = product;
    Product.find.mockResolvedValue([product]);
    const response = await request(app)
      .post("/api/invoices")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({
        customerName: "Walk-in",
        items: [{ productId: "507f1f77bcf86cd799439011", qty: 2 }],
      });
    expect(response.status).toBe(400);
    expect(Product.updateOne).toHaveBeenCalledTimes(1);
    expect(product.stock).toBe(1);
    expect(Invoice.create).not.toHaveBeenCalled();
  });
});
