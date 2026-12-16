import React from "react";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import api, { markRefreshSession } from "../api/axios";
import { setAuth } from "../store/store";
import { Button, Input } from "../components/UI";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const busy = loading || demoLoading;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/auth/login", form);
      markRefreshSession();
      dispatch(setAuth(data)); // save user + token in Redux
      navigate("/products");
    } catch (err) {
      setError(
        err.response?.status === 401
          ? "Email or password is incorrect."
          : err.response
            ? "Sign-in is unavailable right now. Please try again."
            : "Could not reach the shop server. Check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const exploreDemo = async () => {
    if (busy) return;
    setDemoLoading(true);
    setError("");
    try {
      const { data } = await api.post("/auth/demo-login");
      markRefreshSession();
      dispatch(setAuth(data));
      navigate("/products");
    } catch (err) {
      setError(
        err.response?.status === 429
          ? "Demo access is busy. Please wait a moment and try again."
          : err.response?.status === 404 || err.response?.status === 503
            ? "Demo access is currently unavailable. Please try again later."
            : err.response
              ? "Could not start the demo session. Please try again."
              : "Could not reach the demo server. Check your connection and try again.",
      );
    } finally {
      setDemoLoading(false);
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
        <Button disabled={busy}>{loading ? "Signing in…" : "Sign in"}</Button>
        <div className="demo-divider">
          <span>or</span>
        </div>
        <p className="demo-intro">
          Explore Stockwise with fictional sample data. Demo changes may reset
          periodically.
        </p>
        <Button
          type="button"
          kind="secondary"
          className="demo-login-button"
          disabled={busy}
          onClick={exploreDemo}
        >
          {demoLoading ? "Starting demo..." : "Explore Demo"}
        </Button>
        {import.meta.env.VITE_DEMO_MODE !== "true" && (
          <p className="muted">
            New to Stockwise? <a href="/register">Create an account</a>
          </p>
        )}
      </form>
    </div>
  );
}
