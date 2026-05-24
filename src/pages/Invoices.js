import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [error, setError] = useState("");
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    const companyId = localStorage.getItem("company_id");
    if (!companyId || companyId === "null") {
      setInvoices([]);
      setError("Select a company first.");
      return;
    }

    fetch(`http://127.0.0.1:8000/api/invoices/?company_id=${companyId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.detail || "Failed to load invoices.");
        }
        return data;
      })
      .then((data) => {
        setInvoices(Array.isArray(data) ? data : []);
        setError("");
      })
      .catch((err) => {
        setInvoices([]);
        setError(err.message);
      });
  }, []);

  const handleDownload = async (invoice) => {
    setDownloadingId(invoice.id);
    setError("");

    try {
      const response = await fetch(
        `http://localhost:8000/api/invoices/pdf/${invoice.id}/`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      );

      if (!response.ok) {
        let detail = "Failed to download invoice.";
        const contentType = response.headers.get("content-type") || "";
        if (contentType.includes("application/json")) {
          const data = await response.json();
          detail = data.detail || detail;
        }
        throw new Error(detail);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `invoice_${invoice.invoice_number}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloadingId(null);
    }
  };

  const getStatusColor = (status) => {
    if (status === "paid") return "text-green-600";
    if (status === "partial") return "text-yellow-600";
    if (status === "posted") return "text-blue-600";
    return "text-gray-600";
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">Invoices</h1>
        <Link
          to="/create-invoice"
          className="app-button app-button-primary"
        >
          Create Invoice
        </Link>
      </div>

      {error ? <p className="mb-4 text-red-600">{error}</p> : null}

      <table className="w-full overflow-hidden rounded-2xl bg-white shadow">
        <thead className="bg-gray-200">
          <tr>
            <th className="p-3 text-left">Invoice No</th>
            <th className="p-3 text-left">Customer</th>
            <th className="p-3 text-left">Amount</th>
            <th className="p-3 text-left">Status</th>
            <th className="p-3 text-left">Action</th>
          </tr>
        </thead>

        <tbody>
          {invoices.map((inv) => (
            <tr key={inv.id} className="border-t">
              <td className="p-3">{inv.invoice_number}</td>
              <td className="p-3">{inv.customer}</td>
              <td className="p-3">Rs {inv.total}</td>
              <td className={`p-3 font-semibold ${getStatusColor(inv.status)}`}>
                {inv.status}
              </td>
              <td className="p-3">
                <button
                  type="button"
                  onClick={() => handleDownload(inv)}
                  className="font-semibold text-blue-600 hover:text-blue-800"
                  disabled={downloadingId === inv.id}
                >
                  {downloadingId === inv.id ? "Downloading..." : "Download PDF"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
