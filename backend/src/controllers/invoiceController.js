const mongoose = require("mongoose");
const crypto = require("crypto");
const Invoice = require("../models/Invoice");
const Product = require("../models/Product");
const Customer = require("../models/Customer");
const ApiError = require("../utils/ApiError");

// Fresher Note: A Mongo transaction keeps invoice, stock, and customer due changes together.
exports.createInvoice = async (req, res, next) => {
  let session;
  let invoice;
  const lowStock = [];
  try {
    session = await mongoose.startSession();
    const {
      customerId,
      customerName,
      discount = 0,
      items,
      paidAmount = 0,
      paymentMethod = "Cash",
    } = req.body;
    if (!Array.isArray(items) || !items.length)
      throw new ApiError(400, "Add at least one product");
    if (!Number.isFinite(Number(discount)) || Number(discount) < 0)
      throw new ApiError(400, "Discount must be zero or more");
    if (!Number.isFinite(Number(paidAmount)) || Number(paidAmount) < 0)
      throw new ApiError(400, "Payment must be zero or more");
    if (!["Cash", "UPI", "Card", "Other"].includes(paymentMethod))
      throw new ApiError(400, "Choose a valid payment method");
    if (!customerId && !String(customerName || "Walk-in customer").trim())
      throw new ApiError(400, "Customer name is required");

    // Add repeated product lines together so stock checks use their full quantity.
    const quantities = new Map();
    for (const item of items) {
      const qty = Number(item.qty);
      if (!Number.isInteger(qty) || qty < 1)
        throw new ApiError(
          400,
          "Each quantity must be a positive whole number",
        );
      quantities.set(
        String(item.productId),
        (quantities.get(String(item.productId)) || 0) + qty,
      );
    }

    await session.withTransaction(async () => {
      const customer = customerId
        ? await Customer.findById(customerId, null, { session })
        : null;
      if (customerId && !customer)
        throw new ApiError(404, "Customer not found");
      const products = await Product.find(
        { _id: { $in: [...quantities.keys()] } },
        null,
        { session },
      );
      if (products.length !== quantities.size)
        throw new ApiError(404, "One or more products were not found");

      let subtotal = 0;
      const invoiceItems = [];
      lowStock.length = 0;
      for (const product of products) {
        const qty = quantities.get(String(product._id));
        // The stock condition is part of the write, so concurrent bills cannot oversell.
        const update = await Product.updateOne(
          { _id: product._id, stock: { $gte: qty } },
          { $inc: { stock: -qty } },
          { session },
        );
        if (update.modifiedCount !== 1)
          throw new ApiError(400, `Not enough stock for ${product.name}`);

        subtotal += product.sellingPrice * qty;
        invoiceItems.push({
          product: product._id,
          name: product.name,
          price: product.sellingPrice,
          qty,
        });
        if (product.stock - qty <= product.reorderLevel)
          lowStock.push(product.name);
      }

      const safeDiscount = Math.min(Number(discount), subtotal);
      const gst = Number(((subtotal - safeDiscount) * 0.18).toFixed(2));
      const total = Number((subtotal - safeDiscount + gst).toFixed(2));
      const paid = Math.min(Number(paidAmount), total);
      const status = paid >= total ? "Paid" : paid > 0 ? "Partial" : "Due";
      const [created] = await Invoice.create(
        [
          {
            invoiceNumber: `INV-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
            customer: customer?._id,
            customerName:
              customer?.name ||
              String(customerName || "Walk-in customer").trim(),
            items: invoiceItems,
            subtotal,
            discount: safeDiscount,
            gst,
            total,
            paidAmount: paid,
            status,
            paymentMethod,
            createdBy: req.user.id,
          },
        ],
        { session },
      );
      invoice = created;

      if (customer && total > paid) {
        await Customer.updateOne(
          { _id: customer._id },
          { $inc: { dueAmount: total - paid } },
          { session },
        );
      }
    });

    // Notify browsers only after the transaction commits.
    const io = req.app.get("io");
    if (io) {
      io.emit("notification", {
        type: "invoice",
        message: `New invoice ${invoice.invoiceNumber}`,
      });
      lowStock.forEach((name) =>
        io.emit("notification", {
          type: "lowStock",
          message: `Low Stock: ${name}`,
        }),
      );
    }
    res.status(201).json({ success: true, invoice });
  } catch (error) {
    next(error);
  } finally {
    if (session) await session.endSession();
  }
};

exports.getInvoices = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(Number(req.query.limit) || 10, 100);
    const search = String(req.query.search || "").replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&",
    );
    const sortBy = ["createdAt", "total", "invoiceNumber"].includes(
      req.query.sortBy,
    )
      ? req.query.sortBy
      : "createdAt";
    const filter = {
      $or: [
        { customerName: { $regex: search, $options: "i" } },
        { invoiceNumber: { $regex: search, $options: "i" } },
      ],
    };
    if (["Paid", "Partial", "Due"].includes(req.query.status))
      filter.status = req.query.status;

    const invoices = await Invoice.find(filter)
      .select("-items")
      .sort({ [sortBy]: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    const total = await Invoice.countDocuments(filter);
    res.json({
      success: true,
      invoices,
      total,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

exports.getInvoice = async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id).lean();
    if (!invoice) throw new ApiError(404, "Invoice not found");
    res.json({ success: true, invoice });
  } catch (error) {
    next(error);
  }
};

// Payment and customer due are updated in one transaction as well.
exports.recordPayment = async (req, res, next) => {
  let session;
  let updatedInvoice;
  try {
    session = await mongoose.startSession();
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0)
      throw new ApiError(400, "Payment must be greater than zero");
    await session.withTransaction(async () => {
      const invoice = await Invoice.findById(req.params.id, null, { session });
      if (!invoice) throw new ApiError(404, "Invoice not found");
      const payment = Math.min(amount, invoice.total - invoice.paidAmount);
      if (payment <= 0)
        throw new ApiError(400, "Invoice is already fully paid");
      invoice.paidAmount += payment;
      invoice.status = invoice.paidAmount >= invoice.total ? "Paid" : "Partial";
      await invoice.save({ session });
      if (invoice.customer)
        await Customer.updateOne(
          { _id: invoice.customer },
          { $inc: { dueAmount: -payment } },
          { session },
        );
      updatedInvoice = invoice;
    });
    res.json({ success: true, invoice: updatedInvoice });
  } catch (error) {
    next(error);
  } finally {
    if (session) await session.endSession();
  }
};
