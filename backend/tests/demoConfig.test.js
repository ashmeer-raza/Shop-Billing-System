const {
  validateDemoEnvironment,
  assertConnectedDemoDatabase,
} = require("../src/utils/demoConfig");

const validEnv = () => ({
  DEMO_MODE: "true",
  DEMO_DATABASE_NAME: "shop_billing_demo",
  DEMO_STAFF_EMAIL: "demo@domain.com",
  MONGO_URI:
    "mongodb+srv://demo-user:demo-password@stockwise-demo.abc123.mongodb.net/shop_billing_demo?retryWrites=true&w=majority",
  ACCESS_SECRET: "demo-access-secret-".padEnd(48, "a"),
  REFRESH_SECRET: "demo-refresh-secret-".padEnd(48, "b"),
});

describe("demo database safety checks", () => {
  test("accepts only the named demo cluster and database", () => {
    expect(validateDemoEnvironment(validEnv()).databaseName).toBe(
      "shop_billing_demo",
    );
    expect(() =>
      assertConnectedDemoDatabase(
        { connection: { name: "shop_billing_demo" } },
        validEnv(),
      ),
    ).not.toThrow();
  });

  test("refuses disabled demo mode, production targets, mismatched DBs, and shared secrets", () => {
    const env = validEnv();
    env.DEMO_MODE = "false";
    expect(() => validateDemoEnvironment(env)).toThrow(/DEMO_MODE/);

    const productionHost = validEnv();
    productionHost.MONGO_URI = productionHost.MONGO_URI.replace(
      "stockwise-demo",
      "stockwise-production",
    );
    expect(() => validateDemoEnvironment(productionHost)).toThrow(
      /demo-named Atlas cluster/,
    );

    const productionDb = validEnv();
    productionDb.MONGO_URI = productionDb.MONGO_URI.replace(
      "shop_billing_demo",
      "shop_billing",
    );
    expect(() => validateDemoEnvironment(productionDb)).toThrow(
      /configured demo database/,
    );

    const sameSecrets = validEnv();
    sameSecrets.REFRESH_SECRET = sameSecrets.ACCESS_SECRET;
    expect(() => validateDemoEnvironment(sameSecrets)).toThrow(
      /must be different/,
    );
  });
});
