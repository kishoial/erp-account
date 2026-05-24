import { useEffect, useMemo, useState } from "react";

const initialForm = {
  code: "",
  name: "",
  account_type: "",
  account_category: "",
  is_postable: true,
  parent_account_id: "",
  description: "",
};

const typeLabels = {
  asset: "Assets",
  liability: "Liabilities",
  equity: "Equity",
  income: "Income",
  expense: "Expenses",
};

export default function Accounts() {
  const [accounts, setAccounts] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);

  const loadAccounts = () => {
    const companyId = localStorage.getItem("company_id");
    if (!companyId || companyId === "null") {
      setAccounts([]);
      setError("Select a company first.");
      return;
    }

    fetch(`http://localhost:8000/api/accounts/?company_id=${companyId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setAccounts(data);
          setError("");
        } else {
          setAccounts([]);
          setError(data.detail || "Failed to load accounts.");
        }
      });
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
    setMessage("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const companyId = localStorage.getItem("company_id");
    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      return;
    }

    const url = editingId
      ? `http://localhost:8000/api/accounts/${editingId}/update/`
      : "http://localhost:8000/api/accounts/create/";

    fetch(url, {
      method: editingId ? "PUT" : "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({
        ...form,
        company_id: companyId,
      }),
    })
      .then((res) => {
        if (res.status === 204) {
          return {};
        }
        return res.json();
      })
      .then((data) => {
        if (data.detail) {
          setError(data.detail);
          return;
        }

        setError("");
        setMessage(editingId ? "Account updated." : "Account created.");
        resetForm();
        loadAccounts();
      });
  };

  const handleEdit = (account) => {
    setEditingId(account.id);
    setMessage("");
    setError("");
    setForm({
      code: account.code || "",
      name: account.name || "",
      account_type: account.type || "",
      account_category: account.account_category || "",
      is_postable: account.is_postable,
      parent_account_id: account.parent_account_id || "",
      description: account.description || "",
    });
  };

  const handleDelete = (accountId) => {
    fetch(`http://localhost:8000/api/accounts/${accountId}/delete/`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    }).then(async (res) => {
      if (!res.ok && res.status !== 204) {
        const data = await res.json();
        setError(data.detail || "Failed to delete account.");
        return;
      }
      setError("");
      setMessage("Account deleted.");
      loadAccounts();
    });
  };

  const filteredAccounts = useMemo(() => {
    const query = search.toLowerCase().trim();
    if (!query) {
      return accounts;
    }

    return accounts.filter((account) =>
      [
        account.code,
        account.name,
        account.type,
        account.account_category,
        account.parent_account_name,
        account.description,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    );
  }, [accounts, search]);

  const groupedAccounts = useMemo(() => {
    return filteredAccounts.reduce((groups, account) => {
      const groupKey = account.type || "other";
      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(account);
      return groups;
    }, {});
  }, [filteredAccounts]);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">Chart of Accounts</h1>
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search code, name, type, category..."
          className="p-2 border rounded w-80"
        />
      </div>

      <form className="bg-white p-4 shadow rounded mb-6" onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            name="code"
            placeholder="Account Code"
            value={form.code}
            onChange={handleChange}
            className="p-2 border rounded"
          />
          <input
            name="name"
            placeholder="Account Name"
            value={form.name}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          />
          <select
            name="account_type"
            value={form.account_type}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          >
            <option value="">Select Type</option>
            <option value="asset">Asset</option>
            <option value="liability">Liability</option>
            <option value="equity">Equity</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
          <input
            name="account_category"
            placeholder="Category"
            value={form.account_category}
            onChange={handleChange}
            className="p-2 border rounded"
          />
          <select
            name="parent_account_id"
            value={form.parent_account_id}
            onChange={handleChange}
            className="p-2 border rounded"
          >
            <option value="">No Parent Account</option>
            {accounts
              .filter((account) => account.id !== editingId)
              .map((account) => (
                <option key={account.id} value={account.id}>
                  {account.code} - {account.name}
                </option>
              ))}
          </select>
          <label className="flex items-center gap-2 p-2 border rounded">
            <input
              name="is_postable"
              type="checkbox"
              checked={form.is_postable}
              onChange={handleChange}
            />
            <span>Postable Account</span>
          </label>
        </div>

        <textarea
          name="description"
          value={form.description}
          onChange={handleChange}
          placeholder="Description"
          className="p-2 border rounded w-full mt-4"
          rows="3"
        />

        <div className="flex gap-3 mt-4">
          <button className="bg-blue-600 text-white px-4 py-2 rounded">
            {editingId ? "Update Account" : "Add Account"}
          </button>
          {editingId ? (
            <button
              type="button"
              onClick={resetForm}
              className="bg-gray-300 text-gray-900 px-4 py-2 rounded"
            >
              Cancel
            </button>
          ) : null}
        </div>
      </form>

      {error ? <p className="text-red-600 mb-3">{error}</p> : null}
      {message ? <p className="text-green-600 mb-3">{message}</p> : null}

      <div className="space-y-6">
        {Object.entries(groupedAccounts).map(([type, typeAccounts]) => (
          <div key={type} className="bg-white rounded shadow overflow-hidden">
            <div className="bg-gray-200 px-4 py-3 font-semibold">
              {typeLabels[type] || type}
            </div>
            <table className="w-full">
              <thead>
                <tr>
                  <th className="p-2 text-left">Code</th>
                  <th className="p-2 text-left">Name</th>
                  <th className="p-2 text-left">Category</th>
                  <th className="p-2 text-left">Parent</th>
                  <th className="p-2 text-left">Postable</th>
                  <th className="p-2 text-left">Description</th>
                  <th className="p-2 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {typeAccounts.map((account) => (
                  <tr key={account.id} className="border-t">
                    <td className="p-2">{account.code}</td>
                    <td className="p-2 font-medium">{account.name}</td>
                    <td className="p-2">{account.account_category || "-"}</td>
                    <td className="p-2">{account.parent_account_name || "-"}</td>
                    <td className="p-2">{account.is_postable ? "Yes" : "No"}</td>
                    <td className="p-2">{account.description || "-"}</td>
                    <td className="p-2">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(account)}
                          className="bg-amber-500 text-white px-3 py-1 rounded"
                        >
                          Modify
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(account.id)}
                          className="bg-red-600 text-white px-3 py-1 rounded"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  );
}
