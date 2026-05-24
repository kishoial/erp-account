import { useEffect, useState } from "react";

export default function Payments() {
  const [invoices, setInvoices] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    invoice_id: "",
    payment_account_id: "",
    amount: "",
    date: "",
  });

  useEffect(() => {
    const token = localStorage.getItem("token");
    const companyId = localStorage.getItem("company_id");
    if (!companyId || companyId === "null") {
      setError("Select a company first.");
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
      .then(setInvoices);

    fetch(`http://localhost:8000/api/accounts/?company_id=${companyId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then(setAccounts);
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    fetch("http://localhost:8000/api/payments/create/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify(form),
    })
      .then((res) => res.json())
      .then(() => alert("Payment added"));
  };

  return (
    <div>
      <h1 className="text-xl mb-4">Payments</h1>
      {error ? <p className="text-red-600 mb-4">{error}</p> : null}
      <form onSubmit={handleSubmit}>
        <select name="invoice_id" onChange={handleChange}>
          <option>Select Invoice</option>
          {invoices.map((invoice) => (
            <option key={invoice.id} value={invoice.id}>
              {invoice.invoice_number}
            </option>
          ))}
        </select>

        <select name="payment_account_id" onChange={handleChange}>
          <option>Select Account</option>
          {accounts
            .filter((account) => account.type === "asset")
            .map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
        </select>

        <input name="amount" onChange={handleChange} placeholder="Amount" />
        <input type="date" name="date" onChange={handleChange} />

        <button>Add Payment</button>
      </form>
    </div>
  );
}
