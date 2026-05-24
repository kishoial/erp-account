import { useEffect, useState } from "react";

const initialCreateForm = {
  username: "",
  email: "",
  password: "",
  is_admin: false,
  can_access_accounting: true,
  can_access_inventory: false,
};

const initialEditForm = {
  email: "",
  is_admin: false,
  can_access_accounting: true,
  can_access_inventory: false,
  company_id: "",
  company_can_access_accounting: true,
  company_can_access_inventory: false,
};

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [createForm, setCreateForm] = useState(initialCreateForm);
  const [editForm, setEditForm] = useState(initialEditForm);
  const [editingUserId, setEditingUserId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const authHeaders = {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  };

  const loadUsers = () => {
    fetch("http://localhost:8000/api/users/", {
      headers: authHeaders,
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.detail || "Failed to load users.");
        }
        return data;
      })
      .then(setUsers)
      .catch((err) => setError(err.message));
  };

  const loadCompanies = () => {
    fetch("http://localhost:8000/api/company/", {
      headers: authHeaders,
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setCompanies(data);
        }
      });
  };

  useEffect(() => {
    loadUsers();
    loadCompanies();
  }, []);

  const handleCreateChange = (event) => {
    const { name, value, type, checked } = event.target;
    setCreateForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleEditChange = (event) => {
    const { name, value, type, checked } = event.target;
    setEditForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleCreateSubmit = (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    fetch("http://localhost:8000/api/users/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders,
      },
      body: JSON.stringify(createForm),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.detail || "Failed to create user.");
        }
        return data;
      })
      .then(() => {
        setCreateForm(initialCreateForm);
        setMessage("User created.");
        loadUsers();
      })
      .catch((err) => setError(err.message));
  };

  const handleEdit = (user) => {
    const primaryCompany = user.companies?.find((company) => company.is_primary) || null;
    setEditingUserId(user.id);
    setError("");
    setMessage("");
    setEditForm({
      email: user.email || "",
      is_admin: Boolean(user.is_admin),
      can_access_accounting: Boolean(user.can_access_accounting),
      can_access_inventory: Boolean(user.can_access_inventory),
      company_id: primaryCompany?.company_id || "",
      company_can_access_accounting: Boolean(
        primaryCompany?.can_access_accounting ?? true,
      ),
      company_can_access_inventory: Boolean(
        primaryCompany?.can_access_inventory ?? false,
      ),
    });
  };

  const resetEdit = () => {
    setEditingUserId(null);
    setEditForm(initialEditForm);
  };

  const handleEditSubmit = (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    fetch(`http://localhost:8000/api/users/${editingUserId}/update/`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders,
      },
      body: JSON.stringify(editForm),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.detail || "Failed to update user.");
        }
        return data;
      })
      .then(() => {
        setMessage("User updated.");
        resetEdit();
        loadUsers();
      })
      .catch((err) => setError(err.message));
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Users</h1>

      {editingUserId ? (
        <form onSubmit={handleEditSubmit} className="mb-6 rounded bg-white p-4 shadow">
          <h2 className="mb-4 text-lg font-semibold">Edit User</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <input
              name="email"
              value={editForm.email}
              onChange={handleEditChange}
              placeholder="Email"
              className="rounded border p-2"
            />
            <select
              name="company_id"
              value={editForm.company_id}
              onChange={handleEditChange}
              className="rounded border p-2"
            >
              <option value="">Select Company</option>
              {companies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 flex flex-wrap gap-4">
            <label className="flex items-center gap-2">
              <input
                name="is_admin"
                type="checkbox"
                checked={editForm.is_admin}
                onChange={handleEditChange}
              />
              <span>Admin user</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                name="can_access_accounting"
                type="checkbox"
                checked={editForm.can_access_accounting}
                onChange={handleEditChange}
              />
              <span>Global accounting access</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                name="can_access_inventory"
                type="checkbox"
                checked={editForm.can_access_inventory}
                onChange={handleEditChange}
              />
              <span>Global inventory access</span>
            </label>
          </div>

          <div className="mt-4 flex flex-wrap gap-4">
            <label className="flex items-center gap-2">
              <input
                name="company_can_access_accounting"
                type="checkbox"
                checked={editForm.company_can_access_accounting}
                onChange={handleEditChange}
              />
              <span>Company accounting access</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                name="company_can_access_inventory"
                type="checkbox"
                checked={editForm.company_can_access_inventory}
                onChange={handleEditChange}
              />
              <span>Company inventory access</span>
            </label>
          </div>

          <div className="mt-4 flex gap-3">
            <button className="rounded bg-blue-600 px-4 py-2 text-white">
              Update User
            </button>
            <button
              type="button"
              onClick={resetEdit}
              className="rounded bg-gray-300 px-4 py-2 text-gray-900"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      <form onSubmit={handleCreateSubmit} className="mb-6 rounded bg-white p-4 shadow">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <input
            name="username"
            value={createForm.username}
            onChange={handleCreateChange}
            placeholder="Username"
            className="rounded border p-2"
            required
          />
          <input
            name="email"
            value={createForm.email}
            onChange={handleCreateChange}
            placeholder="Email"
            className="rounded border p-2"
          />
          <input
            name="password"
            type="password"
            value={createForm.password}
            onChange={handleCreateChange}
            placeholder="Password"
            className="rounded border p-2"
            required
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-4">
          <label className="flex items-center gap-2">
            <input
              name="is_admin"
              type="checkbox"
              checked={createForm.is_admin}
              onChange={handleCreateChange}
            />
            <span>Admin user</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              name="can_access_accounting"
              type="checkbox"
              checked={createForm.can_access_accounting}
              onChange={handleCreateChange}
            />
            <span>Accounting access</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              name="can_access_inventory"
              type="checkbox"
              checked={createForm.can_access_inventory}
              onChange={handleCreateChange}
            />
            <span>Inventory access</span>
          </label>
        </div>

        {error ? <p className="mt-3 text-red-600">{error}</p> : null}
        {message ? <p className="mt-3 text-green-600">{message}</p> : null}

        <button className="mt-4 rounded bg-blue-600 px-4 py-2 text-white">
          Create User
        </button>
      </form>

      <div className="rounded bg-white shadow">
        <table className="w-full">
          <thead className="bg-gray-200">
            <tr>
              <th className="p-2 text-left">Username</th>
              <th className="p-2 text-left">Email</th>
              <th className="p-2 text-left">Role</th>
              <th className="p-2 text-left">Accounting</th>
              <th className="p-2 text-left">Inventory</th>
              <th className="p-2 text-left">Companies</th>
              <th className="p-2 text-left">Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-t">
                <td className="p-2">{user.username}</td>
                <td className="p-2">{user.email || "-"}</td>
                <td className="p-2">{user.is_admin ? "Admin" : "User"}</td>
                <td className="p-2">{user.can_access_accounting ? "Yes" : "No"}</td>
                <td className="p-2">{user.can_access_inventory ? "Yes" : "No"}</td>
                <td className="p-2">
                  {user.companies?.length
                    ? user.companies.map((company) => company.company_name).join(", ")
                    : "Unassigned"}
                </td>
                <td className="p-2">
                  <button
                    type="button"
                    onClick={() => handleEdit(user)}
                    className="rounded bg-amber-500 px-3 py-1 text-white"
                  >
                    Modify
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
