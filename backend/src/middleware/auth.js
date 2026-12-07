const jwt = require("jsonwebtoken");
const ApiError = require("../utils/ApiError");

// Fresher Note: Like a security guard checking your ID card (access token) at the gate.
module.exports = (req, res, next) => {
  const header = req.headers.authorization || ""; // "Bearer <token>"
  const token = header.split(" ")[1];
  if (!token) return next(new ApiError(401, "Please login first"));
  try {
    req.user = jwt.verify(token, process.env.ACCESS_SECRET); // { id, role }
    next();
  } catch {
    next(new ApiError(401, "Token expired or invalid")); // frontend will call /refresh
  }
};
