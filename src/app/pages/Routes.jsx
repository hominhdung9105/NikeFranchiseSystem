import NotFound from "@/shared/pages/NotFound.jsx";
import { HomePage } from "@/features/home";
import { CreateContractPage } from "@/features/admin";
import  FranchiseeDashboardPage  from "@/features/franchisee/pages/FranchiseeDashboardPage/FranchiseeDashboardPage.jsx";
import  FranchiseeStorePage  from "@/features/franchisee/pages/FranchiseeStorePage/FranchiseeStorePage.jsx";
import { ContractViewPage } from "@/features/contract";
import { FranchiseeDashboardPage } from "@/features/franchisee";
import { StoreManager, StaffManager, WarehouseManager } from "../../features/manager";
import {
  ConsultantApplicationDetailPage,
  ConsultantDashboardPage,
  PoolApplicationPage,
} from "../../features/consultant";
import { Navigate, Route, Routes } from "react-router-dom";
import SignInPage from "@/features/auth/pages/SignInPage.jsx";
import { FranchiseeDashboardPage, RevenueChart } from "@/features/franchisee";
import { StoreManager, StaffManager } from '../../features/manager';
import { ConsultantApplicationDetailPage, ConsultantDashboardPage, PoolApplicationPage } from '../../features/consultant';
import { ManagerInventoryPage } from "../../features/manager";
import { Navigate, Route, Routes } from 'react-router-dom';
import SignInPage from '@/features/auth/pages/SignInPage.jsx';
import PosPage from '@/features/staff/NikePOSPage.jsx';
import ShiftManagePage from '@/features/manager/pages/ShiftManager/ShiftManager.jsx';
import {
  AdminDashboardPage,
  ApplicationDetailPage,
  ApplicationListPage,
  AdminInspectionPage,
  AdminInspectionDetailPage,
  FranchiseeListPage,
  AdminPurchaseOrdersPage,
  AdminInventoryPage,
  StoresPage,
  PurchaseOrderPage,
  AdminQuarterlyRevenuePage,
} from "@/features/franchiseAdmin";

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/signin" element={<SignInPage />} />
      <Route path="/pos" element={<PosPage />} />
      <Route path="/manager/shift" element={<ShiftManagePage />} />
      <Route path="/admin/tao-hop-dong" element={<CreateContractPage />} />
      <Route
        path="/franchisee/dashboard"
        element={<FranchiseeDashboardPage />}
      />
      <Route path="/franchisee/revenue" element={<RevenueChart />} />
      <Route path="/franchisee/stores" element={<FranchiseeStorePage />} />
      <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
      <Route
        path="/admin/quarterly-revenue"
        element={<AdminQuarterlyRevenuePage />}
      />
      <Route path="/admin/stores" element={<StoresPage />} />
      <Route path="/admin/purchase-orders" element={<PurchaseOrderPage />} />
      <Route path="/admin/applications" element={<ApplicationListPage />} />
      <Route
        path="/admin/applications/:id"
        element={<ApplicationDetailPage />}
      />
      <Route path="/admin/inspections" element={<AdminInspectionPage />} />
      <Route
        path="/admin/inspections/:id"
        element={<AdminInspectionDetailPage />}
      />
      <Route path="/admin/franchisees" element={<FranchiseeListPage />} />
      <Route path="/admin/purchase-orders" element={<AdminPurchaseOrdersPage />} />
      <Route path="/admin/inventory" element={<AdminInventoryPage />} />
      <Route path="/contracts" element={<ContractViewPage />} />
      <Route path="/contracts/:contractId" element={<ContractViewPage />} />
      <Route path="*" element={<NotFound />} />
      <Route path="/manager/stores" element={<StoreManager />} />
      <Route path="/manager/staff" element={<StaffManager />} />
      <Route path="/manager/warehouse" element={<WarehouseManager />} />
      <Route
        path="/consultant/dashboard"
        element={<ConsultantDashboardPage />}
      />
      <Route
        path="/consultant/applications/:id"
        element={<ConsultantApplicationDetailPage />}
      />
      <Route path="/consultant/pool" element={<PoolApplicationPage />} />
      <Route path="/purchase/orders" element={<PurchaseOrder />} />
      <Route path="/staff/pos" element={<PosPage />} />
      
      <Route path="/consultant/dashboard" element={<ConsultantDashboardPage />} />
      <Route path="/consultant/applications/:id" element={<ConsultantApplicationDetailPage />} />
      <Route path="/consultant/pool" element={<PoolApplicationPage />} />
      <Route path="/manager/inventory" element={<ManagerInventoryPage />} />
    </Routes>
    
  );
};

export default AppRoutes;
