const Invoice = require("../models/Invoice");
const Product = require("../models/Product");
const ApiError = require("../utils/ApiError");
const Customer = require("../models/Customer");

// Fresher Note: Body looks like { customerName, discount, items: [{ productId, qty }] }
exports.createInvoice = async (req, res, next) => {
  try {
    const { customerId, customerName, discount = 0, items, paidAmount = 0, paymentMethod = "Cash" } = req.body;
    if (!items || items.length === 0) throw new ApiError(400, "Add at least one product");
    if (!Number.isFinite(Number(discount)) || Number(discount) < 0) throw new ApiError(400, "Discount must be zero or more");
    if (!Number.isFinite(Number(paidAmount)) || Number(paidAmount) < 0) throw new ApiError(400, "Payment must be zero or more");
    if (!["Cash", "UPI", "Card", "Other"].includes(paymentMethod)) throw new ApiError(400, "Choose a valid payment method");

    // Combine duplicate lines so stock is checked against the full requested quantity.
    const quantities = new Map();
    for (const item of items) {
      const qty = Number(item.qty);
      if (!Number.isInteger(qty) || qty < 1) throw new ApiError(400, "Each quantity must be a positive whole number");
      quantities.set(String(item.productId), (quantities.get(String(item.productId)) || 0) + qty);
    }

    const invoiceItems = [];
    let subtotal = 0;
    const lowStock = [];

    const customer = customerId ? await Customer.findById(customerId) : null;
    if (customerId && !customer) throw new ApiError(404, "Customer not found");
    const products = await Product.find({ _id: { $in: [...quantities.keys()] } });
    if (products.length !== quantities.size) throw new ApiError(404, "One or more products were not found");

    // Check every line before changing any stock. A rejected bill cannot leave partial stock changes.
    for (const product of products) {
      const qty = quantities.get(String(product._id));
      if (product.stock < qty) throw new ApiError(400, `Not enough stock for ${product.name}`);
    }
    for (const product of products) {
      const qty = quantities.get(String(product._id));
      product.stock -= qty; // stock decreases only after all requested lines pass the stock check
      await product.save();
      if (product.stock <= product.reorderLevel) lowStock.push(product.name);

      subtotal += product.sellingPrice * qty;
      invoiceItems.push({ product: product._id, name: product.name, price: product.sellingPrice, qty });
    }

    // Money maths: GST 18% is charged AFTER discount
    const safeDiscount = Math.min(Number(discount), subtotal);
    const gst = Number(((subtotal - safeDiscount) * 0.18).toFixed(2));
    const total = Number((subtotal - safeDiscount + gst).toFixed(2));
    const paid = Math.min(Math.max(0, Number(paidAmount) || 0), total);
    const status = paid >= total ? "Paid" : paid > 0 ? "Partial" : "Due";
    if (!customer && !String(customerName || "Walk-in customer").trim()) throw new ApiError(400, "Customer name is required");

    const invoice = await Invoice.create({
      invoiceNumber: `INV-${Date.now()}-${Math.floor(Math.random() * 1000)}`, customer: customer?._id,
      customerName: customer?.name || String(customerName || "Walk-in customer").trim(), items: invoiceItems,
      subtotal, discount: safeDiscount, gst, total, paidAmount: paid, status, paymentMethod, createdBy: req.user.id,
    });
    if (customer && paid < total) { customer.dueAmount += total - paid; await customer.save(); }

    // Socket.IO notifications (simple): tell every open browser
    const io = req.app.get("io");
    if (io) {
      io.emit("notification", { type: "invoice", message: `New invoice ${invoice.invoiceNumber}` });
      lowStock.forEach((name) => io.emit("notification", { type: "lowStock", message: `Low Stock: ${name}` }));
    }

    res.status(201).json({ success: true, invoice });
  } catch (err) { next(err); }
};

exports.getInvoices = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(Number(req.query.limit) || 10, 100);
    const search = String(req.query.search || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const sortBy = ["createdAt", "total", "invoiceNumber"].includes(req.query.sortBy) ? req.query.sortBy : "createdAt";
    const filter = { $or: [{ customerName: { $regex: search, $options: "i" } }, { invoiceNumber: { $regex: search, $options: "i" } }] };
    if (req.query.status) filter.status = req.query.status;

    const invoices = await Invoice.find(filter).select("-items").sort({ [sortBy]: -1 })
      .skip((page - 1) * limit).limit(limit).lean(); // select("-items") = skip heavy field in list
    const total = await Invoice.countDocuments(filter);
    res.json({ success: true, invoices, total, pages: Math.ceil(total / limit) });
  } catch (err) { next(err); }
};

exports.getInvoice = async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id).lean();
    if (!invoice) throw new ApiError(404, "Invoice not found");
    res.json({ success: true, invoice });
  } catch (err) { next(err); }
};

// Record Payment: sets Paid / Partial / Due automatically
exports.recordPayment = async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) throw new ApiError(404, "Invoice not found");
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0) throw new ApiError(400, "Payment must be greater than zero");
    const remaining = invoice.total - invoice.paidAmount;
    invoice.paidAmount += Math.min(amount, remaining);
    invoice.status = invoice.paidAmount >= invoice.total ? "Paid" : invoice.paidAmount > 0 ? "Partial" : "Due";
    await invoice.save();
    if (invoice.customer) await Customer.findByIdAndUpdate(invoice.customer, { $inc: { dueAmount: -Math.min(amount, remaining) } });
    res.json({ success: true, invoice });
  } catch (err) { next(err); }
};
