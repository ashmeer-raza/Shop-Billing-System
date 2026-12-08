import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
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

const compactMoney = (value) =>
  `\u20b9${Number(value || 0).toLocaleString("en-IN", { notation: "compact", maximumFractionDigits: 1 })}`;
const fullMoney = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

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
    ["Total sales", money(data.cards?.totalSales), "Lifetime invoices"],
    ["Products", data.cards?.products ?? 0, "In your catalogue"],
    ["Customers", data.cards?.customers ?? 0, "Saved customers"],
    ["Low stock", data.cards?.lowStock ?? 0, "Needs attention"],
  ];
  const salesData = (data.monthlySales || []).map((item) => ({
    month: new Date(2000, Number(item._id) - 1).toLocaleString("en-IN", {
      month: "short",
    }),
    sales: Number(item.total || 0),
  }));
  const categoryData = (data.stockByCategory || [])
    .map((item) => ({
      name: item._id || "General",
      value: Number(item.count || 0),
    }))
    .filter((item) => item.value > 0);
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
          {salesData.length ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={salesData}
                margin={{ top: 8, right: 12, bottom: 16, left: 8 }}
              >
                <CartesianGrid vertical={false} stroke="#edf0ed" />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12 }}
                  label={{
                    value: "Month",
                    position: "insideBottom",
                    offset: -8,
                    fontSize: 12,
                  }}
                />
                <YAxis
                  width={78}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11 }}
                  tickFormatter={compactMoney}
                  domain={[0, "dataMax"]}
                  allowDecimals={false}
                  label={{
                    value: "Sales (INR)",
                    angle: -90,
                    position: "insideLeft",
                    fontSize: 11,
                  }}
                />
                <Tooltip
                  formatter={(value) => [fullMoney(value), "Sales"]}
                  labelFormatter={(label) => `Month: ${label}`}
                />
                <Bar
                  dataKey="sales"
                  name="Sales"
                  fill="#357a5b"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={42}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState>No sales data to chart yet</EmptyState>
          )}
        </section>
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h2>Stock by category</h2>
              <p className="muted">Items currently on hand</p>
            </div>
          </div>
          {categoryData.length ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart margin={{ top: 8, right: 12, bottom: 8, left: 12 }}>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="42%"
                  outerRadius="68%"
                  paddingAngle={3}
                >
                  {categoryData.map((_, i) => (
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
                <Tooltip
                  formatter={(value) => [
                    `${Number(value).toLocaleString("en-IN")} units`,
                    "Stock",
                  ]}
                />
                <Legend
                  verticalAlign="bottom"
                  height={28}
                  wrapperStyle={{ fontSize: 12 }}
                />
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
