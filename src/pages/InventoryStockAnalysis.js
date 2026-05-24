import { useDeferredValue, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const periodOptions = [
  { value: 30, label: "30 Days" },
  { value: 90, label: "90 Days" },
  { value: 180, label: "180 Days" },
  { value: 365, label: "1 Year" },
];

const actionLabels = {
  "restock-now": "Restock Now",
  "reorder-soon": "Reorder Soon",
  "review-stock": "Review Stock",
  healthy: "Healthy",
};

const actionColors = {
  "restock-now": "#dc2626",
  "reorder-soon": "#ea580c",
  "review-stock": "#2563eb",
  healthy: "#059669",
};

const movementLabels = {
  "fast-moving": "Fast Moving",
  "slow-moving": "Slow Moving",
  "no-movement": "No Movement",
};

function formatCurrency(value) {
  return `Rs ${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatQuantity(value) {
  return Number(value || 0).toLocaleString("en-IN");
}

function formatDecimal(value) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }
  return Number(value).toLocaleString("en-IN", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

function formatDate(value) {
  if (!value) {
    return "-";
  }

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function StatCard({ label, value, tone = "emerald" }) {
  const toneClasses = {
    emerald: "bg-emerald-50 text-emerald-900",
    orange: "bg-orange-50 text-orange-900",
    red: "bg-red-50 text-red-900",
    blue: "bg-blue-50 text-blue-900",
    slate: "bg-slate-50 text-slate-900",
  };

  return (
    <div className={`rounded-[1.5rem] p-4 ${toneClasses[tone] || toneClasses.slate}`}>
      <p className="text-xs font-bold uppercase tracking-[0.18em] opacity-75">{label}</p>
      <p className="mt-3 text-2xl font-extrabold">{value}</p>
    </div>
  );
}

function StatusPill({ value, type }) {
  const palette =
    type === "action"
      ? {
          "restock-now": "bg-red-100 text-red-700",
          "reorder-soon": "bg-orange-100 text-orange-700",
          "review-stock": "bg-blue-100 text-blue-700",
          healthy: "bg-emerald-100 text-emerald-700",
        }
      : {
          "fast-moving": "bg-emerald-100 text-emerald-700",
          "slow-moving": "bg-amber-100 text-amber-700",
          "no-movement": "bg-slate-200 text-slate-700",
        };

  const labels = type === "action" ? actionLabels : movementLabels;

  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${palette[value]}`}>
      {labels[value] || value}
    </span>
  );
}

function ValueTooltip({ active, payload, formatter = (value) => value }) {
  if (!active || !payload || !payload.length) {
    return null;
  }

  const point = payload[0].payload;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xl">
      <p className="text-sm font-bold text-slate-900">{point.label || point.name}</p>
      <p className="mt-1 text-sm text-slate-600">{formatter(payload[0].value)}</p>
    </div>
  );
}

export default function InventoryStockAnalysis() {
  const [days, setDays] = useState(30);
  const [searchText, setSearchText] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [movementFilter, setMovementFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [analysis, setAnalysis] = useState({
    period: null,
    summary: null,
    action_breakdown: [],
    movement_breakdown: [],
    rows: [],
  });

  const companyId = localStorage.getItem("company_id");
  const token = localStorage.getItem("token");
  const deferredSearchText = useDeferredValue(searchText.trim().toLowerCase());

  useEffect(() => {
    const loadAnalysis = async () => {
      if (!companyId || companyId === "null") {
        setError("Select a company first.");
        setAnalysis({
          period: null,
          summary: null,
          action_breakdown: [],
          movement_breakdown: [],
          rows: [],
        });
        setLoading(false);
        return;
      }

      setLoading(true);
      const res = await fetch(
        `http://localhost:8000/api/inventory/stock-analysis/?company_id=${companyId}&days=${days}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.detail || "Unable to load stock analysis.");
        setAnalysis({
          period: null,
          summary: null,
          action_breakdown: [],
          movement_breakdown: [],
          rows: [],
        });
        setLoading(false);
        return;
      }

      setError("");
      setAnalysis({
        period: data.period || null,
        summary: data.summary || null,
        action_breakdown: Array.isArray(data.action_breakdown) ? data.action_breakdown : [],
        movement_breakdown: Array.isArray(data.movement_breakdown) ? data.movement_breakdown : [],
        rows: Array.isArray(data.rows) ? data.rows : [],
      });
      setLoading(false);
    };

    loadAnalysis();
  }, [companyId, days, token]);

  const filteredRows = [...analysis.rows]
    .filter((row) => {
      if (!deferredSearchText) {
        return true;
      }

      return [row.sku, row.name, row.description]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(deferredSearchText));
    })
    .filter((row) => actionFilter === "all" || row.action === actionFilter)
    .filter((row) => movementFilter === "all" || row.movement_status === movementFilter)
    .sort((left, right) => {
      const actionOrder = {
        "restock-now": 0,
        "reorder-soon": 1,
        "review-stock": 2,
        healthy: 3,
      };
      const gapDifference = Number(right.reorder_gap || 0) - Number(left.reorder_gap || 0);
      const valueDifference = Number(right.stock_value || 0) - Number(left.stock_value || 0);
      return actionOrder[left.action] - actionOrder[right.action] || gapDifference || valueDifference;
    });

  const topValueItems = [...filteredRows]
    .sort((left, right) => Number(right.stock_value || 0) - Number(left.stock_value || 0))
    .slice(0, 6)
    .map((row) => ({
      name: row.sku,
      value: Number(row.stock_value || 0),
    }));

  const actionChartRows = analysis.action_breakdown
    .filter((entry) => entry.count > 0)
    .map((entry) => ({
      ...entry,
      color: actionColors[entry.key],
    }));

  const watchlistRows = filteredRows
    .filter((row) => row.action !== "healthy")
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <section className="app-card overflow-hidden rounded-[1.75rem]">
        <div className="bg-gradient-to-r from-emerald-950 via-teal-900 to-cyan-900 px-6 py-7 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-emerald-100/80">
            Stock Analysis
          </p>
          <h1 className="mt-2 text-3xl font-extrabold">Inventory Health Monitor</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-emerald-50/90">
            Use this screen before stock updates to spot low stock, slow-moving items,
            no-movement inventory, and restock priorities using your existing items,
            movements, and sales history.
          </p>
        </div>

        <div className="grid gap-4 p-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-[1.5rem] border border-slate-200 bg-white/80 p-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
              Analysis Window
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {periodOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setDays(option.value)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                    days === option.value
                      ? "bg-emerald-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <p className="mt-4 text-sm text-slate-600">
              Reviewing movements and sales from{" "}
              <span className="font-semibold text-slate-900">
                {formatDate(analysis.period?.from_date)}
              </span>{" "}
              to{" "}
              <span className="font-semibold text-slate-900">
                {formatDate(analysis.period?.to_date)}
              </span>
              .
            </p>
          </div>

          <div className="rounded-[1.5rem] border border-slate-200 bg-white/80 p-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
              Filters
            </p>
            <div className="mt-3 grid gap-3 md:grid-cols-3">
              <input
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search SKU or item"
                className="rounded-2xl border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={actionFilter}
                onChange={(event) => setActionFilter(event.target.value)}
                className="rounded-2xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="all">All Actions</option>
                <option value="restock-now">Restock Now</option>
                <option value="reorder-soon">Reorder Soon</option>
                <option value="review-stock">Review Stock</option>
                <option value="healthy">Healthy</option>
              </select>
              <select
                value={movementFilter}
                onChange={(event) => setMovementFilter(event.target.value)}
                className="rounded-2xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="all">All Movement</option>
                <option value="fast-moving">Fast Moving</option>
                <option value="slow-moving">Slow Moving</option>
                <option value="no-movement">No Movement</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {error ? <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <StatCard
          label="Tracked Goods"
          value={analysis.summary?.total_items ?? 0}
          tone="slate"
        />
        <StatCard
          label="Stock Value"
          value={formatCurrency(analysis.summary?.stock_value_total)}
          tone="emerald"
        />
        <StatCard
          label="Below Reorder"
          value={analysis.summary?.below_reorder_count ?? 0}
          tone="orange"
        />
        <StatCard
          label="Out Of Stock"
          value={analysis.summary?.out_of_stock_count ?? 0}
          tone="red"
        />
        <StatCard
          label="No Movement"
          value={analysis.summary?.no_movement_count ?? 0}
          tone="blue"
        />
        <StatCard
          label="Sold Qty"
          value={formatQuantity(analysis.summary?.sold_quantity_total)}
          tone="slate"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="app-card rounded-[1.75rem] p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Top Stock Value</h2>
              <p className="mt-1 text-sm text-slate-600">
                Highest-value items in the current filtered view.
              </p>
            </div>
          </div>

          <div className="mt-5 h-80">
            {topValueItems.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topValueItems} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: "#475569", fontSize: 12 }} />
                  <YAxis
                    tick={{ fill: "#475569", fontSize: 12 }}
                    tickFormatter={(value) => `${Math.round(value / 1000)}k`}
                  />
                  <Tooltip content={<ValueTooltip formatter={formatCurrency} />} />
                  <Bar dataKey="value" radius={[10, 10, 0, 0]} fill="#047857" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-[1.5rem] bg-slate-50 text-sm text-slate-500">
                No value data available for the current filters.
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="app-card rounded-[1.75rem] p-5">
            <h2 className="text-lg font-extrabold text-slate-900">Action Mix</h2>
            <p className="mt-1 text-sm text-slate-600">
              How the current stock is split between urgent, review, and healthy actions.
            </p>

            <div className="mt-5 grid gap-4 md:grid-cols-[0.9fr_1.1fr]">
              <div className="h-56">
                {actionChartRows.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={actionChartRows}
                        dataKey="count"
                        nameKey="label"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={3}
                      >
                        {actionChartRows.map((entry) => (
                          <Cell key={entry.key} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<ValueTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center rounded-[1.5rem] bg-slate-50 text-sm text-slate-500">
                    No action mix available.
                  </div>
                )}
              </div>

              <div className="space-y-3">
                {analysis.action_breakdown.map((entry) => (
                  <div
                    key={entry.key}
                    className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: actionColors[entry.key] }}
                      />
                      <span className="text-sm font-semibold text-slate-700">
                        {entry.label}
                      </span>
                    </div>
                    <span className="text-sm font-bold text-slate-900">{entry.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="app-card rounded-[1.75rem] p-5">
            <h2 className="text-lg font-extrabold text-slate-900">Priority Watchlist</h2>
            <p className="mt-1 text-sm text-slate-600">
              Items that need the quickest stock attention before you post adjustments.
            </p>

            <div className="mt-4 space-y-3">
              {watchlistRows.length ? (
                watchlistRows.map((row) => (
                  <div
                    key={row.item_id}
                    className="rounded-[1.25rem] border border-slate-200 bg-white/80 px-4 py-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {row.sku} - {row.name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          On hand {formatQuantity(row.stock_on_hand)} {row.unit} | Reorder{" "}
                          {formatQuantity(row.reorder_level)} {row.unit}
                        </p>
                      </div>
                      <StatusPill value={row.action} type="action" />
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-[1.25rem] bg-emerald-50 px-4 py-4 text-sm text-emerald-800">
                  No urgent stock action in the current filtered view.
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="app-card rounded-[1.75rem] p-5">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Item Analysis Table</h2>
            <p className="mt-1 text-sm text-slate-600">
              This combines master item data, current stock position, recent movement, and
              selling pace so you can decide whether to reorder, review, or leave stock as is.
            </p>
          </div>
          <p className="text-sm text-slate-500">
            Showing <span className="font-bold text-slate-900">{filteredRows.length}</span> items
          </p>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-600">
                <th className="px-3 py-2">Item</th>
                <th className="px-3 py-2">On Hand</th>
                <th className="px-3 py-2">Reorder</th>
                <th className="px-3 py-2">Gap</th>
                <th className="px-3 py-2">In</th>
                <th className="px-3 py-2">Out</th>
                <th className="px-3 py-2">Sold</th>
                <th className="px-3 py-2">Days Cover</th>
                <th className="px-3 py-2">Last Sale</th>
                <th className="px-3 py-2">Value</th>
                <th className="px-3 py-2">Movement</th>
                <th className="px-3 py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td className="px-3 py-6 text-slate-500" colSpan="12">
                    Loading stock analysis...
                  </td>
                </tr>
              ) : filteredRows.length ? (
                filteredRows.map((row) => (
                  <tr key={row.item_id} className="border-b border-slate-100 align-top">
                    <td className="px-3 py-3">
                      <p className="font-bold text-slate-900">{row.sku}</p>
                      <p className="text-slate-700">{row.name}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Avg/day {formatDecimal(row.average_daily_sales)} | Last movement{" "}
                        {formatDate(row.last_movement_date)}
                      </p>
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-900">
                      {formatQuantity(row.stock_on_hand)} {row.unit}
                    </td>
                    <td className="px-3 py-3">{formatQuantity(row.reorder_level)}</td>
                    <td className="px-3 py-3">{formatQuantity(row.reorder_gap)}</td>
                    <td className="px-3 py-3 text-emerald-700">
                      {formatQuantity(row.quantity_in_period)}
                    </td>
                    <td className="px-3 py-3 text-rose-700">
                      {formatQuantity(row.quantity_out_period)}
                    </td>
                    <td className="px-3 py-3">{formatQuantity(row.sold_quantity_period)}</td>
                    <td className="px-3 py-3">
                      {row.days_of_cover ? `${formatDecimal(row.days_of_cover)} days` : "-"}
                    </td>
                    <td className="px-3 py-3">
                      <div>{formatDate(row.last_sale_date)}</div>
                      <div className="text-xs text-slate-500">
                        {row.days_since_last_sale === null
                          ? "No sale yet"
                          : `${row.days_since_last_sale} days ago`}
                      </div>
                    </td>
                    <td className="px-3 py-3">{formatCurrency(row.stock_value)}</td>
                    <td className="px-3 py-3">
                      <StatusPill value={row.movement_status} type="movement" />
                    </td>
                    <td className="px-3 py-3">
                      <StatusPill value={row.action} type="action" />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="px-3 py-6 text-slate-500" colSpan="12">
                    No stock analysis rows match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {analysis.movement_breakdown.map((entry) => (
            <div key={entry.key} className="rounded-2xl bg-slate-50 px-4 py-3">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
                {entry.label}
              </p>
              <p className="mt-2 text-lg font-extrabold text-slate-900">{entry.count}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
