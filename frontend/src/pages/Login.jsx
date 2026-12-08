import React from "react";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { setAuth } from "../store/store";
import { Button, Input } from "../components/UI";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/auth/login", form);
      dispatch(setAuth(data)); // save user + token in Redux
      navigate("/products");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-screen">
      <form onSubmit={handleSubmit} className="auth-card">
        <div className="brand-mark">S</div>
        <p className="eyebrow">WELCOME BACK</p>
        <h1>Sign in to your shop</h1>
        <p className="muted">Manage stock, customers, and daily sales.</p>
        {error && (
          <p className="error-state" role="alert">
            {error}
          </p>
        )}
        <Input
          label="Email address"
          placeholder="you@example.com"
          type="email"
          required
          autoComplete="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <Input
          label="Password"
          placeholder="Your password"
          type="password"
          required
          autoComplete="current-password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <Button disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </Button>
        <p className="muted">
          New to Stockwise? <a href="/register">Create an account</a>
        </p>
      </form>
    </div>
  );
}
