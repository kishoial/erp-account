import { useEffect, useState } from "react";

function parseGstr2bCsv(text) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw new Error("CSV must include a header row and at least one data row.");
  }

  const headers = lines[0].split(",").map((header) => header.trim().toLowerCase());
  const required = [
    "vendor_gstin",
    "bill_number",
    "bill_date",
    "taxable_value",
    "cgst",
    "sgst",
    "igst",
    "ugst",
  ];

  for (const header of required) {
    if (!headers.includes(header)) {
      throw new Error(`Missing required CSV column: ${header}`);
    }
  }

  return lines.slice(1).map((line) => {
    const values = line.split(",").map((value) => value.trim());
    const row = {};
    headers.forEach((header, index) => {
      row[header] = values[index] || "";
    });
    return {
      vendor_gstin: row.vendor_gstin,
      bill_number: row.bill_number,
      bill_date: row.bill_date,
      taxable_value: row.taxable_value,
      cgst: row.cgst,
      sgst: row.sgst,
      igst: row.igst,
      ugst: row.ugst,
    };
  });
}

function isNearlyZero(value) {
  return Math.abs(Number(value || 0)) < 0.005;
}

function StatementSection({ section, formatMoney, emptyMessage = "No accounts in this section for the selected period." }) {
  const groups = section?.groups || [];

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{section?.label || "Section"}</h3>
          <p className="text-xs text-slate-500">
            {groups.length} {groups.length === 1 ? "group" : "groups"}
          </p>
        </div>
        <p className="text-sm font-semibold text-slate-700">{formatMoney(section?.total)}</p>
      </div>

      {groups.length ? (
        <div className="mt-3 space-y-3">
          {groups.map((group) => (
            <div key={`${section?.label}-${group.label}`} className="rounded-lg bg-white p-3 ring-1 ring-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-semibold text-slate-800">{group.label}</h4>
                  <p className="text-xs text-slate-500">
                    {group.rows.length} {group.rows.length === 1 ? "account" : "accounts"}
                  </p>
                </div>
                <p className="text-sm font-semibold text-slate-700">{formatMoney(group.total)}</p>
              </div>

              <div className="mt-3 overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="py-2 pr-3 text-left font-medium">Code</th>
                      <th className="py-2 pr-3 text-left font-medium">Account</th>
                      <th className="py-2 pr-3 text-left font-medium">Category</th>
                      <th className="py-2 text-right font-medium">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {group.rows.map((row) => (
                      <tr key={`${section?.label}-${group.label}-${row.account_id || row.account}`}>
                        <td className="py-2 pr-3 text-slate-500">{row.code || "-"}</td>
                        <td className="py-2 pr-3 font-medium text-slate-800">{row.account}</td>
                        <td className="py-2 pr-3 text-slate-500">{row.parent_account || row.category || "-"}</td>
                        <td className="py-2 text-right font-semibold text-slate-700">{formatMoney(row.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-sm text-slate-500">{emptyMessage}</p>
      )}
    </div>
  );
}

export default function Reports() {
  const now = new Date();
  const [tb, setTb] = useState([]);
  const [pl, setPl] = useState({});
  const [bs, setBs] = useState({});
  const [cashFlow, setCashFlow] = useState({});
  const [ratio, setRatio] = useState({});
  const [gst, setGst] = useState({});
  const [gstr1, setGstr1] = useState({});
  const [gstr3b, setGstr3b] = useState({});
  const [gstReconciliation, setGstReconciliation] = useState({});
  const [gstDrilldown, setGstDrilldown] = useState({});
  const [gstr2bRows, setGstr2bRows] = useState([]);
  const [gstr2bReconciliation, setGstr2bReconciliation] = useState({});
  const [gstr2bFile, setGstr2bFile] = useState(null);
  const [gstr2bMessage, setGstr2bMessage] = useState("");
  const [gstr2bStatusFilter, setGstr2bStatusFilter] = useState("");
  const [gstAmendments, setGstAmendments] = useState({});
  const [gstLocks, setGstLocks] = useState([]);
  const [gstFilings, setGstFilings] = useState([]);
  const [gstReviews, setGstReviews] = useState([]);
  const [lockMessage, setLockMessage] = useState("");
  const [filingMessage, setFilingMessage] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");
  const [filingReference, setFilingReference] = useState("");
  const [aging, setAging] = useState([]);
  const [payableAging, setPayableAging] = useState([]);
  const [vendorOutstanding, setVendorOutstanding] = useState([]);
  const [salesRegister, setSalesRegister] = useState({});
  const [purchaseRegister, setPurchaseRegister] = useState({});
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [gstComponent, setGstComponent] = useState("cgst");
  const [activeReportSection, setActiveReportSection] = useState("financial");

  const downloadReport = async (path, filename, extraParams = {}) => {
    const token = localStorage.getItem("token");
    const companyId = localStorage.getItem("company_id");
    const query = new URLSearchParams({
      company_id: companyId || "",
      month,
      year,
      ...extraParams,
    });

    const res = await fetch(`http://localhost:8000${path}?${query.toString()}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.detail || "Download failed.");
      return;
    }

    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  const formatMoney = (value) =>
    `Rs ${Number(value || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  useEffect(() => {
    const companyId = localStorage.getItem("company_id");
    const token = localStorage.getItem("token");
    if (!companyId || companyId === "null") {
      setTb([]);
      setPl({});
      setBs({});
      setCashFlow({});
      setRatio({});
      setGst({});
      setGstr1({});
      setGstr3b({});
      setGstReconciliation({});
      setGstDrilldown({});
      setGstr2bRows([]);
      setGstr2bReconciliation({});
      setGstAmendments({});
      setGstLocks([]);
      setGstFilings([]);
      setGstReviews([]);
      setAging([]);
      setPayableAging([]);
      setVendorOutstanding([]);
      setSalesRegister({});
      setPurchaseRegister({});
      return;
    }

    const headers = {
      Authorization: `Bearer ${token}`,
    };

    fetch(`http://localhost:8000/reports/trial-balance/?company_id=${companyId}`, { headers })
      .then((res) => res.json())
      .then(setTb);

    fetch(`http://localhost:8000/reports/profit-loss/?company_id=${companyId}&month=${month}&year=${year}`, { headers })
      .then((res) => res.json())
      .then(setPl);

    fetch(`http://localhost:8000/reports/balance-sheet/?company_id=${companyId}&month=${month}&year=${year}`, { headers })
      .then((res) => res.json())
      .then(setBs);

    fetch(`http://localhost:8000/reports/cash-flow/?company_id=${companyId}&month=${month}&year=${year}`, { headers })
      .then((res) => res.json())
      .then(setCashFlow);

    fetch(`http://localhost:8000/reports/ratios/?company_id=${companyId}`, { headers })
      .then((res) => res.json())
      .then(setRatio);

    fetch(`http://localhost:8000/reports/gst/?company_id=${companyId}&month=${month}&year=${year}`, { headers })
      .then((res) => res.json())
      .then(setGst);

    fetch(`http://localhost:8000/reports/gstr1/?company_id=${companyId}&month=${month}&year=${year}`, { headers })
      .then((res) => res.json())
      .then(setGstr1);

    fetch(`http://localhost:8000/reports/gstr3b/?company_id=${companyId}&month=${month}&year=${year}`, { headers })
      .then((res) => res.json())
      .then(setGstr3b);

    fetch(`http://localhost:8000/reports/gst-reconciliation/?company_id=${companyId}&month=${month}&year=${year}`, { headers })
      .then((res) => res.json())
      .then(setGstReconciliation);

    fetch(`http://localhost:8000/reports/gst-reconciliation-drilldown/?company_id=${companyId}&month=${month}&year=${year}&component=${gstComponent}`, { headers })
      .then((res) => res.json())
      .then(setGstDrilldown);

    fetch(`http://localhost:8000/reports/gstr2b-import/?company_id=${companyId}&month=${month}&year=${year}`, { headers })
      .then((res) => res.json())
      .then(setGstr2bRows);

    const gstr2bQuery = new URLSearchParams({
      company_id: companyId,
      month,
      year,
    });
    if (gstr2bStatusFilter) {
      gstr2bQuery.set("status", gstr2bStatusFilter);
    }

    fetch(`http://localhost:8000/reports/gstr2b-reconciliation/?${gstr2bQuery.toString()}`, { headers })
      .then((res) => res.json())
      .then(setGstr2bReconciliation);

    fetch(`http://localhost:8000/reports/gst-amendments/?company_id=${companyId}&month=${month}&year=${year}`, { headers })
      .then((res) => res.json())
      .then(setGstAmendments);

    fetch(`http://localhost:8000/reports/aging/?company_id=${companyId}&month=${month}&year=${year}`, { headers })
      .then((res) => res.json())
      .then(setAging);

    fetch(`http://localhost:8000/reports/payable-aging/?company_id=${companyId}&month=${month}&year=${year}`, { headers })
      .then((res) => res.json())
      .then(setPayableAging);

    fetch(`http://localhost:8000/reports/vendor-outstanding/?company_id=${companyId}&month=${month}&year=${year}`, { headers })
      .then((res) => res.json())
      .then(setVendorOutstanding);

    fetch(`http://localhost:8000/reports/sales-register/?company_id=${companyId}&month=${month}&year=${year}`, { headers })
      .then((res) => res.json())
      .then(setSalesRegister);

    fetch(`http://localhost:8000/reports/purchase-register/?company_id=${companyId}&month=${month}&year=${year}`, { headers })
      .then((res) => res.json())
      .then(setPurchaseRegister);

    fetch(`http://localhost:8000/api/company/gst-period-locks/?company_id=${companyId}&year=${year}`, { headers })
      .then((res) => res.json())
      .then(setGstLocks);

    fetch(`http://localhost:8000/api/company/gst-return-filings/?company_id=${companyId}&year=${year}`, { headers })
      .then((res) => res.json())
      .then(setGstFilings);

    fetch(`http://localhost:8000/api/company/gst-return-reviews/?company_id=${companyId}&year=${year}`, { headers })
      .then((res) => res.json())
      .then(setGstReviews);
  }, [month, year, gstComponent, gstr2bStatusFilter]);

  const selectedLock = gstLocks.find(
    (lock) => String(lock.month) === String(month) && String(lock.year) === String(year),
  );
  const selectedFiling = gstFilings.find(
    (filing) => String(filing.month) === String(month) && String(filing.year) === String(year),
  );
  const selectedReview = gstReviews.find(
    (review) => String(review.month) === String(month) && String(review.year) === String(year),
  );

  useEffect(() => {
    setFilingReference(selectedFiling?.filing_reference || "");
  }, [selectedFiling]);

  const toggleGstLock = async () => {
    const companyId = localStorage.getItem("company_id");
    const token = localStorage.getItem("token");
    setLockMessage("");

    const res = await fetch("http://localhost:8000/api/company/gst-period-locks/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        company_id: companyId,
        month,
        year,
        is_locked: !(selectedLock?.is_locked),
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setLockMessage(data.detail || "Unable to update GST lock.");
      return;
    }

    setLockMessage(data.message || "GST period lock updated.");
    const refresh = await fetch(`http://localhost:8000/api/company/gst-period-locks/?company_id=${companyId}&year=${year}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const refreshed = await refresh.json();
    setGstLocks(refreshed);
  };

  const markGstFiled = async () => {
    const companyId = localStorage.getItem("company_id");
    const token = localStorage.getItem("token");
    setFilingMessage("");

    const res = await fetch("http://localhost:8000/api/company/gst-return-filings/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        company_id: companyId,
        month,
        year,
        filing_reference: filingReference,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setFilingMessage(data.detail || "Unable to mark GST return as filed.");
      return;
    }

    setFilingMessage(data.message || data.detail || "GST return marked as filed.");

    const [filingsRes, locksRes, reviewsRes] = await Promise.all([
      fetch(`http://localhost:8000/api/company/gst-return-filings/?company_id=${companyId}&year=${year}`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      fetch(`http://localhost:8000/api/company/gst-period-locks/?company_id=${companyId}&year=${year}`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      fetch(`http://localhost:8000/api/company/gst-return-reviews/?company_id=${companyId}&year=${year}`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ]);
    setGstFilings(await filingsRes.json());
    setGstLocks(await locksRes.json());
    setGstReviews(await reviewsRes.json());
  };

  const approveGstReturn = async () => {
    const companyId = localStorage.getItem("company_id");
    const token = localStorage.getItem("token");
    setReviewMessage("");

    const res = await fetch("http://localhost:8000/api/company/gst-return-reviews/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        company_id: companyId,
        month,
        year,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setReviewMessage(data.detail || "Unable to approve GST return.");
      return;
    }

    setReviewMessage(data.message || "GST return approved.");
    const refresh = await fetch(`http://localhost:8000/api/company/gst-return-reviews/?company_id=${companyId}&year=${year}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    setGstReviews(await refresh.json());
  };

  const uploadGstr2b = async () => {
    const companyId = localStorage.getItem("company_id");
    const token = localStorage.getItem("token");
    setGstr2bMessage("");

    if (!gstr2bFile) {
      setGstr2bMessage("Choose a CSV file first.");
      return;
    }

    try {
      const text = await gstr2bFile.text();
      const entries = parseGstr2bCsv(text);

      const res = await fetch("http://localhost:8000/reports/gstr2b-import/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          company_id: companyId,
          month,
          year,
          entries,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setGstr2bMessage(data.detail || "Unable to import GSTR-2B CSV.");
        return;
      }

      setGstr2bMessage(data.message || "GSTR-2B imported.");

      const [rowsRes, reconRes] = await Promise.all([
        fetch(`http://localhost:8000/reports/gstr2b-import/?company_id=${companyId}&month=${month}&year=${year}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`http://localhost:8000/reports/gstr2b-reconciliation/?company_id=${companyId}&month=${month}&year=${year}${gstr2bStatusFilter ? `&status=${gstr2bStatusFilter}` : ""}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      setGstr2bRows(await rowsRes.json());
      setGstr2bReconciliation(await reconRes.json());
    } catch (error) {
      setGstr2bMessage(error.message || "Unable to parse the selected CSV file.");
    }
  };

  const refreshGstr2bReconciliation = async () => {
    const companyId = localStorage.getItem("company_id");
    const token = localStorage.getItem("token");
    const res = await fetch(
      `http://localhost:8000/reports/gstr2b-reconciliation/?company_id=${companyId}&month=${month}&year=${year}${gstr2bStatusFilter ? `&status=${gstr2bStatusFilter}` : ""}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    setGstr2bReconciliation(await res.json());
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
  const yearOptions = Array.from({ length: 5 }, (_, index) => String(now.getFullYear() - 2 + index));
  const reportSections = [
    { value: "financial", label: "Financial" },
    { value: "gst", label: "GST" },
    { value: "registers", label: "Registers" },
    { value: "outstanding", label: "Outstanding" },
    { value: "exports", label: "Exports" },
  ];
  const selectedMonthLabel = monthOptions.find((option) => option.value === String(month))?.label || month;
  const profitLossPeriodLabel = pl.period?.label || `${selectedMonthLabel} ${year}`;
  const operatingRevenueSection = (pl.revenue_sections || []).find(
    (section) => section.label === "Revenue From Operations",
  );
  const otherIncomeSection = (pl.revenue_sections || []).find(
    (section) => section.label === "Other Income",
  );
  const costOfSalesSection = (pl.expense_sections || []).find(
    (section) => section.label === "Cost Of Sales",
  );
  const operatingExpensesSection = (pl.expense_sections || []).find(
    (section) => section.label === "Operating Expenses",
  );
  const otherExpensesSection = (pl.expense_sections || []).find(
    (section) => section.label === "Other Expenses",
  );
  const netProfitValue = Number(pl.net_profit ?? pl.profit ?? 0);
  const profitLossPositive = netProfitValue >= 0;
  const balanceSheetPeriodLabel = bs.period?.label || `${selectedMonthLabel} ${year}`;
  const balanceSheetDifference = Number(bs.difference || 0);
  const balanceSheetBalanced = isNearlyZero(balanceSheetDifference);
  const panelClass = (section, className = "bg-white p-4 mb-4 shadow rounded") =>
    `${className} ${activeReportSection === section ? "" : "hidden"}`;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
        <p className="text-sm text-slate-600">
          Use the tabs to focus on one report group at a time.
        </p>
      </div>

      <div className="bg-white p-4 shadow rounded">
        <div className="mb-4 flex flex-wrap gap-2">
          {reportSections.map((section) => (
            <button
              key={section.value}
              type="button"
              onClick={() => setActiveReportSection(section.value)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                activeReportSection === section.value
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {section.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-4 items-end">
        <div>
          <label className="block font-bold mb-1">Month</label>
          <select value={month} onChange={(e) => setMonth(e.target.value)} className="border rounded px-3 py-2">
            {monthOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block font-bold mb-1">Year</label>
          <select value={year} onChange={(e) => setYear(e.target.value)} className="border rounded px-3 py-2">
            {yearOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
        <p className="text-sm text-slate-600">Current period filter applies to profit and loss, balance sheet, cash flow, GST, registers, aging, and exports.</p>
        </div>
      </div>

      <div className={panelClass("financial")}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-bold">Profit & Loss Statement</h2>
            <p className="text-sm text-slate-600">For the period ended {profitLossPeriodLabel}</p>
          </div>
          <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
              profitLossPositive
                ? "bg-emerald-100 text-emerald-700"
                : "bg-rose-100 text-rose-700"
            }`}
          >
            {profitLossPositive ? "Net profit" : "Net loss"}
          </span>
        </div>

        <div className="mt-4 grid gap-4 xl:grid-cols-[0.9fr,1.1fr]">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-600">Statement Summary</h3>
              <p className={`text-sm font-semibold ${profitLossPositive ? "text-emerald-700" : "text-rose-700"}`}>
                {profitLossPositive ? "Profit" : "Loss"} {formatMoney(pl.net_profit)}
              </p>
            </div>

            <div className="mt-3 divide-y divide-slate-200">
              {[
                { label: "Revenue From Operations", value: operatingRevenueSection?.total },
                { label: "Other Income", value: otherIncomeSection?.total },
                { label: "Total Income", value: pl.total_income, strong: true },
                { label: "Cost Of Sales", value: costOfSalesSection?.total },
                { label: "Gross Profit", value: pl.gross_profit, strong: true },
                { label: "Operating Expenses", value: operatingExpensesSection?.total },
                { label: "Operating Profit", value: pl.operating_profit, strong: true },
                { label: "Other Expenses", value: otherExpensesSection?.total },
                {
                  label: profitLossPositive ? "Net Profit" : "Net Loss",
                  value: pl.net_profit,
                  strong: true,
                  accent: true,
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className={`flex items-center justify-between gap-4 py-3 ${
                    row.strong ? "font-semibold text-slate-900" : "text-slate-700"
                  }`}
                >
                  <span>{row.label}</span>
                  <span className={row.accent ? (profitLossPositive ? "text-emerald-700" : "text-rose-700") : ""}>
                    {formatMoney(row.value)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Income</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{formatMoney(pl.total_income)}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Expenses</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{formatMoney(pl.total_expense)}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Gross Profit</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{formatMoney(pl.gross_profit)}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Operating Profit</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{formatMoney(pl.operating_profit)}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 sm:col-span-2 xl:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {profitLossPositive ? "Net Profit" : "Net Loss"}
              </p>
              <p className={`mt-1 text-lg font-bold ${profitLossPositive ? "text-emerald-700" : "text-rose-700"}`}>
                {formatMoney(pl.net_profit)}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <div className="space-y-4">
            {(pl.revenue_sections || []).map((section, index) => (
              <StatementSection
                key={`pl-revenue-${section.label}-${index}`}
                section={section}
                formatMoney={formatMoney}
              />
            ))}
          </div>

          <div className="space-y-4">
            {(pl.expense_sections || []).map((section, index) => (
              <StatementSection
                key={`pl-expense-${section.label}-${index}`}
                section={section}
                formatMoney={formatMoney}
              />
            ))}
          </div>
        </div>
      </div>

      <div className={panelClass("financial")}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-bold">Balance Sheet</h2>
            <p className="text-sm text-slate-600">As of {balanceSheetPeriodLabel}</p>
          </div>
          <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
              balanceSheetBalanced
                ? "bg-emerald-100 text-emerald-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            {balanceSheetBalanced ? "Statement balances" : "Difference requires review"}
          </span>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Assets</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{formatMoney(bs.assets)}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Liabilities</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{formatMoney(bs.liabilities)}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Equity</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{formatMoney(bs.equity)}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Liabilities + Equity</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{formatMoney(bs.liabilities_and_equity)}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Difference</p>
            <p className={`mt-1 text-lg font-bold ${balanceSheetBalanced ? "text-emerald-700" : "text-amber-700"}`}>
              {formatMoney(bs.difference)}
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-4 xl:grid-cols-[1.15fr,0.85fr]">
          <div className="space-y-4">
            {(bs.asset_sections || []).map((section, index) => (
              <StatementSection key={`asset-${section.label}-${index}`} section={section} formatMoney={formatMoney} />
            ))}
          </div>

          <div className="space-y-4">
            {[...(bs.liability_sections || []), ...(bs.equity_sections || [])].map((section, index) => (
              <StatementSection
                key={`liability-equity-${section.label}-${index}`}
                section={section}
                formatMoney={formatMoney}
              />
            ))}
          </div>
        </div>
      </div>

      <div className={panelClass("financial")}>
        <h2 className="font-bold">Cash Flow Statement</h2>
        <p>Period: {cashFlow.period?.label || "-"}</p>
        <p>Opening Cash: {formatMoney(cashFlow.opening_cash)}</p>
        <p>Net Cash From Operating Activities: {formatMoney(cashFlow.operating?.net_cash)}</p>
        <p>Net Cash From Investing Activities: {formatMoney(cashFlow.investing?.net_cash)}</p>
        <p>Net Cash From Financing Activities: {formatMoney(cashFlow.financing?.net_cash)}</p>
        {cashFlow.unclassified?.total_inflows || cashFlow.unclassified?.total_outflows ? (
          <p>Unclassified Net Cash: {formatMoney(cashFlow.unclassified?.net_cash)}</p>
        ) : null}
        <p className="font-bold">Closing Cash: {formatMoney(cashFlow.closing_cash)}</p>
        <p className="font-semibold">Net Change in Cash: {formatMoney(cashFlow.net_change_in_cash)}</p>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {["operating", "investing", "financing"].map((sectionKey) => {
            const section = cashFlow[sectionKey] || {};
            return (
              <div key={sectionKey} className="rounded border p-3">
                <h3 className="font-semibold">{section.label || sectionKey}</h3>
                <p className="mt-2 text-sm">Inflows: {formatMoney(section.total_inflows)}</p>
                <p className="text-sm">Outflows: {formatMoney(section.total_outflows)}</p>
                <p className="text-sm font-bold">Net: {formatMoney(section.net_cash)}</p>
                <div className="mt-3">
                  <p className="text-xs font-bold uppercase text-slate-500">Major Inflows</p>
                  {section.inflows?.length ? (
                    <ul className="mt-1 space-y-1 text-sm">
                      {section.inflows.slice(0, 4).map((entry) => (
                        <li key={`${sectionKey}-in-${entry.account}`}>
                          {entry.account}: {formatMoney(entry.amount)}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-sm text-slate-500">No inflows</p>
                  )}
                </div>
                <div className="mt-3">
                  <p className="text-xs font-bold uppercase text-slate-500">Major Outflows</p>
                  {section.outflows?.length ? (
                    <ul className="mt-1 space-y-1 text-sm">
                      {section.outflows.slice(0, 4).map((entry) => (
                        <li key={`${sectionKey}-out-${entry.account}`}>
                          {entry.account}: {formatMoney(entry.amount)}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-sm text-slate-500">No outflows</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4">
          <h3 className="font-semibold mb-2">Cash and Bank Accounts</h3>
          <table className="w-full">
            <thead>
              <tr>
                <th className="text-left">Account</th>
                <th className="text-left">Category</th>
                <th className="text-left">Opening</th>
                <th className="text-left">Closing</th>
                <th className="text-left">Net Change</th>
              </tr>
            </thead>
            <tbody>
              {cashFlow.cash_accounts?.length ? (
                cashFlow.cash_accounts.map((account) => (
                  <tr key={account.account_id}>
                    <td>{account.account}</td>
                    <td>{account.category || "-"}</td>
                    <td>{formatMoney(account.opening_balance)}</td>
                    <td>{formatMoney(account.closing_balance)}</td>
                    <td>{formatMoney(account.net_change)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="text-center p-2">
                    No cash or bank accounts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className={panelClass("financial")}>
        <h2 className="font-bold">Ratio</h2>
        <p>Current Ratio: {ratio.current_ratio}</p>
      </div>

      <div className={panelClass("gst")}>
        <h2 className="font-bold">GST Summary</h2>
        <p>CGST: Rs {gst.cgst}</p>
        <p>SGST: Rs {gst.sgst}</p>
        <p>IGST: Rs {gst.igst}</p>
        <p>UGST: Rs {gst.ugst}</p>
        <p className="font-bold">Total GST: Rs {gst.total_gst}</p>
      </div>

      <div className={panelClass("gst")}>
        <h2 className="font-bold">GST Period Control</h2>
        <p>Status: {selectedLock?.is_locked ? "Locked" : "Open"}</p>
        <p>Approval Status: {selectedReview?.is_approved ? "Approved" : "Pending Approval"}</p>
        <p>Return Status: {selectedFiling?.is_filed ? "Filed" : "Not Filed"}</p>
        <div className="mt-3">
          <label className="block font-bold mb-1">Filing Reference</label>
          <input
            type="text"
            value={filingReference}
            onChange={(e) => setFilingReference(e.target.value)}
            placeholder="ARN / acknowledgement number"
            className="border rounded px-3 py-2 w-full md:w-80"
            disabled={selectedFiling?.is_filed}
          />
        </div>
        <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={toggleGstLock}
          disabled={selectedFiling?.is_filed}
          className={`mt-3 px-3 py-2 rounded text-white ${selectedLock?.is_locked ? "bg-amber-600" : "bg-emerald-600"}`}
        >
          {selectedLock?.is_locked ? "Unlock Period" : "Lock Period"}
        </button>
        <button
          type="button"
          onClick={approveGstReturn}
          disabled={selectedReview?.is_approved || selectedFiling?.is_filed}
          className={`mt-3 px-3 py-2 rounded text-white ${selectedReview?.is_approved || selectedFiling?.is_filed ? "bg-slate-400" : "bg-blue-600"}`}
        >
          {selectedReview?.is_approved ? "Approved" : "Approve Return"}
        </button>
        <button
          type="button"
          onClick={markGstFiled}
          disabled={selectedFiling?.is_filed || !selectedReview?.is_approved}
          className={`mt-3 px-3 py-2 rounded text-white ${selectedFiling?.is_filed ? "bg-slate-400" : "bg-indigo-600"}`}
        >
          {selectedFiling?.is_filed ? "Return Filed" : "Mark Filed"}
        </button>
        </div>
        {lockMessage ? <p className="mt-2 text-sm text-slate-600">{lockMessage}</p> : null}
        {reviewMessage ? <p className="mt-2 text-sm text-slate-600">{reviewMessage}</p> : null}
        {filingMessage ? <p className="mt-2 text-sm text-slate-600">{filingMessage}</p> : null}
        <div className="mt-4">
          <h3 className="font-semibold mb-2">Lock History</h3>
          <table className="w-full">
            <thead>
              <tr>
                <th>Month</th>
                <th>Year</th>
                <th>Status</th>
                <th>Locked On</th>
              </tr>
            </thead>
            <tbody>
              {gstLocks.length > 0 ? (
                gstLocks.map((lock) => (
                  <tr key={lock.id}>
                    <td>{lock.month}</td>
                    <td>{lock.year}</td>
                    <td>{lock.is_locked ? "Locked" : "Open"}</td>
                    <td>{lock.locked_on ? new Date(lock.locked_on).toLocaleString() : "-"}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="text-center p-2">
                    No GST period locks
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="mt-4">
          <h3 className="font-semibold mb-2">Approval History</h3>
          <table className="w-full">
            <thead>
              <tr>
                <th>Month</th>
                <th>Year</th>
                <th>Status</th>
                <th>Approved On</th>
                <th>Approved By</th>
              </tr>
            </thead>
            <tbody>
              {gstReviews.length > 0 ? (
                gstReviews.map((review) => (
                  <tr key={review.id}>
                    <td>{review.month}</td>
                    <td>{review.year}</td>
                    <td>{review.is_approved ? "Approved" : "Pending"}</td>
                    <td>{review.reviewed_on ? new Date(review.reviewed_on).toLocaleString() : "-"}</td>
                    <td>{review.reviewed_by || "-"}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="text-center p-2">
                    No GST return approvals
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="mt-4">
          <h3 className="font-semibold mb-2">Filing History</h3>
          <table className="w-full">
            <thead>
              <tr>
                <th>Month</th>
                <th>Year</th>
                <th>Status</th>
                <th>Reference</th>
                <th>Filed On</th>
                <th>Filed By</th>
              </tr>
            </thead>
            <tbody>
              {gstFilings.length > 0 ? (
                gstFilings.map((filing) => (
                  <tr key={filing.id}>
                    <td>{filing.month}</td>
                    <td>{filing.year}</td>
                    <td>{filing.is_filed ? "Filed" : "Open"}</td>
                    <td>{filing.filing_reference || "-"}</td>
                    <td>{filing.filed_on ? new Date(filing.filed_on).toLocaleString() : "-"}</td>
                    <td>{filing.filed_by || "-"}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="text-center p-2">
                    No GST return filings
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className={panelClass("gst")}>
        <h2 className="font-bold">GST Reconciliation</h2>
        <p>Document Output: Rs {gstReconciliation.summary?.document_output_total ?? 0}</p>
        <p>Document Input: Rs {gstReconciliation.summary?.document_input_total ?? 0}</p>
        <p>Net Document Liability: Rs {gstReconciliation.summary?.net_document_liability ?? 0}</p>
        <p>Net Ledger Liability: Rs {gstReconciliation.summary?.net_ledger_liability ?? 0}</p>
        <p className="font-bold">Net Variance: Rs {gstReconciliation.summary?.net_variance ?? 0}</p>
        <div className="mt-3">
          <label className="block font-bold mb-1">Variance Drilldown Component</label>
          <select
            value={gstComponent}
            onChange={(e) => setGstComponent(e.target.value)}
            className="border rounded px-3 py-2"
          >
            <option value="cgst">CGST</option>
            <option value="sgst">SGST</option>
            <option value="igst">IGST</option>
            <option value="ugst">UGST</option>
          </select>
        </div>
      </div>

      <div className={panelClass("gst")}>
        <h2 className="font-bold">GSTR-2B Reconciliation</h2>
        <p className="text-sm text-slate-600">
          CSV columns: vendor_gstin,bill_number,bill_date,taxable_value,cgst,sgst,igst,ugst
        </p>
        <div className="mt-3 flex gap-2 items-center">
          <input
            type="file"
            accept=".csv"
            onChange={(e) => setGstr2bFile(e.target.files?.[0] || null)}
            className="border rounded px-3 py-2"
          />
          <button
            type="button"
            onClick={uploadGstr2b}
            className="bg-blue-600 text-white px-3 py-2 rounded"
          >
            Import GSTR-2B
          </button>
          <button
            type="button"
            onClick={() =>
              downloadReport(
                "/reports/export/gstr2b-reconciliation/",
                "gstr2b_reconciliation.xlsx",
                gstr2bStatusFilter ? { status: gstr2bStatusFilter } : {},
              )
            }
            className="bg-slate-700 text-white px-3 py-2 rounded"
          >
            Export 2B Reconciliation
          </button>
        </div>
        {gstr2bMessage ? <p className="mt-2 text-sm text-slate-600">{gstr2bMessage}</p> : null}
        <div className="mt-3 flex gap-2 items-center">
          <label className="font-semibold">Match Filter</label>
          <select
            value={gstr2bStatusFilter}
            onChange={(e) => setGstr2bStatusFilter(e.target.value)}
            className="border rounded px-3 py-2"
          >
            <option value="">All</option>
            <option value="mismatch">Mismatch Only</option>
            <option value="matched">Matched</option>
            <option value="import_only">Import Only</option>
            <option value="internal_only">Internal Only</option>
          </select>
          <button
            type="button"
            onClick={refreshGstr2bReconciliation}
            className="bg-slate-600 text-white px-3 py-2 rounded"
          >
            Refresh
          </button>
        </div>
        <div className="mt-4 grid gap-2 md:grid-cols-3">
          <p>Imported Rows: {gstr2bReconciliation.summary?.imported_count ?? 0}</p>
          <p>Matched: {gstr2bReconciliation.summary?.matched_count ?? 0}</p>
          <p>Mismatches: {gstr2bReconciliation.summary?.mismatch_count ?? 0}</p>
          <p>Import Only: {gstr2bReconciliation.summary?.import_only_count ?? 0}</p>
          <p>Internal Only: {gstr2bReconciliation.summary?.internal_only_count ?? 0}</p>
          <p>Taxable Variance: Rs {gstr2bReconciliation.summary?.taxable_variance ?? 0}</p>
        </div>
        <div className="mt-4">
          <h3 className="font-semibold mb-2">Imported 2B Rows</h3>
          <table className="w-full">
            <thead>
              <tr>
                <th>GSTIN</th>
                <th>Bill</th>
                <th>Date</th>
                <th>Taxable</th>
                <th>CGST</th>
                <th>SGST</th>
                <th>IGST</th>
                <th>UGST</th>
              </tr>
            </thead>
            <tbody>
              {gstr2bRows.length > 0 ? (
                gstr2bRows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.vendor_gstin || "-"}</td>
                    <td>{row.bill_number}</td>
                    <td>{row.bill_date || "-"}</td>
                    <td>Rs {row.taxable_value}</td>
                    <td>Rs {row.cgst}</td>
                    <td>Rs {row.sgst}</td>
                    <td>Rs {row.igst}</td>
                    <td>Rs {row.ugst}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="text-center p-2">No imported 2B rows</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="mt-4">
          <h3 className="font-semibold mb-2">2B Match Results</h3>
          <table className="w-full">
            <thead>
              <tr>
                <th>Status</th>
                <th>GSTIN</th>
                <th>Bill</th>
                <th>Internal Taxable</th>
                <th>Imported Taxable</th>
                <th>CGST Var</th>
                <th>SGST Var</th>
                <th>IGST Var</th>
                <th>UGST Var</th>
              </tr>
            </thead>
            <tbody>
              {(gstr2bReconciliation.rows || []).length > 0 ? (
                gstr2bReconciliation.rows.map((row, index) => (
                  <tr key={`${row.bill_number}-${row.vendor_gstin}-${index}`}>
                    <td>{row.status}</td>
                    <td>{row.vendor_gstin || "-"}</td>
                    <td>{row.bill_number}</td>
                    <td>Rs {row.internal_taxable_value}</td>
                    <td>Rs {row.imported_taxable_value}</td>
                    <td>Rs {row.cgst_variance}</td>
                    <td>Rs {row.sgst_variance}</td>
                    <td>Rs {row.igst_variance}</td>
                    <td>Rs {row.ugst_variance}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9" className="text-center p-2">No reconciliation rows</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className={panelClass("gst")}>
        <h2 className="font-bold">GSTR-3B Summary</h2>
        <p>Taxable Value: {gstr3b.outward_taxable_supplies?.taxable_value ?? 0}</p>
        <p>CGST: {gstr3b.outward_taxable_supplies?.cgst ?? 0}</p>
        <p>SGST: {gstr3b.outward_taxable_supplies?.sgst ?? 0}</p>
        <p>IGST: {gstr3b.outward_taxable_supplies?.igst ?? 0}</p>
        <p>UGST: {gstr3b.outward_taxable_supplies?.ugst ?? 0}</p>
        <p className="mt-2 font-bold">Input Tax Credit</p>
        <p>CGST: {gstr3b.input_tax_credit?.cgst ?? 0}</p>
        <p>SGST: {gstr3b.input_tax_credit?.sgst ?? 0}</p>
        <p>IGST: {gstr3b.input_tax_credit?.igst ?? 0}</p>
        <p>UGST: {gstr3b.input_tax_credit?.ugst ?? 0}</p>
      </div>

      <div className={panelClass("gst")}>
        <h2 className="font-bold">GST Amendments</h2>
        <p>Taxable Delta: Rs {gstAmendments.totals?.taxable_value_delta ?? 0}</p>
        <p>CGST Delta: Rs {gstAmendments.totals?.cgst_delta ?? 0}</p>
        <p>SGST Delta: Rs {gstAmendments.totals?.sgst_delta ?? 0}</p>
        <p>IGST Delta: Rs {gstAmendments.totals?.igst_delta ?? 0}</p>
        <p>UGST Delta: Rs {gstAmendments.totals?.ugst_delta ?? 0}</p>
        <button
          type="button"
          onClick={() => downloadReport("/reports/export/gst-amendments/", "gst_amendments.xlsx")}
          className="bg-slate-700 text-white px-3 py-2 rounded mt-3"
        >
          Export GST Amendments
        </button>
        <table className="w-full mt-3">
          <thead>
            <tr>
              <th>Amendment</th>
              <th>Date</th>
              <th>Source</th>
              <th>Original Period</th>
              <th>Revised Doc</th>
              <th>Taxable Delta</th>
              <th>CGST</th>
              <th>SGST</th>
              <th>IGST</th>
              <th>UGST</th>
            </tr>
          </thead>
          <tbody>
            {(gstAmendments.rows || []).length > 0 ? (
              gstAmendments.rows.map((row) => (
                <tr key={row.amendment_number}>
                  <td>{row.amendment_number}</td>
                  <td>{row.amendment_date}</td>
                  <td>{row.source_type} / {row.source_number}</td>
                  <td>{row.original_period}</td>
                  <td>{row.revised_document_number || "-"}</td>
                  <td>Rs {row.taxable_value_delta}</td>
                  <td>Rs {row.cgst_delta}</td>
                  <td>Rs {row.sgst_delta}</td>
                  <td>Rs {row.igst_delta}</td>
                  <td>Rs {row.ugst_delta}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="10" className="text-center p-2">No GST amendments</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className={panelClass("registers")}>
        <h2 className="font-bold">Sales Register Summary</h2>
        <p>Taxable Value: {salesRegister.totals?.taxable_value ?? 0}</p>
        <p>Tax Amount: {salesRegister.totals?.tax_amount ?? 0}</p>
        <p>Total Value: {salesRegister.totals?.invoice_value ?? 0}</p>
        <p>Outstanding: {salesRegister.totals?.outstanding ?? 0}</p>
      </div>

      <div className={panelClass("registers")}>
        <h2 className="font-bold">Purchase Register Summary</h2>
        <p>Taxable Value: {purchaseRegister.totals?.taxable_value ?? 0}</p>
        <p>Tax Amount: {purchaseRegister.totals?.tax_amount ?? 0}</p>
        <p>Total Value: {purchaseRegister.totals?.invoice_value ?? 0}</p>
        <p>Outstanding: {purchaseRegister.totals?.outstanding ?? 0}</p>
      </div>

      <div className={panelClass("gst")}>
        <h2 className="font-bold mb-2">GSTR-1 B2B</h2>
        <table className="w-full">
          <thead>
            <tr>
              <th>Invoice</th>
              <th>Customer</th>
              <th>GSTIN</th>
              <th>Treatment</th>
              <th>Taxable Value</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {(gstr1.b2b || []).map((row) => (
              <tr key={row.invoice_number}>
                <td>{row.invoice_number}</td>
                <td>{row.customer}</td>
                <td>{row.customer_gstin || "-"}</td>
                <td>{row.gst_treatment}</td>
                <td>{row.taxable_value}</td>
                <td>{row.invoice_value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={panelClass("gst")}>
        <h2 className="font-bold mb-2">GSTR-1 HSN Summary</h2>
        <table className="w-full">
          <thead>
            <tr>
              <th>HSN/SAC</th>
              <th>Description</th>
              <th>Quantity</th>
              <th>Taxable Value</th>
              <th>Invoice Value</th>
            </tr>
          </thead>
          <tbody>
            {(gstr1.hsn_summary || []).map((row) => (
              <tr key={row.hsn_sac}>
                <td>{row.hsn_sac}</td>
                <td>{row.description}</td>
                <td>{row.quantity}</td>
                <td>{row.taxable_value}</td>
                <td>{row.invoice_value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={panelClass("gst")}>
        <h2 className="font-bold mb-2">GST Component Reconciliation</h2>
        <table className="w-full">
          <thead>
            <tr>
              <th>Component</th>
              <th>Doc Output</th>
              <th>Ledger Output</th>
              <th>Output Variance</th>
              <th>Doc Input</th>
              <th>Ledger Input</th>
              <th>Input Variance</th>
            </tr>
          </thead>
          <tbody>
            {(gstReconciliation.components || []).map((row) => (
              <tr key={row.component}>
                <td>{row.component}</td>
                <td>Rs {row.document_output}</td>
                <td>Rs {row.ledger_output}</td>
                <td>Rs {row.output_variance}</td>
                <td>Rs {row.document_input}</td>
                <td>Rs {row.ledger_input}</td>
                <td>Rs {row.input_variance}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={panelClass("gst")}>
        <h2 className="font-bold mb-2">GST Drilldown Documents</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <h3 className="font-semibold mb-2">Output Documents</h3>
            <table className="w-full">
              <thead>
                <tr>
                  <th>Number</th>
                  <th>Date</th>
                  <th>Party</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {(gstDrilldown.output_documents || []).length > 0 ? (
                  gstDrilldown.output_documents.map((row) => (
                    <tr key={`out-${row.number}`}>
                      <td>{row.number}</td>
                      <td>{row.date}</td>
                      <td>{row.party}</td>
                      <td>Rs {row.amount}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="text-center p-2">No output documents</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div>
            <h3 className="font-semibold mb-2">Input Documents</h3>
            <table className="w-full">
              <thead>
                <tr>
                  <th>Number</th>
                  <th>Date</th>
                  <th>Party</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {(gstDrilldown.input_documents || []).length > 0 ? (
                  gstDrilldown.input_documents.map((row) => (
                    <tr key={`in-${row.number}`}>
                      <td>{row.number}</td>
                      <td>{row.date}</td>
                      <td>{row.party}</td>
                      <td>Rs {row.amount}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="text-center p-2">No input documents</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className={panelClass("gst")}>
        <h2 className="font-bold mb-2">GST Drilldown Ledger</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <h3 className="font-semibold mb-2">Output Ledger</h3>
            <table className="w-full">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Journal</th>
                  <th>Credit</th>
                </tr>
              </thead>
              <tbody>
                {(gstDrilldown.output_ledger || []).length > 0 ? (
                  gstDrilldown.output_ledger.map((row, index) => (
                    <tr key={`ol-${index}`}>
                      <td>{row.date}</td>
                      <td>{row.journal_number}</td>
                      <td>Rs {row.credit}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="3" className="text-center p-2">No output ledger entries</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div>
            <h3 className="font-semibold mb-2">Input Ledger</h3>
            <table className="w-full">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Journal</th>
                  <th>Debit</th>
                </tr>
              </thead>
              <tbody>
                {(gstDrilldown.input_ledger || []).length > 0 ? (
                  gstDrilldown.input_ledger.map((row, index) => (
                    <tr key={`il-${index}`}>
                      <td>{row.date}</td>
                      <td>{row.journal_number}</td>
                      <td>Rs {row.debit}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="3" className="text-center p-2">No input ledger entries</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className={panelClass("financial", "bg-white p-4 shadow rounded")}>
        <h2 className="font-bold mb-2">Trial Balance</h2>
        <table className="w-full">
          <thead>
            <tr>
              <th>Account</th>
              <th>Debit</th>
              <th>Credit</th>
            </tr>
          </thead>
          <tbody>
            {tb.map((row, i) => (
              <tr key={i}>
                <td>{row.account}</td>
                <td>{row.debit}</td>
                <td>{row.credit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={panelClass("outstanding", "bg-white p-4 shadow rounded")}>
        <h2 className="font-bold mb-2">Receivable Aging</h2>
        <table className="w-full">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Invoice</th>
              <th>Amount</th>
              <th>Days</th>
              <th>Bucket</th>
            </tr>
          </thead>
          <tbody>
            {aging.length > 0 ? (
              aging.map((row, i) => (
                <tr key={i}>
                  <td>{row.customer}</td>
                  <td>{row.invoice}</td>
                  <td>Rs {row.amount}</td>
                  <td>{row.days}</td>
                  <td>{row.bucket}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="text-center p-2">
                  No data
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className={panelClass("outstanding", "bg-white p-4 shadow rounded")}>
        <h2 className="font-bold mb-2">Payable Aging</h2>
        <table className="w-full">
          <thead>
            <tr>
              <th>Vendor</th>
              <th>Bill</th>
              <th>Amount</th>
              <th>Outstanding</th>
              <th>Days</th>
              <th>Bucket</th>
            </tr>
          </thead>
          <tbody>
            {payableAging.length > 0 ? (
              payableAging.map((row, i) => (
                <tr key={i}>
                  <td>{row.vendor}</td>
                  <td>{row.bill}</td>
                  <td>Rs {row.amount}</td>
                  <td>Rs {row.outstanding}</td>
                  <td>{row.days}</td>
                  <td>{row.bucket}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="text-center p-2">
                  No data
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className={panelClass("outstanding", "bg-white p-4 shadow rounded")}>
        <h2 className="font-bold mb-2">Vendor Outstanding</h2>
        <table className="w-full">
          <thead>
            <tr>
              <th>Vendor</th>
              <th>Bills</th>
              <th>Total Billed</th>
              <th>Total Paid</th>
              <th>Outstanding</th>
            </tr>
          </thead>
          <tbody>
            {vendorOutstanding.length > 0 ? (
              vendorOutstanding.map((row, i) => (
                <tr key={i}>
                  <td>{row.vendor}</td>
                  <td>{row.bill_count}</td>
                  <td>Rs {row.total_billed}</td>
                  <td>Rs {row.total_paid}</td>
                  <td>Rs {row.outstanding}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="text-center p-2">
                  No data
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className={panelClass("registers", "bg-white p-4 shadow rounded")}>
        <h2 className="font-bold mb-2">Sales Register</h2>
        <table className="w-full">
          <thead>
            <tr>
              <th>Invoice</th>
              <th>Date</th>
              <th>Customer</th>
              <th>GSTIN</th>
              <th>Treatment</th>
              <th>Taxable</th>
              <th>Tax</th>
              <th>Total</th>
              <th>Outstanding</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {(salesRegister.rows || []).length > 0 ? (
              salesRegister.rows.map((row) => (
                <tr key={row.invoice_number}>
                  <td>{row.invoice_number}</td>
                  <td>{row.invoice_date}</td>
                  <td>{row.customer}</td>
                  <td>{row.customer_gstin || "-"}</td>
                  <td>{row.gst_treatment}</td>
                  <td>Rs {row.taxable_value}</td>
                  <td>Rs {row.tax_amount}</td>
                  <td>Rs {row.invoice_value}</td>
                  <td>Rs {row.outstanding}</td>
                  <td>{row.status}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="10" className="text-center p-2">
                  No data
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className={panelClass("registers", "bg-white p-4 shadow rounded")}>
        <h2 className="font-bold mb-2">Purchase Register</h2>
        <table className="w-full">
          <thead>
            <tr>
              <th>Bill</th>
              <th>Date</th>
              <th>Vendor</th>
              <th>GSTIN</th>
              <th>Treatment</th>
              <th>Taxable</th>
              <th>Tax</th>
              <th>Total</th>
              <th>Outstanding</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {(purchaseRegister.rows || []).length > 0 ? (
              purchaseRegister.rows.map((row) => (
                <tr key={row.bill_number}>
                  <td>{row.bill_number}</td>
                  <td>{row.bill_date}</td>
                  <td>{row.vendor}</td>
                  <td>{row.vendor_gstin || "-"}</td>
                  <td>{row.gst_treatment}</td>
                  <td>Rs {row.taxable_value}</td>
                  <td>Rs {row.tax_amount}</td>
                  <td>Rs {row.invoice_value}</td>
                  <td>Rs {row.outstanding}</td>
                  <td>{row.status}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="10" className="text-center p-2">
                  No data
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className={panelClass("exports", "flex flex-wrap gap-2 rounded bg-white p-4 shadow")}>
        <button
          type="button"
          onClick={() => downloadReport("/reports/export/gst-return-pack/", "gst_return_pack.xlsx")}
          className="bg-black text-white px-3 py-2 rounded"
        >
          Export GST Return Pack
        </button>
        <button
          type="button"
          onClick={() => downloadReport("/reports/export/trial-balance/", "trial_balance.xlsx")}
          className="bg-green-600 text-white px-3 py-2 rounded"
        >
          Export Trial Balance
        </button>
        <button
          type="button"
          onClick={() => downloadReport("/reports/export/purchase-register/", "purchase_register.xlsx")}
          className="bg-blue-600 text-white px-3 py-2 rounded"
        >
          Export Purchase Register
        </button>
        <button
          type="button"
          onClick={() => downloadReport("/reports/export/sales-register/", "sales_register.xlsx")}
          className="bg-emerald-600 text-white px-3 py-2 rounded"
        >
          Export Sales Register
        </button>
        <button
          type="button"
          onClick={() => downloadReport("/reports/export/gstr1/", "gstr1.xlsx")}
          className="bg-indigo-600 text-white px-3 py-2 rounded"
        >
          Export GSTR-1
        </button>
        <button
          type="button"
          onClick={() => downloadReport("/reports/export/gstr3b/", "gstr3b.xlsx")}
          className="bg-slate-700 text-white px-3 py-2 rounded"
        >
          Export GSTR-3B
        </button>
      </div>
    </div>
  );
}
