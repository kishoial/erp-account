import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

const baseInventoryItems = [
  {
    to: "/inventory-dashboard",
    label: "Dashboard",
    icon: (
      <path
        d="M3 13.5 12 4l9 9M5 11.5V20h14v-8.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  {
    to: "/inventory-outstanding",
    label: "Outstanding",
    icon: (
      <>
        <path d="M5 18V9M12 18V5M19 18v-7" strokeLinecap="round" />
        <path d="M4 18h16" strokeLinecap="round" />
      </>
    ),
  },
  {
    to: "/inventory-sales",
    label: "Direct Sales",
    icon: (
      <>
        <rect x="3.5" y="6" width="17" height="12" rx="2" />
        <path d="M7 12h10M15 9l3 3-3 3" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  {
    to: "/inventory-daybook",
    label: "Daybook",
    icon: (
      <>
        <path d="M7 4h10a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" strokeLinejoin="round" />
        <path d="M9 8h6M9 12h6M9 16h4" strokeLinecap="round" />
      </>
    ),
  },
];

const secondaryInventoryItems = [
  {
    to: "/inventory-users",
    label: "Users",
    icon: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3.5 19c1.2-3 3-4.5 5.5-4.5s4.3 1.5 5.5 4.5" strokeLinecap="round" />
        <path d="M16 8.5a2.5 2.5 0 1 0 0-5M17 14.5c1.5.4 2.7 1.8 3.5 4.5" strokeLinecap="round" />
      </>
    ),
  },
];

const stockSubItems = [
  {
    to: "/inventory-stock",
    label: "Overview",
  },
  {
    to: "/inventory-items",
    label: "Items",
  },
  {
    to: "/inventory-analysis",
    label: "Analysis",
  },
];

function NavIcon({ children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-5 w-5 shrink-0"
      aria-hidden="true"
    >
      {children}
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

export default function InventoryLayout({ children }) {
  const location = useLocation();
  const [initializingCompany, setInitializingCompany] = useState(true);
  const isStockSectionActive = stockSubItems.some((item) => location.pathname === item.to);
  const [stockMenuOpen, setStockMenuOpen] = useState(isStockSectionActive);
  const inventoryItems = baseInventoryItems;
  const utilityItems = secondaryInventoryItems;

  useEffect(() => {
    if (isStockSectionActive) {
      setStockMenuOpen(true);
    }
  }, [isStockSectionActive]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const selectedCompanyId = localStorage.getItem("company_id");

    if (selectedCompanyId) {
      setInitializingCompany(false);
      return;
    }

    fetch("http://localhost:8000/api/users/me/", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (res) => {
        if (res.status === 401) {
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

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.detail || "Failed to load company access.");
        }
        return data;
      })
      .then((data) => {
        if (!data) {
          return;
        }

        const inventoryCompanies = Array.isArray(data.companies)
          ? data.companies.filter((company) => company.can_access_inventory)
          : [];
        const preferredCompany =
          inventoryCompanies.find((company) => company.is_primary) ||
          inventoryCompanies[0] ||
          null;

        if (preferredCompany) {
          localStorage.setItem("company_id", String(preferredCompany.company_id));
          localStorage.setItem(
            "selected_company_can_access_accounting",
            String(Boolean(preferredCompany.can_access_accounting)),
          );
          localStorage.setItem(
            "selected_company_can_access_inventory",
            String(Boolean(preferredCompany.can_access_inventory)),
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        setInitializingCompany(false);
      });
  }, []);

  if (initializingCompany) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-transparent px-4 py-10">
        <div className="app-card rounded-[2rem] px-8 py-6 text-center">
          <p className="text-sm font-semibold text-slate-600">
            Loading inventory workspace...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent lg:flex lg:h-screen lg:overflow-hidden">
      <aside className="w-full border-b border-white/30 bg-emerald-950 px-5 py-6 text-white lg:h-screen lg:w-72 lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r lg:border-r-white/10">
        <div className="mb-8 rounded-3xl border border-white/10 bg-white/5 p-4">
          <Link to="/inventory-dashboard" className="block text-2xl font-extrabold">
            Stock Room
          </Link>
          <p className="mt-2 text-sm text-emerald-100/80">
            Inventory workspace using the same company and accounting core.
          </p>
        </div>

        <nav className="space-y-2">
          {inventoryItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold transition ${
                  isActive
                    ? "bg-white text-emerald-950 shadow-lg"
                    : "text-emerald-100 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 transition group-hover:bg-white/15">
                <NavIcon>{item.icon}</NavIcon>
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setStockMenuOpen((current) => !current)}
              className={`group flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold transition ${
                isStockSectionActive
                  ? "bg-white text-emerald-950 shadow-lg"
                  : "text-emerald-100 hover:bg-white/10 hover:text-white"
              }`}
              aria-expanded={stockMenuOpen}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 transition group-hover:bg-white/15">
                <NavIcon>
                  <>
                    <path d="M6 8h12M6 12h12M6 16h12" strokeLinecap="round" />
                    <path d="M4 6h2v4H4zM18 10h2v4h-2zM4 14h2v4H4z" strokeLinejoin="round" />
                  </>
                </NavIcon>
              </span>
              <span className="flex-1 text-left">Stock</span>
              <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className={`h-4 w-4 transition ${stockMenuOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              >
                <path d="m5 7 5 6 5-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            <div
              className={`ml-4 overflow-hidden transition-all duration-200 ${
                stockMenuOpen ? "max-h-48 opacity-100" : "max-h-0 opacity-0"
              }`}
            >
              <div className="space-y-2 border-l border-white/15 pl-4">
                {stockSubItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `block rounded-xl px-3 py-2 text-sm font-semibold transition ${
                        isActive
                          ? "bg-white/95 text-emerald-950 shadow"
                          : "text-emerald-100/85 hover:bg-white/10 hover:text-white"
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            </div>
          </div>

          {utilityItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold transition ${
                  isActive
                    ? "bg-white text-emerald-950 shadow-lg"
                    : "text-emerald-100 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 transition group-hover:bg-white/15">
                <NavIcon>{item.icon}</NavIcon>
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex-1 p-4 md:p-6 lg:min-h-0 lg:overflow-y-auto">
        <header className="mb-4">
          <div className="app-card flex items-center justify-between rounded-[1.75rem] px-5 py-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-700">
                Inventory
              </p>
              <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
                Stock Control Center
              </h1>
            </div>

            <Link
              to="/profile"
              className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-950 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-900"
              aria-label="Open profile"
              title="Profile"
            >
              <UserIcon />
              <span className="hidden sm:inline">Profile</span>
            </Link>
          </div>
        </header>

        <div className="app-surface rounded-[2rem] p-4 md:p-6">{children}</div>
      </div>
    </div>
  );
}
