import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white/80 p-4">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-lg font-extrabold text-slate-900">{value}</p>
    </div>
  );
}

export default function Profile() {
  const [user, setUser] = useState(null);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [error, setError] = useState("");

  const dashboardPath = user?.is_admin
    ? "/admin-dashboard"
    : user?.can_access_inventory && !user?.can_access_accounting
      ? "/inventory-dashboard"
      : "/";
  const showModules =
    Boolean(user?.can_access_accounting) && Boolean(user?.can_access_inventory);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const selectedCompanyId = localStorage.getItem("company_id");
    const headers = {
      Authorization: `Bearer ${token}`,
    };

    Promise.all([
      fetch("http://localhost:8000/api/users/me/", { headers }),
      fetch("http://localhost:8000/api/company/", { headers }),
    ])
      .then(async ([userRes, companyRes]) => {
        if (userRes.status === 401 || companyRes.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("is_admin");
          localStorage.removeItem("can_access_accounting");
          localStorage.removeItem("can_access_inventory");
          localStorage.removeItem("selected_company_can_access_accounting");
          localStorage.removeItem("selected_company_can_access_inventory");
          localStorage.removeItem("company_id");
          window.location.href = "/login";
          return null;
        }

        const userData = await userRes.json();
        const companyData = await companyRes.json();

        if (!userRes.ok) {
          throw new Error(userData.detail || "Failed to load profile.");
        }
        if (!companyRes.ok) {
          throw new Error(companyData.detail || "Failed to load company context.");
        }

        return { userData, companyData };
      })
      .then((data) => {
        if (!data) {
          return;
        }

        setUser(data.userData);
        const matchingCompany = Array.isArray(data.companyData)
          ? data.companyData.find(
              (company) => String(company.id) === String(selectedCompanyId),
            ) || null
          : null;
        setSelectedCompany(matchingCompany);
      })
      .catch((err) => setError(err.message));
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("is_admin");
    localStorage.removeItem("can_access_accounting");
    localStorage.removeItem("can_access_inventory");
    localStorage.removeItem("selected_company_can_access_accounting");
    localStorage.removeItem("selected_company_can_access_inventory");
    localStorage.removeItem("company_id");
    window.location.href = "/login";
  };

  return (
    <div className="space-y-6">
      <section className="app-card overflow-hidden rounded-[1.75rem]">
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-slate-800 px-6 py-8 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-300">
            Profile
          </p>
          <h1 className="mt-2 text-3xl font-extrabold">
            {user?.username || "User profile"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            Manage your workspace access, selected company context, and account session.
          </p>
        </div>

        <div className="p-6">
          {error ? <p className="mb-4 text-red-600">{error}</p> : null}

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Stat label="Username" value={user?.username || "-"} />
            <Stat label="Email" value={user?.email || "-"} />
            <Stat label="Role" value={user?.is_admin ? "Admin" : "User"} />
            <Stat
              label="Modules"
              value={[
                user?.can_access_accounting ? "Accounting" : null,
                user?.can_access_inventory ? "Inventory" : null,
              ]
                .filter(Boolean)
                .join(" / ") || "-"}
            />
            <Stat
              label="Selected Company"
              value={selectedCompany?.name || localStorage.getItem("company_id") || "-"}
            />
            <Stat
              label="Assigned User"
              value={selectedCompany?.assigned_user || "-"}
            />
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {showModules ? (
              <Link to="/module-select" className="app-button app-button-secondary">
                Modules
              </Link>
            ) : (
              <Link to={dashboardPath} className="app-button app-button-secondary">
                Dashboard
              </Link>
            )}
            <Link to="/company" className="app-button app-button-primary">
              Open Company
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="app-button app-button-danger"
            >
              Logout
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
