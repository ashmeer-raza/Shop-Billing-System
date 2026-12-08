import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import useDebounce from "../hooks/useDebounce";
import { setInvoices } from "../store/store";
import { store } from "../store/store";
import { Button, ErrorState, Input, Loader, Table } from "../components/UI";
import { PageTitle, money, Status } from "./shared";

export default function Invoices() {
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search);
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [sortBy, setSortBy] = useState("createdAt");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    setLoading(true);
    api
      .get(
        `/invoices?search=${encodeURIComponent(debounced)}&page=${page}&limit=10&sortBy=${sortBy}&status=${status}`,
      )
      .then(({ data }) => {
        setItems(data.invoices);
        setPages(data.pages || 1);
        store.dispatch(setInvoices(data.invoices));
      })
      .catch((e) =>
        setError(e.response?.data?.message || "Could not load invoices"),
      )
      .finally(() => setLoading(false));
  }, [debounced, page, sortBy, status]);
  return (
    <>
      <PageTitle
        eyebrow="SALES HISTORY"
        title="Invoices"
        note="Review bills and outstanding payments."
        action={
          <Link className="button button-primary" to="/billing">
            New bill
          </Link>
        }
      />
      <div className="toolbar">
        <Input
          placeholder="Search invoice or customer"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>
      <div className="toolbar list-toolbar">
        <label className="field">
          <span>Payment status</span>
          <select
            className="input"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option>Paid</option>
            <option>Partial</option>
            <option>Due</option>
          </select>
        </label>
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
            <option value="createdAt">Date</option>
            <option value="total">Total</option>
            <option value="invoiceNumber">Invoice number</option>
          </select>
        </label>
      </div>
      {error && <ErrorState>{error}</ErrorState>}
      {loading ? (
        <Loader />
      ) : (
        <Table
          rows={items}
          columns={[
            {
              key: "invoiceNumber",
              label: "Invoice",
              render: (x) => (
                <Link to={`/invoices/${x._id}`} className="text-link">
                  {x.invoiceNumber}
                </Link>
              ),
            },
            { key: "customerName", label: "Customer" },
            {
              key: "createdAt",
              label: "Date",
              render: (x) => new Date(x.createdAt).toLocaleDateString(),
            },
            { key: "total", label: "Total", render: (x) => money(x.total) },
            {
              key: "status",
              label: "Payment",
              render: (x) => <Status value={x.status} />,
            },
          ]}
        />
      )}
      {!loading && items.length > 0 && (
        <div className="pagination">
          <span>
            Page {page} of {pages}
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
              disabled={page >= pages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
