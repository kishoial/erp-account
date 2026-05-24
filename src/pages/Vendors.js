import { useEffect, useState } from "react";

const initialForm = {
  name: "",
  email: "",
  phone: "",
  address: "",
  state: "",
  country: "India",
  gst_number: "",
  gst_registration_type: "registered",
  bank_name: "",
  bank_account_number: "",
  bank_ifsc: "",
  bank_branch: "",
};

export default function Vendors() {
  const [vendors, setVendors] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingVendorId, setEditingVendorId] = useState(null);

  const loadVendors = () => {
    const companyId = localStorage.getItem("company_id");
    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      setVendors([]);
      return;
    }

    fetch(`http://localhost:8000/api/vendors/?company_id=${companyId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        setError("");
        setVendors(Array.isArray(data) ? data : []);
      });
  };

  useEffect(() => {
    loadVendors();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const companyId = localStorage.getItem("company_id");
    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    const isEditing = Boolean(editingVendorId);
    const url = isEditing
      ? `http://localhost:8000/api/vendors/${editingVendorId}/`
      : "http://localhost:8000/api/vendors/create/";

    fetch(url, {
      method: isEditing ? "PUT" : "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({
        ...form,
        company_id: companyId,
      }),
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then((result) => {
        if (!result.ok) {
          setError(result.data?.detail || `Could not ${isEditing ? "update" : "add"} vendor.`);
          return;
        }
        setForm(initialForm);
        setEditingVendorId(null);
        loadVendors();
      })
      .catch(() => setError(`Could not ${isEditing ? "update" : "add"} vendor. Please try again.`))
      .finally(() => setIsSubmitting(false));
  };

  const startEdit = (vendor) => {
    setEditingVendorId(vendor.id);
    setError("");
    setForm({
      name: vendor.name || "",
      email: vendor.email || "",
      phone: vendor.phone || "",
      address: vendor.address || "",
      state: vendor.state || "",
      country: vendor.country || "India",
      gst_number: vendor.gst_number || "",
      gst_registration_type: vendor.gst_registration_type || "registered",
      bank_name: vendor.bank_name || "",
      bank_account_number: vendor.bank_account_number || "",
      bank_ifsc: vendor.bank_ifsc || "",
      bank_branch: vendor.bank_branch || "",
    });
  };

  const cancelEdit = () => {
    setEditingVendorId(null);
    setForm(initialForm);
    setError("");
  };

  const deleteVendor = (vendor) => {
    if (!window.confirm(`Delete vendor ${vendor.name}?`)) {
      return;
    }

    fetch(`http://localhost:8000/api/vendors/${vendor.id}/delete/`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then((result) => {
        if (!result.ok) {
          setError(result.data?.detail || "Could not delete vendor.");
          return;
        }
        if (editingVendorId === vendor.id) {
          cancelEdit();
        }
        loadVendors();
      })
      .catch(() => setError("Could not delete vendor. Please try again."));
  };

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Vendors</h1>

      <form
        onSubmit={handleSubmit}
        className="bg-white p-4 rounded shadow mb-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Vendor Name"
            className="p-2 border rounded"
            required
          />
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="Email"
            className="p-2 border rounded"
          />
          <input
            name="phone"
            value={form.phone}
            onChange={handleChange}
            placeholder="Phone"
            className="p-2 border rounded"
          />
          <input
            name="state"
            value={form.state}
            onChange={handleChange}
            placeholder="State"
            className="p-2 border rounded"
          />
          <input
            name="country"
            value={form.country}
            onChange={handleChange}
            placeholder="Country"
            className="p-2 border rounded"
          />
          <input
            name="gst_number"
            value={form.gst_number}
            onChange={handleChange}
            placeholder="GST Number"
            className="p-2 border rounded"
          />
          <select
            name="gst_registration_type"
            value={form.gst_registration_type}
            onChange={handleChange}
            className="p-2 border rounded"
          >
            <option value="registered">Registered</option>
            <option value="unregistered">Unregistered</option>
            <option value="composition">Composition</option>
            <option value="overseas">Overseas</option>
            <option value="sez">SEZ</option>
          </select>
          <input
            name="bank_name"
            value={form.bank_name}
            onChange={handleChange}
            placeholder="Bank Name"
            className="p-2 border rounded"
          />
          <input
            name="bank_account_number"
            value={form.bank_account_number}
            onChange={handleChange}
            placeholder="Account Number"
            className="p-2 border rounded"
          />
          <input
            name="bank_ifsc"
            value={form.bank_ifsc}
            onChange={handleChange}
            placeholder="IFSC Code"
            className="p-2 border rounded"
          />
          <input
            name="bank_branch"
            value={form.bank_branch}
            onChange={handleChange}
            placeholder="Branch"
            className="p-2 border rounded"
          />
        </div>

        <textarea
          name="address"
          value={form.address}
          onChange={handleChange}
          placeholder="Address"
          className="p-2 border rounded w-full mt-4"
          rows="3"
        />

        <button
          className="bg-blue-600 text-white px-4 py-2 rounded mt-4 disabled:bg-slate-400"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Checking GST..." : editingVendorId ? "Update Vendor" : "Add Vendor"}
        </button>
        {editingVendorId ? (
          <button
            type="button"
            className="bg-slate-200 text-slate-800 px-4 py-2 rounded mt-4 ml-2"
            onClick={cancelEdit}
            disabled={isSubmitting}
          >
            Cancel
          </button>
        ) : null}
      </form>

      {error ? <p className="text-red-600 mb-4">{error}</p> : null}

      <table className="w-full bg-white shadow rounded">
        <thead className="bg-gray-200">
          <tr>
            <th className="p-2 text-left">Name</th>
            <th className="p-2 text-left">State</th>
            <th className="p-2 text-left">GST</th>
            <th className="p-2 text-left">GST Status</th>
            <th className="p-2 text-left">GST Type</th>
            <th className="p-2 text-left">Email</th>
            <th className="p-2 text-left">Phone</th>
            <th className="p-2 text-left">Bank</th>
            <th className="p-2 text-left">Account No</th>
            <th className="p-2 text-left">IFSC</th>
            <th className="p-2 text-left">Branch</th>
            <th className="p-2 text-left">Actions</th>
          </tr>
        </thead>
        <tbody>
          {vendors.map((vendor) => (
            <tr key={vendor.id} className="border-t">
              <td className="p-2">{vendor.name}</td>
              <td className="p-2">{vendor.state || "-"}</td>
              <td className="p-2">{vendor.gst_number || "-"}</td>
              <td className="p-2">{vendor.gst_status || "Not checked"}</td>
              <td className="p-2">{vendor.gst_registration_type || "-"}</td>
              <td className="p-2">{vendor.email || "-"}</td>
              <td className="p-2">{vendor.phone || "-"}</td>
              <td className="p-2">{vendor.bank_name || "-"}</td>
              <td className="p-2">{vendor.bank_account_number || "-"}</td>
              <td className="p-2">{vendor.bank_ifsc || "-"}</td>
              <td className="p-2">{vendor.bank_branch || "-"}</td>
              <td className="p-2">
                <button
                  type="button"
                  className="mr-2 rounded bg-slate-100 px-3 py-1 text-slate-700"
                  onClick={() => startEdit(vendor)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="rounded bg-red-50 px-3 py-1 text-red-700"
                  onClick={() => deleteVendor(vendor)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
