import { useEffect, useState } from "react";

export default function AdminSubscriptions() {
  const [companies, setCompanies] = useState([]);

  useEffect(() => {
    fetch("http://localhost:8000/api/company/", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setCompanies(data);
        }
      });
  }, []);

  const plans = companies.reduce((acc, company) => {
    const plan = company.subscription || "free";
    acc[plan] = (acc[plan] || 0) + 1;
    return acc;
  }, {});

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Subscriptions</h1>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {Object.entries(plans).map(([plan, count]) => (
          <div key={plan} className="bg-white rounded shadow p-4">
            <h2 className="text-lg font-semibold capitalize">{plan}</h2>
            <p className="text-3xl font-bold mt-2">{count}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
