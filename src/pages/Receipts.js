import { useEffect, useState } from "react";

const initialForm = {
  invoice_id: "",
  payment_account_id: "",
  amount: "",
  date: new Date().toISOString().split("T")[0],
};

export default function Receipts() {
  const [receipts, setReceipts] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");

  const loadReceiptsData = () => {
    const token = localStorage.getItem("token");
    const companyId = localStorage.getItem("company_id");
    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      setReceipts([]);
      setInvoices([]);
      setAccounts([]);
      return;
    }
    setError("");

    fetch(`http://localhost:8000/api/invoices/?company_id=${companyId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        setInvoices(Array.isArray(data) ? data : []);
      });

    fetch(`http://localhost:8000/api/accounts/?company_id=${companyId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        setAccounts(Array.isArray(data) ? data : []);
      });

    fetch(`http://localhost:8000/api/payments/?company_id=${companyId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        setReceipts(Array.isArray(data) ? data : []);
      });
  };

  useEffect(() => {
    loadReceiptsData();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    fetch("http://localhost:8000/api/payments/create/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify(form),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.detail) {
          setError(data.detail);
          return;
        }

        setForm(initialForm);
        loadReceiptsData();
      });
  };

  const cashBankAccounts = accounts.filter((account) => account.type === "asset");

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Receipts</h1>
      {error ? <p className="text-red-600 mb-4">{error}</p> : null}

      <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <select
            name="invoice_id"
            value={form.invoice_id}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          >
            <option value="">Select Invoice</option>
            {invoices.map((invoice) => (
              <option key={invoice.id} value={invoice.id}>
                {invoice.invoice_number} - {invoice.customer}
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
            <option value="">Receipt Account</option>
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
            placeholder="Amount"
            className="p-2 border rounded"
            required
          />

          <input
            name="date"
            type="date"
            value={form.date}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          />
        </div>

        <button className="bg-blue-600 text-white px-4 py-2 rounded mt-4">
          Add Receipt
        </button>
      </form>

      <table className="w-full bg-white rounded shadow">
        <thead className="bg-gray-200">
          <tr>
            <th className="p-2 text-left">Invoice</th>
            <th className="p-2 text-left">Customer</th>
            <th className="p-2 text-left">Amount</th>
            <th className="p-2 text-left">Date</th>
            <th className="p-2 text-left">Account</th>
          </tr>
        </thead>
        <tbody>
          {receipts.map((receipt) => (
            <tr key={receipt.id} className="border-t">
              <td className="p-2">{receipt.invoice_number}</td>
              <td className="p-2">{receipt.customer}</td>
              <td className="p-2">Rs {receipt.amount}</td>
              <td className="p-2">{receipt.date}</td>
              <td className="p-2">{receipt.payment_account}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
