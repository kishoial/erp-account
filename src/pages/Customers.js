import { useEffect, useMemo, useState } from "react";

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

function ActionIcon({ type }) {
  const paths = {
    add: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 8v8M8 12h8" strokeLinecap="round" />
      </>
    ),
    edit: (
      <>
        <path d="M5 19h4l10-10-4-4L5 15v4z" strokeLinejoin="round" />
        <path d="M13.5 6.5l4 4" strokeLinecap="round" />
      </>
    ),
    delete: (
      <>
        <path d="M5 7h14M10 11v5M14 11v5M8 7l1-3h6l1 3M7 7l1 13h8l1-13" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    save: (
      <>
        <path d="M5 4h11l3 3v13H5z" strokeLinejoin="round" />
        <path d="M8 4v6h7V4M8 17h8" strokeLinecap="round" />
      </>
    ),
    cancel: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M9 9l6 6M15 9l-6 6" strokeLinecap="round" />
      </>
    ),
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="5.5" />
        <path d="M15 15l4 4" strokeLinecap="round" />
      </>
    ),
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-5 w-5 shrink-0"
      aria-hidden="true"
    >
      {paths[type]}
    </svg>
  );
}

function IconButton({ icon, children, className = "", ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    >
      <ActionIcon type={icon} />
      <span>{children}</span>
    </button>
  );
}

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [mode, setMode] = useState("idle");
  const [searchTerm, setSearchTerm] = useState("");

  const selectedCustomerId = selectedCustomer?.id || null;
  const isEditing = mode === "edit";
  const isAdding = mode === "add";
  const isFormOpen = isAdding || isEditing;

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
          setCustomers(Array.isArray(data) ? data : []);
        }
      })
      .catch(() => setError("Could not load customers. Please try again."));
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const filteredCustomers = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) {
      return [];
    }

    return customers
      .filter((customer) =>
        [
          customer.name,
          customer.gst_number,
          customer.email,
          customer.phone,
          customer.city,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query)),
      )
      .slice(0, 8);
  }, [customers, searchTerm]);

  const hydrateForm = (customer) => {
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

  const selectCustomer = (customer) => {
    setSelectedCustomer(customer);
    hydrateForm(customer);
    setMode("idle");
    setSearchTerm(customer.name || "");
    setError("");
  };

  const startAdd = () => {
    setSelectedCustomer(null);
    setForm(initialForm);
    setMode("add");
    setError("");
  };

  const startEdit = () => {
    if (!selectedCustomer) {
      return;
    }
    hydrateForm(selectedCustomer);
    setMode("edit");
    setError("");
  };

  const cancelForm = () => {
    if (selectedCustomer) {
      hydrateForm(selectedCustomer);
    } else {
      setForm(initialForm);
    }
    setMode("idle");
    setError("");
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const saveCustomer = () => {
    const companyId = localStorage.getItem("company_id");
    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      return;
    }

    if (isEditing && !window.confirm(`Save changes to ${selectedCustomer?.name || "this customer"}?`)) {
      return;
    }

    setIsSubmitting(true);
    setError("");

    const url = isEditing
      ? `http://localhost:8000/api/customers/${selectedCustomerId}/`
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

        const savedCustomer = result.data;
        setForm(initialForm);
        setSelectedCustomer(savedCustomer || null);
        setSearchTerm(savedCustomer?.name || "");
        setMode("idle");
        loadCustomers();
      })
      .catch(() => setError(`Could not ${isEditing ? "update" : "add"} customer. Please try again.`))
      .finally(() => setIsSubmitting(false));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    saveCustomer();
  };

  const deleteCustomer = () => {
    if (!selectedCustomer) {
      return;
    }

    if (!window.confirm(`Delete customer ${selectedCustomer.name}?`)) {
      return;
    }

    fetch(`http://localhost:8000/api/customers/${selectedCustomer.id}/delete/`, {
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
        setSelectedCustomer(null);
        setForm(initialForm);
        setMode("idle");
        setSearchTerm("");
        loadCustomers();
      })
      .catch(() => setError("Could not delete customer. Please try again."));
  };

  return (
    <div>
      <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h1 className="text-xl font-bold text-slate-900">Customers</h1>
        <div className="flex flex-wrap items-center gap-2">
          {selectedCustomer && !isEditing ? (
            <>
              <IconButton
                icon="edit"
                className="bg-blue-600 text-white hover:bg-blue-700"
                onClick={startEdit}
                disabled={isSubmitting}
              >
                Edit
              </IconButton>
              <IconButton
                icon="delete"
                className="bg-red-50 text-red-700 hover:bg-red-100"
                onClick={deleteCustomer}
                disabled={isSubmitting}
              >
                Delete
              </IconButton>
            </>
          ) : isEditing ? (
            <>
              <IconButton
                icon="cancel"
                className="bg-slate-200 text-slate-800 hover:bg-slate-300"
                onClick={cancelForm}
                disabled={isSubmitting}
              >
                Cancel
              </IconButton>
              <IconButton
                icon="save"
                className="bg-emerald-600 text-white hover:bg-emerald-700"
                onClick={saveCustomer}
                disabled={isSubmitting}
              >
                {isSubmitting ? "Checking GST" : "Save"}
              </IconButton>
            </>
          ) : (
            <IconButton
              icon="add"
              className="bg-blue-600 text-white hover:bg-blue-700"
              onClick={startAdd}
              disabled={isSubmitting}
            >
              Add
            </IconButton>
          )}
        </div>
      </div>

      <div className="mb-5 bg-white p-4 rounded shadow">
        <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="customer-search">
          Search Customer
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <ActionIcon type="search" />
          </span>
          <input
            id="customer-search"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              if (!e.target.value.trim()) {
                setSelectedCustomer(null);
                setMode("idle");
                setForm(initialForm);
              }
            }}
            placeholder="Search by name, GST, email, phone, or city"
            className="w-full rounded border border-slate-300 py-2 pl-10 pr-3"
          />
        </div>

        {searchTerm.trim() && !selectedCustomer ? (
          <div className="mt-3 overflow-hidden rounded border border-slate-200">
            {filteredCustomers.length ? (
              filteredCustomers.map((customer) => (
                <button
                  type="button"
                  key={customer.id}
                  className="flex w-full items-center justify-between gap-3 border-t border-slate-100 px-3 py-2 text-left first:border-t-0 hover:bg-slate-50"
                  onClick={() => selectCustomer(customer)}
                >
                  <span>
                    <span className="block font-semibold text-slate-900">{customer.name}</span>
                    <span className="block text-sm text-slate-500">
                      {customer.gst_number || customer.email || customer.phone || "No GST/contact saved"}
                    </span>
                  </span>
                  <ActionIcon type="edit" />
                </button>
              ))
            ) : (
              <p className="px-3 py-2 text-sm text-slate-500">No matching customer found.</p>
            )}
          </div>
        ) : null}
      </div>

      {error ? <p className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-red-700">{error}</p> : null}

      {selectedCustomer && !isFormOpen ? (
        <section className="bg-white p-4 rounded shadow">
          <div className="mb-4 flex flex-col gap-1 border-b border-slate-200 pb-3">
            <h2 className="text-lg font-bold text-slate-900">{selectedCustomer.name}</h2>
            <p className="text-sm text-slate-500">
              {selectedCustomer.gst_number || "No GST number"} | {selectedCustomer.gst_status || "GST not checked"}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 text-sm md:grid-cols-3">
            <p><span className="font-semibold text-slate-600">Email:</span> {selectedCustomer.email || "-"}</p>
            <p><span className="font-semibold text-slate-600">Phone:</span> {selectedCustomer.phone || "-"}</p>
            <p><span className="font-semibold text-slate-600">GST Type:</span> {selectedCustomer.gst_registration_type || "-"}</p>
            <p><span className="font-semibold text-slate-600">City:</span> {selectedCustomer.city || "-"}</p>
            <p><span className="font-semibold text-slate-600">State:</span> {selectedCustomer.state || "-"}</p>
            <p><span className="font-semibold text-slate-600">Credit Limit:</span> {selectedCustomer.credit_limit || "-"}</p>
            <p><span className="font-semibold text-slate-600">Bank:</span> {selectedCustomer.bank_name || "-"}</p>
            <p><span className="font-semibold text-slate-600">Account:</span> {selectedCustomer.bank_account_number || "-"}</p>
            <p><span className="font-semibold text-slate-600">IFSC:</span> {selectedCustomer.bank_ifsc || "-"}</p>
          </div>
          {selectedCustomer.address ? (
            <p className="mt-3 text-sm">
              <span className="font-semibold text-slate-600">Address:</span> {selectedCustomer.address}
            </p>
          ) : null}
        </section>
      ) : null}

      {isFormOpen ? (
        <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <h2 className="text-lg font-bold text-slate-900">
              {isEditing ? `Edit ${selectedCustomer?.name || "Customer"}` : "Add Customer"}
            </h2>
            {isAdding ? (
              <IconButton
                icon="save"
                className="bg-emerald-600 text-white hover:bg-emerald-700"
                onClick={saveCustomer}
                disabled={isSubmitting}
              >
                {isSubmitting ? "Checking GST" : "Save"}
              </IconButton>
            ) : null}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input name="name" value={form.name} onChange={handleChange} placeholder="Name" className="p-2 border rounded" required />
            <input name="email" value={form.email} onChange={handleChange} placeholder="Email" className="p-2 border rounded" />
            <input name="phone" value={form.phone} onChange={handleChange} placeholder="Phone" className="p-2 border rounded" />
            <input name="city" value={form.city} onChange={handleChange} placeholder="City" className="p-2 border rounded" />
            <input name="state" value={form.state} onChange={handleChange} placeholder="State" className="p-2 border rounded" />
            <input name="country" value={form.country} onChange={handleChange} placeholder="Country" className="p-2 border rounded" />
            <input name="pincode" value={form.pincode} onChange={handleChange} placeholder="Pincode" className="p-2 border rounded" />
            <input name="gst_number" value={form.gst_number} onChange={handleChange} placeholder="GST Number" className="p-2 border rounded" />
            <select name="gst_registration_type" value={form.gst_registration_type} onChange={handleChange} className="p-2 border rounded">
              <option value="registered">Registered</option>
              <option value="unregistered">Unregistered</option>
              <option value="composition">Composition</option>
              <option value="consumer">Consumer</option>
              <option value="overseas">Overseas</option>
              <option value="sez">SEZ</option>
            </select>
            <input name="credit_limit" type="number" value={form.credit_limit} onChange={handleChange} placeholder="Credit Limit" className="p-2 border rounded" />
            <input name="bank_name" value={form.bank_name} onChange={handleChange} placeholder="Bank Name" className="p-2 border rounded" />
            <input name="bank_account_number" value={form.bank_account_number} onChange={handleChange} placeholder="Account Number" className="p-2 border rounded" />
            <input name="bank_ifsc" value={form.bank_ifsc} onChange={handleChange} placeholder="IFSC Code" className="p-2 border rounded" />
            <input name="bank_branch" value={form.bank_branch} onChange={handleChange} placeholder="Branch" className="p-2 border rounded" />
          </div>

          <textarea
            name="address"
            value={form.address}
            onChange={handleChange}
            placeholder="Address"
            className="p-2 border rounded w-full mt-4"
            rows="3"
          />
        </form>
      ) : null}
    </div>
  );
}
