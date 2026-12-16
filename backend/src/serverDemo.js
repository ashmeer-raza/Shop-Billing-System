const fs = require("fs");
const path = require("path");

const demoEnvPath = path.resolve(__dirname, "../.env.demo");
if (!fs.existsSync(demoEnvPath)) {
  console.error("Missing backend/.env.demo. Copy the demo example and configure its isolated Atlas cluster.");
  process.exit(1);
}

// Load only demo configuration; never fall back to backend/.env.
require("dotenv").config({ path: demoEnvPath, override: true, quiet: true });
require("./server");
