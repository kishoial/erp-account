function money(value) {
  return `Rs ${Number(value || 0).toFixed(2)}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function printInventoryBill(sale) {
  if (!sale) {
    return;
  }

  const rows = (sale.items || [])
    .map(
      (item, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>
            <strong>${escapeHtml(item.item_name || item.description || "Item")}</strong>
            ${item.description ? `<br><span>${escapeHtml(item.description)}</span>` : ""}
          </td>
          <td class="num">${escapeHtml(item.quantity)}</td>
          <td class="num">${money(item.unit_price)}</td>
          <td class="num">${escapeHtml(item.tax_rate)}%</td>
          <td class="num">${money(item.tax_amount)}</td>
          <td class="num">${money(item.line_total)}</td>
        </tr>
      `,
    )
    .join("");

  const html = `
    <!doctype html>
    <html>
      <head>
        <title>${escapeHtml(sale.sale_number || "Inventory Bill")}</title>
        <style>
          body { font-family: Arial, sans-serif; color: #0f172a; margin: 28px; }
          .header { display: flex; justify-content: space-between; gap: 24px; border-bottom: 2px solid #0f172a; padding-bottom: 16px; }
          h1 { margin: 0; font-size: 24px; }
          .muted { color: #64748b; font-size: 12px; }
          .section { margin-top: 18px; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 12px; }
          th, td { border: 1px solid #cbd5e1; padding: 8px; vertical-align: top; }
          th { background: #f1f5f9; text-align: left; }
          .num { text-align: right; }
          .totals { margin-left: auto; width: 320px; }
          .totals td { border: 0; border-bottom: 1px solid #e2e8f0; }
          .grand td { font-weight: 700; font-size: 14px; border-bottom: 2px solid #0f172a; }
          @media print { button { display: none; } body { margin: 18px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1>Inventory Sale Bill</h1>
            <div class="muted">Generated from inventory daybook</div>
          </div>
          <div>
            <div><strong>Bill:</strong> ${escapeHtml(sale.sale_number)}</div>
            <div><strong>Date:</strong> ${escapeHtml(sale.sale_date)}</div>
            <div><strong>Business Date:</strong> ${escapeHtml(sale.business_date)}</div>
            <div><strong>Payment:</strong> ${escapeHtml(sale.payment_mode)}</div>
            <div><strong>Status:</strong> ${escapeHtml(sale.status)}</div>
          </div>
        </div>

        <div class="section">
          <div><strong>Customer:</strong> ${escapeHtml(sale.customer_name || "Walk-in Customer")}</div>
          ${sale.reference ? `<div><strong>Reference:</strong> ${escapeHtml(sale.reference)}</div>` : ""}
          ${sale.notes ? `<div><strong>Notes:</strong> ${escapeHtml(sale.notes)}</div>` : ""}
        </div>

        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Item</th>
              <th class="num">Qty</th>
              <th class="num">Rate</th>
              <th class="num">GST</th>
              <th class="num">Tax</th>
              <th class="num">Total</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>

        <table class="totals">
          <tbody>
            <tr><td>Subtotal</td><td class="num">${money(sale.subtotal)}</td></tr>
            <tr><td>GST</td><td class="num">${money(sale.tax_amount)}</td></tr>
            <tr class="grand"><td>Total</td><td class="num">${money(sale.total_amount)}</td></tr>
            <tr><td>Received</td><td class="num">${money(sale.total_received)}</td></tr>
            <tr><td>Balance</td><td class="num">${money(sale.balance)}</td></tr>
          </tbody>
        </table>

        <script>
          window.onload = () => {
            window.print();
          };
        </script>
      </body>
    </html>
  `;

  const printWindow = window.open("", "_blank", "width=900,height=700");
  if (!printWindow) {
    return;
  }
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}

export default function InventoryBillModal({ sale, onClose }) {
  if (!sale) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-700">Inventory Bill</p>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900">{sale.sale_number}</h2>
            <p className="text-sm text-slate-600">
              {sale.sale_date} | {sale.payment_mode} | {sale.status}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => printInventoryBill(sale)}
              className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white"
            >
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Close
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 text-sm text-slate-700 md:grid-cols-2">
          <div>Customer: <span className="font-semibold text-slate-900">{sale.customer_name || "Walk-in Customer"}</span></div>
          <div>Business Date: <span className="font-semibold text-slate-900">{sale.business_date}</span></div>
          <div>Reference: <span className="font-semibold text-slate-900">{sale.reference || "-"}</span></div>
          <div>Status: <span className="font-semibold text-slate-900">{sale.status}</span></div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-600">
                <th className="px-3 py-2">Item</th>
                <th className="px-3 py-2 text-right">Qty</th>
                <th className="px-3 py-2 text-right">Rate</th>
                <th className="px-3 py-2 text-right">GST</th>
                <th className="px-3 py-2 text-right">Tax</th>
                <th className="px-3 py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {(sale.items || []).map((item) => (
                <tr key={item.id} className="border-b border-slate-100">
                  <td className="px-3 py-2">
                    <div className="font-medium text-slate-900">{item.item_name || item.description}</div>
                    <div className="text-xs text-slate-500">{item.description || "-"}</div>
                  </td>
                  <td className="px-3 py-2 text-right">{item.quantity}</td>
                  <td className="px-3 py-2 text-right">{money(item.unit_price)}</td>
                  <td className="px-3 py-2 text-right">{item.tax_rate}%</td>
                  <td className="px-3 py-2 text-right">{money(item.tax_amount)}</td>
                  <td className="px-3 py-2 text-right">{money(item.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 ml-auto max-w-sm rounded-2xl bg-slate-50 p-4 text-sm">
          <div className="flex justify-between py-1"><span>Subtotal</span><span>{money(sale.subtotal)}</span></div>
          <div className="flex justify-between py-1"><span>GST</span><span>{money(sale.tax_amount)}</span></div>
          <div className="flex justify-between border-t border-slate-200 py-2 text-base font-bold text-slate-900">
            <span>Total</span><span>{money(sale.total_amount)}</span>
          </div>
          <div className="flex justify-between py-1"><span>Received</span><span>{money(sale.total_received)}</span></div>
          <div className="flex justify-between py-1"><span>Balance</span><span>{money(sale.balance)}</span></div>
        </div>
      </div>
    </div>
  );
}
