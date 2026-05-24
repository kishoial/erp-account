import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const today = new Date().toISOString().split("T")[0];

const emptyItem = {
  description: "",
  quantity: 1,
  unit_price: 0,
  revenue_account: "",
  hsn_sac: "",
  tax_type: "taxable",
};

const initialForm = {
  customer_id: "",
  invoice_date: today,
  due_date: today,
  tax_rate: 18,
  receivable_account: "",
  place_of_supply: "",
  supply_type: "b2b",
  is_reverse_charge: false,
  notes: "",
};

export default function CreateInvoice() {
  const [customers, setCustomers] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [outstandingRows, setOutstandingRows] = useState([]);
  const [company, setCompany] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [items, setItems] = useState([emptyItem]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [companyMissing, setCompanyMissing] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const companyId = localStorage.getItem("company_id");
    if (!companyId || companyId === "null") {
      setCompanyMissing(true);
      setCustomers([]);
      setAccounts([]);
      return;
    }
    setCompanyMissing(false);

    fetch(`http://localhost:8000/api/customers/?company_id=${companyId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then(setCustomers);

    fetch(`http://localhost:8000/api/accounts/?company_id=${companyId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then(setAccounts);

    fetch(`http://localhost:8000/api/customers/outstanding/?company_id=${companyId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => setOutstandingRows(Array.isArray(data) ? data : []));

    fetch("http://localhost:8000/api/company/", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          const currentCompany = data.find(
            (row) => String(row.id) === String(companyId),
          );
          setCompany(currentCompany || null);
        }
      });
  }, []);

  const handleFormChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleItemChange = (index, field, value) => {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    );
  };

  const addItem = () => {
    setItems((current) => [...current, emptyItem]);
  };

  const removeItem = (index) => {
    setItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.quantity || 0) * Number(item.unit_price || 0),
    0,
  );
  const tax = (subtotal * Number(form.tax_rate || 0)) / 100;
  const grandTotal = subtotal + tax;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");

    const token = localStorage.getItem("token");
    const companyId = localStorage.getItem("company_id");
    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      return;
    }

    const payload = {
      ...form,
      company_id: companyId,
      tax_rate: Number(form.tax_rate || 0),
      is_reverse_charge: Boolean(form.is_reverse_charge),
      items: items.map((item) => ({
        ...item,
        quantity: Number(item.quantity || 0),
        unit_price: Number(item.unit_price || 0),
      })),
    };

    const response = await fetch("http://localhost:8000/api/invoices/create/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      setError(data.detail || "Failed to create invoice.");
      return;
    }

    setMessage("Invoice created.");
    setForm(initialForm);
    setItems([emptyItem]);
  };

  const revenueAccounts = accounts.filter((account) => account.type === "income");
  const receivableAccounts = accounts.filter((account) => account.type === "asset");
  const selectedCustomerOutstanding = outstandingRows.find(
    (row) => String(row.customer_id) === String(form.customer_id),
  );
  const selectedCustomer = customers.find(
    (customer) => String(customer.id) === String(form.customer_id),
  );
  const taxRate = Number(form.tax_rate || 0);
  const effectivePlaceOfSupply = form.place_of_supply || selectedCustomer?.state || "";
  const intraRegion =
    company?.state &&
    effectivePlaceOfSupply &&
    company.state.trim().toLowerCase() === effectivePlaceOfSupply.trim().toLowerCase();
  const unionTerritories = new Set([
    "andaman and nicobar islands",
    "chandigarh",
    "dadra and nagar haveli and daman and diu",
    "dadra & nagar haveli and daman & diu",
    "delhi",
    "jammu and kashmir",
    "ladakh",
    "lakshadweep",
    "puducherry",
    "pondicherry",
  ]);
  const isUnionTerritory = unionTerritories.has(
    String(company?.state || "").trim().toLowerCase(),
  );
  const halfTax = tax / 2;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">Create Invoice</h1>
        <Link
          to="/invoices"
          className="bg-gray-300 text-gray-900 px-4 py-2 rounded"
        >
          Back to Invoices
        </Link>
      </div>
      {companyMissing ? (
        <p className="text-red-600 mb-4">Select a company first.</p>
      ) : null}
      <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <select
            name="customer_id"
            value={form.customer_id}
            onChange={handleFormChange}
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

          <input
            name="invoice_date"
            type="date"
            value={form.invoice_date}
            onChange={handleFormChange}
            className="p-2 border rounded"
            required
          />

          <input
            name="due_date"
            type="date"
            value={form.due_date}
            onChange={handleFormChange}
            className="p-2 border rounded"
            required
          />

          <select
            name="receivable_account"
            value={form.receivable_account}
            onChange={handleFormChange}
            className="p-2 border rounded"
            required
          >
            <option value="">Select Receivable Account</option>
            {receivableAccounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>

          <input
            name="tax_rate"
            type="number"
            step="0.01"
            value={form.tax_rate}
            onChange={handleFormChange}
            placeholder="Tax Rate %"
            className="p-2 border rounded"
          />

          <input
            name="place_of_supply"
            value={form.place_of_supply}
            onChange={handleFormChange}
            placeholder="Place of Supply"
            className="p-2 border rounded"
          />

          <select
            name="supply_type"
            value={form.supply_type}
            onChange={handleFormChange}
            className="p-2 border rounded"
          >
            <option value="b2b">B2B</option>
            <option value="b2c">B2C</option>
            <option value="export">Export</option>
            <option value="sez">SEZ</option>
            <option value="deemed_export">Deemed Export</option>
          </select>
        </div>

        <label className="mb-4 flex items-center gap-2 text-sm font-medium text-slate-700">
          <input
            name="is_reverse_charge"
            type="checkbox"
            checked={form.is_reverse_charge}
            onChange={handleFormChange}
          />
          Reverse Charge
        </label>

        <p className="mb-4 text-sm text-slate-500">
          Invoice number will be generated automatically based on the company financial year.
        </p>

        {selectedCustomerOutstanding?.is_credit_hold ? (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            Credit sale blocked for this customer. {selectedCustomerOutstanding.hold_reason}
          </div>
        ) : null}

        <textarea
          name="notes"
          value={form.notes}
          onChange={handleFormChange}
          placeholder="Invoice notes or description"
          className="p-2 border rounded w-full mb-4"
          rows="3"
        />

        <div className="space-y-3 mb-4">
          {items.map((item, index) => (
            <div
              key={index}
              className="grid grid-cols-1 md:grid-cols-7 gap-3 items-start"
            >
              <input
                value={item.description}
                onChange={(event) =>
                  handleItemChange(index, "description", event.target.value)
                }
                placeholder="Line description"
                className="p-2 border rounded md:col-span-2"
                required
              />
              <input
                type="number"
                step="0.01"
                value={item.quantity}
                onChange={(event) =>
                  handleItemChange(index, "quantity", event.target.value)
                }
                placeholder="Qty"
                className="p-2 border rounded"
                required
              />
              <input
                type="number"
                step="0.01"
                value={item.unit_price}
                onChange={(event) =>
                  handleItemChange(index, "unit_price", event.target.value)
                }
                placeholder="Unit price"
                className="p-2 border rounded"
                required
              />
              <input
                value={item.hsn_sac}
                onChange={(event) =>
                  handleItemChange(index, "hsn_sac", event.target.value)
                }
                placeholder="HSN / SAC"
                className="p-2 border rounded"
              />
              <select
                value={item.tax_type}
                onChange={(event) =>
                  handleItemChange(index, "tax_type", event.target.value)
                }
                className="p-2 border rounded"
              >
                <option value="taxable">Taxable</option>
                <option value="nil_rated">Nil Rated</option>
                <option value="exempt">Exempt</option>
                <option value="non_gst">Non GST</option>
              </select>
              <div className="flex gap-2">
                <select
                  value={item.revenue_account}
                  onChange={(event) =>
                    handleItemChange(index, "revenue_account", event.target.value)
                  }
                  className="p-2 border rounded flex-1"
                  required
                >
                  <option value="">Revenue Account</option>
                  {revenueAccounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </select>
                {items.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    className="px-3 py-2 text-red-600"
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        <button type="button" onClick={addItem} className="mb-4 text-blue-600">
          + Add Line Item
        </button>

        <div className="mb-4 space-y-1">
          <p>Subtotal: Rs {subtotal.toFixed(2)}</p>
          {taxRate > 0 && effectivePlaceOfSupply && company ? (
            intraRegion ? (
              isUnionTerritory ? (
                <>
                  <p>CGST ({(taxRate / 2).toFixed(2)}%): Rs {halfTax.toFixed(2)}</p>
                  <p>UGST ({(taxRate / 2).toFixed(2)}%): Rs {halfTax.toFixed(2)}</p>
                </>
              ) : (
                <>
                  <p>CGST ({(taxRate / 2).toFixed(2)}%): Rs {halfTax.toFixed(2)}</p>
                  <p>SGST ({(taxRate / 2).toFixed(2)}%): Rs {halfTax.toFixed(2)}</p>
                </>
              )
            ) : (
              <p>IGST ({taxRate.toFixed(2)}%): Rs {tax.toFixed(2)}</p>
            )
          ) : (
            <p>Tax: Rs {tax.toFixed(2)}</p>
          )}
          <p>Place of Supply: {effectivePlaceOfSupply || "-"}</p>
          <p className="font-bold">Grand Total: Rs {grandTotal.toFixed(2)}</p>
        </div>

        {error ? <p className="text-red-600 mb-3">{error}</p> : null}
        {message ? <p className="text-green-600 mb-3">{message}</p> : null}

        <button className="bg-green-600 text-white px-4 py-2 rounded">
          Create Invoice
        </button>
      </form>
    </div>
  );
}
