import { useEffect, useState } from "react";

const initialForm = {
  username: "",
  email: "",
  password: "",
  role: "inventory_staff",
  is_primary: false,
};

export default function InventoryUsers() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingAccessId, setEditingAccessId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const companyId = localStorage.getItem("company_id");
  const token = localStorage.getItem("token");

  const loadUsers = async () => {
    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      setUsers([]);
      return;
    }

    const res = await fetch(`http://localhost:8000/api/inventory/users/?company_id=${companyId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.detail || "Unable to load inventory users.");
      setUsers([]);
      return;
    }
    setError("");
    setUsers(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingAccessId(null);
  };

  const handleEdit = (user) => {
    setEditingAccessId(user.id);
    setError("");
    setMessage("");
    setForm({
      username: user.username,
      email: user.email || "",
      password: "",
      role: user.role || "inventory_staff",
      is_primary: Boolean(user.is_primary),
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    const payload = {
      ...form,
      company_id: companyId,
      can_access_inventory: true,
    };
    const url = editingAccessId
      ? `http://localhost:8000/api/inventory/users/${editingAccessId}/update/`
      : "http://localhost:8000/api/inventory/users/";
    const res = await fetch(url, {
      method: editingAccessId ? "PUT" : "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.detail || "Unable to save inventory user.");
      return;
    }

    setMessage(data.message || "Inventory user saved.");
    resetForm();
    await loadUsers();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Inventory Users</h1>
        <p className="text-sm text-slate-600">
          Create store users and assign inventory roles for the selected company.
        </p>
      </div>

      {error ? <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}
      {message ? <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div> : null}

      <form onSubmit={handleSubmit} className="rounded-3xl bg-white p-5 shadow">
        <h2 className="text-lg font-bold text-slate-900">
          {editingAccessId ? "Modify Inventory User" : "Create Inventory User"}
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <input
            name="username"
            value={form.username}
            onChange={handleChange}
            placeholder="Username"
            className="rounded-xl border border-slate-300 px-3 py-2"
            required
            disabled={Boolean(editingAccessId)}
          />
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="Email"
            className="rounded-xl border border-slate-300 px-3 py-2"
          />
          {!editingAccessId ? (
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Password"
              className="rounded-xl border border-slate-300 px-3 py-2"
              required
            />
          ) : null}
          <select
            name="role"
            value={form.role}
            onChange={handleChange}
            className="rounded-xl border border-slate-300 px-3 py-2"
          >
            <option value="inventory_staff">Inventory Staff</option>
            <option value="inventory_admin">Inventory Admin</option>
            <option value="owner">Owner</option>
          </select>
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <input
              type="checkbox"
              name="is_primary"
              checked={form.is_primary}
              onChange={handleChange}
            />
            Primary company user
          </label>
        </div>
        <div className="mt-4 flex gap-3">
          <button className="rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white">
            {editingAccessId ? "Update User" : "Create User"}
          </button>
          {editingAccessId ? (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
          ) : null}
        </div>
      </form>

      <div className="rounded-3xl bg-white p-5 shadow">
        <h2 className="text-lg font-bold text-slate-900">Assigned Inventory Users</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-600">
                <th className="px-3 py-2">Username</th>
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2">Role</th>
                <th className="px-3 py-2">Primary</th>
                <th className="px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.length ? (
                users.map((user) => (
                  <tr key={user.id} className="border-b border-slate-100">
                    <td className="px-3 py-2 font-medium text-slate-900">{user.username}</td>
                    <td className="px-3 py-2">{user.email || "-"}</td>
                    <td className="px-3 py-2">{user.role}</td>
                    <td className="px-3 py-2">{user.is_primary ? "Yes" : "No"}</td>
                    <td className="px-3 py-2">
                      <button type="button" onClick={() => handleEdit(user)} className="text-blue-600">
                        Modify
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="px-3 py-4 text-slate-500">
                    No inventory users assigned.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
