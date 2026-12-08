import React, { useEffect, useState } from "react";
import api from "../api/axios";
import {
  Button,
  EmptyState,
  ErrorState,
  Input,
  Loader,
} from "../components/UI";
import { fetchItems, PageTitle } from "./shared";

export default function Purchases() {
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    supplierId: "",
    productId: "",
    quantity: 1,
    purchasePrice: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([fetchItems("/products?limit=100"), fetchItems("/suppliers")])
      .then(([productList, supplierList]) => {
        setProducts(productList);
        setSuppliers(supplierList);
      })
      .catch((err) =>
        setError(err.response?.data?.message || "Could not load purchase form"),
      )
      .finally(() => setLoading(false));
  }, []);
  const submit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    try {
      await api.post("/purchases", {
        ...form,
        quantity: Number(form.quantity),
        purchasePrice: Number(form.purchasePrice),
      });
      setMessage("Stock received and product quantity updated.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not record stock-in");
    }
  };
  if (loading) return <Loader />;
  return (
    <>
      <PageTitle
        eyebrow="RESTOCKING"
        title="Stock in"
        note="Record a delivery and add its quantity to inventory."
      />
      {error && <ErrorState>{error}</ErrorState>}
      {message && <div className="success-state">{message}</div>}
      {!suppliers.length || !products.length ? (
        <EmptyState>
          Add at least one supplier and one product before recording stock.
        </EmptyState>
      ) : (
        <section className="panel form-panel">
          <form className="form-grid" onSubmit={submit}>
            <label className="field">
              <span>Supplier</span>
              <select
                className="input"
                required
                value={form.supplierId}
                onChange={(e) =>
                  setForm({ ...form, supplierId: e.target.value })
                }
              >
                <option value="">Choose supplier</option>
                {suppliers.map((x) => (
                  <option value={x._id} key={x._id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Product</span>
              <select
                className="input"
                required
                value={form.productId}
                onChange={(e) => {
                  const product = products.find(
                    (p) => p._id === e.target.value,
                  );
                  setForm({
                    ...form,
                    productId: e.target.value,
                    purchasePrice: product?.purchasePrice || "",
                  });
                }}
              >
                <option value="">Choose product</option>
                {products.map((x) => (
                  <option value={x._id} key={x._id}>
                    {x.name} · stock {x.stock}
                  </option>
                ))}
              </select>
            </label>
            <Input
              label="Quantity received"
              type="number"
              min="1"
              required
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
            />
            <Input
              label="Purchase price"
              type="number"
              min="0"
              step="0.01"
              required
              value={form.purchasePrice}
              onChange={(e) =>
                setForm({ ...form, purchasePrice: e.target.value })
              }
            />
            <Button>Record stock-in</Button>
          </form>
        </section>
      )}
    </>
  );
}
