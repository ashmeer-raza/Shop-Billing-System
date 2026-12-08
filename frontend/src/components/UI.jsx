import React from "react";

export function Button({
  children,
  kind = "primary",
  className = "",
  ...props
}) {
  return (
    <button className={`button button-${kind} ${className}`} {...props}>
      {children}
    </button>
  );
}
export function Input({ label, className = "", ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input className={`input ${className}`} {...props} />
    </label>
  );
}
export function Modal({ title, children, onClose }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section className="modal">
        <header>
          <h2>{title}</h2>
          <button className="icon-button" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
export function Table({ columns, rows, empty = "No Data Found" }) {
  if (!rows.length) return <div className="empty">{empty}</div>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key}>{column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row._id || index}>
              {columns.map((column) => (
                <td key={column.key}>
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function Loader() {
  return (
    <div className="loader" role="status">
      Loading…
    </div>
  );
}
export function EmptyState({ children = "No Data Found" }) {
  return <div className="empty">{children}</div>;
}
export function ErrorState({ children }) {
  return (
    <div className="error-state" role="alert">
      {children || "Something went wrong. Please try again."}
    </div>
  );
}
