import { Link } from "react-router-dom";
import { useEffect, useState } from "react";

function BuildingIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-4 w-4 text-slate-500"
      aria-hidden="true"
    >
      <path d="M4 20h16M6 20V6h12v14M9 10h2M13 10h2M9 14h2M13 14h2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 19c1.5-3.2 4-4.8 7-4.8S17.5 15.8 19 19" strokeLinecap="round" />
    </svg>
  );
}

export default function Header() {
  const [companies, setCompanies] = useState([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState(
    localStorage.getItem("company_id") || "",
  );

  useEffect(() => {
    fetch("http://localhost:8000/api/company/?module=accounting", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => {
        if (res.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("is_admin");
          localStorage.removeItem("can_access_accounting");
          localStorage.removeItem("can_access_inventory");
          localStorage.removeItem("company_id");
          window.location.href = "/login";
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!data) {
          return;
        }
        setCompanies(data);
        const currentCompany =
          data.find((company) => String(company.id) === String(selectedCompanyId)) ||
          (data.length === 1 ? data[0] : null);
        if (currentCompany) {
          localStorage.setItem(
            "selected_company_state",
            currentCompany.state || "",
          );
          localStorage.setItem(
            "selected_company_can_access_accounting",
            String(Boolean(currentCompany.current_user_can_access_accounting)),
          );
          localStorage.setItem(
            "selected_company_can_access_inventory",
            String(Boolean(currentCompany.current_user_can_access_inventory)),
          );
        }
        if (!selectedCompanyId && Array.isArray(data) && data.length === 1) {
          const onlyCompanyId = String(data[0].id);
          localStorage.setItem("company_id", onlyCompanyId);
          setSelectedCompanyId(onlyCompanyId);
        }
      });
  }, [selectedCompanyId]);

  const handleCompanyChange = (event) => {
    const companyId = event.target.value;
    localStorage.setItem("company_id", companyId);
    setSelectedCompanyId(companyId);
    window.dispatchEvent(new Event("company-changed"));
    window.location.reload();
  };

  return (
    <header className="px-4 pt-4 md:px-6 md:pt-6">
      <div className="app-card relative overflow-hidden rounded-[1.75rem] px-5 py-4 md:px-6">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(15,76,129,0.12),_transparent_16rem)]" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">
              Workspace
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
              ERP Control Center
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Switch companies, track activity, and move through operations faster.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white/80 px-3 py-3">
              <BuildingIcon />
              <select
                value={selectedCompanyId}
                onChange={handleCompanyChange}
                className="min-w-[12rem] bg-transparent text-sm font-semibold text-slate-700 outline-none"
              >
                <option value="">Select Company</option>
                {companies.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </select>
            </div>

            <Link
              to="/profile"
              className="flex items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800"
              aria-label="Open profile"
              title="Profile"
            >
              <UserIcon />
              <span className="hidden sm:inline">Profile</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
