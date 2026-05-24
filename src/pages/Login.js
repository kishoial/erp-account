import { useState } from "react";

function getDefaultRoute(data) {
  if (data.is_admin) {
    return "/admin-dashboard";
  }

  if (data.can_access_accounting && data.can_access_inventory) {
    return "/module-select";
  }

  if (data.can_access_inventory) {
    return "/inventory-dashboard";
  }

  return "/";
}

export default function Login() {
  const [form, setForm] = useState({
    username: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    fetch("http://localhost:8000/api/token/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(form),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.detail || "Login failed.");
        }
        return data;
      })
      .then((data) => {
        localStorage.setItem("token", data.access);
        localStorage.setItem("is_admin", String(Boolean(data.is_admin)));
        localStorage.setItem(
          "can_access_accounting",
          String(Boolean(data.can_access_accounting)),
        );
        localStorage.setItem(
          "can_access_inventory",
          String(Boolean(data.can_access_inventory)),
        );
        window.location.href = getDefaultRoute(data);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(244,184,96,0.22),_transparent_20rem),radial-gradient(circle_at_bottom_right,_rgba(15,76,129,0.18),_transparent_26rem)]" />

      <div className="app-card relative grid w-full max-w-5xl overflow-hidden rounded-[2rem] lg:grid-cols-[1.05fr_0.95fr]">
        <div className="bg-slate-950 px-8 py-10 text-white md:px-10">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-400">
            ERP Accounting
          </p>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight">
            Books, stock, billing, and reporting in one workspace.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-slate-300">
            Sign in once, then route users into accounting, inventory, or both,
            using the same company and accounting package.
          </p>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-2xl font-extrabold">ACC</p>
              <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-400">
                Accounting
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-2xl font-extrabold">INV</p>
              <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-400">
                Inventory
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-2xl font-extrabold">GL</p>
              <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-400">
                Shared finance core
              </p>
            </div>
          </div>
        </div>

        <div className="px-8 py-10 md:px-10">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">
            Welcome back
          </p>
          <h2 className="mt-3 text-3xl font-extrabold text-slate-900">Sign in</h2>
          <p className="mt-2 text-sm text-slate-500">
            Access the module set assigned to this user account.
          </p>

          <form onSubmit={handleLogin} className="mt-8 space-y-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Username
              </label>
              <input
                placeholder="Enter username"
                className="app-input block w-full rounded-2xl px-4 py-3"
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Password
              </label>
              <input
                type="password"
                placeholder="Enter password"
                className="app-input block w-full rounded-2xl px-4 py-3"
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>

            {error ? <p className="text-sm font-semibold text-red-600">{error}</p> : null}

            <button
              className="app-button app-button-primary w-full"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Login"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
