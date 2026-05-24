function InfoCard({ title, text }) {
  return (
    <div className="app-card rounded-[1.5rem] p-5">
      <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
    </div>
  );
}

export default function InventoryDashboard() {
  return (
    <div className="space-y-6">
      <section className="app-card rounded-[1.75rem] bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-800 p-6 text-white">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-emerald-100/80">
          Inventory
        </p>
        <h1 className="mt-2 text-3xl font-extrabold">Inventory Dashboard</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-emerald-50/90">
          Direct sales, stock movement, and item visibility can live here while vendor
          and accounting masters continue to stay in the accounting package.
        </p>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <InfoCard
          title="Direct Sales"
          text="Create inventory-driven sales and later connect each posted sale to accounting journals."
        />
        <InfoCard
          title="Shared Company Context"
          text="Use the same company, customers, vendors, and accounting package without a second database."
        />
        <InfoCard
          title="Next Build Step"
          text="Add item master, warehouses, stock movement, and inventory sales posting."
        />
      </section>
    </div>
  );
}
