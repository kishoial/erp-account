import { useEffect, useMemo, useState } from "react";
import InventoryBillModal, { printInventoryBill } from "../components/InventoryBillModal";

const today = new Date().toISOString().split("T")[0];

const initialLine = {
  item_id: "",
  quantity: "1",
  description: "",
};

const initialCloseForm = {
  cash_account_id: "",
  card_account_id: "",
  receivable_account_id: "",
  description: "",
};

const initialReceiptForm = {
  sale_id: "",
  payment_account_id: "",
  receipt_date: today,
  amount: "",
  reference: "",
  notes: "",
};

export default function InventorySales() {
  const [businessDate, setBusinessDate] = useState(today);
  const [sales, setSales] = useState([]);
  const [items, setItems] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [closeAccounts, setCloseAccounts] = useState([]);
  const [creditSales, setCreditSales] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [daybook, setDaybook] = useState(null);
  const [selectedSale, setSelectedSale] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saleForm, setSaleForm] = useState({
    sale_date: today,
    payment_mode: "cash",
    customer_id: "",
    reference: "",
    notes: "",
    items: [initialLine],
  });
  const [closeForm, setCloseForm] = useState(initialCloseForm);
  const [receiptForm, setReceiptForm] = useState(initialReceiptForm);

  const companyId = localStorage.getItem("company_id");
  const token = localStorage.getItem("token");

  const getPreparedLines = () =>
    saleForm.items.filter(
      (line) =>
        String(line.item_id || "").trim(),
    );

  const loadSalesData = async () => {
    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      setSales([]);
      setItems([]);
      setCustomers([]);
      setCloseAccounts([]);
      setCreditSales([]);
      setReceipts([]);
      setDaybook(null);
      return;
    }

    const res = await fetch(
      `http://localhost:8000/api/inventory/sales/?company_id=${companyId}&business_date=${businessDate}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.detail || "Unable to load inventory sales.");
      return;
    }

    setError("");
    setSales(Array.isArray(data.sales) ? data.sales : []);
    setItems(Array.isArray(data.items) ? data.items : []);
    setCustomers(Array.isArray(data.customers) ? data.customers : []);
    setCloseAccounts(Array.isArray(data.close_accounts) ? data.close_accounts : []);
    setCreditSales(Array.isArray(data.credit_sales) ? data.credit_sales : []);
    setReceipts(Array.isArray(data.receipts) ? data.receipts : []);
    setDaybook(data.daybook || null);
    const defaults = data.close_defaults || {};
    setCloseForm((current) => ({
      cash_account_id: current.cash_account_id || String(defaults.cash_account_id || ""),
      card_account_id: current.card_account_id || String(defaults.card_account_id || ""),
      receivable_account_id:
        current.receivable_account_id || String(defaults.receivable_account_id || ""),
      description: current.description || "",
    }));
    setReceiptForm((current) => ({
      ...current,
      payment_account_id: current.payment_account_id || String(defaults.cash_account_id || ""),
      receipt_date: businessDate,
    }));
  };

  useEffect(() => {
    loadSalesData();
  }, [businessDate]);

  const linePreview = useMemo(() => {
    return getPreparedLines().reduce(
      (totals, line) => {
        const qty = Number(line.quantity || 0);
        const selectedItem = items.find((entry) => String(entry.id) === String(line.item_id));
        const rate = Number(selectedItem?.sales_price || 0);
        const taxRate = Number(selectedItem?.gst_rate || 0);
        const subtotal = qty * rate;
        const tax = subtotal * (taxRate / 100);
        return {
          subtotal: totals.subtotal + subtotal,
          tax: totals.tax + tax,
          total: totals.total + subtotal + tax,
        };
      },
      { subtotal: 0, tax: 0, total: 0 },
    );
  }, [saleForm.items, items]);

  const validateSaleForm = () => {
    if (!companyId || companyId === "null") {
      return "Select a company first.";
    }
    if (daybook?.status === "posted") {
      return "This business date is already closed and posted to accounting.";
    }
    if (saleForm.payment_mode === "credit" && !saleForm.customer_id) {
      return "Select a customer for credit sales.";
    }

    const preparedLines = getPreparedLines();
    if (!preparedLines.length) {
      return "Add at least one item line.";
    }

    for (let index = 0; index < preparedLines.length; index += 1) {
      const line = preparedLines[index];
      const item = items.find((entry) => String(entry.id) === String(line.item_id));
      const quantity = Number(line.quantity || 0);

      if (!line.item_id || !item) {
        return `Line ${index + 1}: select an item.`;
      }
      if (!Number.isInteger(quantity) || quantity <= 0) {
        return `Line ${index + 1}: quantity must be a whole number greater than zero.`;
      }
      if (quantity > Number(item.stock_on_hand || 0)) {
        return `Line ${index + 1}: not enough stock for ${item.sku} - ${item.name}.`;
      }
    }

    if (saleForm.payment_mode === "credit") {
      const customer = customers.find(
        (entry) => String(entry.id) === String(saleForm.customer_id),
      );
      if (customer?.credit_snapshot?.is_credit_hold) {
        return customer.credit_snapshot.hold_reason || "Customer is on credit hold.";
      }
    }

    return "";
  };

  const handleSaleFieldChange = (event) => {
    const { name, value } = event.target;
    setSaleForm((current) => ({
      ...current,
      [name]: value,
      ...(name === "payment_mode" && value !== "credit" ? { customer_id: "" } : {}),
    }));
  };

  const handleLineChange = (index, field, value) => {
    setSaleForm((current) => ({
      ...current,
      items: current.items.map((line, lineIndex) =>
        lineIndex === index ? { ...line, [field]: value } : line,
      ),
    }));
  };

  const addLine = () => {
    setSaleForm((current) => ({
      ...current,
      items: [...current.items, initialLine],
    }));
  };

  const removeLine = (index) => {
    setSaleForm((current) => ({
      ...current,
      items: current.items.filter((_, lineIndex) => lineIndex !== index),
    }));
  };

  const handleSubmitSale = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    const validationError = validateSaleForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    const preparedLines = getPreparedLines();

    const res = await fetch("http://localhost:8000/api/inventory/sales/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...saleForm,
        items: preparedLines,
        business_date: businessDate,
        company_id: companyId,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.detail || "Unable to record inventory sale.");
      return;
    }

    setMessage(data.message || "Inventory sale recorded.");
    setSaleForm({
      sale_date: businessDate,
      payment_mode: "cash",
      customer_id: "",
      reference: "",
      notes: "",
      items: [initialLine],
    });
    await loadSalesData();
  };

  const handleCloseFieldChange = (event) => {
    const { name, value } = event.target;
    setCloseForm((current) => ({ ...current, [name]: value }));
  };

  const handleReceiptFieldChange = (event) => {
    const { name, value } = event.target;
    setReceiptForm((current) => ({ ...current, [name]: value }));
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

    setMessage(data.message || "Daybook posted.");
    setDaybook(data.daybook || null);
    await loadSalesData();
  };

  const handleReceiptSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    const res = await fetch("http://localhost:8000/api/inventory/sale-receipts/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...receiptForm,
        company_id: companyId,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.detail || "Unable to record inventory receipt.");
      return;
    }

    setMessage(data.message || "Inventory receipt recorded.");
    setReceiptForm((current) => ({
      ...initialReceiptForm,
      payment_account_id: current.payment_account_id,
      receipt_date: businessDate,
    }));
    await loadSalesData();
  };

  const handleCancelSale = async (saleId) => {
    setError("");
    setMessage("");

    const res = await fetch(`http://localhost:8000/api/inventory/sales/${saleId}/cancel/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ company_id: companyId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.detail || "Unable to cancel sale.");
      return;
    }

    setMessage(data.message || "Sale cancelled.");
    await loadSalesData();
  };

  const handleReverseReceipt = async (receiptId) => {
    setError("");
    setMessage("");

    const res = await fetch(`http://localhost:8000/api/inventory/sale-receipts/${receiptId}/reverse/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        company_id: companyId,
        reversal_date: businessDate,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.detail || "Unable to reverse receipt.");
      return;
    }

    setMessage(data.message || "Receipt reversed.");
    await loadSalesData();
  };

  const saleValidationError = validateSaleForm();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Direct Sales Daybook</h1>
          <p className="text-sm text-slate-600">
            Record counter bills through the day, then push one summarized journal to accounting.
          </p>
        </div>
        <div className="w-full md:w-60">
          <label className="mb-1 block text-sm font-medium text-slate-700">Business Date</label>
          <input
            type="date"
            value={businessDate}
            onChange={(event) => setBusinessDate(event.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2"
          />
        </div>
      </div>

      {error ? <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}
      {message ? <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div> : null}

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <form onSubmit={handleSubmitSale} className="rounded-3xl bg-white p-5 shadow">
          <h2 className="text-lg font-bold text-slate-900">Record Sale</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Sale Date</label>
              <input
                type="date"
                name="sale_date"
                value={saleForm.sale_date}
                onChange={handleSaleFieldChange}
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Payment Mode</label>
              <select
                name="payment_mode"
                value={saleForm.payment_mode}
                onChange={handleSaleFieldChange}
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              >
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="credit">Credit Customer</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Reference</label>
              <input
                name="reference"
                value={saleForm.reference}
                onChange={handleSaleFieldChange}
                placeholder="POS / card slip / bill ref"
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Customer</label>
              <select
                name="customer_id"
                value={saleForm.customer_id}
                onChange={handleSaleFieldChange}
                disabled={saleForm.payment_mode !== "credit"}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 disabled:bg-slate-100"
              >
                <option value="">Select customer</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                    {customer.credit_snapshot?.is_credit_hold ? " [Restricted]" : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {saleForm.items.map((line, index) => {
              const item = items.find((entry) => String(entry.id) === String(line.item_id));
              return (
                <div key={`${index}-${line.item_id}`} className="rounded-2xl border border-slate-200 p-4">
                  <div className="grid gap-3 md:grid-cols-5">
                    <select
                      value={line.item_id}
                      onChange={(event) => {
                        const selectedItem = items.find((entry) => String(entry.id) === event.target.value);
                        handleLineChange(index, "item_id", event.target.value);
                        if (selectedItem) {
                          handleLineChange(index, "description", selectedItem.name);
                        }
                      }}
                      className="rounded-xl border border-slate-300 px-3 py-2 md:col-span-2"
                      required
                    >
                      <option value="">Select item</option>
                      {items.map((entry) => (
                        <option key={entry.id} value={entry.id}>
                          {entry.sku} - {entry.name} ({entry.stock_on_hand})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="1"
                      min="1"
                      value={line.quantity}
                      onChange={(event) => handleLineChange(index, "quantity", event.target.value)}
                      placeholder="Qty"
                      className="rounded-xl border border-slate-300 px-3 py-2"
                      required
                    />
                    <input
                      type="text"
                      value={item ? `Rs ${item.sales_price}` : ""}
                      placeholder="Unit price"
                      className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2"
                      readOnly
                    />
                    <input
                      type="text"
                      value={item ? `${item.gst_rate}%` : ""}
                      placeholder="GST %"
                      className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2"
                      readOnly
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <input
                      value={line.description}
                      onChange={(event) => handleLineChange(index, "description", event.target.value)}
                      placeholder="Description"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2"
                    />
                    {saleForm.items.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => removeLine(index)}
                        className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700"
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                  {item ? (
                    <p className="mt-2 text-xs text-slate-500">
                      Stock on hand: {item.stock_on_hand} {item.unit} | Price: Rs {item.sales_price} | GST: {item.gst_rate}%
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between">
            <button
              type="button"
              onClick={addLine}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Add Line
            </button>
            <div className="text-right text-sm text-slate-600">
              <div>Subtotal: Rs {linePreview.subtotal.toFixed(2)}</div>
              <div>GST: Rs {linePreview.tax.toFixed(2)}</div>
              <div className="font-semibold text-slate-900">Total: Rs {linePreview.total.toFixed(2)}</div>
            </div>
          </div>

          <textarea
            name="notes"
            value={saleForm.notes}
            onChange={handleSaleFieldChange}
            placeholder="Notes"
            className="mt-4 w-full rounded-xl border border-slate-300 px-3 py-2"
            rows="3"
          />

          <button
            className="mt-4 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
            disabled={Boolean(saleValidationError)}
            title={saleValidationError || "Record Sale"}
          >
            Record Sale
          </button>
          {saleValidationError ? (
            <p className="mt-3 text-sm text-amber-700">{saleValidationError}</p>
          ) : null}
        </form>

        <div className="space-y-6">
          <div className="rounded-3xl bg-white p-5 shadow">
            <h2 className="text-lg font-bold text-slate-900">Daybook Summary</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl bg-slate-50 p-3">Cash: Rs {Number(daybook?.cash_total || 0).toFixed(2)}</div>
              <div className="rounded-2xl bg-slate-50 p-3">Card: Rs {Number(daybook?.card_total || 0).toFixed(2)}</div>
              <div className="rounded-2xl bg-slate-50 p-3">Credit: Rs {Number(daybook?.credit_total || 0).toFixed(2)}</div>
              <div className="rounded-2xl bg-slate-50 p-3">Sales: Rs {Number(daybook?.total_amount || 0).toFixed(2)}</div>
              <div className="rounded-2xl bg-slate-50 p-3">CGST: Rs {Number(daybook?.cgst_amount || 0).toFixed(2)}</div>
              <div className="rounded-2xl bg-slate-50 p-3">SGST: Rs {Number(daybook?.sgst_amount || 0).toFixed(2)}</div>
              <div className="rounded-2xl bg-slate-50 p-3">IGST: Rs {Number(daybook?.igst_amount || 0).toFixed(2)}</div>
              <div className="rounded-2xl bg-slate-50 p-3">COGS: Rs {Number(daybook?.cogs_total || 0).toFixed(2)}</div>
            </div>
            <p className="mt-4 text-sm text-slate-600">
              Daybook: <span className="font-semibold text-slate-900">{daybook?.daybook_number || "-"}</span>
            </p>
            <p className="mt-2 text-sm text-slate-600">
              Status: <span className="font-semibold text-slate-900">{daybook?.status || "open"}</span>
              {daybook?.journal_number ? ` | Journal: ${daybook.journal_number}` : ""}
            </p>
          </div>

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
              Daybook journal number will be generated automatically when the day is posted.
            </p>
            <button
              className="mt-4 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
              disabled={daybook?.status === "posted" || sales.length === 0}
            >
              {daybook?.status === "posted" ? "Already Posted" : "Close Daybook"}
            </button>
          </form>

          <form onSubmit={handleReceiptSubmit} className="rounded-3xl bg-white p-5 shadow">
            <h2 className="text-lg font-bold text-slate-900">Credit Receipt</h2>
            <div className="mt-4 grid gap-4">
              <select
                name="sale_id"
                value={receiptForm.sale_id}
                onChange={handleReceiptFieldChange}
                className="rounded-xl border border-slate-300 px-3 py-2"
                required
              >
                <option value="">Select credit bill</option>
                {creditSales.map((sale) => (
                  <option key={sale.id} value={sale.id}>
                    {sale.sale_number} - {sale.customer_name || "Customer"} - Rs {sale.balance}
                  </option>
                ))}
              </select>
              <select
                name="payment_account_id"
                value={receiptForm.payment_account_id}
                onChange={handleReceiptFieldChange}
                className="rounded-xl border border-slate-300 px-3 py-2"
                required
              >
                <option value="">Receipt account</option>
                {closeAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.code} - {account.name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                name="receipt_date"
                value={receiptForm.receipt_date}
                onChange={handleReceiptFieldChange}
                className="rounded-xl border border-slate-300 px-3 py-2"
                required
              />
              <input
                type="number"
                step="0.01"
                name="amount"
                value={receiptForm.amount}
                onChange={handleReceiptFieldChange}
                placeholder="Receipt amount"
                className="rounded-xl border border-slate-300 px-3 py-2"
                required
              />
              <input
                name="reference"
                value={receiptForm.reference}
                onChange={handleReceiptFieldChange}
                placeholder="Reference"
                className="rounded-xl border border-slate-300 px-3 py-2"
              />
              <textarea
                name="notes"
                value={receiptForm.notes}
                onChange={handleReceiptFieldChange}
                placeholder="Notes"
                className="rounded-xl border border-slate-300 px-3 py-2"
                rows="3"
              />
            </div>
            <button
              className="mt-4 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
              disabled={!creditSales.length}
            >
              Record Receipt
            </button>
          </form>
        </div>
      </div>

      <div className="rounded-3xl bg-white p-5 shadow">
        <h2 className="text-lg font-bold text-slate-900">Bills for {businessDate}</h2>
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
                <th className="px-3 py-2">Received</th>
                <th className="px-3 py-2">Balance</th>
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
                    <td className="px-3 py-2">Rs {sale.subtotal}</td>
                    <td className="px-3 py-2">Rs {sale.tax_amount}</td>
                    <td className="px-3 py-2">Rs {sale.total_amount}</td>
                    <td className="px-3 py-2">Rs {sale.total_received}</td>
                    <td className="px-3 py-2">Rs {sale.balance}</td>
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
                        className="mr-3 text-emerald-700"
                      >
                        Print
                      </button>
                      {sale.can_cancel ? (
                        <button
                          type="button"
                          onClick={() => handleCancelSale(sale.id)}
                          className="text-red-600"
                        >
                          Cancel
                        </button>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="px-3 py-4 text-slate-500" colSpan="10">
                    No bills recorded for this business date.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <InventoryBillModal sale={selectedSale} onClose={() => setSelectedSale(null)} />

      <div className="rounded-3xl bg-white p-5 shadow">
        <h2 className="text-lg font-bold text-slate-900">Credit Receipts for {businessDate}</h2>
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
                <th className="px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {receipts.length ? (
                receipts.map((receipt) => (
                  <tr key={receipt.id} className="border-b border-slate-100">
                    <td className="px-3 py-2 font-medium text-slate-900">{receipt.sale_number}</td>
                    <td className="px-3 py-2">{receipt.customer_name || "-"}</td>
                    <td className="px-3 py-2">{receipt.receipt_date}</td>
                    <td className="px-3 py-2">{receipt.payment_account}</td>
                    <td className="px-3 py-2">Rs {receipt.amount}</td>
                    <td className="px-3 py-2">{receipt.journal_number || "-"}</td>
                    <td className="px-3 py-2 capitalize">{receipt.status}</td>
                    <td className="px-3 py-2">
                      {receipt.can_reverse ? (
                        <button
                          type="button"
                          onClick={() => handleReverseReceipt(receipt.id)}
                          className="text-red-600"
                        >
                          Reverse
                        </button>
                      ) : (
                        <span className="text-slate-400">{receipt.reversal_journal_number || "-"}</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="px-3 py-4 text-slate-500" colSpan="8">
                    No credit receipts recorded for this date.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
