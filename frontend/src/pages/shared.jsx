import React from "react";
import api from "../api/axios";

export const money = (value) =>
  `\u20b9${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export function PageTitle({ eyebrow, title, note, action }) {
  return (
    <div className="page-title">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {note && <p className="muted">{note}</p>}
      </div>
      {action}
    </div>
  );
}

export function Status({ value }) {
  return (
    <span className={`status status-${String(value).toLowerCase()}`}>
      {value}
    </span>
  );
}

export async function fetchItems(path) {
  const { data } = await api.get(path);
  return data.items || data.products || data.invoices || [];
}
