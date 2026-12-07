process.env.ACCESS_SECRET = "test-access-secret-for-jest";
process.env.REFRESH_SECRET = "test-refresh-secret-for-jest";
process.env.CLIENT_URL = "http://localhost:5173";

jest.mock("../src/models/User", () => ({ findOne: jest.fn(), countDocuments: jest.fn(), create: jest.fn(), findById: jest.fn() }));
jest.mock("../src/models/Product", () => ({ create: jest.fn(), find: jest.fn(), findById: jest.fn(), findByIdAndUpdate: jest.fn(), findByIdAndDelete: jest.fn(), countDocuments: jest.fn() }));
jest.mock("../src/models/Invoice", () => ({ create: jest.fn(), find: jest.fn(), findById: jest.fn(), countDocuments: jest.fn() }));
jest.mock("../src/models/Customer", () => ({ findById: jest.fn(), findByIdAndUpdate: jest.fn(), countDocuments: jest.fn() }));

const request = require("supertest");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const app = require("../src/app");
const User = require("../src/models/User");
const Product = require("../src/models/Product");
const Invoice = require("../src/models/Invoice");
const Customer = require("../src/models/Customer");

const adminToken = () => jwt.sign({ id: "user-1", role: "admin" }, process.env.ACCESS_SECRET, { expiresIn: "15m" });

beforeEach(() => jest.clearAllMocks());

describe("shop API", () => {
  test("login returns an access token and httpOnly refresh cookie", async () => {
    User.findOne.mockResolvedValue({ _id: "user-1", name: "Shop Owner", role: "admin", password: await bcrypt.hash("secret1", 4) });
    const response = await request(app).post("/api/auth/login").send({ email: "owner@example.com", password: "secret1" });
    expect(response.status).toBe(200);
    expect(response.body.accessToken).toBeTruthy();
    expect(response.headers["set-cookie"][0]).toContain("HttpOnly");
  });

  test("login rejects a wrong password", async () => {
    User.findOne.mockResolvedValue({ _id: "user-1", password: await bcrypt.hash("secret1", 4) });
    const response = await request(app).post("/api/auth/login").send({ email: "owner@example.com", password: "wrong" });
    expect(response.status).toBe(401);
  });

  test("admin can create a product", async () => {
    Product.create.mockResolvedValue({ _id: "product-1", name: "Tea", sku: "TEA-1", sellingPrice: 20 });
    const response = await request(app).post("/api/products").set("Authorization", `Bearer ${adminToken()}`)
      .send({ name: "Tea", sku: "TEA-1", purchasePrice: 10, sellingPrice: 20, stock: 8, reorderLevel: 2 });
    expect(response.status).toBe(201);
    expect(Product.create).toHaveBeenCalledWith(expect.objectContaining({ sku: "TEA-1" }));
  });

  test("admin can create an invoice and stock is reduced", async () => {
    const product = { _id: "product-1", name: "Tea", sellingPrice: 20, stock: 8, reorderLevel: 2, save: jest.fn() };
    Product.find.mockResolvedValue([product]);
    Customer.findById.mockResolvedValue(null);
    Invoice.create.mockImplementation(async (invoice) => ({ _id: "invoice-1", ...invoice }));
    const response = await request(app).post("/api/invoices").set("Authorization", `Bearer ${adminToken()}`)
      .send({ customerName: "Walk-in", items: [{ productId: "product-1", qty: 2 }] });
    expect(response.status).toBe(201);
    expect(response.body.invoice.total).toBe(47.2);
    expect(product.stock).toBe(6);
    expect(product.save).toHaveBeenCalledTimes(1);
  });

  test("insufficient invoice stock is rejected before any stock change", async () => {
    const product = { _id: "product-1", name: "Tea", sellingPrice: 20, stock: 1, reorderLevel: 2, save: jest.fn() };
    Product.find.mockResolvedValue([product]);
    const response = await request(app).post("/api/invoices").set("Authorization", `Bearer ${adminToken()}`)
      .send({ customerName: "Walk-in", items: [{ productId: "product-1", qty: 2 }] });
    expect(response.status).toBe(400);
    expect(product.save).not.toHaveBeenCalled();
    expect(Invoice.create).not.toHaveBeenCalled();
  });
});
