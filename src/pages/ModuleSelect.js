import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";

export default function ModuleSelect() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [access, setAccess] = useState({
    canAccessAccounting: false,
    canAccessInventory: false,
  });

  useEffect(() => {
    const token = localStorage.getItem("token");
    const selectedCompanyId = localStorage.getItem("company_id");

    const endpoints = [
      fetch("http://localhost:8000/api/users/me/", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }),
      fetch("http://localhost:8000/api/company/", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }),
    ];

    Promise.all(endpoints)
      .then(async ([userRes, companiesRes]) => {
        if (userRes.status === 401 || companiesRes.status === 401) {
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
        const companyData = await companiesRes.json();

        if (!userRes.ok) {
          throw new Error(userData.detail || "Failed to load user access.");
        }
        if (!companiesRes.ok) {
          throw new Error(companyData.detail || "Failed to load companies.");
        }

        return { userData, companyData };
      })
      .then((payload) => {
        if (!payload) {
          return;
        }

        const { userData, companyData } = payload;
        const selectedCompany = Array.isArray(companyData)
          ? companyData.find(
              (company) => String(company.id) === String(selectedCompanyId),
            )
          : null;

        const canAccessAccounting = selectedCompany
          ? Boolean(selectedCompany.current_user_can_access_accounting)
          : Boolean(userData.can_access_accounting);
        const canAccessInventory = selectedCompany
          ? Boolean(selectedCompany.current_user_can_access_inventory)
          : Boolean(userData.can_access_inventory);

        localStorage.setItem(
          "can_access_accounting",
          String(Boolean(userData.can_access_accounting)),
        );
        localStorage.setItem(
          "can_access_inventory",
          String(Boolean(userData.can_access_inventory)),
        );
        localStorage.setItem(
          "selected_company_can_access_accounting",
          String(canAccessAccounting),
        );
        localStorage.setItem(
          "selected_company_can_access_inventory",
          String(canAccessInventory),
        );

        setAccess({
          canAccessAccounting,
          canAccessInventory,
        });
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 py-10">
        <div className="app-card rounded-[2rem] px-8 py-6 text-center">
          <p className="text-sm font-semibold text-slate-600">
            Loading module access...
          </p>
        </div>
      </div>
    );
  }

  if (access.canAccessAccounting && !access.canAccessInventory) {
    return <Navigate to="/" replace />;
  }

  if (access.canAccessInventory && !access.canAccessAccounting) {
    return <Navigate to="/inventory-dashboard" replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="app-card grid w-full max-w-4xl gap-4 rounded-[2rem] p-6 md:grid-cols-2">
        {error ? (
          <p className="md:col-span-2 text-sm font-semibold text-red-600">
            {error}
          </p>
        ) : null}

        <Link
          to="/"
          className={`rounded-[1.5rem] p-6 text-white transition ${
            access.canAccessAccounting
              ? "bg-slate-950 hover:scale-[1.01]"
              : "cursor-not-allowed bg-slate-400 pointer-events-none"
          }`}
        >
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-300">
            Module
          </p>
          <h1 className="mt-3 text-2xl font-extrabold">Accounting</h1>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            Vendors, invoices, ledger, receivables, expenses, and reporting.
          </p>
        </Link>

        <Link
          to="/inventory-dashboard"
          className={`rounded-[1.5rem] p-6 text-white transition ${
            access.canAccessInventory
              ? "bg-emerald-950 hover:scale-[1.01]"
              : "cursor-not-allowed bg-emerald-300 pointer-events-none"
          }`}
        >
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-100/80">
            Module
          </p>
          <h1 className="mt-3 text-2xl font-extrabold">Inventory</h1>
          <p className="mt-3 text-sm leading-6 text-emerald-50/90">
            Inventory dashboards, direct sales, items, stock, and future warehouse flows.
          </p>
        </Link>
      </div>
    </div>
  );
}
