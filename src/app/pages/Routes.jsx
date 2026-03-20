import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

// ===== No Lazy (core) =====
import HomePage from "@/features/home/pages/HomePage.jsx";
import SignInPage from "@/features/auth/pages/SignInPage.jsx";
import PosPage from "@/features/staff/NikePosPage.jsx";

// ===== Lazy =====
const NotFound = lazy(() => import("@/shared/pages/NotFound.jsx"));

// ===== Admin =====
const AdminDashboardPage = lazy(() => import("@/features/franchiseAdmin").then(m => ({ default: m.AdminDashboardPage })));
const ApplicationListPage = lazy(() => import("@/features/franchiseAdmin").then(m => ({ default: m.ApplicationListPage })));
const ApplicationDetailPage = lazy(() => import("@/features/franchiseAdmin").then(m => ({ default: m.ApplicationDetailPage })));
const AdminInspectionPage = lazy(() => import("@/features/franchiseAdmin").then(m => ({ default: m.AdminInspectionPage })));
const AdminInspectionDetailPage = lazy(() => import("@/features/franchiseAdmin").then(m => ({ default: m.AdminInspectionDetailPage })));
const FranchiseeListPage = lazy(() => import("@/features/franchiseAdmin").then(m => ({ default: m.FranchiseeListPage })));
const CreateContractPage = lazy(() => import("@/features/admin").then(m => ({ default: m.CreateContractPage })));
const AdminPurchaseOrdersPage = lazy(() => import("@/features/franchiseAdmin").then(m => ({ default: m.AdminPurchaseOrdersPage })));
const AdminInventoryPage = lazy(() => import("@/features/franchiseAdmin").then(m => ({ default: m.AdminInventoryPage })));
const StoresPage = lazy(() => import("@/features/franchiseAdmin").then(m => ({ default: m.StoresPage })));
const AdminQuarterlyRevenuePage = lazy(() => import("@/features/franchiseAdmin").then(m => ({ default: m.AdminQuarterlyRevenuePage })));

// ===== Franchisee =====
const FranchiseeDashboardPage = lazy(() => import("@/features/franchisee").then(m => ({ default: m.FranchiseeDashboardPage })));
const FranchiseeStorePage = lazy(() => import("@/features/franchisee/pages/FranchiseeStorePage/FranchiseeStorePage.jsx"));
const RevenueChart = lazy(() => import("@/features/franchisee").then(m => ({ default: m.RevenueChart })));

// ===== Manager =====
const StoreManager = lazy(() => import("@/features/manager").then(m => ({ default: m.StoreManager })));
const StaffManager = lazy(() => import("@/features/manager").then(m => ({ default: m.StaffManager })));
const WarehouseManager = lazy(() => import("@/features/manager").then(m => ({ default: m.WarehouseManager })));
const ManagerInventoryPage = lazy(() => import("@/features/manager/pages/ManagerInventoryPage.jsx").then(m => ({ default: m.ManagerInventoryPage })));
const ShiftManagePage = lazy(() => import("@/features/manager/pages/ShiftManager/ShiftManager.jsx"));

// ===== Consultant =====
const ConsultantDashboardPage = lazy(() => import("@/features/consultant").then(m => ({ default: m.ConsultantDashboardPage })));
const ConsultantApplicationDetailPage = lazy(() => import("@/features/consultant").then(m => ({ default: m.ConsultantApplicationDetailPage })));
const PoolApplicationPage = lazy(() => import("@/features/consultant").then(m => ({ default: m.PoolApplicationPage })));

// ===== Contract =====
const ContractViewPage = lazy(() => import("@/features/contract"));

const AppRoutes = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <Routes>
        {/* Public */}
        <Route path="/" element={<HomePage />} />
        <Route path="/signin" element={<SignInPage />} />

        {/* Staff */}
        <Route path="/pos" element={<PosPage />} />


        {/* Manager */}
        <Route path="/manager/shift" element={<ShiftManagePage />} />
        <Route path="/manager/stores" element={<StoreManager />} />
        <Route path="/manager/staff" element={<StaffManager />} />
        <Route path="/manager/warehouse" element={<WarehouseManager />} />
        <Route path="/manager/inventory" element={<ManagerInventoryPage />} />

        {/* Franchisee */}
        <Route path="/franchisee/dashboard" element={<FranchiseeDashboardPage />} />
        <Route path="/franchisee/stores" element={<FranchiseeStorePage />} />

        {/* Admin */}
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        <Route path="/admin/quarterly-revenue" element={<AdminQuarterlyRevenuePage />} />
        <Route path="/admin/stores" element={<StoresPage />} />
        <Route path="/admin/purchase-orders" element={<AdminPurchaseOrdersPage />} />
        <Route path="/admin/inventory" element={<AdminInventoryPage />} />
        <Route path="/admin/applications" element={<ApplicationListPage />} />
        <Route path="/admin/applications/:id" element={<ApplicationDetailPage />} />
        <Route path="/admin/inspections" element={<AdminInspectionPage />} />
        <Route path="/admin/inspections/:id" element={<AdminInspectionDetailPage />} />
        <Route path="/admin/franchisees" element={<FranchiseeListPage />} />
        <Route path="/admin/tao-hop-dong" element={<CreateContractPage />} />

        {/* Consultant */}
        <Route path="/consultant/dashboard" element={<ConsultantDashboardPage />} />
        <Route path="/consultant/applications/:id" element={<ConsultantApplicationDetailPage />} />
        <Route path="/consultant/pool" element={<PoolApplicationPage />} />

        {/* Contract */}
        <Route path="/contracts" element={<ContractViewPage />} />
        <Route path="/contracts/:contractId" element={<ContractViewPage />} />

        {/* Redirect */}
        <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />

        {/* Not Found */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;