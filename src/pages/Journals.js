import { Fragment, useEffect, useMemo, useState } from "react";

const now = new Date();

const initialFilters = {
  month: String(now.getMonth() + 1),
  year: String(now.getFullYear()),
  status: "",
  search: "",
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

export default function Journals() {
  const [journals, setJournals] = useState([]);
  const [summary, setSummary] = useState(null);
  const [filters, setFilters] = useState(initialFilters);
  const [expandedId, setExpandedId] = useState(null);
  const [error, setError] = useState("");

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 5 }, (_, index) => String(currentYear - 2 + index));
  }, []);

  const groupedJournals = useMemo(() => {
    return journals.reduce((groups, journal) => {
      const key = journal.date;
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(journal);
      return groups;
    }, {});
  }, [journals]);

  const loadJournals = async (currentFilters = filters) => {
    const companyId = localStorage.getItem("company_id");
    const token = localStorage.getItem("token");

    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      setJournals([]);
      setSummary(null);
      return;
    }

    const params = new URLSearchParams({ company_id: companyId });
    Object.entries(currentFilters).forEach(([key, value]) => {
      if (value) {
        params.append(key, value);
      }
    });

    const res = await fetch(`http://localhost:8000/api/journals/?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.detail || "Failed to load journals.");
      setJournals([]);
      setSummary(null);
      return;
    }

    setError("");
    setJournals(Array.isArray(data.journals) ? data.journals : []);
    setSummary(data.summary || null);
  };

  useEffect(() => {
    loadJournals(initialFilters);
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    loadJournals(filters);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Journals</h1>
        <p className="text-sm text-slate-600">
          Browse journals by month with grouped daily drilldown.
        </p>
      </div>

      {error ? <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}

      <form onSubmit={handleSubmit} className="rounded-3xl bg-white p-5 shadow">
        <div className="grid gap-4 md:grid-cols-4">
          <select
            name="month"
            value={filters.month}
            onChange={handleChange}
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
            onChange={handleChange}
            className="rounded-xl border border-slate-300 px-3 py-2"
          >
            {yearOptions.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
          <select
            name="status"
            value={filters.status}
            onChange={handleChange}
            className="rounded-xl border border-slate-300 px-3 py-2"
          >
            <option value="">All Statuses</option>
            <option value="posted">Posted</option>
            <option value="draft">Draft</option>
          </select>
          <input
            name="search"
            value={filters.search}
            onChange={handleChange}
            placeholder="Search number, ref, description"
            className="rounded-xl border border-slate-300 px-3 py-2"
          />
        </div>
        <button className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
          Apply Filters
        </button>
      </form>

      {summary ? (
        <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-4">
          <div className="rounded-3xl bg-white p-5 shadow">
            <p className="text-sm text-slate-500">Journal Count</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{summary.count || 0}</p>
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
            <p className="text-sm text-slate-500">Period</p>
            <p className="mt-2 text-lg font-bold text-slate-900">
              {monthOptions.find((month) => month.value === String(summary.month))?.label || "-"} {summary.year || ""}
            </p>
          </div>
        </div>
      ) : null}

      <div className="space-y-4">
        {Object.keys(groupedJournals).length ? (
          Object.entries(groupedJournals).map(([journalDate, dayJournals]) => (
            <div key={journalDate} className="rounded-3xl bg-white p-5 shadow">
              <h2 className="text-lg font-bold text-slate-900">{journalDate}</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-600">
                      <th className="px-3 py-2">Journal No</th>
                      <th className="px-3 py-2">Reference</th>
                      <th className="px-3 py-2">Description</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Debit</th>
                      <th className="px-3 py-2">Credit</th>
                      <th className="px-3 py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dayJournals.map((journal) => (
                      <Fragment key={journal.id}>
                        <tr className="border-b border-slate-100">
                          <td className="px-3 py-2 font-medium text-slate-900">{journal.journal_number}</td>
                          <td className="px-3 py-2">{journal.reference || "-"}</td>
                          <td className="px-3 py-2">{journal.description || "-"}</td>
                          <td className="px-3 py-2 capitalize">{journal.status}</td>
                          <td className="px-3 py-2">Rs {Number(journal.debit_total || 0).toFixed(2)}</td>
                          <td className="px-3 py-2">Rs {Number(journal.credit_total || 0).toFixed(2)}</td>
                          <td className="px-3 py-2">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedId((current) => (current === journal.id ? null : journal.id))
                              }
                              className="text-blue-600"
                            >
                              {expandedId === journal.id ? "Hide" : "View"}
                            </button>
                          </td>
                        </tr>
                        {expandedId === journal.id ? (
                          <tr className="border-b border-slate-100 bg-slate-50">
                            <td colSpan="7" className="px-3 py-3">
                              <table className="min-w-full text-sm">
                                <thead>
                                  <tr className="text-left text-slate-500">
                                    <th className="px-2 py-1">Account</th>
                                    <th className="px-2 py-1">Debit</th>
                                    <th className="px-2 py-1">Credit</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {journal.lines.map((line) => (
                                    <tr key={line.id} className="border-t border-slate-200">
                                      <td className="px-2 py-2">
                                        {line.account_code ? `${line.account_code} - ` : ""}
                                        {line.account_name}
                                      </td>
                                      <td className="px-2 py-2">Rs {Number(line.debit || 0).toFixed(2)}</td>
                                      <td className="px-2 py-2">Rs {Number(line.credit || 0).toFixed(2)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </td>
                          </tr>
                        ) : null}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-3xl bg-white px-5 py-6 text-sm text-slate-500 shadow">
            No journals found for the selected month.
          </div>
        )}
      </div>
    </div>
  );
}
