import { Link, NavLink } from "react-router-dom";

import Header from "./Header";

const baseNavigationItems = [
  {
    to: "/",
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
    to: "/accounts",
    label: "Accounts",
    icon: (
      <>
        <rect x="4" y="5" width="16" height="14" rx="2" />
        <path d="M8 9h8M8 13h8M8 17h5" strokeLinecap="round" />
      </>
    ),
  },
  {
    to: "/customers",
    label: "Customers",
    icon: (
      <>
        <circle cx="9" cy="9" r="3" />
        <circle cx="16.5" cy="10.5" r="2.5" />
        <path d="M4.5 18c1.1-2.7 3.1-4 5.9-4s4.8 1.3 5.9 4M14 18c.7-1.7 2-2.7 4-3" strokeLinecap="round" />
      </>
    ),
  },
  {
    to: "/vendors",
    label: "Vendors",
    icon: (
      <path d="M4 19h16M6 19V9l6-4 6 4v10M9 19v-4h6v4" strokeLinecap="round" strokeLinejoin="round" />
    ),
  },
  {
    to: "/vendor-bills",
    label: "Vendor Bills",
    icon: (
      <>
        <path d="M7 3h8l4 4v14H7z" strokeLinejoin="round" />
        <path d="M15 3v4h4M10 11h6M10 15h6M10 19h4" strokeLinecap="round" />
      </>
    ),
  },
  {
    to: "/vendor-payments",
    label: "Vendor Payments",
    icon: (
      <>
        <rect x="3.5" y="6" width="17" height="12" rx="2" />
        <path d="M7 12h10M15 9l3 3-3 3" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  {
    to: "/invoices",
    label: "Invoices",
    icon: (
      <>
        <path d="M7 3h8l4 4v14H7z" strokeLinejoin="round" />
        <path d="M15 3v4h4M10 11h6M10 15h6" strokeLinecap="round" />
      </>
    ),
  },
  {
    to: "/credit-notes",
    label: "Credit Notes",
    icon: (
      <>
        <rect x="4" y="6" width="16" height="12" rx="2" />
        <path d="M8 12h8M12 8v8" strokeLinecap="round" />
      </>
    ),
  },
  {
    to: "/debit-notes",
    label: "Debit Notes",
    icon: (
      <>
        <rect x="4" y="6" width="16" height="12" rx="2" />
        <path d="M8 12h8" strokeLinecap="round" />
      </>
    ),
  },
  {
    to: "/gst-amendments",
    label: "GST Amendments",
    icon: (
      <>
        <path d="M6 4h9l3 3v13H6z" strokeLinejoin="round" />
        <path d="M15 4v3h3M9 11h6M9 15h6M8 18l2-2 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  {
    to: "/ledger",
    label: "Ledger",
    icon: (
      <>
        <path d="M6 5h12v14H6z" />
        <path d="M9 9h6M9 13h6M9 17h3" strokeLinecap="round" />
      </>
    ),
  },
  {
    to: "/journals",
    label: "Journals",
    icon: (
      <>
        <path d="M6 4h12v16H6z" />
        <path d="M9 8h6M9 12h6M9 16h6" strokeLinecap="round" />
      </>
    ),
  },
  {
    to: "/payments",
    label: "Payments",
    icon: (
      <>
        <rect x="3.5" y="6" width="17" height="12" rx="2" />
        <path d="M7 12h10M15 9l3 3-3 3" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  {
    to: "/receipts",
    label: "Receipts",
    icon: (
      <>
        <rect x="3.5" y="6" width="17" height="12" rx="2" />
        <path d="M7 12h10M9 9l-3 3 3 3" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  {
    to: "/expenses",
    label: "Expenses",
    icon: (
      <>
        <path d="M6 4h12l-1 16H7z" strokeLinejoin="round" />
        <path d="M9 8h6M10 12h4" strokeLinecap="round" />
      </>
    ),
  },
  {
    to: "/reports",
    label: "Reports",
    icon: (
      <>
        <path d="M5 18V9M12 18V5M19 18v-7" strokeLinecap="round" />
        <path d="M4 18h16" strokeLinecap="round" />
      </>
    ),
  },
  {
    to: "/bank-recon",
    label: "Bank Recon",
    icon: (
      <>
        <path d="M4 7h16v10H4z" />
        <path d="M7 12h4M13 12h4M10 9l2 3-2 3" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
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

export default function Layout({ children }) {
  const canAccessInventoryGlobally =
    localStorage.getItem("can_access_inventory") === "true";
  const hasSelectedCompany = Boolean(localStorage.getItem("company_id"));
  const canAccessSelectedCompanyInventory =
    localStorage.getItem("selected_company_can_access_inventory") === "true";
  const canAccessInventory = hasSelectedCompany
    ? canAccessSelectedCompanyInventory
    : canAccessInventoryGlobally;
  const navigationItems = canAccessInventory
    ? [
        ...baseNavigationItems,
        {
          to: "/module-select",
          label: "Modules",
          icon: (
            <>
              <rect x="4" y="5" width="7" height="7" rx="1.5" />
              <rect x="13" y="5" width="7" height="7" rx="1.5" />
              <rect x="4" y="13" width="7" height="7" rx="1.5" />
              <rect x="13" y="13" width="7" height="7" rx="1.5" />
            </>
          ),
        },
      ]
    : baseNavigationItems;

  return (
    <div className="min-h-screen bg-transparent lg:flex lg:h-screen lg:overflow-hidden">
      <aside className="relative w-full overflow-hidden border-b border-white/30 bg-slate-950 px-5 py-6 text-slate-100 lg:h-screen lg:w-72 lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r lg:border-r-white/10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(244,184,96,0.18),_transparent_16rem)]" />
        <div className="relative">
          <div className="mb-8 rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur">
            <Link to="/" className="block text-2xl font-extrabold tracking-tight">
              North Ledger
            </Link>
            <p className="mt-2 text-sm text-slate-300">
              Finance workspace for invoicing, ledgers, and reporting.
            </p>
          </div>

          <nav className="space-y-2">
            {navigationItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold transition ${
                    isActive
                      ? "bg-white text-slate-950 shadow-lg"
                      : "text-slate-300 hover:bg-white/8 hover:text-white"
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
        </div>
      </aside>

      <div className="flex-1 lg:min-h-0 lg:overflow-y-auto">
        <Header />
        <main className="p-4 md:p-6">
          <div className="app-surface min-h-[calc(100vh-7rem)] rounded-[2rem] p-4 md:p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
