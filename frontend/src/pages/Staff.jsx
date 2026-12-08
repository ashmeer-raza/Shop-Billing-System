import React, { useEffect, useState } from "react";
import api from "../api/axios";
import {
  Button,
  ErrorState,
  Input,
  Loader,
  Modal,
  Table,
} from "../components/UI";
import { PageTitle } from "./shared";

export default function Staff() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(null);
  const load = () => {
    setLoading(true);
    api
      .get("/users")
      .then(({ data }) => {
        setUsers(data.users);
        setError("");
      })
      .catch((err) =>
        setError(
          err.response?.data?.message || "Could not load staff accounts",
        ),
      )
      .finally(() => setLoading(false));
  };
  useEffect(load, []);
  const addStaff = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await api.post("/users", form);
      setForm(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not create staff account");
    }
  };
  return (
    <>
      <PageTitle
        eyebrow="TEAM ACCESS"
        title="Staff accounts"
        note="Only Admins can add staff logins."
        action={
          <Button
            onClick={() => setForm({ name: "", email: "", password: "" })}
          >
            Add staff account
          </Button>
        }
      />
      {error && <ErrorState>{error}</ErrorState>}
      {loading ? (
        <Loader />
      ) : (
        <Table
          rows={users}
          columns={[
            { key: "name", label: "Name" },
            { key: "email", label: "Email" },
            { key: "role", label: "Role" },
            {
              key: "createdAt",
              label: "Added",
              render: (user) => new Date(user.createdAt).toLocaleDateString(),
            },
          ]}
        />
      )}
      {form && (
        <Modal title="Create staff account" onClose={() => setForm(null)}>
          <form className="form-grid" onSubmit={addStaff}>
            <Input
              label="Name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              label="Email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <Input
              label="Temporary password"
              type="password"
              minLength="6"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <Button>Create staff account</Button>
          </form>
        </Modal>
      )}
    </>
  );
}
