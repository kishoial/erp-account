import { useEffect, useState } from "react";
import RevenueChart from "./RevenueChart";

function MetricCard({ label, value, tone }) {
  const toneClasses = {
    blue: "from-sky-100 to-white text-sky-950",
    gold: "from-amber-100 to-white text-amber-950",
    green: "from-emerald-100 to-white text-emerald-950",
    rose: "from-rose-100 to-white text-rose-950",
  };

  return (
    <div className={`app-card rounded-[1.5rem] bg-gradient-to-br p-5 ${toneClasses[tone] || toneClasses.blue}`}>
      <p className="text-sm font-semibold text-slate-500">{label}</p>
      <p className="mt-3 text-3xl font-extrabold">{value}</p>
    </div>
  );
}

function formatMoney(value) {
  return `Rs ${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function Dashboard() {
  const now = new Date();
  const [companyId, setCompanyId] = useState(localStorage.getItem("company_id") || "");
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [summary, setSummary] = useState({});
  const [trend, setTrend] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const syncCompanyId = () => setCompanyId(localStorage.getItem("company_id") || "");
    window.addEventListener("storage", syncCompanyId);
    window.addEventListener("company-changed", syncCompanyId);
    return () => {
      window.removeEventListener("storage", syncCompanyId);
      window.removeEventListener("company-changed", syncCompanyId);
    };
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!companyId || companyId === "null") {
      setSummary({});
      setTrend([]);
      setError("Select a company first.");
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    setError("");

    fetch(`http://localhost:8000/reports/dashboard-summary/?company_id=${companyId}&month=${month}&year=${year}`, { headers })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.detail || "Failed to load dashboard summary.");
        }
        setSummary(data);
      })
      .catch((err) => setError(err.message));

    fetch(`http://localhost:8000/reports/dashboard-trend/?company_id=${companyId}&year=${year}`, { headers })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.detail || "Failed to load dashboard trend.");
        }
        setTrend(
          data.map((item) => ({
            ...item,
            month: new Date(item.month).toLocaleString("default", { month: "short", year: "2-digit" }),
          })),
        );
      })
      .catch((err) => setError(err.message));
  }, [companyId, month, year]);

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
  const yearOptions = Array.from({ length: 5 }, (_, index) => String(now.getFullYear() - 2 + index));

  return (
    <div className="space-y-6">
      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="app-card rounded-[1.75rem] p-6">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Overview</p>
          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">Accounting dashboard summary</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
            Review sales, purchases, cash position, GST exposure, and open balances for the selected company and filing period.
          </p>
          <div className="mt-6 flex flex-wrap gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Month</label>
              <select value={month} onChange={(e) => setMonth(e.target.value)} className="mt-2 rounded-xl border border-slate-200 px-3 py-2">
                {monthOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Year</label>
              <select value={year} onChange={(e) => setYear(e.target.value)} className="mt-2 rounded-xl border border-slate-200 px-3 py-2">
                {yearOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {error ? <p className="mt-4 text-sm font-semibold text-rose-600">{error}</p> : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
          <MetricCard label="Sales" value={formatMoney(summary.sales)} tone="blue" />
          <MetricCard label="Purchases" value={formatMoney(summary.purchases)} tone="gold" />
          <MetricCard label="Cash Balance" value={formatMoney(summary.cash_balance)} tone="green" />
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Receivables" value={formatMoney(summary.receivables_outstanding)} tone="blue" />
        <MetricCard label="Payables" value={formatMoney(summary.payables_outstanding)} tone="rose" />
        <MetricCard label="Expenses" value={formatMoney(summary.expenses)} tone="gold" />
        <MetricCard label="GST Payable" value={formatMoney(summary.gst_payable)} tone="green" />
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="app-card rounded-[1.75rem] p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Revenue Trend</p>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Monthly billing movement for {year}</h2>
            </div>
          </div>
          <RevenueChart data={trend} />
        </div>

        <div className="app-card rounded-[1.75rem] p-6">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Alerts</p>
          <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Operational watchlist</h2>
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-500">Overdue Receivables</p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">{summary.overdue_receivables || 0}</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-500">Overdue Payables</p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">{summary.overdue_payables || 0}</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-500">Invoices This Period</p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">{summary.invoice_count || 0}</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-500">Vendor Bills This Period</p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">{summary.vendor_bill_count || 0}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
