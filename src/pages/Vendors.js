import { useEffect, useMemo, useState } from "react";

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

export default function Vendors() {
  const [vendors, setVendors] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [mode, setMode] = useState("idle");
  const [searchTerm, setSearchTerm] = useState("");

  const selectedVendorId = selectedVendor?.id || null;
  const isEditing = mode === "edit";
  const isAdding = mode === "add";
  const isFormOpen = isAdding || isEditing;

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
      })
      .catch(() => setError("Could not load vendors. Please try again."));
  };

  useEffect(() => {
    loadVendors();
  }, []);

  const filteredVendors = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) {
      return [];
    }

    return vendors
      .filter((vendor) =>
        [
          vendor.name,
          vendor.gst_number,
          vendor.email,
          vendor.phone,
          vendor.state,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query)),
      )
      .slice(0, 8);
  }, [vendors, searchTerm]);

  const hydrateForm = (vendor) => {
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

  const selectVendor = (vendor) => {
    setSelectedVendor(vendor);
    hydrateForm(vendor);
    setMode("idle");
    setSearchTerm(vendor.name || "");
    setError("");
  };

  const startAdd = () => {
    setSelectedVendor(null);
    setForm(initialForm);
    setMode("add");
    setError("");
  };

  const startEdit = () => {
    if (!selectedVendor) {
      return;
    }
    hydrateForm(selectedVendor);
    setMode("edit");
    setError("");
  };

  const cancelForm = () => {
    if (selectedVendor) {
      hydrateForm(selectedVendor);
    } else {
      setForm(initialForm);
    }
    setMode("idle");
    setError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const saveVendor = () => {
    const companyId = localStorage.getItem("company_id");
    if (!companyId || companyId === "null") {
      setError("Select a company first.");
      return;
    }

    if (isEditing && !window.confirm(`Save changes to ${selectedVendor?.name || "this vendor"}?`)) {
      return;
    }

    setIsSubmitting(true);
    setError("");
    const url = isEditing
      ? `http://localhost:8000/api/vendors/${selectedVendorId}/`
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

        const savedVendor = {
          ...(selectedVendor || {}),
          ...form,
          ...(result.data || {}),
        };
        setForm(initialForm);
        setSelectedVendor(savedVendor);
        setSearchTerm(savedVendor.name || "");
        setMode("idle");
        loadVendors();
      })
      .catch(() => setError(`Could not ${isEditing ? "update" : "add"} vendor. Please try again.`))
      .finally(() => setIsSubmitting(false));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    saveVendor();
  };

  const deleteVendor = () => {
    if (!selectedVendor) {
      return;
    }

    if (!window.confirm(`Delete vendor ${selectedVendor.name}?`)) {
      return;
    }

    fetch(`http://localhost:8000/api/vendors/${selectedVendor.id}/delete/`, {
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
        setSelectedVendor(null);
        setForm(initialForm);
        setMode("idle");
        setSearchTerm("");
        loadVendors();
      })
      .catch(() => setError("Could not delete vendor. Please try again."));
  };

  return (
    <div>
      <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h1 className="text-xl font-bold text-slate-900">Vendors</h1>
        <div className="flex flex-wrap items-center gap-2">
          {selectedVendor && !isEditing ? (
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
                onClick={deleteVendor}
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
                onClick={saveVendor}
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
        <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="vendor-search">
          Search Vendor
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <ActionIcon type="search" />
          </span>
          <input
            id="vendor-search"
            value={searchTerm}
            onChange={(event) => {
              setSearchTerm(event.target.value);
              if (!event.target.value.trim()) {
                setSelectedVendor(null);
                setMode("idle");
                setForm(initialForm);
              }
            }}
            placeholder="Search by name, GST, email, phone, or state"
            className="w-full rounded border border-slate-300 py-2 pl-10 pr-3"
          />
        </div>

        {searchTerm.trim() && !selectedVendor ? (
          <div className="mt-3 overflow-hidden rounded border border-slate-200">
            {filteredVendors.length ? (
              filteredVendors.map((vendor) => (
                <button
                  type="button"
                  key={vendor.id}
                  className="flex w-full items-center justify-between gap-3 border-t border-slate-100 px-3 py-2 text-left first:border-t-0 hover:bg-slate-50"
                  onClick={() => selectVendor(vendor)}
                >
                  <span>
                    <span className="block font-semibold text-slate-900">{vendor.name}</span>
                    <span className="block text-sm text-slate-500">
                      {vendor.gst_number || vendor.email || vendor.phone || "No GST/contact saved"}
                    </span>
                  </span>
                  <ActionIcon type="edit" />
                </button>
              ))
            ) : (
              <p className="px-3 py-2 text-sm text-slate-500">No matching vendor found.</p>
            )}
          </div>
        ) : null}
      </div>

      {error ? <p className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-red-700">{error}</p> : null}

      {selectedVendor && !isFormOpen ? (
        <section className="bg-white p-4 rounded shadow">
          <div className="mb-4 flex flex-col gap-1 border-b border-slate-200 pb-3">
            <h2 className="text-lg font-bold text-slate-900">{selectedVendor.name}</h2>
            <p className="text-sm text-slate-500">
              {selectedVendor.gst_number || "No GST number"} | {selectedVendor.gst_status || "GST not checked"}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 text-sm md:grid-cols-3">
            <p><span className="font-semibold text-slate-600">Email:</span> {selectedVendor.email || "-"}</p>
            <p><span className="font-semibold text-slate-600">Phone:</span> {selectedVendor.phone || "-"}</p>
            <p><span className="font-semibold text-slate-600">GST Type:</span> {selectedVendor.gst_registration_type || "-"}</p>
            <p><span className="font-semibold text-slate-600">State:</span> {selectedVendor.state || "-"}</p>
            <p><span className="font-semibold text-slate-600">Country:</span> {selectedVendor.country || "-"}</p>
            <p><span className="font-semibold text-slate-600">Bank:</span> {selectedVendor.bank_name || "-"}</p>
            <p><span className="font-semibold text-slate-600">Account:</span> {selectedVendor.bank_account_number || "-"}</p>
            <p><span className="font-semibold text-slate-600">IFSC:</span> {selectedVendor.bank_ifsc || "-"}</p>
            <p><span className="font-semibold text-slate-600">Branch:</span> {selectedVendor.bank_branch || "-"}</p>
          </div>
          {selectedVendor.address ? (
            <p className="mt-3 text-sm">
              <span className="font-semibold text-slate-600">Address:</span> {selectedVendor.address}
            </p>
          ) : null}
        </section>
      ) : null}

      {isFormOpen ? (
        <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <h2 className="text-lg font-bold text-slate-900">
              {isEditing ? `Edit ${selectedVendor?.name || "Vendor"}` : "Add Vendor"}
            </h2>
            {isAdding ? (
              <IconButton
                icon="save"
                className="bg-emerald-600 text-white hover:bg-emerald-700"
                onClick={saveVendor}
                disabled={isSubmitting}
              >
                {isSubmitting ? "Checking GST" : "Save"}
              </IconButton>
            ) : null}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input name="name" value={form.name} onChange={handleChange} placeholder="Vendor Name" className="p-2 border rounded" required />
            <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="Email" className="p-2 border rounded" />
            <input name="phone" value={form.phone} onChange={handleChange} placeholder="Phone" className="p-2 border rounded" />
            <input name="state" value={form.state} onChange={handleChange} placeholder="State" className="p-2 border rounded" />
            <input name="country" value={form.country} onChange={handleChange} placeholder="Country" className="p-2 border rounded" />
            <input name="gst_number" value={form.gst_number} onChange={handleChange} placeholder="GST Number" className="p-2 border rounded" />
            <select name="gst_registration_type" value={form.gst_registration_type} onChange={handleChange} className="p-2 border rounded">
              <option value="registered">Registered</option>
              <option value="unregistered">Unregistered</option>
              <option value="composition">Composition</option>
              <option value="overseas">Overseas</option>
              <option value="sez">SEZ</option>
            </select>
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
