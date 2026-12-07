import React from "react";
import { useEffect, useState } from "react";
import api from "../api/axios";
import useDebounce from "../hooks/useDebounce";

// Fresher Note: Every page follows the same 3 states: Loading, Error, Empty (No Data).
export default function Products() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const debouncedSearch = useDebounce(search);

  useEffect(() => {
    setLoading(true);
    api.get(`/products?page=${page}&limit=10&search=${debouncedSearch}&sortBy=createdAt`)
      .then(({ data }) => { setProducts(data.products); setPages(data.pages); setError(""); })
      .catch((err) => setError(err.response?.data?.message || "Could not load products"))
      .finally(() => setLoading(false));
  }, [debouncedSearch, page]); // runs again when search or page changes

  return (
    <div className="p-4">
      <input className="border p-2 rounded w-full max-w-xs mb-4" placeholder="Search products..."
        value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />

      {loading && <p>Loading...</p>}
      {error && <p className="text-red-600">{error}</p>}
      {!loading && !error && products.length === 0 && <p>No Data Found</p>}

      {!loading && products.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left border">
            <thead className="bg-gray-100"><tr><th className="p-2">Name</th><th>SKU</th><th>Price</th><th>Stock</th></tr></thead>
            <tbody>
              {products.map((p) => (
                <tr key={p._id} className="border-t">
                  <td className="p-2">{p.name}</td><td>{p.sku}</td><td>₹{p.sellingPrice}</td>
                  <td className={p.stock <= p.reorderLevel ? "text-red-600 font-bold" : ""}>{p.stock}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-4 space-x-2">
        <button disabled={page === 1} onClick={() => setPage(page - 1)} className="border px-3 py-1 rounded">Prev</button>
        <span>{page} / {pages}</span>
        <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="border px-3 py-1 rounded">Next</button>
      </div>
    </div>
  );
}

