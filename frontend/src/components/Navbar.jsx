import React, { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import api, { clearRefreshSessionMarker } from "../api/axios";
import useAuth from "../hooks/useAuth";
import { clearAuth } from "../store/store";
import { store } from "../store/store";

const links = [
  ["/", "Dashboard"],
  ["/products", "Products"],
  ["/billing", "New Bill"],
  ["/invoices", "Invoices"],
  ["/customers", "Customers"],
  ["/categories", "Categories"],
  ["/suppliers", "Suppliers"],
  ["/purchases", "Stock In"],
  ["/reports", "Reports"],
  ["/staff", "Staff accounts"],
];

export default function Navbar({ children }) {
  const { user, isDemo } = useAuth();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState([]);
  const navigate = useNavigate();
  useEffect(() => {
    const socket = io(
      import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, "") ||
        "http://localhost:5000",
      { withCredentials: true },
    );
    socket.on("notification", (note) =>
      setNotes((current) => [note, ...current].slice(0, 4)),
    );
    return () => socket.disconnect();
  }, []);
  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      clearRefreshSessionMarker();
      store.dispatch(clearAuth());
      navigate("/login");
    }
  };
  const visibleLinks =
    user?.role === "admin"
      ? links
      : links.filter(([to]) =>
          ["/products", "/billing", "/invoices"].includes(to),
        );
  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark">S</span>
          <span>
            Stockwise<small>Shop management</small>
          </span>
        </div>
        <nav>
          {visibleLinks.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setOpen(false)}
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-user">
          <span className="avatar">
            {user?.name?.[0]?.toUpperCase() || "U"}
          </span>
          <span>
            {user?.name}
            <small>{user?.role || "staff"}</small>
          </span>
          <button className="icon-button" title="Log out" onClick={logout}>
            ↗
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <button className="menu-button" onClick={() => setOpen(!open)}>
            ☰
          </button>
          <div className="topbar-title">
            Good day, {user?.name?.split(" ")[0] || "there"}
            {isDemo && <span className="demo-badge">DEMO ACCOUNT</span>}
          </div>
          <div className="notification-area">
            {notes.slice(0, 2).map((note, i) => (
              <span className="notice" key={`${note.message}-${i}`}>
                {note.message}
              </span>
            ))}
            <span className="bell" title="Live shop notifications">
              ♧{notes.length ? ` ${notes.length}` : ""}
            </span>
          </div>
        </header>
        {isDemo && (
          <div className="demo-banner" role="status">
            <strong>Demo account</strong>
            <span>Explore with sample data. Demo data may reset periodically.</span>
          </div>
        )}
        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}
