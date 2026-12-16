const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { seedDemoData } = require("../src/utils/demoSeeder");

function memoryModel(key) {
  const records = new Map();
  return {
    records,
    async findOneAndUpdate(filter, update, options) {
      const lookup = filter[key];
      if (records.has(lookup)) return records.get(lookup);
      if (!options.upsert) return null;
      const record = { _id: new mongoose.Types.ObjectId(), ...update.$setOnInsert };
      records.set(lookup, record);
      return record;
    },
  };
}

describe("demo data seeder", () => {
  test("repeat runs upsert one fictional dataset and preserve IDs and password hash", async () => {
    const models = {
      User: memoryModel("email"),
      Category: memoryModel("name"),
      Product: memoryModel("sku"),
      Supplier: memoryModel("name"),
      Customer: memoryModel("name"),
      Invoice: memoryModel("invoiceNumber"),
    };
    const password = require("crypto").randomBytes(24).toString("base64url");
    const args = { models, email: "demo@yourdomain.com", password };
    const first = await seedDemoData(args);
    const firstStaffId = String(first.staff._id);
    const firstHash = first.staff.password;
    const firstCounts = Object.fromEntries(Object.entries(models).map(([name, model]) => [name, model.records.size]));

    const second = await seedDemoData(args);
    const secondCounts = Object.fromEntries(Object.entries(models).map(([name, model]) => [name, model.records.size]));
    expect(secondCounts).toEqual(firstCounts);
    expect(String(second.staff._id)).toBe(firstStaffId);
    expect(second.staff.password).toBe(firstHash);
    expect(await bcrypt.compare(password, second.staff.password)).toBe(true);
    expect(second.seeded).toEqual({ categories: 2, products: 3, suppliers: 2, customers: 1, invoices: 2 });
    expect([...models.Invoice.records.keys()]).toEqual(["DEMO-INV-0001", "DEMO-INV-0002"]);
  });

  test("stops instead of converting an existing Admin into the Demo Staff account", async () => {
    const models = {
      User: memoryModel("email"),
      Category: memoryModel("name"),
      Product: memoryModel("sku"),
      Supplier: memoryModel("name"),
      Customer: memoryModel("name"),
      Invoice: memoryModel("invoiceNumber"),
    };
    models.User.records.set("demo@yourdomain.com", {
      _id: new mongoose.Types.ObjectId(),
      email: "demo@yourdomain.com",
      role: "admin",
    });
    const password = require("crypto").randomBytes(24).toString("base64url");
    await expect(seedDemoData({ models, email: "demo@yourdomain.com", password })).rejects.toThrow(/non-Staff/);
    expect(models.Product.records.size).toBe(0);
  });
});
