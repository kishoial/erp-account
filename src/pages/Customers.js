import { useEffect, useState } from "react";

const initialForm = {
  name: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  country: "India",
  pincode: "",
  gst_number: "",
  gst_registration_type: "registered",
  bank_name: "",
  bank_account_number: "",
  bank_ifsc: "",
  bank_branch: "",
  credit_limit: "",
};

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCustomerId, setEditingCustomerId] = useState(null);

  const loadCustomers = () => {
    const companyId = localStorage.getItem("company_id");
    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      setCustomers([]);
      return;
    }

    fetch(`http://localhost:8000/api/customers/?company_id=${companyId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => {
        if (res.status === 401) {
          alert("Session expired. Please login again.");
          localStorage.removeItem("token");
          window.location.href = "/login";
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data) {
          setError("");
          setCustomers(data);
        }
      });
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const companyId = localStorage.getItem("company_id");
    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    const isEditing = Boolean(editingCustomerId);
    const url = isEditing
      ? `http://localhost:8000/api/customers/${editingCustomerId}/`
      : "http://localhost:8000/api/customers/create/";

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
      .then((res) => {
        if (res.status === 401) {
          alert("Session expired. Please login again.");
          localStorage.removeItem("token");
          window.location.href = "/login";
          return null;
        }
        return res.json().then((data) => ({ ok: res.ok, data }));
      })
      .then((result) => {
        if (!result) {
          return;
        }
        if (!result.ok) {
          setError(result.data?.detail || `Could not ${isEditing ? "update" : "add"} customer.`);
          return;
        }
        if (result.data) {
          setForm(initialForm);
          setEditingCustomerId(null);
          loadCustomers();
        }
      })
      .catch(() => setError(`Could not ${isEditing ? "update" : "add"} customer. Please try again.`))
      .finally(() => setIsSubmitting(false));
  };

  const startEdit = (customer) => {
    setEditingCustomerId(customer.id);
    setError("");
    setForm({
      name: customer.name || "",
      email: customer.email || "",
      phone: customer.phone || "",
      address: customer.address || "",
      city: customer.city || "",
      state: customer.state || "",
      country: customer.country || "India",
      pincode: customer.pincode || "",
      gst_number: customer.gst_number || "",
      gst_registration_type: customer.gst_registration_type || "registered",
      bank_name: customer.bank_name || "",
      bank_account_number: customer.bank_account_number || "",
      bank_ifsc: customer.bank_ifsc || "",
      bank_branch: customer.bank_branch || "",
      credit_limit: customer.credit_limit || "",
    });
  };

  const cancelEdit = () => {
    setEditingCustomerId(null);
    setForm(initialForm);
    setError("");
  };

  const deleteCustomer = (customer) => {
    if (!window.confirm(`Delete customer ${customer.name}?`)) {
      return;
    }

    fetch(`http://localhost:8000/api/customers/${customer.id}/delete/`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then((result) => {
        if (!result.ok) {
          setError(result.data?.detail || "Could not delete customer.");
          return;
        }
        if (editingCustomerId === customer.id) {
          cancelEdit();
        }
        loadCustomers();
      })
      .catch(() => setError("Could not delete customer. Please try again."));
  };

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Customers</h1>
      <form
        onSubmit={handleSubmit}
        className="bg-white p-4 rounded shadow mb-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Name"
            className="p-2 border rounded"
            required
          />
          <input
            name="email"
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
            name="city"
            value={form.city}
            onChange={handleChange}
            placeholder="City"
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
            name="pincode"
            value={form.pincode}
            onChange={handleChange}
            placeholder="Pincode"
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
            <option value="consumer">Consumer</option>
            <option value="overseas">Overseas</option>
            <option value="sez">SEZ</option>
          </select>
          <input
            name="credit_limit"
            type="number"
            value={form.credit_limit}
            onChange={handleChange}
            placeholder="Credit Limit"
            className="p-2 border rounded"
          />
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
          className="mt-4 bg-blue-600 text-white px-4 py-2 rounded disabled:bg-slate-400"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Checking GST..." : editingCustomerId ? "Update Customer" : "Add Customer"}
        </button>
        {editingCustomerId ? (
          <button
            type="button"
            className="mt-4 ml-2 bg-slate-200 text-slate-800 px-4 py-2 rounded"
            onClick={cancelEdit}
            disabled={isSubmitting}
          >
            Cancel
          </button>
        ) : null}
      </form>

      {error ? <p className="text-red-600 mb-4">{error}</p> : null}

      <table className="w-full bg-white rounded shadow">
        <thead className="bg-gray-200">
          <tr>
            <th className="p-2 text-left">Name</th>
            <th className="p-2 text-left">GST</th>
            <th className="p-2 text-left">GST Status</th>
            <th className="p-2 text-left">GST Type</th>
            <th className="p-2 text-left">Email</th>
            <th className="p-2 text-left">Phone</th>
            <th className="p-2 text-left">Bank</th>
            <th className="p-2 text-left">Account No</th>
            <th className="p-2 text-left">IFSC</th>
            <th className="p-2 text-left">Actions</th>
          </tr>
        </thead>

        <tbody>
          {customers.map((customer) => (
            <tr key={customer.id} className="border-t">
              <td className="p-2">{customer.name}</td>
              <td className="p-2">{customer.gst_number || "-"}</td>
              <td className="p-2">{customer.gst_status || "Not checked"}</td>
              <td className="p-2">{customer.gst_registration_type || "-"}</td>
              <td className="p-2">{customer.email || "-"}</td>
              <td className="p-2">{customer.phone || "-"}</td>
              <td className="p-2">{customer.bank_name || "-"}</td>
              <td className="p-2">{customer.bank_account_number || "-"}</td>
              <td className="p-2">{customer.bank_ifsc || "-"}</td>
              <td className="p-2">
                <button
                  type="button"
                  className="mr-2 rounded bg-slate-100 px-3 py-1 text-slate-700"
                  onClick={() => startEdit(customer)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="rounded bg-red-50 px-3 py-1 text-red-700"
                  onClick={() => deleteCustomer(customer)}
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
