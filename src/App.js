import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import Layout from "./components/Layout";
import Dashboard from "./components/Dashboard";
import AccountingRoute from "./components/AccountingRoute";
import InventoryLayout from "./components/InventoryLayout";
import InventoryRoute from "./components/InventoryRoute";

import Customers from "./pages/Customers";
import Vendors from "./pages/Vendors";
import VendorBills from "./pages/VendorBills";
import VendorPayments from "./pages/VendorPayments";
import Invoices from "./pages/Invoices";
import CreditNotes from "./pages/CreditNotes";
import DebitNotes from "./pages/DebitNotes";
import GstAmendments from "./pages/GstAmendments";
import Payments from "./pages/Payments";
import Receipts from "./pages/Receipts";
import Reports from "./pages/Reports";
import CreateInvoice from "./pages/CreateInvoice";
import Ledger from "./pages/Ledger";
import Journals from "./pages/Journals";
import Login from "./pages/Login";
import BankRecon from "./pages/BankRecon";
import Expenses from "./pages/Expenses";
import Accounts from "./pages/Accounts";
import Company from "./pages/Company";
import Profile from "./pages/Profile";
import InventoryDashboard from "./pages/InventoryDashboard";
import InventoryOutstanding from "./pages/InventoryOutstanding";
import InventoryItems from "./pages/InventoryItems";
import InventoryStock from "./pages/InventoryStock";
import InventoryStockAnalysis from "./pages/InventoryStockAnalysis";
import InventorySales from "./pages/InventorySales";
import InventoryDaybook from "./pages/InventoryDaybook";
import InventoryUsers from "./pages/InventoryUsers";
import ModuleSelect from "./pages/ModuleSelect";

import AdminLayout from "./components/AdminLayout";
import AdminRoute from "./components/AdminRoute";
import AdminDashboard from "./pages/AdminDashboard";
import AdminCompanies from "./pages/AdminCompanies";
import AdminSubscriptions from "./pages/AdminSubscriptions";
import AdminUsers from "./pages/AdminUsers";

function getDefaultRoute() {
  const isAdmin = localStorage.getItem("is_admin") === "true";
  const canAccessAccounting =
    localStorage.getItem("can_access_accounting") === "true";
  const canAccessInventory =
    localStorage.getItem("can_access_inventory") === "true";

  if (isAdmin) {
    return "/admin-dashboard";
  }

  if (canAccessAccounting && canAccessInventory) {
    return "/module-select";
  }

  if (canAccessInventory) {
    return "/inventory-dashboard";
  }

  return "/";
}

function App() {
  const token = localStorage.getItem("token");

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={token ? <Navigate to={getDefaultRoute()} replace /> : <Login />}
        />

        <Route path="/module-select" element={token ? <ModuleSelect /> : <Navigate to="/login" replace />} />
        <Route
          path="/profile"
          element={token ? <Profile /> : <Navigate to="/login" replace />}
        />

        <Route
          path="/admin-dashboard"
          element={
            <AdminRoute>
              <AdminLayout>
                <AdminDashboard />
              </AdminLayout>
            </AdminRoute>
          }
        />
        <Route
          path="/admin-users"
          element={
            <AdminRoute>
              <AdminLayout>
                <AdminUsers />
              </AdminLayout>
            </AdminRoute>
          }
        />
        <Route
          path="/admin-companies"
          element={
            <AdminRoute>
              <AdminLayout>
                <AdminCompanies />
              </AdminLayout>
            </AdminRoute>
          }
        />
        <Route
          path="/admin-subscriptions"
          element={
            <AdminRoute>
              <AdminLayout>
                <AdminSubscriptions />
              </AdminLayout>
            </AdminRoute>
          }
        />

        <Route
          path="/inventory-dashboard"
          element={
            <InventoryRoute>
              <InventoryLayout>
                <InventoryDashboard />
              </InventoryLayout>
            </InventoryRoute>
          }
        />
        <Route
          path="/inventory-outstanding"
          element={
            <InventoryRoute>
              <InventoryLayout>
                <InventoryOutstanding />
              </InventoryLayout>
            </InventoryRoute>
          }
        />
        <Route
          path="/inventory-sales"
          element={
            <InventoryRoute>
              <InventoryLayout>
                <InventorySales />
              </InventoryLayout>
            </InventoryRoute>
          }
        />
        <Route
          path="/inventory-daybook"
          element={
            <InventoryRoute>
              <InventoryLayout>
                <InventoryDaybook />
              </InventoryLayout>
            </InventoryRoute>
          }
        />
        <Route
          path="/inventory-items"
          element={
            <InventoryRoute>
              <InventoryLayout>
                <InventoryItems />
              </InventoryLayout>
            </InventoryRoute>
          }
        />
        <Route
          path="/inventory-stock"
          element={
            <InventoryRoute>
              <InventoryLayout>
                <InventoryStock />
              </InventoryLayout>
            </InventoryRoute>
          }
        />
        <Route
          path="/inventory-analysis"
          element={
            <InventoryRoute>
              <InventoryLayout>
                <InventoryStockAnalysis />
              </InventoryLayout>
            </InventoryRoute>
          }
        />
        <Route
          path="/inventory-users"
          element={
            <InventoryRoute>
              <InventoryLayout>
                <InventoryUsers />
              </InventoryLayout>
            </InventoryRoute>
          }
        />

        <Route
          path="/*"
          element={
            token ? (
              <AccountingRoute>
                <Layout>
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/company" element={<Company />} />
                    <Route path="/customers" element={<Customers />} />
                    <Route path="/vendors" element={<Vendors />} />
                    <Route path="/vendor-bills" element={<VendorBills />} />
                    <Route path="/vendor-payments" element={<VendorPayments />} />
                    <Route path="/invoices" element={<Invoices />} />
                    <Route path="/credit-notes" element={<CreditNotes />} />
                    <Route path="/debit-notes" element={<DebitNotes />} />
                    <Route path="/gst-amendments" element={<GstAmendments />} />
                    <Route path="/payments" element={<Payments />} />
                    <Route path="/receipts" element={<Receipts />} />
                    <Route path="/reports" element={<Reports />} />
                    <Route path="/create-invoice" element={<CreateInvoice />} />
                    <Route path="/ledger" element={<Ledger />} />
                    <Route path="/journals" element={<Journals />} />
                    <Route path="/bank-recon" element={<BankRecon />} />
                    <Route path="/expenses" element={<Expenses />} />
                    <Route path="/accounts" element={<Accounts />} />
                  </Routes>
                </Layout>
              </AccountingRoute>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
