const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    sku: { type: String, required: true, unique: true }, // unique:true also creates INDEX #1
    category: { type: String, default: "General" },
    purchasePrice: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
    reorderLevel: { type: Number, default: 5, min: 0 },
  },
  { timestamps: true },
);

// Fresher Note: INDEX #3 - name and category are the common catalogue filters for this one shop.
productSchema.index({ name: 1, category: 1 });

module.exports = mongoose.model("Product", productSchema);
