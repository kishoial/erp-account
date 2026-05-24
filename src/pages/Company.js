import { useEffect, useState } from "react";

const initialForm = {
  name: "",
  legal_name: "",
  registration_number: "",
  tax_number: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  country: "India",
  pincode: "",
  currency: "INR",
  subscription: "free",
  financial_year_start: "",
  financial_year_end: "",
};

export default function Company() {
  const [companies, setCompanies] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState("");
  const [editingCompanyId, setEditingCompanyId] = useState(null);

  const loadCompanies = () => {
    fetch("http://localhost:8000/api/company/", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => res.json())
      .then(setCompanies);
  };

  useEffect(() => {
    loadCompanies();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingCompanyId(null);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const url = editingCompanyId
      ? `http://localhost:8000/api/company/${editingCompanyId}/update/`
      : "http://localhost:8000/api/company/create/";
    const method = editingCompanyId ? "PUT" : "POST";

    fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify(form),
    })
      .then((res) => res.json())
      .then(() => {
        resetForm();
        loadCompanies();
      });
  };

  const handleSelect = (id) => {
    localStorage.setItem("company_id", id);
    alert("Company selected");
  };

  const handleModify = (company) => {
    setEditingCompanyId(company.id);
    setForm({
      name: company.name || "",
      legal_name: company.legal_name || "",
      registration_number: company.registration_number || "",
      tax_number: company.gst || "",
      email: company.email || "",
      phone: company.phone || "",
      address: company.address || "",
      city: company.city || "",
      state: company.state || "",
      country: company.country || "India",
      pincode: company.pincode || "",
      currency: company.currency || "INR",
      subscription: company.subscription || "free",
      financial_year_start: company.financial_year_start || "",
      financial_year_end: company.financial_year_end || "",
    });
  };

  const filteredCompanies = companies.filter((company) => {
    const query = search.toLowerCase().trim();
    if (!query) {
      return true;
    }

    return [
      company.name,
      company.legal_name,
      company.email,
      company.phone,
      company.gst,
      company.registration_number,
      company.created_by,
      company.created_by_email,
      company.city,
      company.state,
      company.country,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Company Setup</h1>

      <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Company Name"
            className="p-2 border rounded"
            required
          />
          <input
            name="legal_name"
            value={form.legal_name}
            onChange={handleChange}
            placeholder="Legal Name"
            className="p-2 border rounded"
          />
          <input
            name="registration_number"
            value={form.registration_number}
            onChange={handleChange}
            placeholder="Registration Number"
            className="p-2 border rounded"
          />
          <input
            name="tax_number"
            value={form.tax_number}
            onChange={handleChange}
            placeholder="GST / Tax Number"
            className="p-2 border rounded"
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
            name="currency"
            value={form.currency}
            onChange={handleChange}
            placeholder="Currency"
            className="p-2 border rounded"
          />
          <select
            name="subscription"
            value={form.subscription}
            onChange={handleChange}
            className="p-2 border rounded"
          >
            <option value="free">Free</option>
            <option value="starter">Starter</option>
            <option value="pro">Pro</option>
            <option value="enterprise">Enterprise</option>
          </select>
          <input
            name="financial_year_start"
            type="date"
            value={form.financial_year_start}
            onChange={handleChange}
            className="p-2 border rounded"
          />
          <input
            name="financial_year_end"
            type="date"
            value={form.financial_year_end}
            onChange={handleChange}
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

        <div className="flex gap-3 mt-4">
          <button className="bg-blue-600 text-white px-4 py-2 rounded">
            {editingCompanyId ? "Update Company" : "Add Company"}
          </button>
          {editingCompanyId ? (
            <button
              type="button"
              onClick={resetForm}
              className="bg-gray-300 text-gray-900 px-4 py-2 rounded"
            >
              Cancel
            </button>
          ) : null}
        </div>
      </form>

      <div className="mb-4">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search company by name, GST, email, city..."
          className="w-full md:w-96 p-2 border rounded"
        />
      </div>

      <div className="space-y-4">
        {filteredCompanies.map((company) => (
          <div
            key={company.id}
            className="bg-white rounded shadow p-4 flex flex-col gap-3 md:flex-row md:items-start md:justify-between"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
              <div>
                <p className="font-semibold">{company.name}</p>
                <p className="text-sm text-gray-600">
                  {company.legal_name || "No legal name"}
                </p>
              </div>
              <div>
                <p className="text-sm">
                  <span className="font-medium">GST:</span> {company.gst || "-"}
                </p>
                <p className="text-sm">
                  <span className="font-medium">Registration:</span>{" "}
                  {company.registration_number || "-"}
                </p>
              </div>
              <div>
                <p className="text-sm">
                  <span className="font-medium">Email:</span> {company.email || "-"}
                </p>
                <p className="text-sm">
                  <span className="font-medium">Phone:</span> {company.phone || "-"}
                </p>
              </div>
              <div>
                <p className="text-sm">
                  <span className="font-medium">Owner:</span>{" "}
                  {company.created_by || "Unassigned"}
                </p>
                <p className="text-sm">
                  <span className="font-medium">Owner Email:</span>{" "}
                  {company.created_by_email || "-"}
                </p>
              </div>
              <div>
                <p className="text-sm">
                  <span className="font-medium">Location:</span>{" "}
                  {[company.city, company.state, company.country]
                    .filter(Boolean)
                    .join(", ") || "-"}
                </p>
                <p className="text-sm">
                  <span className="font-medium">Pincode:</span> {company.pincode || "-"}
                </p>
              </div>
              <div>
                <p className="text-sm">
                  <span className="font-medium">Currency:</span>{" "}
                  {company.currency || "INR"}
                </p>
                <p className="text-sm capitalize">
                  <span className="font-medium">Plan:</span>{" "}
                  {company.subscription || "free"}
                </p>
              </div>
              <div>
                <p className="text-sm">
                  <span className="font-medium">FY:</span>{" "}
                  {company.financial_year_start || "-"} to{" "}
                  {company.financial_year_end || "-"}
                </p>
              </div>
              <div className="md:col-span-2">
                <p className="text-sm">
                  <span className="font-medium">Address:</span>{" "}
                  {company.address || "-"}
                </p>
              </div>
            </div>

            <div className="flex gap-2 self-start">
              <button
                onClick={() => handleModify(company)}
                className="bg-amber-500 text-white px-3 py-2 rounded"
              >
                Modify
              </button>
              <button
                onClick={() => handleSelect(company.id)}
                className="bg-green-600 text-white px-3 py-2 rounded"
              >
                Select
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
