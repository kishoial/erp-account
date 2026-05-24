import { useEffect, useState } from "react";

const today = new Date().toISOString().split("T")[0];

const initialBillForm = {
  vendor_id: "",
  bill_date: today,
  place_of_supply: "",
  is_inventory_purchase: false,
  inventory_item_id: "",
  quantity: "",
  unit_cost: "",
  expense_account_id: "",
  payable_account_id: "",
  total_amount: "",
  tax_rate: 18,
  is_reverse_charge: false,
};

const initialReturnForm = {
  bill_id: "",
  return_date: today,
  quantity: "",
  supplier_credit_note_number: "",
  notes: "",
};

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

function formatMoney(value) {
  return Number(value || 0).toFixed(2);
}

function formatBalance(value) {
  const amount = Number(value || 0);
  if (amount < 0) {
    return `Cr Rs ${Math.abs(amount).toFixed(2)}`;
  }
  return `Rs ${amount.toFixed(2)}`;
}

export default function VendorBills() {
  const [vendors, setVendors] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [bills, setBills] = useState([]);
  const [supplierReturns, setSupplierReturns] = useState([]);
  const [billForm, setBillForm] = useState(initialBillForm);
  const [returnForm, setReturnForm] = useState(initialReturnForm);
  const [billMessage, setBillMessage] = useState("");
  const [billError, setBillError] = useState("");
  const [returnMessage, setReturnMessage] = useState("");
  const [returnError, setReturnError] = useState("");

  const companyId = localStorage.getItem("company_id");
  const token = localStorage.getItem("token");

  const loadPageData = () => {
    if (!companyId || companyId === "null") {
      setBillError("Select a company first.");
      setReturnError("");
      setVendors([]);
      setAccounts([]);
      setInventoryItems([]);
      setBills([]);
      setSupplierReturns([]);
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    fetch(`http://localhost:8000/api/vendors/?company_id=${companyId}`, { headers })
      .then((res) => res.json())
      .then((data) => setVendors(Array.isArray(data) ? data : []));

    fetch(`http://localhost:8000/api/accounts/?company_id=${companyId}`, { headers })
      .then((res) => res.json())
      .then((data) => setAccounts(Array.isArray(data) ? data : []));

    fetch(`http://localhost:8000/api/inventory/items/?company_id=${companyId}`, { headers })
      .then((res) => res.json())
      .then((data) =>
        setInventoryItems(
          Array.isArray(data)
            ? data.filter((item) => item.item_type === "goods" && item.is_active)
            : [],
        ),
      );

    fetch(`http://localhost:8000/api/vendors/bills/?company_id=${companyId}&page_size=200`, { headers })
      .then((res) => res.json())
      .then((data) => {
        setBillError("");
        setBills(Array.isArray(data) ? data : Array.isArray(data.rows) ? data.rows : []);
      });

    fetch(`http://localhost:8000/api/vendors/returns/?company_id=${companyId}&page_size=200`, { headers })
      .then((res) => res.json())
      .then((data) => setSupplierReturns(Array.isArray(data) ? data : Array.isArray(data.rows) ? data.rows : []));
  };

  useEffect(() => {
    loadPageData();
    // `loadPageData` intentionally reads live auth/company context.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId, token]);

  const handleBillChange = (event) => {
    const { name, value, type, checked } = event.target;
    setBillForm((current) => {
      const nextValue = type === "checkbox" ? checked : value;
      const nextState = {
        ...current,
        [name]: nextValue,
      };

      if (name === "is_inventory_purchase") {
        if (checked) {
          nextState.expense_account_id = "";
          nextState.total_amount = "";
        } else {
          nextState.inventory_item_id = "";
          nextState.quantity = "";
          nextState.unit_cost = "";
        }
      }

      return nextState;
    });
  };

  const handleReturnChange = (event) => {
    const { name, value } = event.target;
    setReturnForm((current) => ({ ...current, [name]: value }));
  };

  const selectedVendor = vendors.find((vendor) => String(vendor.id) === String(billForm.vendor_id));
  const selectedInventoryItem = inventoryItems.find(
    (item) => String(item.id) === String(billForm.inventory_item_id),
  );
  const selectedReturnBill = bills.find((bill) => String(bill.id) === String(returnForm.bill_id));

  const isInventoryPurchase = Boolean(billForm.is_inventory_purchase);
  const expenseAccounts = accounts.filter((account) => account.type === "expense");
  const payableAccounts = accounts.filter((account) => account.type === "liability");
  const inventoryQuantity = Number(billForm.quantity || 0);
  const inventoryUnitCost = Number(billForm.unit_cost || 0);
  const taxableAmount = isInventoryPurchase
    ? inventoryQuantity * inventoryUnitCost
    : Number(billForm.total_amount || 0);
  const taxRate = Number(billForm.tax_rate || 0);
  const tax = (taxableAmount * taxRate) / 100;
  const grandTotal = taxableAmount + tax;

  const companyState = String(localStorage.getItem("selected_company_state") || "").trim().toLowerCase();
  const placeOfSupply = String(billForm.place_of_supply || selectedVendor?.state || "").trim();
  const normalizedPlace = placeOfSupply.toLowerCase();
  const sameState = companyState && normalizedPlace && companyState === normalizedPlace;
  const isUnionTerritory = unionTerritories.has(companyState);

  const returnQuantity = Number(returnForm.quantity || 0);
  const returnUnitCost = Number(selectedReturnBill?.unit_cost || 0);
  const returnTaxRate = Number(selectedReturnBill?.tax_rate || 0);
  const returnTaxableAmount = returnQuantity * returnUnitCost;
  const returnTaxAmount = (returnTaxableAmount * returnTaxRate) / 100;
  const returnGrandTotal = returnTaxableAmount + returnTaxAmount;

  const returnableBills = bills.filter((bill) => bill.can_return_inventory);

  const startReturnForBill = (bill) => {
    setReturnForm({
      bill_id: String(bill.id),
      return_date: today,
      quantity: "",
      supplier_credit_note_number: "",
      notes: "",
    });
    setReturnError("");
    setReturnMessage("");
  };

  const handleBillSubmit = async (event) => {
    event.preventDefault();
    setBillMessage("");
    setBillError("");

    if (!companyId || companyId === "null") {
      setBillError("Select a company first.");
      return;
    }

    const response = await fetch("http://localhost:8000/api/vendors/bills/create/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...billForm,
        company_id: companyId,
        total_amount: Number(taxableAmount || 0),
        tax_rate: Number(billForm.tax_rate || 0),
        quantity: isInventoryPurchase ? Number(billForm.quantity || 0) : "",
        unit_cost: isInventoryPurchase ? Number(billForm.unit_cost || 0) : "",
        expense_account_id: isInventoryPurchase ? "" : billForm.expense_account_id,
        place_of_supply: billForm.place_of_supply || selectedVendor?.state || "",
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      setBillError(data.detail || "Failed to create vendor bill.");
      return;
    }

    setBillMessage("Vendor bill created.");
    setBillForm(initialBillForm);
    loadPageData();
  };

  const handleReturnSubmit = async (event) => {
    event.preventDefault();
    setReturnMessage("");
    setReturnError("");

    if (!companyId || companyId === "null") {
      setReturnError("Select a company first.");
      return;
    }

    const response = await fetch("http://localhost:8000/api/vendors/returns/create/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...returnForm,
        company_id: companyId,
        quantity: Number(returnForm.quantity || 0),
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      setReturnError(data.detail || "Failed to record supplier return.");
      return;
    }

    setReturnMessage("Supplier return recorded.");
    setReturnForm(initialReturnForm);
    loadPageData();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Vendor Bills</h1>
        <p className="text-sm text-slate-600">
          Record purchase bills, track supplier returns, and keep stock and payable balances aligned.
        </p>
      </div>

      <div className="rounded-3xl bg-white p-5 shadow">
        <h2 className="text-lg font-bold text-slate-900">Create Vendor Bill</h2>
        <form onSubmit={handleBillSubmit} className="mt-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <select
              name="vendor_id"
              value={billForm.vendor_id}
              onChange={handleBillChange}
              className="rounded border p-2"
              required
            >
              <option value="">Select Vendor</option>
              {vendors.map((vendor) => (
                <option key={vendor.id} value={vendor.id}>
                  {vendor.name}
                </option>
              ))}
            </select>

            <input
              name="bill_date"
              type="date"
              value={billForm.bill_date}
              onChange={handleBillChange}
              className="rounded border p-2"
              required
            />

            <input
              name="place_of_supply"
              value={billForm.place_of_supply}
              onChange={handleBillChange}
              placeholder="Place of Supply"
              className="rounded border p-2"
            />

            {isInventoryPurchase ? (
              <>
                <select
                  name="inventory_item_id"
                  value={billForm.inventory_item_id}
                  onChange={handleBillChange}
                  className="rounded border p-2"
                  required
                >
                  <option value="">Select Inventory Item</option>
                  {inventoryItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.sku} - {item.name}
                    </option>
                  ))}
                </select>

                <input
                  name="quantity"
                  type="number"
                  step="1"
                  min="1"
                  value={billForm.quantity}
                  onChange={handleBillChange}
                  placeholder="Quantity"
                  className="rounded border p-2"
                  required
                />

                <input
                  name="unit_cost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={billForm.unit_cost}
                  onChange={handleBillChange}
                  placeholder="Unit Cost"
                  className="rounded border p-2"
                  required
                />
              </>
            ) : (
              <select
                name="expense_account_id"
                value={billForm.expense_account_id}
                onChange={handleBillChange}
                className="rounded border p-2"
                required
              >
                <option value="">Select Expense Account</option>
                {expenseAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
            )}

            <select
              name="payable_account_id"
              value={billForm.payable_account_id}
              onChange={handleBillChange}
              className="rounded border p-2"
              required
            >
              <option value="">Select Payable Account</option>
              {payableAccounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>

            <input
              name="total_amount"
              type="number"
              step="0.01"
              value={isInventoryPurchase ? (taxableAmount || "") : billForm.total_amount}
              onChange={handleBillChange}
              placeholder={isInventoryPurchase ? "Taxable Amount (auto)" : "Taxable Amount"}
              className="rounded border p-2"
              required={!isInventoryPurchase}
              readOnly={isInventoryPurchase}
            />

            <input
              name="tax_rate"
              type="number"
              step="0.01"
              value={billForm.tax_rate}
              onChange={handleBillChange}
              placeholder="Tax Rate %"
              className="rounded border p-2"
            />
          </div>

          <p className="mt-4 text-sm text-slate-500">
            Vendor bill number will be assigned automatically from the company financial-year sequence.
          </p>

          <label className="mt-4 flex items-center gap-2 text-sm font-medium text-slate-700">
            <input
              name="is_inventory_purchase"
              type="checkbox"
              checked={billForm.is_inventory_purchase}
              onChange={handleBillChange}
            />
            Inventory Purchase
          </label>

          <label className="mt-3 flex items-center gap-2 text-sm font-medium text-slate-700">
            <input
              name="is_reverse_charge"
              type="checkbox"
              checked={billForm.is_reverse_charge}
              onChange={handleBillChange}
            />
            Reverse Charge
          </label>

          <div className="mt-4 space-y-1">
            {isInventoryPurchase && selectedInventoryItem ? (
              <p className="text-sm text-slate-500">
                Inventory account from item: {selectedInventoryItem.inventory_account || "Not mapped"}
              </p>
            ) : null}
            <p>Taxable Value: Rs {formatMoney(taxableAmount)}</p>
            {sameState ? (
              isUnionTerritory ? (
                <>
                  <p>CGST ({(taxRate / 2).toFixed(2)}%): Rs {formatMoney(tax / 2)}</p>
                  <p>UGST ({(taxRate / 2).toFixed(2)}%): Rs {formatMoney(tax / 2)}</p>
                </>
              ) : (
                <>
                  <p>CGST ({(taxRate / 2).toFixed(2)}%): Rs {formatMoney(tax / 2)}</p>
                  <p>SGST ({(taxRate / 2).toFixed(2)}%): Rs {formatMoney(tax / 2)}</p>
                </>
              )
            ) : (
              <p>IGST ({taxRate.toFixed(2)}%): Rs {formatMoney(tax)}</p>
            )}
            <p className="font-bold">Total Bill Value: Rs {formatMoney(grandTotal)}</p>
          </div>

          {billError ? <p className="mt-3 text-red-600">{billError}</p> : null}
          {billMessage ? <p className="mt-3 text-green-600">{billMessage}</p> : null}

          <button className="mt-4 rounded bg-blue-600 px-4 py-2 text-white">Create Vendor Bill</button>
        </form>
      </div>

      <div className="rounded-3xl bg-white p-5 shadow">
        <h2 className="text-lg font-bold text-slate-900">Record Supplier Return</h2>
        <form onSubmit={handleReturnSubmit} className="mt-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <select
              name="bill_id"
              value={returnForm.bill_id}
              onChange={handleReturnChange}
              className="rounded border p-2"
              required
            >
              <option value="">Select Inventory Bill</option>
              {returnableBills.map((bill) => (
                <option key={bill.id} value={bill.id}>
                  {bill.bill_number} - {bill.vendor} - {bill.inventory_sku}
                </option>
              ))}
            </select>

            <input
              name="return_date"
              type="date"
              value={returnForm.return_date}
              onChange={handleReturnChange}
              className="rounded border p-2"
              required
            />

            <input
              name="quantity"
              type="number"
              step="1"
              min="1"
              value={returnForm.quantity}
              onChange={handleReturnChange}
              placeholder="Return Quantity"
              className="rounded border p-2"
              required
            />

            <input
              name="supplier_credit_note_number"
              value={returnForm.supplier_credit_note_number}
              onChange={handleReturnChange}
              placeholder="Supplier Credit Note No."
              className="rounded border p-2"
            />
          </div>

          <textarea
            name="notes"
            value={returnForm.notes}
            onChange={handleReturnChange}
            placeholder="Reason / notes"
            className="mt-4 w-full rounded border p-2"
            rows="3"
          />

          {selectedReturnBill ? (
            <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
              <p className="font-semibold text-slate-900">
                {selectedReturnBill.bill_number} | {selectedReturnBill.vendor}
              </p>
              <p className="mt-1">
                Item: {selectedReturnBill.inventory_sku} - {selectedReturnBill.inventory_item}
              </p>
              <p>Returnable Quantity: {selectedReturnBill.returnable_quantity}</p>
              <p>Returned So Far: {selectedReturnBill.returned_quantity}</p>
              <p>Unit Cost: Rs {formatMoney(selectedReturnBill.unit_cost)}</p>
              <p>Tax Rate: {formatMoney(selectedReturnBill.tax_rate)}%</p>
              <p className="mt-2">Return Taxable Value: Rs {formatMoney(returnTaxableAmount)}</p>
              <p>Return Tax: Rs {formatMoney(returnTaxAmount)}</p>
              <p className="font-semibold text-slate-900">Return Total: Rs {formatMoney(returnGrandTotal)}</p>
            </div>
          ) : null}

          {returnError ? <p className="mt-3 text-red-600">{returnError}</p> : null}
          {returnMessage ? <p className="mt-3 text-green-600">{returnMessage}</p> : null}

          <button className="mt-4 rounded bg-emerald-700 px-4 py-2 text-white">Record Supplier Return</button>
        </form>
      </div>

      <div className="rounded-3xl bg-white p-5 shadow">
        <h2 className="text-lg font-bold text-slate-900">Vendor Bills Register</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-600">
                <th className="p-2">Bill No</th>
                <th className="p-2">Date</th>
                <th className="p-2">Vendor</th>
                <th className="p-2">Type</th>
                <th className="p-2">Item</th>
                <th className="p-2">Qty</th>
                <th className="p-2">Returned</th>
                <th className="p-2">Taxable</th>
                <th className="p-2">Total</th>
                <th className="p-2">Returned Value</th>
                <th className="p-2">Outstanding</th>
                <th className="p-2">Status</th>
                <th className="p-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {bills.length ? (
                bills.map((bill) => (
                  <tr key={bill.id} className="border-b border-slate-100">
                    <td className="p-2">{bill.bill_number}</td>
                    <td className="p-2">{bill.bill_date}</td>
                    <td className="p-2">{bill.vendor}</td>
                    <td className="p-2">{bill.is_inventory_purchase ? "Inventory" : "Expense"}</td>
                    <td className="p-2">
                      {bill.inventory_sku ? `${bill.inventory_sku} - ${bill.inventory_item}` : "-"}
                    </td>
                    <td className="p-2">{bill.is_inventory_purchase ? bill.quantity : "-"}</td>
                    <td className="p-2">
                      {bill.is_inventory_purchase
                        ? `${bill.returned_quantity} / ${bill.quantity}`
                        : "-"}
                    </td>
                    <td className="p-2">Rs {formatMoney(bill.total_amount)}</td>
                    <td className="p-2">Rs {formatMoney(bill.total_with_tax)}</td>
                    <td className="p-2">Rs {formatMoney(bill.total_returned)}</td>
                    <td className="p-2">{formatBalance(bill.outstanding)}</td>
                    <td className="p-2">{bill.status}</td>
                    <td className="p-2">
                      {bill.can_return_inventory ? (
                        <button
                          type="button"
                          onClick={() => startReturnForBill(bill)}
                          className="rounded bg-slate-900 px-3 py-1 text-xs text-white"
                        >
                          Return
                        </button>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="p-4 text-slate-500" colSpan="13">
                    No vendor bills found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-3xl bg-white p-5 shadow">
        <h2 className="text-lg font-bold text-slate-900">Supplier Return Register</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-600">
                <th className="p-2">Return No</th>
                <th className="p-2">Date</th>
                <th className="p-2">Credit Note</th>
                <th className="p-2">Bill No</th>
                <th className="p-2">Vendor</th>
                <th className="p-2">Item</th>
                <th className="p-2">Qty</th>
                <th className="p-2">Taxable</th>
                <th className="p-2">Tax</th>
                <th className="p-2">Total</th>
                <th className="p-2">Stock Ref</th>
                <th className="p-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {supplierReturns.length ? (
                supplierReturns.map((supplierReturn) => (
                  <tr key={supplierReturn.id} className="border-b border-slate-100">
                    <td className="p-2">{supplierReturn.return_number}</td>
                    <td className="p-2">{supplierReturn.return_date}</td>
                    <td className="p-2">{supplierReturn.supplier_credit_note_number || "-"}</td>
                    <td className="p-2">{supplierReturn.bill_number}</td>
                    <td className="p-2">{supplierReturn.vendor}</td>
                    <td className="p-2">
                      {supplierReturn.inventory_sku} - {supplierReturn.inventory_item}
                    </td>
                    <td className="p-2">{supplierReturn.quantity}</td>
                    <td className="p-2">Rs {formatMoney(supplierReturn.total_amount)}</td>
                    <td className="p-2">Rs {formatMoney(supplierReturn.tax_amount)}</td>
                    <td className="p-2">Rs {formatMoney(supplierReturn.total_with_tax)}</td>
                    <td className="p-2">{supplierReturn.stock_reference || "-"}</td>
                    <td className="p-2">{supplierReturn.status}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="p-4 text-slate-500" colSpan="12">
                    No supplier returns found.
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
