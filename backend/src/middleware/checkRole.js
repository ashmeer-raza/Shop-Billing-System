const ApiError = require("../utils/ApiError");

// Fresher Note: RBAC = Role Based Access Control.
// Usage: router.delete("/:id", auth, checkRole("admin"), handler)
module.exports =
  (...allowedRoles) =>
  (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, "You are not allowed to do this"));
    }
    next();
  };
