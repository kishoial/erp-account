import { useEffect, useState } from "react";

export default function BankRecon() {
  const [data, setData] = useState([]);

  useEffect(() => {
    fetch("http://localhost:8000/reconciliation/bank-recon/", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => {
        if (res.status === 401) {
          alert("Session expired. Please login again.");
          localStorage.removeItem("token");
          window.location.href = "/login";
          return;
        }
        return res.json();
      })
      .then((data) => {
        if (data) setData(data);
      });
  }, []);

  return (
    <div>
      {" "}
      <h1 className="text-xl font-bold mb-4">Bank Reconciliation</h1>
      <table className="w-full bg-white shadow rounded">
        <thead className="bg-gray-200">
          <tr>
            <th>Date</th>
            <th>Description</th>
            <th>Amount</th>
            <th>Status</th>
          </tr>
        </thead>

        <tbody>
          {data.map((row, i) => (
            <tr key={i}>
              <td>{row.date}</td>
              <td>{row.description}</td>
              <td>₹{row.amount}</td>
              <td className={row.matched ? "text-green-600" : "text-red-600"}>
                {row.matched ? "Matched" : "Unmatched"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
