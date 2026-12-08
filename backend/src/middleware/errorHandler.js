// Fresher Note: ONE place that sends every error response. Controllers just call next(err).
module.exports = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || "Server error";
  if (err.name === "ValidationError") {
    status = 400;
    message =
      Object.values(err.errors)[0]?.message ||
      "Please check the submitted values";
  }
  if (err.name === "CastError") {
    status = 400;
    message = "A record ID or value is invalid";
  }
  if (err.code === 11000) {
    status = 409;
    message = "That value is already in use";
  }
  res.status(status).json({ success: false, message });
};
