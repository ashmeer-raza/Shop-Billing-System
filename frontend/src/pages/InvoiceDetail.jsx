import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import { Button, ErrorState, Input, Loader, Table } from "../components/UI";
import { money, Status } from "./shared";

const pdfMoney = (value) =>
  `INR ${Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const display = (value, fallback = "Not provided") =>
  value == null || value === "" ? fallback : String(value);

export default function InvoiceDetail() {
  const { id } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [loading, setLoading] = useState(true);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [amount, setAmount] = useState("");
  const load = async () => {
    setLoading(true);
    setError("");
    setActionError("");
    try {
      const { data } = await api.get(`/invoices/${id}`);
      if (!data.invoice) throw new Error("Invoice not found");
      setInvoice(data.invoice);
    } catch (e) {
      setError(
        e.response?.status === 404
          ? "Invoice not found. It may have been removed."
          : e.response?.status === 401
            ? "Your session has expired. Please sign in and open the invoice again."
            : e.response
              ? "Could not load this invoice. Please try again."
              : "Could not reach the invoice service. Check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, [id]);

  const downloadPdf = async () => {
    setPdfLoading(true);
    setActionError("");
    try {
      if (!invoice) throw new Error("Invoice data is not available yet");
      // Download libraries are loaded only when the visitor requests the invoice PDF.
      const [{ jsPDF }, { default: autoTable }] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
      ]);
      const doc = new jsPDF({ format: "a4", unit: "mm" });
      const pageWidth = doc.internal.pageSize.getWidth();
      const safeInvoiceNumber = display(
        invoice.invoiceNumber,
        invoice._id,
      ).replace(/[^a-zA-Z0-9_-]/g, "-");
      const customer =
        invoice.customer && typeof invoice.customer === "object"
          ? invoice.customer
          : {};
      const rows = (invoice.items || []).map((item, index) => [
        index + 1,
        display(item.name, "Product"),
        display(item.sku, "—"),
        Number(item.qty || 0),
        pdfMoney(item.price),
        pdfMoney(Number(item.price || 0) * Number(item.qty || 0)),
      ]);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.setTextColor(35, 80, 56);
      doc.text("INVOICE", 15, 20);
      doc.setFontSize(11);
      doc.text("Stockwise Shop", 15, 29);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(90, 100, 93);
      doc.text("Shop contact and address are not configured.", 15, 35);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(40, 52, 45);
      doc.text(
        `Invoice: ${display(invoice.invoiceNumber)}`,
        pageWidth - 15,
        20,
        { align: "right" },
      );
      doc.setFont("helvetica", "normal");
      doc.text(
        `Date: ${new Date(invoice.createdAt).toLocaleString("en-IN")}`,
        pageWidth - 15,
        27,
        { align: "right" },
      );
      doc.text(
        `Payment: ${display(invoice.paymentMethod, "Not recorded")}`,
        pageWidth - 15,
        34,
        { align: "right" },
      );
      doc.text(`Status: ${display(invoice.status)}`, pageWidth - 15, 41, {
        align: "right",
      });
      doc.setDrawColor(220, 229, 221);
      doc.line(15, 46, pageWidth - 15, 46);

      doc.setFont("helvetica", "bold");
      doc.text("Bill to", 15, 55);
      doc.setFont("helvetica", "normal");
      doc.text(
        display(invoice.customerName, customer.name || "Walk-in customer"),
        15,
        62,
      );
      const contact = [customer.phone, customer.address]
        .filter(Boolean)
        .join(" · ");
      if (contact) doc.text(contact, 15, 68, { maxWidth: pageWidth - 30 });

      autoTable(doc, {
        startY: contact ? 76 : 71,
        head: [["Sr. No.", "Product", "SKU", "Qty", "Unit price", "Amount"]],
        body: rows.length
          ? rows
          : [["—", "No product rows", "—", "—", "—", "—"]],
        theme: "grid",
        headStyles: { fillColor: [40, 106, 73], textColor: 255, fontSize: 8 },
        bodyStyles: { textColor: [55, 67, 59], fontSize: 8, cellPadding: 3 },
        styles: { font: "helvetica", overflow: "linebreak" },
        columnStyles: {
          0: { cellWidth: 15 },
          1: { cellWidth: "auto" },
          2: { cellWidth: 25 },
          3: { cellWidth: 15 },
          4: { cellWidth: 31 },
          5: { cellWidth: 31 },
        },
        margin: { left: 15, right: 15, bottom: 20 },
        didDrawPage: () => {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(8);
          doc.setTextColor(120, 130, 123);
          doc.text(
            "Thank you for shopping with Stockwise Shop.",
            15,
            doc.internal.pageSize.getHeight() - 10,
          );
        },
      });

      let y = (doc.lastAutoTable?.finalY || 75) + 12;
      const summary = [
        ["Subtotal", pdfMoney(invoice.subtotal)],
        ["Discount", `- ${pdfMoney(invoice.discount)}`],
        ...(invoice.gst == null ? [] : [["GST", pdfMoney(invoice.gst)]]),
        ["Grand Total", pdfMoney(invoice.total)],
        ["Amount Paid", pdfMoney(invoice.paidAmount)],
        [
          "Balance Due",
          pdfMoney(
            Math.max(
              0,
              Number(invoice.total || 0) - Number(invoice.paidAmount || 0),
            ),
          ),
        ],
      ];
      if (y + summary.length * 7 > doc.internal.pageSize.getHeight() - 22) {
        doc.addPage();
        y = 20;
      }
      summary.forEach(([label, value], index) => {
        const isTotal = label === "Grand Total";
        doc.setFont("helvetica", isTotal ? "bold" : "normal");
        doc.setFontSize(isTotal ? 11 : 9);
        doc.setTextColor(
          isTotal ? 35 : 80,
          isTotal ? 100 : 90,
          isTotal ? 65 : 84,
        );
        doc.text(label, pageWidth - 75, y);
        doc.text(value, pageWidth - 15, y, { align: "right" });
        if (isTotal) doc.setDrawColor(40, 106, 73);
        y += isTotal ? 9 : 7;
      });
      for (let page = 1; page <= doc.getNumberOfPages(); page += 1) {
        doc.setPage(page);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(120, 130, 123);
        doc.text(
          `Page ${page} of ${doc.getNumberOfPages()}`,
          pageWidth - 15,
          doc.internal.pageSize.getHeight() - 10,
          { align: "right" },
        );
      }
      doc.save(`Invoice_${safeInvoiceNumber}.pdf`);
    } catch {
      setActionError("Could not generate the invoice PDF. Please try again or use Print Invoice.");
    } finally {
      setPdfLoading(false);
    }
  };
  const pay = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/invoices/${id}/pay`, { amount: Number(amount) });
      setAmount("");
      load();
    } catch (err) {
      setActionError(
        err.response?.status === 400
          ? "Payment amount is invalid or the invoice is already paid."
          : "Could not record payment. Please try again.",
      );
    }
  };
  if (loading) return <Loader />;
  if (error || !invoice)
    return (
      <>
        <ErrorState>{error || "Invoice not found"}</ErrorState>
        <div className="inline-actions">
          <Button kind="secondary" onClick={load}>Try again</Button>
          <Link className="button button-secondary" to="/invoices">
            Back to invoices
          </Link>
        </div>
      </>
    );
  return (
    <div className="invoice-page">
      <div className="no-print page-title">
        <div>
          <p className="eyebrow">SALES RECORD</p>
          <h1>{invoice.invoiceNumber}</h1>
        </div>
        <div className="inline-actions">
          <Link className="button button-secondary" to="/invoices">
            Back to invoices
          </Link>
          <Button onClick={() => window.print()}>Print invoice</Button>
          <Button kind="secondary" disabled={pdfLoading} onClick={downloadPdf}>
            {pdfLoading ? "Preparing PDF…" : "Download PDF"}
          </Button>
        </div>
      </div>
      {actionError && <ErrorState>{actionError}</ErrorState>}
      <section className="panel printable">
        <div className="print-brand">
          <span className="brand-mark">S</span>
          <div>
            <h2>Stockwise Shop</h2>
            <p>Sales invoice</p>
          </div>
          <Status value={invoice.status} />
        </div>
        <div className="invoice-meta">
          <div>
            <small>Invoice number</small>
            <strong>{invoice.invoiceNumber}</strong>
          </div>
          <div>
            <small>Customer</small>
            <strong>
              {display(
                invoice.customerName,
                invoice.customer?.name || "Walk-in customer",
              )}
            </strong>
          </div>
          <div>
            <small>Date</small>
            <strong>{new Date(invoice.createdAt).toLocaleString()}</strong>
          </div>
        </div>
        <Table
          rows={invoice.items}
          columns={[
            { key: "name", label: "Description" },
            { key: "sku", label: "SKU", render: (x) => display(x.sku, "—") },
            {
              key: "price",
              label: "Unit price",
              render: (x) => money(x.price),
            },
            { key: "qty", label: "Qty" },
            {
              key: "amount",
              label: "Amount",
              render: (x) => money(x.price * x.qty),
            },
          ]}
        />
        <div className="invoice-totals">
          <div>
            <span>Subtotal</span>
            <strong>{money(invoice.subtotal)}</strong>
          </div>
          <div>
            <span>Discount</span>
            <strong>−{money(invoice.discount)}</strong>
          </div>
          <div>
            <span>GST</span>
            <strong>{money(invoice.gst)}</strong>
          </div>
          <div className="total-line">
            <span>Total</span>
            <strong>{money(invoice.total)}</strong>
          </div>
          <div>
            <span>Paid</span>
            <strong>{money(invoice.paidAmount)}</strong>
          </div>
          <div>
            <span>Due</span>
            <strong>{money(invoice.total - invoice.paidAmount)}</strong>
          </div>
        </div>
      </section>
      {invoice.status !== "Paid" && (
        <form className="panel payment-form no-print" onSubmit={pay}>
          <h2>Record a payment</h2>
          <Input
            label="Amount received"
            type="number"
            min="0.01"
            step="0.01"
            max={invoice.total - invoice.paidAmount}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <Button>Save payment</Button>
        </form>
      )}
    </div>
  );
}
