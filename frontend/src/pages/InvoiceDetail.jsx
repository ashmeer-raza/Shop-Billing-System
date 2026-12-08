import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import { Button, ErrorState, Input, Loader, Table } from "../components/UI";
import { money, Status } from "./shared";

export default function InvoiceDetail() {
  const { id } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [error, setError] = useState("");
  const [amount, setAmount] = useState("");
  const load = () =>
    api
      .get(`/invoices/${id}`)
      .then(({ data }) => setInvoice(data.invoice))
      .catch((e) => setError(e.response?.data?.message || "Invoice not found"));
  useEffect(load, [id]);
  const pay = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/invoices/${id}/pay`, { amount: Number(amount) });
      setAmount("");
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not record payment");
    }
  };
  if (error) return <ErrorState>{error}</ErrorState>;
  if (!invoice) return <Loader />;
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
        </div>
      </div>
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
            <strong>{invoice.customerName}</strong>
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
