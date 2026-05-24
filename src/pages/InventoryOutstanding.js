import { useEffect, useState } from "react";

function formatMoney(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function InventoryOutstanding() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const companyId = localStorage.getItem("company_id");
    const token = localStorage.getItem("token");

    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      setRows([]);
      return;
    }

    fetch(`http://localhost:8000/api/customers/outstanding/?company_id=${companyId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.detail || "Failed to load customer outstanding.");
        }
        return data;
      })
      .then((data) => {
        setRows(Array.isArray(data) ? data : []);
        setError("");
      })
      .catch((err) => {
        setRows([]);
        setError(err.message);
      });
  }, []);

  return (
    <div className="space-y-6">
      <section className="app-card rounded-[1.75rem] bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-800 p-6 text-white">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-emerald-100/80">
          Credit Control
        </p>
        <h1 className="mt-2 text-3xl font-extrabold">Debtors Outstanding</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-emerald-50/90">
          Customers move to credit hold when outstanding exceeds 5,00,000 or
          when no payment has been received in the last 60 days. Credit sales
          should be restricted for those customers.
        </p>
      </section>

      {error ? <p className="text-red-600">{error}</p> : null}

      <div className="app-card overflow-hidden rounded-[1.5rem]">
        <table className="w-full">
          <thead className="bg-slate-100">
            <tr>
              <th className="p-3 text-left">Customer</th>
              <th className="p-3 text-left">Total Invoiced</th>
              <th className="p-3 text-left">Total Received</th>
              <th className="p-3 text-left">Outstanding</th>
              <th className="p-3 text-left">Last Payment</th>
              <th className="p-3 text-left">Days Since Payment</th>
              <th className="p-3 text-left">Status</th>
              <th className="p-3 text-left">Reason</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.customer_id} className="border-t border-slate-200">
                <td className="p-3 font-semibold">{row.customer_name}</td>
                <td className="p-3">Rs {formatMoney(row.total_invoiced)}</td>
                <td className="p-3">Rs {formatMoney(row.total_received)}</td>
                <td className="p-3">Rs {formatMoney(row.outstanding)}</td>
                <td className="p-3">{row.last_payment_date || "-"}</td>
                <td className="p-3">{row.days_since_payment ?? "-"}</td>
                <td className="p-3">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      row.is_credit_hold
                        ? "bg-red-100 text-red-700"
                        : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {row.is_credit_hold ? "Restricted" : "Allowed"}
                  </span>
                </td>
                <td className="p-3">{row.hold_reason || "-"}</td>
              </tr>
            ))}
            {!rows.length ? (
              <tr>
                <td colSpan="8" className="p-6 text-center text-slate-500">
                  No customer outstanding data found.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
