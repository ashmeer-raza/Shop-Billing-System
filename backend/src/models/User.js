const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true },
  password: { type: String, required: true }, // stored as bcrypt hash, never plain text
  role: { type: String, enum: ["admin", "staff"], default: "staff" },
  refreshTokenHash: { type: String }, // only a hash is kept; user APIs explicitly select safe fields
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);
