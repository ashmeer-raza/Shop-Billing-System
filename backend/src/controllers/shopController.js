const Customer = require("../models/Customer");
const Supplier = require("../models/Supplier");
const Product = require("../models/Product");
const Purchase = require("../models/Purchase");
const Invoice = require("../models/Invoice");
const Category = require("../models/Category");
const ApiError = require("../utils/ApiError");

// Fresher Note: These small handlers keep CRUD behavior consistent for shop records.
const list = (Model) => async (req, res, next) => {
  try { res.json({ success: true, items: await Model.find().sort({ name: 1 }).lean() }); }
  catch (error) { next(error); }
};
const create = (Model) => async (req, res, next) => {
  try { res.status(201).json({ success: true, item: await Model.create(req.body) }); }
  catch (error) { next(error); }
};
const update = (Model, label) => async (req, res, next) => {
  try {
    const item = await Model.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!item) throw new ApiError(404, `${label} not found`);
    res.json({ success: true, item });
  } catch (error) { next(error); }
};
const remove = (Model, label) => async (req, res, next) => {
  try {
    const item = await Model.findByIdAndDelete(req.params.id);
    if (!item) throw new ApiError(404, `${label} not found`);
    res.json({ success: true, message: `${label} deleted` });
  } catch (error) { next(error); }
};

exports.customers = { list: list(Customer), create: create(Customer), update: update(Customer, "Customer"), remove: remove(Customer, "Customer") };
exports.suppliers = { list: list(Supplier), create: create(Supplier), update: update(Supplier, "Supplier"), remove: remove(Supplier, "Supplier") };
exports.categories = { list: list(Category), create: create(Category), update: update(Category, "Category"), remove: remove(Category, "Category") };

exports.createPurchase = async (req, res, next) => {
  try {
    const { supplierId, productId, quantity, purchasePrice } = req.body;
    const [supplier, product] = await Promise.all([Supplier.findById(supplierId), Product.findById(productId)]);
    if (!supplier) throw new ApiError(404, "Supplier not found");
    if (!product) throw new ApiError(404, "Product not found");
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) throw new ApiError(400, "Quantity must be a positive whole number");
    product.stock += qty;
    await product.save();
    const purchase = await Purchase.create({ supplier: supplier._id, product: product._id, productName: product.name,
      quantity: qty, purchasePrice: Number(purchasePrice ?? product.purchasePrice), createdBy: req.user.id });
    res.status(201).json({ success: true, purchase, product });
  } catch (error) { next(error); }
};

exports.dashboard = async (_req, res, next) => {
  try {
    const [products, lowStock, sales] = await Promise.all([
      Product.countDocuments(), Product.countDocuments({ $expr: { $lte: ["$stock", "$reorderLevel"] } }),
      Invoice.aggregate([{ $group: { _id: null, total: { $sum: "$total" } } }]),
    ]);
    const monthlySales = await Invoice.aggregate([
      { $match: { createdAt: { $gte: new Date(new Date().getFullYear(), 0, 1) } } },
      { $group: { _id: { $month: "$createdAt" }, total: { $sum: "$total" } } }, { $sort: { _id: 1 } },
    ]);
    const stockByCategory = await Product.aggregate([{ $group: { _id: "$category", count: { $sum: "$stock" } } }, { $sort: { _id: 1 } }]);
    res.json({ success: true, cards: { totalSales: sales[0]?.total || 0, products, customers: await Customer.countDocuments(), lowStock }, monthlySales, stockByCategory });
  } catch (error) { next(error); }
};

exports.reports = async (req, res, next) => {
  try {
    const from = req.query.from ? new Date(req.query.from) : new Date(0);
    const to = req.query.to ? new Date(req.query.to) : new Date();
    to.setHours(23, 59, 59, 999);
    const [sales, stock] = await Promise.all([
      Invoice.find({ createdAt: { $gte: from, $lte: to } }).sort({ createdAt: -1 }).lean(),
      Product.find().select("name sku category stock reorderLevel").sort({ name: 1 }).lean(),
    ]);
    res.json({ success: true, sales, stock });
  } catch (error) { next(error); }
};
