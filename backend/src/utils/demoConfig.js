const DEMO_DATABASE_NAME = "shop_billing_demo";

function parseMongoTarget(uri) {
  let parsed;
  try {
    parsed = new URL(uri);
  } catch {
    throw new Error("Demo MONGO_URI must be a valid MongoDB connection URI");
  }
  if (!["mongodb:", "mongodb+srv:"].includes(parsed.protocol)) {
    throw new Error("Demo MONGO_URI must use mongodb:// or mongodb+srv://");
  }
  return {
    host: parsed.hostname.toLowerCase(),
    protocol: parsed.protocol,
    databaseName: decodeURIComponent(parsed.pathname.replace(/^\//, "")),
  };
}

function validateDemoEnvironment(env = process.env) {
  if (env.DEMO_MODE !== "true") throw new Error("DEMO_MODE must be exactly true");
  if (env.DEMO_DATABASE_NAME !== DEMO_DATABASE_NAME) {
    throw new Error(`DEMO_DATABASE_NAME must be ${DEMO_DATABASE_NAME}`);
  }
  const target = parseMongoTarget(env.MONGO_URI || "");
  if (target.databaseName !== DEMO_DATABASE_NAME) {
    throw new Error("MONGO_URI must target the configured demo database");
  }
  // Atlas cluster names appear in their connection hostname. Require an explicit demo cluster name too.
  if (target.protocol !== "mongodb+srv:" || !target.host.includes("demo") || !target.host.endsWith(".mongodb.net")) {
    throw new Error("Demo MONGO_URI must identify a dedicated demo-named Atlas cluster");
  }
  const staffEmail = String(env.DEMO_STAFF_EMAIL || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(staffEmail)) {
    throw new Error("DEMO_STAFF_EMAIL must be a valid email address");
  }
  for (const key of ["ACCESS_SECRET", "REFRESH_SECRET"]) {
    const value = String(env[key] || "");
    if (value.length < 32 || /replace-with|generate-|<.*>/i.test(value)) {
      throw new Error(`${key} must be a generated demo-only secret of at least 32 characters`);
    }
  }
  if (env.ACCESS_SECRET === env.REFRESH_SECRET) {
    throw new Error("Demo ACCESS_SECRET and REFRESH_SECRET must be different values");
  }
  return { ...target, staffEmail };
}

function assertConnectedDemoDatabase(mongoose, env = process.env) {
  const target = validateDemoEnvironment(env);
  if (mongoose.connection.name !== target.databaseName) {
    throw new Error("Connected database does not match DEMO_DATABASE_NAME");
  }
  return target;
}

module.exports = { DEMO_DATABASE_NAME, parseMongoTarget, validateDemoEnvironment, assertConnectedDemoDatabase };
