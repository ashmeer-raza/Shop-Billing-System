import React, { useEffect, useState } from "react";
import api from "../api/axios";
import useAuth from "../hooks/useAuth";
import {
  Button,
  ErrorState,
  Input,
  Loader,
  Modal,
  Table,
} from "../components/UI";
import { PageTitle, money } from "./shared";

export default function RecordManager({ kind }) {
  const { user } = useAuth();
  const admin = user?.role === "admin";
  const labels = {
    customers: ["Customers", "Customer", ["name", "phone", "address"]],
    categories: ["Categories", "Category", ["name"]],
    suppliers: ["Suppliers", "Supplier", ["name", "phone", "address"]],
  }[kind];
  const path = `/${kind}`;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [form, setForm] = useState(null);
  const [saveError, setSaveError] = useState("");
  useEffect(() => {
    let live = true;
    setLoading(true);
    api
      .get(path)
      .then(({ data }) => {
        if (live) setItems(data.items || []);
      })
      .catch((err) => {
        if (live)
          setError(err.response?.data?.message || "Could not load records");
      })
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [path, reload]);
  const refresh = () => setReload((value) => value + 1);
  const save = async (e) => {
    e.preventDefault();
    try {
      if (form._id) await api.put(`${path}/${form._id}`, form);
      else await api.post(path, form);
      setForm(null);
      refresh();
    } catch (err) {
      setSaveError(
        err.response?.data?.message ||
          `Could not save ${labels[1].toLowerCase()}`,
      );
    }
  };
  const remove = async (id) => {
    if (window.confirm(`Delete this ${labels[1].toLowerCase()}?`)) {
      try {
        await api.delete(`${path}/${id}`);
        refresh();
      } catch (err) {
        setSaveError(err.response?.data?.message || "Could not delete record");
      }
    }
  };
  return (
    <>
      <PageTitle
        eyebrow="SHOP CONTACTS"
        title={labels[0]}
        note={`Manage the ${labels[1].toLowerCase()} details used in daily shop work.`}
        action={
          admin && (
            <Button
              onClick={() =>
                setForm(Object.fromEntries(labels[2].map((key) => [key, ""])))
              }
            >
              ＋ Add {labels[1].toLowerCase()}
            </Button>
          )
        }
      />
      {(error || saveError) && <ErrorState>{error || saveError}</ErrorState>}
      {loading ? (
        <Loader />
      ) : (
        <Table
          rows={items}
          columns={[
            ...labels[2].map((key) => ({
              key,
              label:
                key === "name" ? "Name" : key[0].toUpperCase() + key.slice(1),
              render:
                key === "dueAmount" ? (row) => money(row.dueAmount) : undefined,
            })),
            ...(kind === "customers"
              ? [
                  {
                    key: "dueAmount",
                    label: "Due",
                    render: (row) => money(row.dueAmount),
                  },
                ]
              : []),
            ...(admin
              ? [
                  {
                    key: "actions",
                    label: "Actions",
                    render: (row) => (
                      <div className="row-actions">
                        <button onClick={() => setForm({ ...row })}>
                          Edit
                        </button>
                        <button onClick={() => remove(row._id)}>Delete</button>
                      </div>
                    ),
                  },
                ]
              : []),
          ]}
        />
      )}
      {form && (
        <Modal
          title={`${form._id ? "Edit" : "Add"} ${labels[1].toLowerCase()}`}
          onClose={() => setForm(null)}
        >
          <form className="form-grid" onSubmit={save}>
            {labels[2].map((key) => (
              <Input
                key={key}
                label={key[0].toUpperCase() + key.slice(1)}
                required={key === "name"}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            ))}
            <Button>Save {labels[1].toLowerCase()}</Button>
          </form>
        </Modal>
      )}
    </>
  );
}
