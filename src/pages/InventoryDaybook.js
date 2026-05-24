import { useEffect, useState } from "react";
import InventoryBillModal, { printInventoryBill } from "../components/InventoryBillModal";

const today = new Date().toISOString().split("T")[0];
const currentMonth = today.slice(0, 7);

const initialCloseForm = {
  cash_account_id: "",
  card_account_id: "",
  receivable_account_id: "",
  description: "",
};

function formatCurrency(value) {
  return `Rs ${Number(value || 0).toFixed(2)}`;
}

function formatDateLabel(value) {
  if (!value) {
    return "-";
  }

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function MetricCard({ label, value }) {
  return <div className="rounded-2xl bg-slate-50 p-3 text-sm">{label}: {value}</div>;
}

function MonthlyMetricCard({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className="mt-2 text-lg font-extrabold text-slate-900">{value}</p>
    </div>
  );
}

export default function InventoryDaybook() {
  const [activeTab, setActiveTab] = useState("daily");
  const [businessDate, setBusinessDate] = useState(today);
  const [registerMonth, setRegisterMonth] = useState(currentMonth);
  const [sales, setSales] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [closeAccounts, setCloseAccounts] = useState([]);
  const [daybook, setDaybook] = useState(null);
  const [registerRows, setRegisterRows] = useState([]);
  const [registerSummary, setRegisterSummary] = useState(null);
  const [selectedSale, setSelectedSale] = useState(null);
  const [closeForm, setCloseForm] = useState(initialCloseForm);
  const [detailLoading, setDetailLoading] = useState(false);
  const [registerLoading, setRegisterLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const companyId = localStorage.getItem("company_id");
  const token = localStorage.getItem("token");
  const selectedRegisterRow =
    registerRows.find((row) => row.business_date === businessDate) || null;
  const postedReceiptTotal = receipts.reduce(
    (total, receipt) =>
      receipt.status === "posted" ? total + Number(receipt.amount || 0) : total,
    0,
  );

  const loadDaybook = async (selectedDate = businessDate) => {
    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      setSales([]);
      setReceipts([]);
      setCloseAccounts([]);
      setDaybook(null);
      return;
    }

    setDetailLoading(true);
    setSelectedSale(null);
    setSales([]);
    setReceipts([]);
    setDaybook(null);

    const res = await fetch(
      `http://localhost:8000/api/inventory/sales/?company_id=${companyId}&business_date=${selectedDate}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.detail || "Unable to load daybook.");
      setSales([]);
      setReceipts([]);
      setCloseAccounts([]);
      setDaybook(null);
      setDetailLoading(false);
      return;
    }

    setError("");
    setSales(Array.isArray(data.sales) ? data.sales : []);
    setReceipts(Array.isArray(data.receipts) ? data.receipts : []);
    setCloseAccounts(Array.isArray(data.close_accounts) ? data.close_accounts : []);
    setDaybook(data.daybook || null);

    const defaults = data.close_defaults || {};
    setCloseForm((current) => ({
      cash_account_id: current.cash_account_id || String(defaults.cash_account_id || ""),
      card_account_id: current.card_account_id || String(defaults.card_account_id || ""),
      receivable_account_id:
        current.receivable_account_id || String(defaults.receivable_account_id || ""),
      description: current.description || "",
    }));
    setDetailLoading(false);
  };

  const loadMonthlyRegister = async (selectedMonth = registerMonth) => {
    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      setRegisterRows([]);
      setRegisterSummary(null);
      return;
    }

    setRegisterLoading(true);

    const res = await fetch(
      `http://localhost:8000/api/inventory/daybook/register/?company_id=${companyId}&month=${selectedMonth}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.detail || "Unable to load monthly register.");
      setRegisterRows([]);
      setRegisterSummary(null);
      setRegisterLoading(false);
      return;
    }

    const nextRows = Array.isArray(data.rows) ? data.rows : [];
    setError("");
    setRegisterRows(nextRows);
    setRegisterSummary(data.summary || null);

    if (nextRows.length) {
      const selectedDateInMonth = businessDate.slice(0, 7) === selectedMonth;
      const hasSelectedDate = nextRows.some((row) => row.business_date === businessDate);
      if (!selectedDateInMonth || !hasSelectedDate) {
        setBusinessDate(nextRows[0].business_date);
      }
    }

    setRegisterLoading(false);
  };

  useEffect(() => {
    loadDaybook();
  }, [businessDate]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadMonthlyRegister();
  }, [registerMonth]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCloseFieldChange = (event) => {
    const { name, value } = event.target;
    setCloseForm((current) => ({ ...current, [name]: value }));
  };

  const handleCloseDaybook = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    const res = await fetch("http://localhost:8000/api/inventory/daybook/close/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...closeForm,
        company_id: companyId,
        business_date: businessDate,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.detail || "Unable to close daybook.");
      return;
    }

    setMessage(data.message || "Daybook posted to accounting.");
    setDaybook(data.daybook || null);
    await loadDaybook();
    if (registerMonth === businessDate.slice(0, 7)) {
      await loadMonthlyRegister(registerMonth);
    }
  };

  const openMonthlyTab = () => {
    setActiveTab("monthly");
    const businessMonth = businessDate.slice(0, 7);
    if (businessMonth !== registerMonth) {
      setRegisterMonth(businessMonth);
    }
  };

  const renderDaybookSummary = (summaryRow = null) => {
    const summarySource = daybook || summaryRow || {};

    return (
      <div className="rounded-3xl bg-white p-5 shadow">
        <h2 className="text-lg font-bold text-slate-900">Daybook Summary</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm md:grid-cols-3 xl:grid-cols-4">
          <MetricCard label="Cash" value={formatCurrency(summarySource.cash_total)} />
          <MetricCard label="Card" value={formatCurrency(summarySource.card_total)} />
          <MetricCard label="Credit Sales" value={formatCurrency(summarySource.credit_total ?? summarySource.credit_sales_total)} />
          <MetricCard label="Sales" value={formatCurrency(summarySource.total_amount ?? summarySource.sales_total)} />
          <MetricCard label="Collections" value={formatCurrency(postedReceiptTotal)} />
          <MetricCard label="CGST" value={formatCurrency(summarySource.cgst_amount)} />
          <MetricCard label="SGST" value={formatCurrency(summarySource.sgst_amount)} />
          <MetricCard label="IGST" value={formatCurrency(summarySource.igst_amount)} />
          <MetricCard label="COGS" value={formatCurrency(summarySource.cogs_total)} />
        </div>
        <div className="mt-4 rounded-2xl border border-slate-200 p-4 text-sm text-slate-700">
          <p>Daybook: <span className="font-semibold text-slate-900">{summarySource.daybook_number || "-"}</span></p>
          <p>Status: <span className="font-semibold capitalize text-slate-900">{summarySource.status || "open"}</span></p>
          <p>Journal: <span className="font-semibold text-slate-900">{summarySource.journal_number || "-"}</span></p>
        </div>
      </div>
    );
  };

  const renderBillsTable = () => (
    <div className="rounded-3xl bg-white p-5 shadow">
      <h2 className="text-lg font-bold text-slate-900">Bills for {formatDateLabel(businessDate)}</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-600">
              <th className="px-3 py-2">Bill</th>
              <th className="px-3 py-2">Mode</th>
              <th className="px-3 py-2">Customer</th>
              <th className="px-3 py-2">Subtotal</th>
              <th className="px-3 py-2">GST</th>
              <th className="px-3 py-2">Total</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sales.length ? (
              sales.map((sale) => (
                <tr key={sale.id} className="border-b border-slate-100">
                  <td className="px-3 py-2 font-medium text-slate-900">{sale.sale_number}</td>
                  <td className="px-3 py-2 capitalize">{sale.payment_mode}</td>
                  <td className="px-3 py-2">{sale.customer_name || "-"}</td>
                  <td className="px-3 py-2">{formatCurrency(sale.subtotal)}</td>
                  <td className="px-3 py-2">{formatCurrency(sale.tax_amount)}</td>
                  <td className="px-3 py-2">{formatCurrency(sale.total_amount)}</td>
                  <td className="px-3 py-2 capitalize">{sale.status}</td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => setSelectedSale(sale)}
                      className="mr-3 text-blue-600"
                    >
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => printInventoryBill(sale)}
                      className="text-emerald-700"
                    >
                      Print
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="px-3 py-4 text-slate-500" colSpan="8">
                  No bills recorded for this business date.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderReceiptsTable = () => (
    <div className="rounded-3xl bg-white p-5 shadow">
      <h2 className="text-lg font-bold text-slate-900">Credit Receipts for {formatDateLabel(businessDate)}</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-600">
              <th className="px-3 py-2">Bill</th>
              <th className="px-3 py-2">Customer</th>
              <th className="px-3 py-2">Date</th>
              <th className="px-3 py-2">Account</th>
              <th className="px-3 py-2">Amount</th>
              <th className="px-3 py-2">Journal</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {receipts.length ? (
              receipts.map((receipt) => (
                <tr key={receipt.id} className="border-b border-slate-100">
                  <td className="px-3 py-2 font-medium text-slate-900">{receipt.sale_number}</td>
                  <td className="px-3 py-2">{receipt.customer_name || "-"}</td>
                  <td className="px-3 py-2">{formatDateLabel(receipt.receipt_date)}</td>
                  <td className="px-3 py-2">{receipt.payment_account}</td>
                  <td className="px-3 py-2">{formatCurrency(receipt.amount)}</td>
                  <td className="px-3 py-2">{receipt.journal_number || "-"}</td>
                  <td className="px-3 py-2 capitalize">{receipt.status}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="px-3 py-4 text-slate-500" colSpan="7">
                  No credit receipts recorded for this date.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Inventory Daybook</h1>
          <p className="text-sm text-slate-600">
            Browse a month to find activity quickly, then drill into a date for bills,
            credit receipts, and posting.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setActiveTab("daily")}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === "daily"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Daily
            </button>
            <button
              type="button"
              onClick={openMonthlyTab}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === "monthly"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Monthly Register
            </button>
          </div>

          {activeTab === "daily" ? (
            <div className="w-full sm:w-60">
              <label className="mb-1 block text-sm font-medium text-slate-700">Business Date</label>
              <input
                type="date"
                value={businessDate}
                onChange={(event) => setBusinessDate(event.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>
          ) : (
            <div className="w-full sm:w-56">
              <label className="mb-1 block text-sm font-medium text-slate-700">Month</label>
              <input
                type="month"
                value={registerMonth}
                onChange={(event) => setRegisterMonth(event.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>
          )}
        </div>
      </div>

      {error ? <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}
      {message ? <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div> : null}

      {activeTab === "daily" ? (
        <>
          {detailLoading ? (
            <div className="rounded-3xl bg-white p-5 text-sm text-slate-500 shadow">
              Loading daybook details...
            </div>
          ) : null}

          <div className="grid gap-6 xl:grid-cols-[1fr_0.8fr]">
            {renderDaybookSummary()}

            <form onSubmit={handleCloseDaybook} className="rounded-3xl bg-white p-5 shadow">
              <h2 className="text-lg font-bold text-slate-900">Close and Post to Accounting</h2>
              <div className="mt-4 grid gap-4">
                <select
                  name="cash_account_id"
                  value={closeForm.cash_account_id}
                  onChange={handleCloseFieldChange}
                  className="rounded-xl border border-slate-300 px-3 py-2"
                  required
                >
                  <option value="">Cash account</option>
                  {closeAccounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.code} - {account.name}
                    </option>
                  ))}
                </select>
                <select
                  name="card_account_id"
                  value={closeForm.card_account_id}
                  onChange={handleCloseFieldChange}
                  className="rounded-xl border border-slate-300 px-3 py-2"
                  required
                >
                  <option value="">Card / clearing account</option>
                  {closeAccounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.code} - {account.name}
                    </option>
                  ))}
                </select>
                <select
                  name="receivable_account_id"
                  value={closeForm.receivable_account_id}
                  onChange={handleCloseFieldChange}
                  className="rounded-xl border border-slate-300 px-3 py-2"
                  required
                >
                  <option value="">Receivable account</option>
                  {closeAccounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.code} - {account.name}
                    </option>
                  ))}
                </select>
                <textarea
                  name="description"
                  value={closeForm.description}
                  onChange={handleCloseFieldChange}
                  placeholder="Close description"
                  className="rounded-xl border border-slate-300 px-3 py-2"
                  rows="3"
                />
              </div>
              <p className="mt-4 text-sm text-slate-500">
                Posting creates one accounting journal for this daybook.
              </p>
              <button
                className="mt-4 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                disabled={daybook?.status === "posted" || sales.length === 0}
              >
                {daybook?.status === "posted" ? "Already Posted" : "Close Daybook"}
              </button>
            </form>
          </div>

          {renderBillsTable()}
          {renderReceiptsTable()}
        </>
      ) : (
        <>
          <div className="rounded-3xl bg-white p-5 shadow">
            <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Monthly Register</h2>
                <p className="text-sm text-slate-600">
                  Scan active dates, compare daily totals, and jump straight into bills or
                  receipt activity.
                </p>
              </div>
              <p className="text-sm text-slate-500">
                Selected date: <span className="font-semibold text-slate-900">{formatDateLabel(businessDate)}</span>
              </p>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
              <MonthlyMetricCard
                label="Active Days"
                value={registerSummary?.active_days ?? 0}
              />
              <MonthlyMetricCard
                label="Bills"
                value={registerSummary?.bill_count ?? 0}
              />
              <MonthlyMetricCard
                label="Sales Total"
                value={formatCurrency(registerSummary?.sales_total)}
              />
              <MonthlyMetricCard
                label="Credit Receipts"
                value={registerSummary?.receipt_count ?? 0}
              />
              <MonthlyMetricCard
                label="Collected"
                value={formatCurrency(registerSummary?.receipt_total)}
              />
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-600">
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Bills</th>
                    <th className="px-3 py-2">Sales</th>
                    <th className="px-3 py-2">Cash</th>
                    <th className="px-3 py-2">Card</th>
                    <th className="px-3 py-2">Credit</th>
                    <th className="px-3 py-2">Receipts</th>
                    <th className="px-3 py-2">Collected</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {registerLoading ? (
                    <tr>
                      <td className="px-3 py-4 text-slate-500" colSpan="10">
                        Loading monthly register...
                      </td>
                    </tr>
                  ) : registerRows.length ? (
                    registerRows.map((row) => {
                      const isSelected = row.business_date === businessDate;
                      return (
                        <tr
                          key={row.business_date}
                          className={`border-b border-slate-100 ${
                            isSelected ? "bg-emerald-50/70" : ""
                          }`}
                        >
                          <td className="px-3 py-2">
                            <button
                              type="button"
                              onClick={() => setBusinessDate(row.business_date)}
                              className="text-left font-semibold text-slate-900 hover:text-emerald-700"
                            >
                              {formatDateLabel(row.business_date)}
                            </button>
                            <div className="text-xs text-slate-500">
                              {row.daybook_number || "Open register"}
                            </div>
                          </td>
                          <td className="px-3 py-2">{row.bill_count}</td>
                          <td className="px-3 py-2">{formatCurrency(row.sales_total)}</td>
                          <td className="px-3 py-2">{formatCurrency(row.cash_total)}</td>
                          <td className="px-3 py-2">{formatCurrency(row.card_total)}</td>
                          <td className="px-3 py-2">{formatCurrency(row.credit_sales_total)}</td>
                          <td className="px-3 py-2">{row.receipt_count}</td>
                          <td className="px-3 py-2">{formatCurrency(row.receipt_total)}</td>
                          <td className="px-3 py-2 capitalize">{row.status || "open"}</td>
                          <td className="px-3 py-2">
                            <button
                              type="button"
                              onClick={() => setBusinessDate(row.business_date)}
                              className="text-emerald-700"
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td className="px-3 py-4 text-slate-500" colSpan="10">
                        No bills or credit receipts found for this month.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {selectedRegisterRow ? (
            <>
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Transactions for {formatDateLabel(businessDate)}
                  </h2>
                  <p className="text-sm text-slate-600">
                    Review the individual bills and receipt entries for the selected day.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("daily")}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Open Daily Posting View
                </button>
              </div>

              {detailLoading ? (
                <div className="rounded-3xl bg-white p-5 text-sm text-slate-500 shadow">
                  Loading transactions for {formatDateLabel(businessDate)}...
                </div>
              ) : null}

              {renderDaybookSummary(selectedRegisterRow)}
              {renderBillsTable()}
              {renderReceiptsTable()}
            </>
          ) : null}
        </>
      )}

      <InventoryBillModal sale={selectedSale} onClose={() => setSelectedSale(null)} />
    </div>
  );
}
