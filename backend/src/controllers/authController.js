const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const { validateDemoEnvironment, assertConnectedDemoDatabase } = require("../utils/demoConfig");

// Access tokens are short-lived. Only the hash of the longer cookie token is stored.
const makeAccess = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.ACCESS_SECRET, {
    expiresIn: "15m",
  });
const makeRefresh = (user) =>
  jwt.sign(
    { id: user._id, jti: crypto.randomUUID() },
    process.env.REFRESH_SECRET,
    { expiresIn: "7d" },
  );
const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");
const production = process.env.NODE_ENV === "production";
const cookieOptions = {
  httpOnly: true,
  secure: production,
  sameSite: production ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
};

function sendSession(user, refreshToken, res) {
  res.cookie("refreshToken", refreshToken, cookieOptions);
  res.json({
    success: true,
    accessToken: makeAccess(user),
    // This marker lets the frontend keep its demo notice after token refresh.
    isDemo:
      process.env.DEMO_MODE === "true" &&
      String(user.email || "").toLowerCase() ===
        String(process.env.DEMO_STAFF_EMAIL || "").trim().toLowerCase(),
    user: { id: user._id, name: user.name, role: user.role },
  });
}

async function startSession(user, res) {
  const refreshToken = makeRefresh(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();
  sendSession(user, refreshToken, res);
}

// The first admin is created only with a private one-time setup key from the server environment.
exports.setupAdmin = async (req, res, next) => {
  try {
    if (process.env.DEMO_MODE === "true") throw new ApiError(404, "Not found");
    const setupKey = process.env.INITIAL_ADMIN_SETUP_KEY;
    if (!setupKey)
      throw new ApiError(
        503,
        "Initial admin setup is disabled. Set INITIAL_ADMIN_SETUP_KEY first.",
      );
    if (req.body.setupKey !== setupKey)
      throw new ApiError(401, "Invalid setup key");
    if (await User.countDocuments({ role: "admin" }))
      throw new ApiError(403, "An admin account already exists");
    const { name, email, password } = req.body;
    if (await User.findOne({ email }))
      throw new ApiError(409, "Email already used");
    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 10),
      role: "admin",
    });
    res.status(201).json({
      success: true,
      message: "Admin account created. Sign in to continue.",
      id: user._id,
    });
  } catch (error) {
    next(error);
  }
};

// Only an authenticated admin may create staff accounts. Clients cannot choose the role.
exports.createStaff = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (await User.findOne({ email }))
      throw new ApiError(409, "Email already used");
    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 10),
      role: "staff",
    });
    res.status(201).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.listUsers = async (_req, res, next) => {
  try {
    const users = await User.find()
      .select("name email role createdAt")
      .sort({ name: 1 })
      .lean();
    res.json({ success: true, users });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user || !(await bcrypt.compare(req.body.password, user.password)))
      throw new ApiError(401, "Wrong email or password");
    await startSession(user, res);
  } catch (error) {
    next(error);
  }
};

// Demo login is a public, credential-free shortcut to the dedicated Staff account.
// Keep the account and demo-only gate controlled by backend environment settings.
exports.demoLogin = async (_req, res, next) => {
  try {
    if (process.env.DEMO_MODE !== "true") throw new ApiError(404, "Not found");
    let demo;
    try {
      demo = validateDemoEnvironment();
      if (mongoose.connection.readyState === 1) assertConnectedDemoDatabase(mongoose);
    } catch {
      throw new ApiError(404, "Not found");
    }
    const email = demo.staffEmail;
    const user = await User.findOne({ email, role: "staff" });
    if (!user) throw new ApiError(503, "Demo login is unavailable");
    await startSession(user, res);
  } catch (error) {
    next(error);
  }
};

// Compare-and-swap rotates one refresh token only once, even if two refresh calls race.
exports.refresh = async (req, res, next) => {
  try {
    const oldToken = req.cookies.refreshToken;
    if (!oldToken) throw new ApiError(401, "Please sign in again");
    const payload = jwt.verify(oldToken, process.env.REFRESH_SECRET);
    const user = await User.findById(payload.id);
    if (!user || user.refreshTokenHash !== hashToken(oldToken))
      throw new ApiError(401, "Refresh token was revoked");

    const nextToken = makeRefresh(user);
    const result = await User.updateOne(
      { _id: user._id, refreshTokenHash: hashToken(oldToken) },
      { $set: { refreshTokenHash: hashToken(nextToken) } },
    );
    if (!result.modifiedCount)
      throw new ApiError(401, "Refresh token was already used");
    sendSession(user, nextToken, res);
  } catch (error) {
    next(error.status ? error : new ApiError(401, "Session expired"));
  }
};

// Removing the matching stored hash revokes a copied token as well as clearing the browser cookie.
exports.logout = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    const payload = token && jwt.decode(token);
    if (payload?.id)
      await User.updateOne(
        { _id: payload.id, refreshTokenHash: hashToken(token) },
        { $unset: { refreshTokenHash: 1 } },
      );
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: production,
      sameSite: production ? "none" : "lax",
      path: "/",
    });
    res.json({ success: true, message: "Logged out" });
  } catch (error) {
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: production,
      sameSite: production ? "none" : "lax",
      path: "/",
    });
    next(error);
  }
};
