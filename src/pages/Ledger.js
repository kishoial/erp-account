import { useEffect, useMemo, useState } from "react";

const now = new Date();
const today = now.toISOString().split("T")[0];

const emptyLine = {
  account_id: "",
  debit: "",
  credit: "",
};

const initialJournalForm = {
  date: today,
  reference: "",
  description: "",
  status: "posted",
};

const initialFilters = {
  month: String(now.getMonth() + 1),
  year: String(now.getFullYear()),
};

const monthOptions = [
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

export default function Ledger() {
  const [accounts, setAccounts] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [summary, setSummary] = useState(null);
  const [accountId, setAccountId] = useState("");
  const [filters, setFilters] = useState(initialFilters);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [journalForm, setJournalForm] = useState(initialJournalForm);
  const [journalLines, setJournalLines] = useState([emptyLine, emptyLine]);

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 5 }, (_, index) => String(currentYear - 2 + index));
  }, []);

  useEffect(() => {
    const companyId = localStorage.getItem("company_id");
    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      setAccounts([]);
      return;
    }

    fetch(`http://localhost:8000/api/accounts/?company_id=${companyId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.detail || "Failed to load accounts.");
        }
        return data;
      })
      .then((data) => {
        setAccounts(Array.isArray(data) ? data : []);
        setError("");
      })
      .catch((err) => {
        setAccounts([]);
        setError(err.message);
      });
  }, []);

  const loadLedger = (id, currentFilters = filters) => {
    if (!id) {
      setLedger([]);
      setSummary(null);
      return;
    }

    const params = new URLSearchParams({
      month: currentFilters.month,
      year: currentFilters.year,
    });

    fetch(`http://localhost:8000/api/ledger/${id}/?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.detail || "Failed to load ledger.");
        }
        return data;
      })
      .then((data) => {
        setLedger(Array.isArray(data.entries) ? data.entries : []);
        setSummary(data.summary || null);
        setError("");
      })
      .catch((err) => {
        setLedger([]);
        setSummary(null);
        setError(err.message);
      });
  };

  const handleJournalChange = (event) => {
    const { name, value } = event.target;
    setJournalForm((current) => ({ ...current, [name]: value }));
  };

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
  };

  const handleLineChange = (index, field, value) => {
    setJournalLines((current) =>
      current.map((line, lineIndex) =>
        lineIndex === index ? { ...line, [field]: value } : line,
      ),
    );
  };

  const addLine = () => {
    setJournalLines((current) => [...current, emptyLine]);
  };

  const removeLine = (index) => {
    setJournalLines((current) => current.filter((_, lineIndex) => lineIndex !== index));
  };

  const resetJournalForm = () => {
    setJournalForm(initialJournalForm);
    setJournalLines([emptyLine, emptyLine]);
  };

  const handleCreateJournal = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    const companyId = localStorage.getItem("company_id");
    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      return;
    }

    const payload = {
      ...journalForm,
      company_id: companyId,
      items: journalLines.map((line) => ({
        ...line,
        debit: Number(line.debit || 0),
        credit: Number(line.credit || 0),
      })),
    };

    const response = await fetch("http://localhost:8000/api/ledger/create/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) {
      setError(data.detail || "Failed to create journal entry.");
      return;
    }

    setMessage("Journal entry created.");
    resetJournalForm();
    setShowCreateForm(false);
    if (accountId) {
      loadLedger(accountId);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ledger</h1>
          <p className="text-sm text-slate-600">
            View account movement by month with opening and closing balance.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateForm((current) => !current)}
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          {showCreateForm ? "Close Create" : "Create Journal Entry"}
        </button>
      </div>

      {error ? <p className="text-red-600">{error}</p> : null}
      {message ? <p className="text-green-600">{message}</p> : null}

      {showCreateForm ? (
        <form onSubmit={handleCreateJournal} className="bg-white p-4 rounded shadow">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <input
              name="date"
              type="date"
              value={journalForm.date}
              onChange={handleJournalChange}
              className="p-2 border rounded"
              required
            />
            <input
              name="reference"
              value={journalForm.reference}
              onChange={handleJournalChange}
              placeholder="Reference"
              className="p-2 border rounded"
            />
            <select
              name="status"
              value={journalForm.status}
              onChange={handleJournalChange}
              className="p-2 border rounded"
            >
              <option value="posted">Posted</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <p className="mb-4 text-sm text-slate-500">
            Journal number will be generated automatically from the company financial-year sequence.
          </p>

          <textarea
            name="description"
            value={journalForm.description}
            onChange={handleJournalChange}
            placeholder="Description"
            className="p-2 border rounded w-full mb-4"
            rows="3"
          />

          <div className="space-y-3 mb-4">
            {journalLines.map((line, index) => (
              <div key={index} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-start">
                <select
                  value={line.account_id}
                  onChange={(event) =>
                    handleLineChange(index, "account_id", event.target.value)
                  }
                  className="p-2 border rounded"
                  required
                >
                  <option value="">Select Account</option>
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.code ? `${account.code} - ` : ""}
                      {account.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  step="0.01"
                  value={line.debit}
                  onChange={(event) =>
                    handleLineChange(index, "debit", event.target.value)
                  }
                  placeholder="Debit"
                  className="p-2 border rounded"
                />
                <input
                  type="number"
                  step="0.01"
                  value={line.credit}
                  onChange={(event) =>
                    handleLineChange(index, "credit", event.target.value)
                  }
                  placeholder="Credit"
                  className="p-2 border rounded"
                />
                <div className="flex gap-2">
                  {journalLines.length > 2 ? (
                    <button
                      type="button"
                      onClick={() => removeLine(index)}
                      className="px-3 py-2 text-red-600"
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={addLine}
              className="bg-gray-200 text-gray-900 px-4 py-2 rounded"
            >
              Add Line
            </button>
            <button className="bg-green-600 text-white px-4 py-2 rounded">
              Save Journal Entry
            </button>
          </div>
        </form>
      ) : null}

      <div className="rounded-3xl bg-white p-5 shadow">
        <div className="grid gap-4 md:grid-cols-4">
          <select
            value={accountId}
            onChange={(event) => {
              setAccountId(event.target.value);
              loadLedger(event.target.value);
            }}
            className="rounded-xl border border-slate-300 px-3 py-2"
          >
            <option value="">Select Account</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.code ? `${account.code} - ` : ""}
                {account.name}
              </option>
            ))}
          </select>
          <select
            name="month"
            value={filters.month}
            onChange={handleFilterChange}
            className="rounded-xl border border-slate-300 px-3 py-2"
          >
            {monthOptions.map((month) => (
              <option key={month.value} value={month.value}>
                {month.label}
              </option>
            ))}
          </select>
          <select
            name="year"
            value={filters.year}
            onChange={handleFilterChange}
            className="rounded-xl border border-slate-300 px-3 py-2"
          >
            {yearOptions.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => loadLedger(accountId)}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
          >
            View Ledger
          </button>
        </div>
      </div>

      {summary ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-3xl bg-white p-5 shadow">
            <p className="text-sm text-slate-500">Opening Balance</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              Rs {Number(summary.opening_balance || 0).toFixed(2)}
            </p>
          </div>
          <div className="rounded-3xl bg-white p-5 shadow">
            <p className="text-sm text-slate-500">Total Debit</p>
            <p className="mt-2 text-2xl font-bold text-emerald-700">
              Rs {Number(summary.debit_total || 0).toFixed(2)}
            </p>
          </div>
          <div className="rounded-3xl bg-white p-5 shadow">
            <p className="text-sm text-slate-500">Total Credit</p>
            <p className="mt-2 text-2xl font-bold text-rose-700">
              Rs {Number(summary.credit_total || 0).toFixed(2)}
            </p>
          </div>
          <div className="rounded-3xl bg-white p-5 shadow">
            <p className="text-sm text-slate-500">Closing Balance</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              Rs {Number(summary.closing_balance || 0).toFixed(2)}
            </p>
          </div>
        </div>
      ) : null}

      <div className="bg-white shadow rounded-3xl p-5">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-600">
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Journal No</th>
                <th className="px-3 py-2">Reference</th>
                <th className="px-3 py-2">Description</th>
                <th className="px-3 py-2">Debit</th>
                <th className="px-3 py-2">Credit</th>
                <th className="px-3 py-2">Balance</th>
              </tr>
            </thead>
            <tbody>
              {ledger.length ? (
                ledger.map((row, index) => (
                  <tr key={`${row.journal_number}-${index}`} className="border-b border-slate-100">
                    <td className="px-3 py-2">{row.date}</td>
                    <td className="px-3 py-2 font-medium text-slate-900">{row.journal_number}</td>
                    <td className="px-3 py-2">{row.reference || "-"}</td>
                    <td className="px-3 py-2">{row.description}</td>
                    <td className="px-3 py-2 text-emerald-700">Rs {Number(row.debit || 0).toFixed(2)}</td>
                    <td className="px-3 py-2 text-rose-700">Rs {Number(row.credit || 0).toFixed(2)}</td>
                    <td className="px-3 py-2 font-bold">Rs {Number(row.balance || 0).toFixed(2)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="px-3 py-4 text-slate-500">
                    Select an account and month to view ledger details.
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
