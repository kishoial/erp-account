import { useEffect, useState } from "react";

const today = new Date().toISOString().split("T")[0];

const initialForm = {
  source_type: "invoice",
  invoice_id: "",
  adjustment_note_id: "",
  amendment_number: "",
  amendment_date: today,
  revised_document_number: "",
  reason: "",
  taxable_value_delta: "",
  cgst_delta: "",
  sgst_delta: "",
  igst_delta: "",
  ugst_delta: "",
};

export default function GstAmendments() {
  const [amendments, setAmendments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [notes, setNotes] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");

  const loadData = () => {
    const token = localStorage.getItem("token");
    const companyId = localStorage.getItem("company_id");

    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      setAmendments([]);
      setInvoices([]);
      setNotes([]);
      return;
    }

    setError("");
    const headers = { Authorization: `Bearer ${token}` };

    fetch(`http://localhost:8000/api/invoices/amendments/?company_id=${companyId}`, { headers })
      .then((res) => res.json())
      .then((data) => setAmendments(Array.isArray(data) ? data : []));

    fetch(`http://localhost:8000/api/invoices/?company_id=${companyId}`, { headers })
      .then((res) => res.json())
      .then((data) => setInvoices(Array.isArray(data) ? data : []));

    Promise.all([
      fetch(`http://localhost:8000/api/invoices/notes/?company_id=${companyId}&type=credit`, { headers }).then((res) => res.json()),
      fetch(`http://localhost:8000/api/invoices/notes/?company_id=${companyId}&type=debit`, { headers }).then((res) => res.json()),
    ]).then(([creditNotes, debitNotes]) => {
      const merged = []
        .concat(Array.isArray(creditNotes) ? creditNotes : [])
        .concat(Array.isArray(debitNotes) ? debitNotes : []);
      setNotes(merged);
    });
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === "source_type"
        ? {
            invoice_id: "",
            adjustment_note_id: "",
          }
        : {}),
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const companyId = localStorage.getItem("company_id");

    const payload = {
      ...form,
      company_id: companyId,
    };

    const res = await fetch("http://localhost:8000/api/invoices/amendments/create/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.detail || "Unable to record GST amendment.");
      return;
    }

    setForm(initialForm);
    setError("");
    loadData();
  };

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">GST Amendments</h1>
      {error ? <p className="text-red-600 mb-4">{error}</p> : null}

      <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <select
            name="source_type"
            value={form.source_type}
            onChange={handleChange}
            className="p-2 border rounded"
          >
            <option value="invoice">Invoice</option>
            <option value="adjustment_note">Adjustment Note</option>
          </select>

          {form.source_type === "invoice" ? (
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
                  {invoice.invoice_number}
                </option>
              ))}
            </select>
          ) : (
            <select
              name="adjustment_note_id"
              value={form.adjustment_note_id}
              onChange={handleChange}
              className="p-2 border rounded"
              required
            >
              <option value="">Select Adjustment Note</option>
              {notes.map((note) => (
                <option key={note.id} value={note.id}>
                  {note.note_number}
                </option>
              ))}
            </select>
          )}

          <input
            name="amendment_number"
            value={form.amendment_number}
            onChange={handleChange}
            placeholder="Amendment Number"
            className="p-2 border rounded"
            required
          />

          <input
            name="amendment_date"
            type="date"
            value={form.amendment_date}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          />
          <input
            name="revised_document_number"
            value={form.revised_document_number}
            onChange={handleChange}
            placeholder="Revised Document Number"
            className="p-2 border rounded"
          />
          <input
            name="taxable_value_delta"
            value={form.taxable_value_delta}
            onChange={handleChange}
            type="number"
            step="0.01"
            placeholder="Taxable Delta"
            className="p-2 border rounded"
          />
          <input
            name="cgst_delta"
            value={form.cgst_delta}
            onChange={handleChange}
            type="number"
            step="0.01"
            placeholder="CGST Delta"
            className="p-2 border rounded"
          />
          <input
            name="sgst_delta"
            value={form.sgst_delta}
            onChange={handleChange}
            type="number"
            step="0.01"
            placeholder="SGST Delta"
            className="p-2 border rounded"
          />
          <input
            name="igst_delta"
            value={form.igst_delta}
            onChange={handleChange}
            type="number"
            step="0.01"
            placeholder="IGST Delta"
            className="p-2 border rounded"
          />
          <input
            name="ugst_delta"
            value={form.ugst_delta}
            onChange={handleChange}
            type="number"
            step="0.01"
            placeholder="UGST Delta"
            className="p-2 border rounded"
          />
        </div>

        <textarea
          name="reason"
          value={form.reason}
          onChange={handleChange}
          placeholder="Reason"
          className="p-2 border rounded w-full mt-4"
          rows="3"
        />

        <button className="bg-blue-600 text-white px-4 py-2 rounded mt-4">
          Record GST Amendment
        </button>
      </form>

      <table className="w-full bg-white rounded shadow">
        <thead className="bg-gray-200">
          <tr>
            <th className="p-2 text-left">Amendment</th>
            <th className="p-2 text-left">Date</th>
            <th className="p-2 text-left">Source</th>
            <th className="p-2 text-left">Original Period</th>
            <th className="p-2 text-left">Taxable Delta</th>
            <th className="p-2 text-left">Tax Deltas</th>
          </tr>
        </thead>
        <tbody>
          {amendments.map((amendment) => (
            <tr key={amendment.id} className="border-t">
              <td className="p-2">{amendment.amendment_number}</td>
              <td className="p-2">{amendment.amendment_date}</td>
              <td className="p-2">
                {amendment.source_type} / {amendment.source_number || "-"}
              </td>
              <td className="p-2">
                {amendment.original_period_month}/{amendment.original_period_year}
              </td>
              <td className="p-2">Rs {amendment.taxable_value_delta}</td>
              <td className="p-2">
                C {amendment.cgst_delta} | S {amendment.sgst_delta} | I {amendment.igst_delta} | U {amendment.ugst_delta}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
