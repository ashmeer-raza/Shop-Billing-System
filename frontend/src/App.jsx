import React from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import { clearAuth, setAuth, store } from "./store/store";
import api from "./api/axios";
import useAuth from "./hooks/useAuth";
import Login from "./pages/Login";
import ShopPages from "./pages/ShopPages";
import Navbar from "./components/Navbar";
import { Button, Input, Loader } from "./components/UI";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function Register() {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const submit = async (event) => {
    event.preventDefault(); setLoading(true); setError("");
    try {
      await api.post("/auth/register", form);
      const { data } = await api.post("/auth/login", { email: form.email, password: form.password });
      dispatch(setAuth(data)); navigate("/");
    } catch (err) { setError(err.response?.data?.message || "Could not create account"); }
    finally { setLoading(false); }
  };
  return <div className="auth-screen"><form className="auth-card" onSubmit={submit}><div className="brand-mark">S</div><p className="eyebrow">WELCOME TO STOCKWISE</p><h1>Create your shop account</h1><p className="muted">The first account becomes the shop admin.</p>{error && <div className="error-state">{error}</div>}{message && <div className="success-state">{message}</div>}<Input label="Your name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /><Input label="Email address" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /><Input label="Password (at least 6 characters)" type="password" minLength="6" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /><Button disabled={loading}>{loading ? "Creating account…" : "Create account"}</Button><p className="muted">Already registered? <a href="/login">Sign in</a></p></form></div>;
}

function ProtectedShell() {
  const { user, ready } = useAuth();
  if (!ready) return <Loader />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navbar><Routes>
    <Route path="/" element={user.role === "admin" ? <ShopPages page="dashboard" /> : <Navigate to="/products" replace />} />
    <Route path="/products" element={<ShopPages page="products" />} />
    <Route path="/billing" element={<ShopPages page="billing" />} />
    <Route path="/invoices" element={<ShopPages page="invoices" />} />
    <Route path="/invoices/:id" element={<ShopPages page="invoice" />} />
    <Route path="/customers" element={user.role === "admin" ? <ShopPages page="customers" /> : <Navigate to="/products" replace />} />
    <Route path="/categories" element={user.role === "admin" ? <ShopPages page="categories" /> : <Navigate to="/products" replace />} />
    <Route path="/suppliers" element={user.role === "admin" ? <ShopPages page="suppliers" /> : <Navigate to="/products" replace />} />
    <Route path="/purchases" element={user.role === "admin" ? <ShopPages page="purchases" /> : <Navigate to="/products" replace />} />
    <Route path="/reports" element={user.role === "admin" ? <ShopPages page="reports" /> : <Navigate to="/products" replace />} />
    <Route path="*" element={<Navigate to={user.role === "admin" ? "/" : "/products"} replace />} />
  </Routes></Navbar>;
}

function RestoreSession() {
  const location = useLocation();
  useEffect(() => {
    // The refresh token lives in an httpOnly cookie; ask the server for a new access token after a page reload.
    if (location.pathname === "/login" || location.pathname === "/register") { store.dispatch(clearAuth()); return; }
    api.post("/auth/refresh").then(({ data }) => store.dispatch(setAuth(data))).catch(() => store.dispatch(clearAuth()));
  }, [location.pathname]);
  return null;
}

export default function App() {
  return <BrowserRouter><RestoreSession /><Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route path="/*" element={<ProtectedShell />} />
  </Routes></BrowserRouter>;
}
