import { useEffect, useMemo, useState } from "react";

const today = new Date().toISOString().split("T")[0];

const initialForm = {
  vendor_id: "",
  bill_id: "",
  payment_account_id: "",
  amount: "",
  payment_date: today,
  reference: "",
};

export default function VendorPayments() {
  const [vendors, setVendors] = useState([]);
  const [bills, setBills] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [payments, setPayments] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const companyId = localStorage.getItem("company_id");
  const token = localStorage.getItem("token");

  const loadPageData = () => {
    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      setVendors([]);
      setBills([]);
      setAccounts([]);
      setPayments([]);
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    fetch(`http://localhost:8000/api/vendors/?company_id=${companyId}`, { headers })
      .then((res) => res.json())
      .then((data) => setVendors(Array.isArray(data) ? data : []));

    fetch(`http://localhost:8000/api/vendors/bills/?company_id=${companyId}&page_size=200`, { headers })
      .then((res) => res.json())
      .then((data) => setBills(Array.isArray(data) ? data : Array.isArray(data.rows) ? data.rows : []));

    fetch(`http://localhost:8000/api/accounts/?company_id=${companyId}`, { headers })
      .then((res) => res.json())
      .then((data) => setAccounts(Array.isArray(data) ? data : []));

    fetch(`http://localhost:8000/api/vendors/payments/?company_id=${companyId}`, { headers })
      .then((res) => res.json())
      .then((data) => {
        setError("");
        setPayments(Array.isArray(data) ? data : []);
      });
  };

  useEffect(() => {
    loadPageData();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === "vendor_id" ? { bill_id: "" } : {}),
    }));
  };

  const filteredBills = useMemo(() => {
    return bills.filter(
      (bill) =>
        String(bill.vendor_id) === String(form.vendor_id) &&
        Number(bill.outstanding || 0) > 0,
    );
  }, [bills, form.vendor_id]);

  const selectedBill = filteredBills.find(
    (bill) => String(bill.id) === String(form.bill_id),
  );

  const cashBankAccounts = accounts.filter((account) => account.type === "asset");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      return;
    }

    const response = await fetch("http://localhost:8000/api/vendors/payments/create/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...form,
        company_id: companyId,
        amount: Number(form.amount || 0),
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      setError(data.detail || "Failed to create vendor payment.");
      return;
    }

    setMessage("Vendor payment recorded.");
    setForm(initialForm);
    loadPageData();
  };

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Vendor Payments</h1>

      <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <select
            name="vendor_id"
            value={form.vendor_id}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          >
            <option value="">Select Vendor</option>
            {vendors.map((vendor) => (
              <option key={vendor.id} value={vendor.id}>
                {vendor.name}
              </option>
            ))}
          </select>

          <select
            name="bill_id"
            value={form.bill_id}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          >
            <option value="">Select Bill</option>
            {filteredBills.map((bill) => (
              <option key={bill.id} value={bill.id}>
                {bill.bill_number} | Outstanding Rs {Number(bill.outstanding || 0).toFixed(2)}
              </option>
            ))}
          </select>

          <select
            name="payment_account_id"
            value={form.payment_account_id}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          >
            <option value="">Select Payment Account</option>
            {cashBankAccounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>

          <input
            name="amount"
            type="number"
            step="0.01"
            value={form.amount}
            onChange={handleChange}
            placeholder="Payment Amount"
            className="p-2 border rounded"
            required
          />

          <input
            name="payment_date"
            type="date"
            value={form.payment_date}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          />

          <input
            name="reference"
            value={form.reference}
            onChange={handleChange}
            placeholder="Reference"
            className="p-2 border rounded"
          />
        </div>

        {selectedBill ? (
          <div className="mt-4 space-y-1">
            <p>Bill Total: Rs {Number(selectedBill.total_with_tax || 0).toFixed(2)}</p>
            <p>Already Paid: Rs {Number(selectedBill.total_paid || 0).toFixed(2)}</p>
            <p className="font-bold">
              Outstanding: Rs {Number(selectedBill.outstanding || 0).toFixed(2)}
            </p>
          </div>
        ) : null}

        {error ? <p className="text-red-600 mt-3">{error}</p> : null}
        {message ? <p className="text-green-600 mt-3">{message}</p> : null}

        <button className="bg-blue-600 text-white px-4 py-2 rounded mt-4">
          Record Vendor Payment
        </button>
      </form>

      <table className="w-full bg-white shadow rounded">
        <thead className="bg-gray-200">
          <tr>
            <th className="p-2 text-left">Vendor</th>
            <th className="p-2 text-left">Bill</th>
            <th className="p-2 text-left">Date</th>
            <th className="p-2 text-left">Amount</th>
            <th className="p-2 text-left">Account</th>
            <th className="p-2 text-left">Reference</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((payment) => (
            <tr key={payment.id} className="border-t">
              <td className="p-2">{payment.vendor}</td>
              <td className="p-2">{payment.bill_number}</td>
              <td className="p-2">{payment.payment_date}</td>
              <td className="p-2">Rs {Number(payment.amount || 0).toFixed(2)}</td>
              <td className="p-2">{payment.payment_account}</td>
              <td className="p-2">{payment.reference || "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
