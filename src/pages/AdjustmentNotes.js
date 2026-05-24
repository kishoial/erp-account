import { useEffect, useState } from "react";

const today = new Date().toISOString().split("T")[0];

const initialForm = (noteType) => ({
  customer_id: "",
  invoice_id: "",
  note_date: today,
  receivable_account_id: "",
  revenue_account_id: "",
  amount: "",
  reason: "",
  note_type: noteType,
});

export default function AdjustmentNotes({ noteType }) {
  const [notes, setNotes] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [form, setForm] = useState(initialForm(noteType));
  const [error, setError] = useState("");

  const title = noteType === "credit" ? "Credit Notes" : "Debit Notes";

  const loadData = () => {
    const token = localStorage.getItem("token");
    const companyId = localStorage.getItem("company_id");

    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      setNotes([]);
      setCustomers([]);
      setInvoices([]);
      setAccounts([]);
      return;
    }

    setError("");

    fetch(`http://localhost:8000/api/invoices/notes/?company_id=${companyId}&type=${noteType}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => setNotes(Array.isArray(data) ? data : []));

    fetch(`http://localhost:8000/api/customers/?company_id=${companyId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => setCustomers(Array.isArray(data) ? data : []));

    fetch(`http://localhost:8000/api/invoices/?company_id=${companyId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => setInvoices(Array.isArray(data) ? data : []));

    fetch(`http://localhost:8000/api/accounts/?company_id=${companyId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => setAccounts(Array.isArray(data) ? data : []));
  };

  useEffect(() => {
    loadData();
    setForm(initialForm(noteType));
  }, [noteType]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const companyId = localStorage.getItem("company_id");

    fetch("http://localhost:8000/api/invoices/notes/create/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({
        ...form,
        company_id: companyId,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.detail) {
          setError(data.detail);
          return;
        }

        setForm(initialForm(noteType));
        loadData();
      });
  };

  const receivableAccounts = accounts.filter((account) => account.type === "asset");
  const revenueAccounts = accounts.filter((account) => account.type === "income");

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">{title}</h1>
      {error ? <p className="text-red-600 mb-4">{error}</p> : null}

      <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <select
            name="customer_id"
            value={form.customer_id}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          >
            <option value="">Select Customer</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
              </option>
            ))}
          </select>
          <select
            name="invoice_id"
            value={form.invoice_id}
            onChange={handleChange}
            className="p-2 border rounded"
          >
            <option value="">Select Invoice (Optional)</option>
            {invoices.map((invoice) => (
              <option key={invoice.id} value={invoice.id}>
                {invoice.invoice_number}
              </option>
            ))}
          </select>
          <input
            name="note_date"
            type="date"
            value={form.note_date}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          />
          <select
            name="receivable_account_id"
            value={form.receivable_account_id}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          >
            <option value="">Receivable Account</option>
            {receivableAccounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
          <select
            name="revenue_account_id"
            value={form.revenue_account_id}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          >
            <option value="">Revenue Account</option>
            {revenueAccounts.map((account) => (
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
        </div>

        <p className="mt-4 text-sm text-slate-500">
          {noteType === "credit" ? "Credit" : "Debit"} note number will be generated automatically from the financial-year sequence.
        </p>

        <textarea
          name="reason"
          value={form.reason}
          onChange={handleChange}
          placeholder="Reason"
          className="p-2 border rounded w-full mt-4"
          rows="3"
        />

        <button className="bg-blue-600 text-white px-4 py-2 rounded mt-4">
          Create {noteType === "credit" ? "Credit" : "Debit"} Note
        </button>
      </form>

      <table className="w-full bg-white rounded shadow">
        <thead className="bg-gray-200">
          <tr>
            <th className="p-2 text-left">Note No</th>
            <th className="p-2 text-left">Customer</th>
            <th className="p-2 text-left">Invoice</th>
            <th className="p-2 text-left">Date</th>
            <th className="p-2 text-left">Amount</th>
            <th className="p-2 text-left">Status</th>
          </tr>
        </thead>
        <tbody>
          {notes.map((note) => (
            <tr key={note.id} className="border-t">
              <td className="p-2">{note.note_number}</td>
              <td className="p-2">{note.customer}</td>
              <td className="p-2">{note.invoice_number || "-"}</td>
              <td className="p-2">{note.note_date}</td>
              <td className="p-2">Rs {note.amount}</td>
              <td className="p-2 capitalize">{note.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
