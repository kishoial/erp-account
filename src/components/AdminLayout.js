import { Link } from "react-router-dom";

export default function AdminLayout({ children }) {
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("is_admin");
    localStorage.removeItem("can_access_accounting");
    localStorage.removeItem("can_access_inventory");
    localStorage.removeItem("company_id");
    window.location.href = "/login";
  };

  return (
    <div className="min-h-screen lg:flex lg:h-screen lg:overflow-hidden">
      {/* Sidebar */}
      <div className="w-full bg-gray-900 p-4 text-white lg:h-screen lg:w-64 lg:shrink-0 lg:overflow-y-auto">
        <h2 className="text-xl font-bold mb-6">Admin Panel</h2>

        <ul>
          <li className="mb-2">
            <Link to="/admin-dashboard">Dashboard</Link>
          </li>

          <li className="mb-2">
            <Link to="/admin-users">Users</Link>
          </li>

          <li className="mb-2">
            <Link to="/admin-companies">Companies</Link>
          </li>

          <li className="mb-2">
            <Link to="/admin-subscriptions">Subscriptions</Link>
          </li>
        </ul>

        <button onClick={handleLogout} className="mt-6 text-red-400">
          Logout
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 bg-gray-100 p-6 lg:min-h-0 lg:overflow-y-auto">{children}</div>
    </div>
  );
}
