import { useEffect, useState } from "react";

export default function Expenses() {
  const [accounts, setAccounts] = useState([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    account_id: "",
    payment_account_id: "",
    amount: "",
    date: "",
  });

  useEffect(() => {
    const companyId = localStorage.getItem("company_id");
    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      setAccounts([]);
      return;
    }
    setError("");

    fetch(`http://localhost:8000/api/accounts/?company_id=${companyId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => res.json())
      .then((data) => setAccounts(data));
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    fetch("http://localhost:8000/api/expenses/create/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({
        ...form,
        company_id: localStorage.getItem("company_id"),
      }),
    })
      .then((res) => res.json())
      .then(() => {
        alert("Expense Added");
        setForm({
          account_id: "",
          payment_account_id: "",
          amount: "",
          date: "",
        });
      });
  };

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Add Expense</h1>
      {error ? <p className="text-red-600 mb-4">{error}</p> : null}
      <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow">
        <select
          name="account_id"
          value={form.account_id}
          onChange={handleChange}
          className="p-2 border mb-3 w-full"
          required
        >
          <option value="">Select Expense Account</option>
          {accounts
            .filter((account) => account.type === "expense")
            .map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
        </select>

        <select
          name="payment_account_id"
          value={form.payment_account_id}
          onChange={handleChange}
          className="p-2 border mb-3 w-full"
          required
        >
          <option value="">Select Payment Account</option>
          {accounts
            .filter((account) => account.type === "asset")
            .map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
        </select>

        <input
          type="number"
          name="amount"
          value={form.amount}
          onChange={handleChange}
          placeholder="Amount"
          className="p-2 border mb-3 w-full"
          required
        />

        <input
          type="date"
          name="date"
          value={form.date}
          onChange={handleChange}
          className="p-2 border mb-3 w-full"
          required
        />

        <button className="bg-green-600 text-white px-4 py-2 rounded">
          Add Expense
        </button>
      </form>
    </div>
  );
}
