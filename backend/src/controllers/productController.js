const Product = require("../models/Product");
const ApiError = require("../utils/ApiError");
const pick = require("../utils/pick");
const productFields = [
  "name",
  "sku",
  "category",
  "purchasePrice",
  "sellingPrice",
  "stock",
  "reorderLevel",
];

// Fresher Note: Same pattern everywhere -> ?page=1&limit=10&search=&sortBy=createdAt
exports.getProducts = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(Number(req.query.limit) || 10, 100);
    const search = String(req.query.search || "").replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&",
    );
    const sortBy = ["createdAt", "name", "sellingPrice", "stock"].includes(
      req.query.sortBy,
    )
      ? req.query.sortBy
      : "createdAt";
    const filter = {
      $or: [
        { name: { $regex: search, $options: "i" } },
        { sku: { $regex: search, $options: "i" } },
      ],
    }; // search by product name or SKU
    if (req.query.category) filter.category = req.query.category;

    const products = await Product.find(filter)
      .sort({ [sortBy]: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(); // lean() = plain JS objects, faster because no Mongoose extras
    const total = await Product.countDocuments(filter);

    res.json({
      success: true,
      products,
      total,
      pages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
};

exports.createProduct = async (req, res, next) => {
  try {
    const product = await Product.create(pick(req.body, productFields));
    res.status(201).json({ success: true, product });
  } catch (err) {
    next(err);
  }
};

exports.updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      pick(req.body, productFields),
      { new: true, runValidators: true },
    );
    if (!product) throw new ApiError(404, "Product not found");
    res.json({ success: true, product });
  } catch (err) {
    next(err);
  }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) throw new ApiError(404, "Product not found");
    res.json({ success: true, message: "Deleted" });
  } catch (err) {
    next(err);
  }
};

// Stock-In / adjust stock: body { change: 10 } adds, { change: -3 } removes
exports.adjustStock = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) throw new ApiError(404, "Product not found");
    const change = Number(req.body.change);
    if (!Number.isInteger(change) || change === 0)
      throw new ApiError(400, "Stock change must be a non-zero whole number");
    if (product.stock + change < 0)
      throw new ApiError(400, "Stock cannot go below 0");
    product.stock += change;
    await product.save();
    res.json({ success: true, product });
  } catch (err) {
    next(err);
  }
};
