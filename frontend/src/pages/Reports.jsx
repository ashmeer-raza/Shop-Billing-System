import React, { useEffect, useState } from "react";
import api from "../api/axios";
import { Button, ErrorState, Input, Loader, Table } from "../components/UI";
import { PageTitle, money } from "./shared";

export default function Reports() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const load = () => {
    setLoading(true);
    api
      .get("/reports", { params: { from, to } })
      .then(({ data: result }) => {
        setData(result);
        setError("");
      })
      .catch((e) =>
        setError(e.response?.data?.message || "Could not load report"),
      )
      .finally(() => setLoading(false));
  };
  useEffect(load, []);
  return (
    <>
      <PageTitle
        eyebrow="SHOP PERFORMANCE"
        title="Reports"
        note="Review sales and current inventory for a date range."
      />
      <section className="panel report-filters">
        <Input
          label="From"
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
        <Input
          label="To"
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
        <Button onClick={load}>Apply dates</Button>
      </section>
      {error && <ErrorState>{error}</ErrorState>}
      {loading ? (
        <Loader />
      ) : (
        data && (
          <div className="report-grid">
            <section className="panel">
              <h2>Sales report</h2>
              <Table
                rows={data.sales}
                columns={[
                  { key: "invoiceNumber", label: "Invoice" },
                  { key: "customerName", label: "Customer" },
                  {
                    key: "createdAt",
                    label: "Date",
                    render: (x) => new Date(x.createdAt).toLocaleDateString(),
                  },
                  {
                    key: "total",
                    label: "Total",
                    render: (x) => money(x.total),
                  },
                ]}
              />
            </section>
            <section className="panel">
              <h2>Stock report</h2>
              <Table
                rows={data.stock}
                columns={[
                  { key: "name", label: "Product" },
                  { key: "category", label: "Category" },
                  { key: "stock", label: "On hand" },
                  { key: "reorderLevel", label: "Reorder at" },
                ]}
              />
            </section>
          </div>
        )
      )}
    </>
  );
}
