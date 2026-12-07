// Fresher Note: A small Error class that carries an HTTP status code (404, 400...).
class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
module.exports = ApiError;
