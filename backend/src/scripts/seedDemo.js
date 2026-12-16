const fs = require("fs");
const path = require("path");

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.log("Usage: npm run seed:demo -- --confirm-demo-database");
  console.log("Requires backend/.env.demo configured for the isolated demo Atlas cluster.");
  process.exit(0);
}

const envPath = path.resolve(__dirname, "../../.env.demo");
if (!fs.existsSync(envPath)) {
  console.error("Missing backend/.env.demo. Copy the example and configure a separate demo Atlas cluster first.");
  process.exit(1);
}

// Never fall back to the ordinary .env file, which could point to production.
require("dotenv").config({ path: envPath, override: true, quiet: true });
const mongoose = require("mongoose");
const { validateDemoEnvironment, assertConnectedDemoDatabase } = require("../utils/demoConfig");
const { seedDemoData } = require("../utils/demoSeeder");

async function main() {
  if (!process.argv.includes("--confirm-demo-database")) {
    throw new Error("Pass --confirm-demo-database only after verifying this is the isolated demo cluster");
  }
  const target = validateDemoEnvironment(process.env);
  const password = process.env.DEMO_STAFF_PASSWORD;
  if (!password) throw new Error("Set DEMO_STAFF_PASSWORD in backend/.env.demo before seeding");

  await mongoose.connect(process.env.MONGO_URI);
  assertConnectedDemoDatabase(mongoose);
  const models = {
    User: require("../models/User"),
    Product: require("../models/Product"),
    Category: require("../models/Category"),
    Supplier: require("../models/Supplier"),
    Customer: require("../models/Customer"),
    Invoice: require("../models/Invoice"),
  };
  await seedDemoData({ models, email: target.staffEmail, password });
  console.log("Demo seed complete. Existing records were left unchanged.");
}

main()
  .catch((error) => {
    console.error("Demo seed stopped:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {});
  });
