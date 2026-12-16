import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import api, { hasRefreshSessionMarker, markRefreshSession, refreshAccessToken } from "./api/axios";
import { clearAuth, setAuth, store } from "./store/store";
import useAuth from "./hooks/useAuth";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import Billing from "./pages/Billing";
import Invoices from "./pages/Invoices";
import InvoiceDetail from "./pages/InvoiceDetail";
import Customers from "./pages/Customers";
import Categories from "./pages/Categories";
import Suppliers from "./pages/Suppliers";
import Purchases from "./pages/Purchases";
import Reports from "./pages/Reports";
import Staff from "./pages/Staff";
import Navbar from "./components/Navbar";
import { Button, Input, Loader } from "./components/UI";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    setupKey: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api.post("/auth/setup-admin", form);
      const { data } = await api.post("/auth/login", {
        email: form.email,
        password: form.password,
      });
      markRefreshSession();
      dispatch(setAuth(data));
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Could not create account");
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="auth-screen">
      <form className="auth-card" onSubmit={submit}>
        <div className="brand-mark">S</div>
        <p className="eyebrow">ONE-TIME SHOP SETUP</p>
        <h1>Create the Admin account</h1>
        <p className="muted">
          Enter the setup key configured by the server owner. Admins create
          Staff accounts from the app.
        </p>
        {error && <div className="error-state">{error}</div>}
        <Input
          label="Setup key"
          type="password"
          required
          value={form.setupKey}
          onChange={(e) => setForm({ ...form, setupKey: e.target.value })}
        />
        <Input
          label="Your name"
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <Input
          label="Email address"
          type="email"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <Input
          label="Password (at least 6 characters)"
          type="password"
          minLength="6"
          required
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <Button disabled={loading}>
          {loading ? "Creating account…" : "Create Admin account"}
        </Button>
        <p className="muted">
          Already set up? <a href="/login">Sign in</a>
        </p>
      </form>
    </div>
  );
}

function ProtectedShell() {
  const { user, ready } = useAuth();
  if (!ready) return <Loader />;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <Navbar>
      <Routes>
        <Route
          path="/"
          element={
            user.role === "admin" ? (
              <Dashboard />
            ) : (
              <Navigate to="/products" replace />
            )
          }
        />
        <Route path="/products" element={<Products />} />
        <Route path="/billing" element={<Billing />} />
        <Route path="/invoices" element={<Invoices />} />
        <Route path="/invoices/:id" element={<InvoiceDetail />} />
        <Route
          path="/customers"
          element={
            user.role === "admin" ? (
              <Customers />
            ) : (
              <Navigate to="/products" replace />
            )
          }
        />
        <Route
          path="/categories"
          element={
            user.role === "admin" ? (
              <Categories />
            ) : (
              <Navigate to="/products" replace />
            )
          }
        />
        <Route
          path="/suppliers"
          element={
            user.role === "admin" ? (
              <Suppliers />
            ) : (
              <Navigate to="/products" replace />
            )
          }
        />
        <Route
          path="/purchases"
          element={
            user.role === "admin" ? (
              <Purchases />
            ) : (
              <Navigate to="/products" replace />
            )
          }
        />
        <Route
          path="/reports"
          element={
            user.role === "admin" ? (
              <Reports />
            ) : (
              <Navigate to="/products" replace />
            )
          }
        />
        <Route
          path="/staff"
          element={
            user.role === "admin" ? (
              <Staff />
            ) : (
              <Navigate to="/products" replace />
            )
          }
        />
        <Route
          path="*"
          element={
            <Navigate to={user.role === "admin" ? "/" : "/products"} replace />
          }
        />
      </Routes>
    </Navbar>
  );
}

function RestoreSession() {
  useEffect(() => {
    // Only restore when this browser previously received a refresh cookie.
    if (hasRefreshSessionMarker()) {
      refreshAccessToken().catch(() => {});
    } else {
      store.dispatch(clearAuth());
    }
  }, []);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <RestoreSession />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/register"
          element={
            import.meta.env.VITE_DEMO_MODE === "true" ? (
              <Navigate to="/login" replace />
            ) : (
              <Register />
            )
          }
        />
        <Route path="/*" element={<ProtectedShell />} />
      </Routes>
    </BrowserRouter>
  );
}
