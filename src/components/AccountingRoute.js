import { Navigate } from "react-router-dom";

export default function AccountingRoute({ children }) {
  const token = localStorage.getItem("token");
  const selectedCompanyId = localStorage.getItem("company_id");
  const selectedCompanyAccounting =
    localStorage.getItem("selected_company_can_access_accounting");
  const canAccessAccounting = selectedCompanyId
    ? selectedCompanyAccounting === "true"
    : localStorage.getItem("can_access_accounting") === "true";

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (!canAccessAccounting) {
    return <Navigate to="/module-select" replace />;
  }

  return children;
}
