import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import api from "../api/axios";
import { EmptyState, ErrorState, Loader } from "../components/UI";
import { PageTitle, money } from "./shared";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api
      .get("/dashboard")
      .then(({ data: result }) => setData(result))
      .catch((e) =>
        setError(e.response?.data?.message || "Could not load dashboard"),
      );
  }, []);
  if (error) return <ErrorState>{error}</ErrorState>;
  if (!data) return <Loader />;
  const cards = [
    ["Total sales", money(data.cards.totalSales), "Lifetime invoices"],
    ["Products", data.cards.products, "In your catalogue"],
    ["Customers", data.cards.customers, "Saved customers"],
    ["Low stock", data.cards.lowStock, "Needs attention"],
  ];
  return (
    <>
      <PageTitle
        eyebrow="YOUR SHOP AT A GLANCE"
        title="Dashboard"
        note="Here’s how your shop is doing."
      />
      <div className="stat-grid">
        {cards.map(([label, value, caption], i) => (
          <article className="stat-card" key={label}>
            <span className={`stat-icon icon-${i}`}>
              {["₹", "▦", "♙", "! "][i]}
            </span>
            <p>{label}</p>
            <strong>{value}</strong>
            <small>{caption}</small>
          </article>
        ))}
      </div>
      <div className="chart-grid">
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h2>Monthly sales</h2>
              <p className="muted">This calendar year</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={data.monthlySales.map((item) => ({
                month: new Date(2000, item._id - 1).toLocaleString("en", {
                  month: "short",
                }),
                sales: item.total,
              }))}
            >
              <CartesianGrid vertical={false} stroke="#edf0ed" />
              <XAxis dataKey="month" axisLine={false} tickLine={false} />
              <YAxis axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => money(v)} />
              <Bar dataKey="sales" fill="#357a5b" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </section>
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h2>Stock by category</h2>
              <p className="muted">Items currently on hand</p>
            </div>
          </div>
          {data.stockByCategory.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={data.stockByCategory.map((x) => ({
                    name: x._id || "General",
                    value: x.count,
                  }))}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={58}
                  outerRadius={92}
                  paddingAngle={3}
                >
                  {data.stockByCategory.map((_, i) => (
                    <Cell
                      key={i}
                      fill={
                        ["#357a5b", "#e2a84b", "#7387c5", "#d97a64", "#73a99a"][
                          i % 5
                        ]
                      }
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState>No stock to chart yet</EmptyState>
          )}
        </section>
      </div>
    </>
  );
}
