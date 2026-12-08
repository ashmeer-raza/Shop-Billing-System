const mongoose = require("mongoose");

const invoiceSchema = new mongoose.Schema({
  invoiceNumber: { type: String, required: true, unique: true }, // INDEX #3: fast invoice lookup
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer" },
  customerName: { type: String, required: true },
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    name: String,       // copied so old invoices don't change if product changes later
    sku: String,        // optional snapshot; invoices created before this field remain valid
    price: Number,
    qty: Number,
  }],
  subtotal: Number,
  discount: { type: Number, default: 0 },
  gst: Number,          // 18% of (subtotal - discount)
  total: Number,
  paidAmount: { type: Number, default: 0 },
  status: { type: String, enum: ["Paid", "Partial", "Due"], default: "Due" },
  paymentMethod: { type: String, enum: ["Cash", "UPI", "Card", "Other"], default: "Cash" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });

module.exports = mongoose.model("Invoice", invoiceSchema);
