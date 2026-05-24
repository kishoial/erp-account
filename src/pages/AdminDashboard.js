import { useEffect, useState } from "react";

export default function AdminDashboard() {
  const [companies, setCompanies] = useState([]);

  useEffect(() => {
    fetch("http://localhost:8000/api/company/", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => {
        if (res.status === 401) {
          alert("Session expired. Login again.");
          localStorage.removeItem("token");
          window.location.href = "/login";
          return;
        }
        return res.json();
      })
      .then((data) => {
        if (data) setCompanies(data);
      });
  }, []);

  return (
    <div>
      {/* Title */} <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>
      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-blue-500 text-white p-4 rounded shadow">
          <h2 className="text-lg">Total Companies</h2>
          <p className="text-2xl font-bold">{companies.length}</p>
        </div>

        <div className="bg-green-500 text-white p-4 rounded shadow">
          <h2 className="text-lg">Active Plans</h2>
          <p className="text-2xl font-bold">
            {companies.filter((c) => c.subscription).length}
          </p>
        </div>

        <div className="bg-yellow-500 text-white p-4 rounded shadow">
          <h2 className="text-lg">Free Users</h2>
          <p className="text-2xl font-bold">
            {companies.filter((c) => !c.subscription).length}
          </p>
        </div>
      </div>
      {/* Company List */}
      <div className="bg-white shadow rounded">
        <table className="w-full">
          <thead className="bg-gray-200">
            <tr>
              <th className="p-2 text-left">Name</th>
              <th className="p-2 text-left">User</th>
              <th className="p-2 text-left">Email</th>
              <th className="p-2 text-left">Phone</th>
              <th className="p-2 text-left">GST</th>
              <th className="p-2 text-left">Address</th>
              <th className="p-2 text-left">Plan</th>
            </tr>
          </thead>

          <tbody>
            {companies.map((c) => (
              <tr key={c.id} className="border-t">
                <td className="p-2 font-semibold">{c.name}</td>
                <td className="p-2">{c.created_by || "-"}</td>
                <td className="p-2">{c.email || "-"}</td>
                <td className="p-2">{c.phone || "-"}</td>
                <td className="p-2">{c.gst || "-"}</td>
                <td className="p-2">{c.address || "-"}</td>
                <td className="p-2">
                  {c.subscription ? c.subscription : "Free"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
