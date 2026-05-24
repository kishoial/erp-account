import { Navigate } from "react-router-dom";

export default function InventoryRoute({ children }) {
  const token = localStorage.getItem("token");
  const selectedCompanyId = localStorage.getItem("company_id");
  const selectedCompanyInventory =
    localStorage.getItem("selected_company_can_access_inventory");
  const canAccessInventory = selectedCompanyId
    ? selectedCompanyInventory === "true"
    : localStorage.getItem("can_access_inventory") === "true";

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (!canAccessInventory) {
    return <Navigate to="/module-select" replace />;
  }

  return children;
}
