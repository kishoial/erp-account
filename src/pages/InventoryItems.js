import { useEffect, useState } from "react";

const initialForm = {
  sku: "",
  name: "",
  description: "",
  item_type: "goods",
  unit: "Nos",
  opening_quantity: "",
  opening_rate: "",
  reorder_level: "",
  sales_price: "",
  purchase_price: "",
  gst_rate: "18",
  hsn_sac: "",
  inventory_account_id: "",
  sales_account_id: "",
  cogs_account_id: "",
  opening_date: new Date().toISOString().split("T")[0],
};

export default function InventoryItems() {
  const [items, setItems] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editingItemId, setEditingItemId] = useState(null);

  const loadData = () => {
    const token = localStorage.getItem("token");
    const companyId = localStorage.getItem("company_id");

    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      setMessage("");
      setItems([]);
      setAccounts([]);
      return;
    }

    setError("");
    const headers = { Authorization: `Bearer ${token}` };

    fetch(`http://localhost:8000/api/inventory/items/?company_id=${companyId}`, { headers })
      .then((res) => res.json())
      .then((data) => setItems(Array.isArray(data) ? data : []));

    fetch(`http://localhost:8000/api/accounts/?company_id=${companyId}`, { headers })
      .then((res) => res.json())
      .then((data) => setAccounts(Array.isArray(data) ? data : []));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const companyId = localStorage.getItem("company_id");

    const url = editingItemId
      ? `http://localhost:8000/api/inventory/items/${editingItemId}/update/`
      : "http://localhost:8000/api/inventory/items/";
    const res = await fetch(url, {
      method: editingItemId ? "PUT" : "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({
        ...form,
        company_id: companyId,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.detail || "Unable to create item.");
      return;
    }

    setMessage(data.message || (editingItemId ? "Item updated." : "Item created."));
    setForm(initialForm);
    setEditingItemId(null);
    setError("");
    loadData();
  };

  const handleEdit = (item) => {
    setEditingItemId(item.id);
    setMessage("");
    setError("");
    setForm({
      sku: item.sku || "",
      name: item.name || "",
      description: item.description || "",
      item_type: item.item_type || "goods",
      unit: item.unit || "Nos",
      opening_quantity: item.opening_quantity || "",
      opening_rate: item.opening_rate || "",
      reorder_level: item.reorder_level || "",
      sales_price: item.sales_price || "",
      purchase_price: item.purchase_price || "",
      gst_rate: item.gst_rate || "0",
      hsn_sac: item.hsn_sac || "",
      inventory_account_id: item.inventory_account_id || "",
      sales_account_id: item.sales_account_id || "",
      cogs_account_id: item.cogs_account_id || "",
      opening_date: new Date().toISOString().split("T")[0],
    });
  };

  const handleDeactivate = async (itemId) => {
    const companyId = localStorage.getItem("company_id");
    const res = await fetch(`http://localhost:8000/api/inventory/items/${itemId}/deactivate/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ company_id: companyId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.detail || "Unable to deactivate item.");
      return;
    }
    if (editingItemId === itemId) {
      setEditingItemId(null);
      setForm(initialForm);
    }
    setMessage(data.message || "Item deactivated.");
    setError("");
    loadData();
  };

  const assetAccounts = accounts.filter((account) => account.type === "asset");
  const incomeAccounts = accounts.filter((account) => account.type === "income");
  const expenseAccounts = accounts.filter((account) => account.type === "expense");

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Inventory Items</h1>
      {error ? <p className="text-red-600 mb-4">{error}</p> : null}
      {message ? <p className="text-green-600 mb-4">{message}</p> : null}

      <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input name="sku" value={form.sku} onChange={handleChange} placeholder="SKU" className="p-2 border rounded" required />
          <input name="name" value={form.name} onChange={handleChange} placeholder="Item Name" className="p-2 border rounded" required />
          <select name="item_type" value={form.item_type} onChange={handleChange} className="p-2 border rounded">
            <option value="goods">Goods</option>
            <option value="service">Service</option>
          </select>
          <input name="unit" value={form.unit} onChange={handleChange} placeholder="Unit" className="p-2 border rounded" />
          <input name="opening_quantity" type="number" step="1" min="0" value={form.opening_quantity} onChange={handleChange} placeholder="Opening Quantity" className="p-2 border rounded" />
          <input name="opening_rate" type="number" step="0.01" value={form.opening_rate} onChange={handleChange} placeholder="Opening Rate" className="p-2 border rounded" />
          <input name="purchase_price" type="number" step="0.01" value={form.purchase_price} onChange={handleChange} placeholder="Purchase Price" className="p-2 border rounded" />
          <input name="sales_price" type="number" step="0.01" value={form.sales_price} onChange={handleChange} placeholder="Sales Price" className="p-2 border rounded" />
          <input name="gst_rate" type="number" step="0.01" min="0" value={form.gst_rate} onChange={handleChange} placeholder="GST Rate %" className="p-2 border rounded" />
          <input name="reorder_level" type="number" step="1" min="0" value={form.reorder_level} onChange={handleChange} placeholder="Reorder Level" className="p-2 border rounded" />
          <input name="hsn_sac" value={form.hsn_sac} onChange={handleChange} placeholder="HSN / SAC" className="p-2 border rounded" />
          <input name="opening_date" type="date" value={form.opening_date} onChange={handleChange} className="p-2 border rounded" />
          <select name="inventory_account_id" value={form.inventory_account_id} onChange={handleChange} className="p-2 border rounded" required>
            <option value="">Inventory Account</option>
            {assetAccounts.map((account) => (
              <option key={account.id} value={account.id}>{account.name}</option>
            ))}
          </select>
          <select name="sales_account_id" value={form.sales_account_id} onChange={handleChange} className="p-2 border rounded" required>
            <option value="">Sales Account</option>
            {incomeAccounts.map((account) => (
              <option key={account.id} value={account.id}>{account.name}</option>
            ))}
          </select>
          <select name="cogs_account_id" value={form.cogs_account_id} onChange={handleChange} className="p-2 border rounded" required>
            <option value="">COGS Account</option>
            {expenseAccounts.map((account) => (
              <option key={account.id} value={account.id}>{account.name}</option>
            ))}
          </select>
        </div>

        <textarea
          name="description"
          value={form.description}
          onChange={handleChange}
          placeholder="Description"
          className="p-2 border rounded w-full mt-4"
          rows="3"
        />

        <button className="bg-emerald-700 text-white px-4 py-2 rounded mt-4">
          {editingItemId ? "Update Item" : "Create Item"}
        </button>
        {editingItemId ? (
          <button
            type="button"
            onClick={() => {
              setEditingItemId(null);
              setForm(initialForm);
              setError("");
            }}
            className="ml-3 bg-slate-200 text-slate-900 px-4 py-2 rounded mt-4"
          >
            Cancel
          </button>
        ) : null}
      </form>

      <table className="w-full bg-white rounded shadow">
        <thead className="bg-gray-200">
          <tr>
            <th className="p-2 text-left">SKU</th>
            <th className="p-2 text-left">Name</th>
            <th className="p-2 text-left">Type</th>
            <th className="p-2 text-left">Unit</th>
            <th className="p-2 text-left">Stock</th>
            <th className="p-2 text-left">Sales Price</th>
            <th className="p-2 text-left">GST %</th>
            <th className="p-2 text-left">Purchase Price</th>
            <th className="p-2 text-left">Status</th>
            <th className="p-2 text-left">Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-t">
              <td className="p-2">{item.sku}</td>
              <td className="p-2">{item.name}</td>
              <td className="p-2">{item.item_type}</td>
              <td className="p-2">{item.unit}</td>
              <td className="p-2">{item.stock_on_hand}</td>
              <td className="p-2">Rs {item.sales_price}</td>
              <td className="p-2">{item.gst_rate}%</td>
              <td className="p-2">Rs {item.purchase_price}</td>
              <td className="p-2">{item.is_active ? "Active" : "Inactive"}</td>
              <td className="p-2 space-x-3">
                <button
                  type="button"
                  onClick={() => handleEdit(item)}
                  className="text-blue-600"
                >
                  Modify
                </button>
                {item.is_active ? (
                  <button
                    type="button"
                    onClick={() => handleDeactivate(item.id)}
                    className="text-red-600"
                  >
                    Deactivate
                  </button>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
