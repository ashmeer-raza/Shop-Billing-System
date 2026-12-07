const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");

// Fresher Note: Access token = short-life day pass (15 min). Refresh token = long-life
// membership card (7 days) kept in an httpOnly cookie so JavaScript can't steal it.
const makeAccess = (u) => jwt.sign({ id: u._id, role: u.role }, process.env.ACCESS_SECRET, { expiresIn: "15m" });
const makeRefresh = (u) => jwt.sign({ id: u._id, role: u.role }, process.env.REFRESH_SECRET, { expiresIn: "7d" });

const prod = process.env.NODE_ENV === "production";
const cookieOptions = { httpOnly: true, secure: prod, sameSite: prod ? "none" : "lax", maxAge: 7 * 24 * 60 * 60 * 1000 };

exports.register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (await User.findOne({ email })) throw new ApiError(400, "Email already used");
    const isFirstUser = (await User.countDocuments()) === 0; // first user becomes admin
    const user = await User.create({
      name, email, password: await bcrypt.hash(password, 10), role: isFirstUser ? "admin" : "staff",
    });
    res.status(201).json({ success: true, message: "Registered", id: user._id });
  } catch (err) { next(err); }
};

exports.login = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user || !(await bcrypt.compare(req.body.password, user.password)))
      throw new ApiError(401, "Wrong email or password");
    res.cookie("refreshToken", makeRefresh(user), cookieOptions);
    res.json({ success: true, accessToken: makeAccess(user),
      user: { id: user._id, name: user.name, role: user.role } });
  } catch (err) { next(err); }
};

// Called by the Axios interceptor when the access token expires
exports.refresh = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) throw new ApiError(401, "No refresh token");
    const data = jwt.verify(token, process.env.REFRESH_SECRET);
    const user = await User.findById(data.id);
    if (!user) throw new ApiError(401, "User not found");
    res.json({ success: true, accessToken: makeAccess(user), user: { id: user._id, name: user.name, role: user.role } });
  } catch (err) { next(new ApiError(401, "Session expired")); }
};

exports.logout = (req, res) => {
  res.clearCookie("refreshToken", cookieOptions);
  res.json({ success: true, message: "Logged out" });
};
