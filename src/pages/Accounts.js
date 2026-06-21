import { useEffect, useMemo, useState } from "react";

function Icon({ children }) {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      {children}
    </svg>
  );
}

function PlusIcon() {
  return (
    <Icon>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </Icon>
  );
}

function EditIcon() {
  return (
    <Icon>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </Icon>
  );
}

function TrashIcon() {
  return (
    <Icon>
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v5" />
      <path d="M14 11v5" />
    </Icon>
  );
}

function XIcon() {
  return (
    <Icon>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </Icon>
  );
}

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

const accountTypeOptions = [
  { value: "asset", label: "Assets" },
  { value: "liability", label: "Liabilities" },
  { value: "income", label: "Income" },
  { value: "expense", label: "Expenses" },
  { value: "equity", label: "Equity" },
];

export default function Accounts() {
  const [accounts, setAccounts] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [selectedAccountType, setSelectedAccountType] = useState("");
  const [selectedAccountId, setSelectedAccountId] = useState("");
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
    setSelectedAccountType(account.type || "");
    setSelectedAccountId(String(account.id));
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
      setSelectedAccountType("");
      setSelectedAccountId("");
      if (String(editingId) === String(accountId)) {
        resetForm();
      }
      loadAccounts();
    });
  };

  const accountOptions = useMemo(() => {
    if (!selectedAccountType) {
      return [];
    }

    return accounts.filter((account) => account.type === selectedAccountType);
  }, [accounts, selectedAccountType]);

  const selectedAccount = useMemo(
    () => accounts.find((account) => String(account.id) === String(selectedAccountId)),
    [accounts, selectedAccountId],
  );

  useEffect(() => {
    if (
      selectedAccountId &&
      !accounts.some((account) => String(account.id) === String(selectedAccountId))
    ) {
      setSelectedAccountId("");
    }
  }, [accounts, selectedAccountId]);

  useEffect(() => {
    if (selectedAccount && selectedAccount.type !== selectedAccountType) {
      setSelectedAccountType(selectedAccount.type || "");
    }
  }, [selectedAccount, selectedAccountType]);

  const handleAccountTypeSelect = (event) => {
    setSelectedAccountType(event.target.value);
    setSelectedAccountId("");
    setMessage("");
  };

  const handleAccountSelect = (event) => {
    setSelectedAccountId(event.target.value);
    setMessage("");
  };

  const handleModifySelected = () => {
    if (!selectedAccount) {
      return;
    }
    handleEdit(selectedAccount);
  };

  const handleDeleteSelected = () => {
    if (!selectedAccount) {
      return;
    }
    handleDelete(selectedAccount.id);
  };

  return (
    <div className="flex h-[calc(100vh-7rem)] min-h-0 flex-col overflow-hidden">
      <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h1 className="text-xl font-bold">Chart of Accounts</h1>
        <div className="flex gap-2">
          <button
            type="button"
            title={selectedAccount ? `Modify ${selectedAccount.name}` : "Select an account to modify"}
            aria-label={selectedAccount ? `Modify ${selectedAccount.name}` : "Select an account to modify"}
            disabled={!selectedAccount}
            onClick={handleModifySelected}
            className="inline-flex items-center gap-1.5 rounded bg-amber-500 px-3 py-2 text-white disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600"
          >
            <EditIcon />
            Modify
          </button>
          <button
            type="button"
            title={selectedAccount ? `Delete ${selectedAccount.name}` : "Select an account to delete"}
            aria-label={selectedAccount ? `Delete ${selectedAccount.name}` : "Select an account to delete"}
            disabled={!selectedAccount}
            onClick={handleDeleteSelected}
            className="inline-flex items-center gap-1.5 rounded bg-red-600 px-3 py-2 text-white disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600"
          >
            <TrashIcon />
            Delete
          </button>
        </div>
      </div>

      <form className="mb-3 rounded bg-white p-3 shadow" onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <input
            name="code"
            placeholder="Account Code"
            value={form.code}
            onChange={handleChange}
            className="rounded border p-2"
          />
          <input
            name="name"
            placeholder="Account Name"
            value={form.name}
            onChange={handleChange}
            className="rounded border p-2"
            required
          />
          <select
            name="account_type"
            value={form.account_type}
            onChange={handleChange}
            className="rounded border p-2"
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
            className="rounded border p-2"
          />
          <select
            name="parent_account_id"
            value={form.parent_account_id}
            onChange={handleChange}
            className="rounded border p-2"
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
          <label className="flex items-center gap-2 rounded border p-2">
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
          className="mt-3 w-full rounded border p-2"
          rows="1"
        />

        <div className="mt-3 flex gap-3">
          <button className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded">
            {editingId ? <EditIcon /> : <PlusIcon />}
            {editingId ? "Update Account" : "Add Account"}
          </button>
          {editingId ? (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-2 bg-gray-300 text-gray-900 px-4 py-2 rounded"
            >
              <XIcon />
              Cancel
            </button>
          ) : null}
        </div>
      </form>

      {error ? <p className="mb-2 text-red-600">{error}</p> : null}
      {message ? <p className="mb-2 text-green-600">{message}</p> : null}

      <div className="min-h-0 flex-1 overflow-hidden rounded bg-white p-4 shadow">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="block">
            <span className="mb-1 block font-semibold">Account Group</span>
            <select
              value={selectedAccountType}
              onChange={handleAccountTypeSelect}
              className="w-full rounded border p-2"
            >
              <option value="">Select Assets, Liabilities, Income, or Expenses</option>
              {accountTypeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block font-semibold">Related Account</span>
            <select
              value={selectedAccountId}
              onChange={handleAccountSelect}
              disabled={!selectedAccountType}
              className="w-full rounded border p-2 disabled:cursor-not-allowed disabled:bg-gray-100"
            >
              <option value="">
                {selectedAccountType ? `Select ${typeLabels[selectedAccountType] || "Account"}` : "Select account group first"}
              </option>
              {accountOptions.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.code ? `${account.code} - ` : ""}
                  {account.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {selectedAccount ? (
          <div className="mt-4 grid grid-cols-1 gap-3 rounded border bg-gray-50 p-3 md:grid-cols-3">
            <div>
              <p className="text-sm text-gray-500">Code</p>
              <p className="font-semibold">{selectedAccount.code || "-"}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Name</p>
              <p className="font-semibold">{selectedAccount.name}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Group</p>
              <p className="font-semibold">{typeLabels[selectedAccount.type] || selectedAccount.type || "-"}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Category</p>
              <p className="font-semibold">{selectedAccount.account_category || "-"}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Parent</p>
              <p className="font-semibold">{selectedAccount.parent_account_name || "-"}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Postable</p>
              <p className="font-semibold">{selectedAccount.is_postable ? "Yes" : "No"}</p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
