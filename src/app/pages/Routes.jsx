import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import HomePage from "@/features/home/pages/HomePage.jsx";
import SignInPage from "@/features/auth/pages/SignInPage.jsx";
import PosPage from "@/features/staff/NikePosPage.jsx";
import StaffShiftPage from "@/features/staff/StaffShiftPage.jsx";
import StaffSalesOrdersPage from "@/features/staff/StaffSalesOrdersPage.jsx";
import VnpayReturnPage from "@/features/staff/VnpayReturnPage.jsx";

const NotFound = lazy(() => import("@/shared/pages/NotFound.jsx"));

const AdminDashboardPage = lazy(() => import("@/features/franchiseAdmin").then((m) => ({ default: m.AdminDashboardPage })));
const ApplicationListPage = lazy(() => import("@/features/franchiseAdmin").then((m) => ({ default: m.ApplicationListPage })));
const ApplicationDetailPage = lazy(() => import("@/features/franchiseAdmin").then((m) => ({ default: m.ApplicationDetailPage })));
const AdminInspectionPage = lazy(() => import("@/features/franchiseAdmin").then((m) => ({ default: m.AdminInspectionPage })));
const AdminInspectionDetailPage = lazy(() => import("@/features/franchiseAdmin").then((m) => ({ default: m.AdminInspectionDetailPage })));
const FranchiseeListPage = lazy(() => import("@/features/franchiseAdmin").then((m) => ({ default: m.FranchiseeListPage })));
const CreateContractPage = lazy(() => import("@/features/admin").then((m) => ({ default: m.CreateContractPage })));
const AdminPurchaseOrdersPage = lazy(() => import("@/features/franchiseAdmin").then((m) => ({ default: m.AdminPurchaseOrdersPage })));
const StoresPage = lazy(() => import("@/features/franchiseAdmin").then((m) => ({ default: m.StoresPage })));
const AdminQuarterlyRevenuePage = lazy(() => import("@/features/franchiseAdmin").then((m) => ({ default: m.AdminQuarterlyRevenuePage })));
const AdminContractsPage = lazy(() => import("@/features/franchiseAdmin").then((m) => ({ default: m.AdminContractsPage })));

const FranchiseeDashboardPage = lazy(() => import("@/features/franchisee").then((m) => ({ default: m.FranchiseeDashboardPage })));
const FranchiseeStorePage = lazy(() => import("@/features/franchisee").then((m) => ({ default: m.FranchiseeStorePage })));
const FranchiseeStaffPage = lazy(() => import("@/features/franchisee").then((m) => ({ default: m.FranchiseeStaffPage })));
const FranchiseePurchaseOrdersPage = lazy(() => import("@/features/franchisee").then((m) => ({ default: m.FranchiseePurchaseOrdersPage })));
const FranchiseePurchaseOrderPaymentResultPage = lazy(() =>
  import("@/features/franchisee/pages/FranchiseePurchaseOrderPaymentResultPage/FranchiseePurchaseOrderPaymentResultPage.jsx")
);
const FranchiseeContractsPage = lazy(() => import("@/features/franchisee").then((m) => ({ default: m.FranchiseeContractsPage })));
const FranchiseeContractPreviewPage = lazy(() => import("@/features/franchisee/pages/FranchiseeContractPreviewPage/FranchiseeContractPreviewPage.jsx"));

const ManagerInventoryPage = lazy(() => import("@/features/manager/pages/ManagerInventoryPage.jsx"));
const ManagerShiftSchedulePage = lazy(() => import("@/features/manager/pages/ManagerShiftSchedulePage.jsx"));
const ManagerPurchaseOrdersPage = lazy(() => import("@/features/manager/pages/ManagerPurchaseOrdersPage.jsx"));
const ManagerPosOrdersPage = lazy(() => import("@/features/manager/pages/ManagerPosOrdersPage.jsx"));

const ConsultantDashboardPage = lazy(() => import("@/features/consultant").then((m) => ({ default: m.ConsultantDashboardPage })));
const ConsultantApplicationDetailPage = lazy(() => import("@/features/consultant").then((m) => ({ default: m.ConsultantApplicationDetailPage })));
const PoolApplicationPage = lazy(() => import("@/features/consultant").then((m) => ({ default: m.PoolApplicationPage })));

const InspectorDashboardPage = lazy(() => import("@/features/inspector/pages/InspectorDashboardPage.jsx"));
const InspectorStoresPage = lazy(() => import("@/features/inspector/pages/InspectorStoresPage.jsx"));

const ContractViewPage = lazy(() => import("@/features/contract").then((m) => ({ default: m.ContractViewPage })));

const AppRoutes = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/signin" element={<SignInPage />} />
        <Route path="/contracts" element={<ContractViewPage />} />
        <Route path="/contracts/sign" element={<ContractViewPage />} />
        <Route path="/contracts/:contractId" element={<ContractViewPage />} />

        <Route path="/pos" element={<PosPage />} />
        <Route path="/payments/vnpay/return" element={<VnpayReturnPage />} />
        <Route path="/staff/shifts" element={<StaffShiftPage />} />
        <Route path="/staff/sales-orders" element={<StaffSalesOrdersPage />} />
        <Route path="/staff/pos" element={<Navigate to="/pos" replace />} />

        <Route path="/manager/shift" element={<ManagerShiftSchedulePage />} />
        <Route path="/manager/inventory" element={<ManagerInventoryPage />} />
        <Route path="/manager/purchase-orders" element={<ManagerPurchaseOrdersPage />} />
        <Route path="/manager/sales-orders" element={<ManagerPosOrdersPage />} />
        <Route path="/manager/staff" element={<Navigate to="/manager/shift" replace />} />
        <Route path="/manager/warehouse" element={<Navigate to="/manager/inventory" replace />} />

        <Route path="/franchisee/dashboard" element={<FranchiseeDashboardPage />} />
        <Route path="/franchisee/stores" element={<FranchiseeStorePage />} />
        <Route path="/franchisee/staff" element={<FranchiseeStaffPage />} />
        <Route path="/franchisee/purchase-orders" element={<FranchiseePurchaseOrdersPage />} />
        <Route path="/franchisee/purchase-orders/payment-result" element={<FranchiseePurchaseOrderPaymentResultPage />} />
        <Route path="/purchase-orders/payment-result" element={<Navigate to="/franchisee/purchase-orders/payment-result" replace />} />
        <Route path="/franchisee/contracts" element={<FranchiseeContractsPage />} />
        <Route path="/franchisee/contracts/:contractId" element={<FranchiseeContractPreviewPage />} />

        <Route path="/franchisee/nhan-su" element={<Navigate to="/franchisee/staff" replace />} />
        <Route path="/franchisee/purchase-order" element={<Navigate to="/franchisee/purchase-orders" replace />} />
        <Route path="/franchisee/hop-dong" element={<Navigate to="/franchisee/contracts" replace />} />

        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        <Route path="/admin/quarterly-revenue" element={<AdminQuarterlyRevenuePage />} />
        <Route path="/admin/stores" element={<StoresPage />} />
        <Route path="/admin/purchase-orders" element={<AdminPurchaseOrdersPage />} />
        <Route path="/admin/contracts" element={<AdminContractsPage />} />
        <Route path="/admin/applications" element={<ApplicationListPage />} />
        <Route path="/admin/applications/:id" element={<ApplicationDetailPage />} />
        <Route path="/admin/inspections" element={<AdminInspectionPage />} />
        <Route path="/admin/inspections/:id" element={<AdminInspectionDetailPage />} />
        <Route path="/admin/franchisees" element={<FranchiseeListPage />} />
        <Route path="/admin/tao-hop-dong" element={<CreateContractPage />} />

        <Route path="/consultant/dashboard" element={<ConsultantDashboardPage />} />
        <Route path="/consultant/applications/:id" element={<ConsultantApplicationDetailPage />} />
        <Route path="/consultant/pool" element={<PoolApplicationPage />} />

        <Route path="/inspector/dashboard" element={<InspectorDashboardPage />} />
        <Route path="/inspector/stores" element={<InspectorStoresPage />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;



