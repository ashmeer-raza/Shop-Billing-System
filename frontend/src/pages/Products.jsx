import React, { useEffect, useState } from "react";
import api from "../api/axios";
import useAuth from "../hooks/useAuth";
import useDebounce from "../hooks/useDebounce";
import { setProducts } from "../store/store";
import { store } from "../store/store";
import {
  Button,
  ErrorState,
  Input,
  Loader,
  Modal,
  Table,
} from "../components/UI";
import { PageTitle, money } from "./shared";

const productBlank = {
  name: "",
  sku: "",
  category: "General",
  purchasePrice: "",
  sellingPrice: "",
  stock: "0",
  reorderLevel: "5",
};
export default function Products() {
  const { user } = useAuth();
  const admin = user?.role === "admin";
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search);
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState("createdAt");
  const [result, setResult] = useState({ products: [], pages: 1 });
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(null);
  const load = () => {
    setBusy(true);
    api
      .get(
        `/products?page=${page}&limit=10&search=${encodeURIComponent(debounced)}&sortBy=${sortBy}`,
      )
      .then(({ data }) => {
        setResult(data);
        store.dispatch(setProducts(data.products));
        setError("");
      })
      .catch((e) =>
        setError(e.response?.data?.message || "Could not load products"),
      )
      .finally(() => setBusy(false));
  };
  useEffect(load, [page, debounced, sortBy]);
  const save = async (event) => {
    event.preventDefault();
    try {
      const body = {
        ...form,
        purchasePrice: Number(form.purchasePrice),
        sellingPrice: Number(form.sellingPrice),
        stock: Number(form.stock),
        reorderLevel: Number(form.reorderLevel),
      };
      if (form._id) await api.put(`/products/${form._id}`, body);
      else await api.post("/products", body);
      setForm(null);
      load();
    } catch (e) {
      setError(e.response?.data?.message || "Could not save product");
    }
  };
  const remove = async (id) => {
    if (!window.confirm("Delete this product?")) return;
    try {
      await api.delete(`/products/${id}`);
      load();
    } catch (e) {
      setError(e.response?.data?.message || "Could not delete product");
    }
  };
  return (
    <>
      <PageTitle
        eyebrow="PRODUCT CATALOGUE"
        title="Products"
        note="Keep your stock and prices up to date."
        action={
          admin && (
            <Button onClick={() => setForm({ ...productBlank })}>
              ＋ Add product
            </Button>
          )
        }
      />
      <div className="toolbar list-toolbar">
        <Input
          aria-label="Search products"
          placeholder="Search by name or SKU…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <label className="field">
          <span>Sort by</span>
          <select
            className="input"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
          >
            <option value="createdAt">Recently added</option>
            <option value="name">Name</option>
            <option value="sellingPrice">Price</option>
            <option value="stock">Stock</option>
          </select>
        </label>
      </div>
      {error && <ErrorState>{error}</ErrorState>}
      {busy ? (
        <Loader />
      ) : (
        <Table
          rows={result.products}
          columns={[
            {
              key: "name",
              label: "Product",
              render: (p) => (
                <div className="product-name">
                  <strong>{p.name}</strong>
                  <small>{p.sku}</small>
                </div>
              ),
            },
            { key: "category", label: "Category" },
            {
              key: "sellingPrice",
              label: "Selling price",
              render: (p) => money(p.sellingPrice),
            },
            {
              key: "stock",
              label: "Stock",
              render: (p) => (
                <span className={p.stock <= p.reorderLevel ? "low-stock" : ""}>
                  {p.stock} {p.stock <= p.reorderLevel && "· Low"}
                </span>
              ),
            },
            ...(admin
              ? [
                  {
                    key: "actions",
                    label: "Actions",
                    render: (p) => (
                      <div className="row-actions">
                        <button onClick={() => setForm({ ...p })}>Edit</button>
                        <button onClick={() => remove(p._id)}>Delete</button>
                      </div>
                    ),
                  },
                ]
              : []),
          ]}
        />
      )}
      {!busy && result.products.length > 0 && (
        <div className="pagination">
          <span>
            Page {page} of {result.pages || 1}
          </span>
          <div>
            <Button
              kind="secondary"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <Button
              kind="secondary"
              disabled={page >= result.pages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
      {form && (
        <Modal
          title={form._id ? "Edit product" : "Add product"}
          onClose={() => setForm(null)}
        >
          <form className="form-grid" onSubmit={save}>
            {[
              ["name", "Product name"],
              ["sku", "SKU"],
              ["category", "Category"],
              ["purchasePrice", "Purchase price"],
              ["sellingPrice", "Selling price"],
              ["stock", "Opening stock"],
              ["reorderLevel", "Reorder level"],
            ].map(([key, label]) => (
              <Input
                key={key}
                label={label}
                type={
                  key.includes("Price") ||
                  key === "stock" ||
                  key === "reorderLevel"
                    ? "number"
                    : "text"
                }
                min="0"
                step="0.01"
                required={key !== "reorderLevel"}
                value={form[key] ?? ""}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            ))}
            <Button>Save product</Button>
          </form>
        </Modal>
      )}
    </>
  );
}
