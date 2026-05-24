import { useEffect, useState } from "react";

const initialForm = {
  name: "",
  legal_name: "",
  registration_number: "",
  tax_number: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  country: "India",
  pincode: "",
  currency: "INR",
  subscription: "free",
  financial_year_start: "",
  financial_year_end: "",
  assigned_user_id: "",
  can_access_accounting: true,
  can_access_inventory: false,
};

export default function AdminCompanies() {
  const [companies, setCompanies] = useState([]);
  const [users, setUsers] = useState([]);
  const [editingCompanyId, setEditingCompanyId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadCompanies = () => {
    fetch("http://localhost:8000/api/company/", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setCompanies(data);
        }
      });
  };

  const loadUsers = () => {
    fetch("http://localhost:8000/api/users/", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setUsers(data);
        }
      });
  };

  useEffect(() => {
    loadCompanies();
    loadUsers();
  }, []);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleModify = (company) => {
    setEditingCompanyId(company.id);
    setShowForm(true);
    setError("");
    setMessage("");
    setForm({
      name: company.name || "",
      legal_name: company.legal_name || "",
      registration_number: company.registration_number || "",
      tax_number: company.gst || "",
      email: company.email || "",
      phone: company.phone || "",
      address: company.address || "",
      city: company.city || "",
      state: company.state || "",
      country: company.country || "India",
      pincode: company.pincode || "",
      currency: company.currency || "INR",
      subscription: company.subscription || "free",
      financial_year_start: company.financial_year_start || "",
      financial_year_end: company.financial_year_end || "",
      assigned_user_id: company.assigned_user_id || "",
      can_access_accounting: Boolean(company.can_access_accounting),
      can_access_inventory: Boolean(company.can_access_inventory),
    });
  };

  const resetForm = () => {
    setEditingCompanyId(null);
    setShowForm(false);
    setForm(initialForm);
  };

  const handleCreate = () => {
    setEditingCompanyId(null);
    setShowForm(true);
    setError("");
    setMessage("");
    setForm(initialForm);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    const isEdit = Boolean(editingCompanyId);
    const url = isEdit
      ? `http://localhost:8000/api/company/${editingCompanyId}/update/`
      : "http://localhost:8000/api/company/create/";

    const response = await fetch(url, {
      method: isEdit ? "PUT" : "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify(form),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.detail || `Failed to ${isEdit ? "update" : "create"} company.`);
      return;
    }

    setMessage(isEdit ? "Company updated." : "Company created.");
    resetForm();
    loadCompanies();
  };

  const handleDelete = async (company) => {
    const confirmed = window.confirm(
      `Delete company "${company.name}"? This will work only if no protected accounting or inventory data exists.`,
    );
    if (!confirmed) {
      return;
    }

    setError("");
    setMessage("");

    const response = await fetch(`http://localhost:8000/api/company/${company.id}/delete/`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.detail || "Failed to delete company.");
      return;
    }

    if (editingCompanyId === company.id) {
      resetForm();
    }
    setMessage(data.message || "Company deleted.");
    loadCompanies();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Companies</h1>
        <button
          type="button"
          onClick={handleCreate}
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          Create Company
        </button>
      </div>

      {showForm ? (
        <form onSubmit={handleSubmit} className="bg-white shadow rounded p-4 mb-6">
          <h2 className="text-lg font-semibold mb-4">
            {editingCompanyId ? "Modify Company" : "Create Company"}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input name="name" value={form.name} onChange={handleChange} placeholder="Company Name" className="p-2 border rounded" required />
            <input name="legal_name" value={form.legal_name} onChange={handleChange} placeholder="Legal Name" className="p-2 border rounded" />
            <input name="registration_number" value={form.registration_number} onChange={handleChange} placeholder="Registration Number" className="p-2 border rounded" />
            <input name="tax_number" value={form.tax_number} onChange={handleChange} placeholder="GST / Tax Number" className="p-2 border rounded" />
            <input name="email" value={form.email} onChange={handleChange} placeholder="Email" className="p-2 border rounded" />
            <input name="phone" value={form.phone} onChange={handleChange} placeholder="Phone" className="p-2 border rounded" />
            <input name="city" value={form.city} onChange={handleChange} placeholder="City" className="p-2 border rounded" />
            <input name="state" value={form.state} onChange={handleChange} placeholder="State" className="p-2 border rounded" />
            <input name="country" value={form.country} onChange={handleChange} placeholder="Country" className="p-2 border rounded" />
            <input name="pincode" value={form.pincode} onChange={handleChange} placeholder="Pincode" className="p-2 border rounded" />
            <input name="currency" value={form.currency} onChange={handleChange} placeholder="Currency" className="p-2 border rounded" />
            <select name="subscription" value={form.subscription} onChange={handleChange} className="p-2 border rounded">
              <option value="free">Free</option>
              <option value="starter">Starter</option>
              <option value="pro">Pro</option>
              <option value="enterprise">Enterprise</option>
            </select>
            <input name="financial_year_start" type="date" value={form.financial_year_start} onChange={handleChange} className="p-2 border rounded" />
            <input name="financial_year_end" type="date" value={form.financial_year_end} onChange={handleChange} className="p-2 border rounded" />
            <select name="assigned_user_id" value={form.assigned_user_id} onChange={handleChange} className="p-2 border rounded">
              <option value="">Select Primary User</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.username} {user.email ? `(${user.email})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 flex flex-wrap gap-4">
            <label className="flex items-center gap-2">
              <input
                name="can_access_accounting"
                type="checkbox"
                checked={form.can_access_accounting}
                onChange={handleChange}
              />
              <span>Accounting access</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                name="can_access_inventory"
                type="checkbox"
                checked={form.can_access_inventory}
                onChange={handleChange}
              />
              <span>Inventory access</span>
            </label>
          </div>

          <textarea name="address" value={form.address} onChange={handleChange} placeholder="Address" className="p-2 border rounded w-full mt-4" rows="3" />

          <div className="flex gap-3 mt-4">
            <button className="bg-blue-600 text-white px-4 py-2 rounded">
              {editingCompanyId ? "Update Company" : "Create Company"}
            </button>
            <button type="button" onClick={resetForm} className="bg-gray-300 text-gray-900 px-4 py-2 rounded">Cancel</button>
          </div>
        </form>
      ) : null}

      {error ? <p className="text-red-600 mb-4">{error}</p> : null}
      {message ? <p className="text-green-600 mb-4">{message}</p> : null}

      <div className="bg-white shadow rounded">
        <table className="w-full">
          <thead className="bg-gray-200">
            <tr>
              <th className="p-2 text-left">Name</th>
              <th className="p-2 text-left">Primary User</th>
              <th className="p-2 text-left">User Email</th>
              <th className="p-2 text-left">Accounting</th>
              <th className="p-2 text-left">Inventory</th>
              <th className="p-2 text-left">Plan</th>
              <th className="p-2 text-left">Action</th>
            </tr>
          </thead>
          <tbody>
            {companies.map((company) => (
              <tr key={company.id} className="border-t">
                <td className="p-2 font-semibold">{company.name}</td>
                <td className="p-2">{company.assigned_user || "Unassigned"}</td>
                <td className="p-2">{company.assigned_user_email || "-"}</td>
                <td className="p-2">{company.can_access_accounting ? "Yes" : "No"}</td>
                <td className="p-2">{company.can_access_inventory ? "Yes" : "No"}</td>
                <td className="p-2">{company.subscription || "free"}</td>
                <td className="p-2 space-x-2">
                  <button type="button" onClick={() => handleModify(company)} className="bg-amber-500 text-white px-3 py-1 rounded">
                    Modify
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(company)}
                    className="bg-red-600 text-white px-3 py-1 rounded"
                  >
                    Delete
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
