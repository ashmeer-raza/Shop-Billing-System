import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import {
  Button,
  EmptyState,
  ErrorState,
  Input,
  Loader,
  Table,
} from "../components/UI";
import { fetchItems, money, PageTitle } from "./shared";

export default function Billing() {
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [customerId, setCustomerId] = useState("");
  const [productId, setProductId] = useState("");
  const [qty, setQty] = useState(1);
  const [lines, setLines] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    Promise.all([
      fetchItems("/products?limit=100"),
      fetchItems("/billing/customers"),
    ])
      .then(([productList, customerList]) => {
        setProducts(productList);
        setCustomers(customerList);
      })
      .catch((err) =>
        setError(err.response?.data?.message || "Could not load billing form"),
      )
      .finally(() => setLoading(false));
  }, []);
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
  const gst = Math.max(0, subtotal - Number(discount || 0)) * 0.18;
  const total = Math.max(0, subtotal - Number(discount || 0)) + gst;
  const addLine = () => {
    const p = products.find((x) => x._id === productId);
    if (!p || Number(qty) < 1) return;
    setLines((current) => {
      const found = current.find((x) => x.productId === p._id);
      return found
        ? current.map((x) =>
            x.productId === p._id ? { ...x, qty: x.qty + Number(qty) } : x,
          )
        : [
            ...current,
            {
              productId: p._id,
              name: p.name,
              price: p.sellingPrice,
              qty: Number(qty),
            },
          ];
    });
    setProductId("");
    setQty(1);
  };
  const submit = async () => {
    if (!lines.length) {
      setError("Add at least one product to the bill.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const { data } = await api.post("/invoices", {
        customerId: customerId || undefined,
        discount: Number(discount),
        paidAmount: Number(paidAmount),
        items: lines.map(({ productId, qty }) => ({ productId, qty })),
      });
      navigate(`/invoices/${data.invoice._id}`);
    } catch (e) {
      setError(e.response?.data?.message || "Could not create invoice");
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <Loader />;
  return (
    <>
      <PageTitle
        eyebrow="CHECKOUT"
        title="New bill"
        note="Select products, review the totals, and record payment."
      />
      {error && <ErrorState>{error}</ErrorState>}
      {!products.length ? (
        <EmptyState>Add products before creating a bill.</EmptyState>
      ) : (
        <div className="billing-grid">
          <section className="panel">
            <h2>Bill details</h2>
            <label className="field">
              <span>Customer</span>
              <select
                className="input"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
              >
                <option value="">Walk-in customer</option>
                {customers.map((x) => (
                  <option value={x._id} key={x._id}>
                    {x.name} {x.phone && `· ${x.phone}`}
                  </option>
                ))}
              </select>
            </label>
            <div className="add-line">
              <label className="field">
                <span>Product</span>
                <select
                  className="input"
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                >
                  <option value="">Choose product</option>
                  {products
                    .filter((p) => p.stock > 0)
                    .map((p) => (
                      <option value={p._id} key={p._id}>
                        {p.name} · {money(p.sellingPrice)} · {p.stock} left
                      </option>
                    ))}
                </select>
              </label>
              <Input
                label="Qty"
                type="number"
                min="1"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
              />
              <Button type="button" onClick={addLine}>
                Add
              </Button>
            </div>
            {lines.length ? (
              <Table
                rows={lines}
                columns={[
                  { key: "name", label: "Item" },
                  { key: "qty", label: "Qty" },
                  {
                    key: "price",
                    label: "Price",
                    render: (x) => money(x.price * x.qty),
                  },
                  {
                    key: "remove",
                    label: "",
                    render: (x) => (
                      <button
                        onClick={() =>
                          setLines(
                            lines.filter(
                              (line) => line.productId !== x.productId,
                            ),
                          )
                        }
                      >
                        Remove
                      </button>
                    ),
                  },
                ]}
              />
            ) : (
              <EmptyState>Add products to start the bill.</EmptyState>
            )}
          </section>
          <section className="panel bill-summary">
            <h2>Payment summary</h2>
            <div className="summary-line">
              <span>Subtotal</span>
              <strong>{money(subtotal)}</strong>
            </div>
            <Input
              label="Discount"
              type="number"
              min="0"
              max={subtotal}
              step="0.01"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
            />
            <div className="summary-line">
              <span>GST (18%)</span>
              <strong>{money(gst)}</strong>
            </div>
            <div className="summary-line total-line">
              <span>Total</span>
              <strong>{money(total)}</strong>
            </div>
            <Input
              label="Amount received"
              type="number"
              min="0"
              max={total}
              step="0.01"
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
            />
            <Button disabled={saving || !lines.length} onClick={submit}>
              {saving ? "Saving bill…" : "Create invoice"}
            </Button>
            <p className="muted">
              Unpaid balance:{" "}
              {money(Math.max(0, total - Number(paidAmount || 0)))}
            </p>
          </section>
        </div>
      )}
    </>
  );
}
