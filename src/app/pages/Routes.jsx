import NotFound from "@/shared/pages/NotFound.jsx";
import { HomePage } from "@/features/home";
import { CreateContractPage } from "@/features/admin";
import { ContractViewPage } from "@/features/contract";
import { FranchiseeDashboardPage, RevenueChart } from "@/features/franchisee";
import { ConsultantApplicationDetailPage, ConsultantDashboardPage, PoolApplicationPage } from '../../features/consultant';
import { ManagerInventoryPage } from "../../features/manager";
import { Navigate, Route, Routes } from 'react-router-dom';
import SignInPage from '@/features/auth/pages/SignInPage.jsx';
import PosPage from '@/features/staff/NikePosPage.jsx';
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
} from '@/features/franchiseAdmin';

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/signin" element={<SignInPage />} />
      <Route path="/pos" element={<PosPage />} />
      <Route path="/manager/shift" element={<ShiftManagePage />} />
      <Route path="/admin/tao-hop-dong" element={<CreateContractPage />} />
      <Route path="/franchisee/dashboard" element={<FranchiseeDashboardPage />} />
      <Route path="/franchisee/revenue" element={<RevenueChart />} />
      <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
      <Route path="/admin/applications" element={<ApplicationListPage />} />
      <Route path="/admin/applications/:id" element={<ApplicationDetailPage />} />
      <Route path="/admin/inspections" element={<AdminInspectionPage />} />
      <Route path="/admin/inspections/:id" element={<AdminInspectionDetailPage />} />
      <Route path="/admin/franchisees" element={<FranchiseeListPage />} />
      <Route path="/admin/purchase-orders" element={<AdminPurchaseOrdersPage />} />
      <Route path="/admin/inventory" element={<AdminInventoryPage />} />
      <Route path="/contracts" element={<ContractViewPage />} />
      <Route path="/contracts/:contractId" element={<ContractViewPage />} />
      <Route path="*" element={<NotFound />} />
      <Route path="/consultant/dashboard" element={<ConsultantDashboardPage />} />
      <Route path="/consultant/applications/:id" element={<ConsultantApplicationDetailPage />} />
      <Route path="/consultant/pool" element={<PoolApplicationPage />} />
      <Route path="/manager/inventory" element={<ManagerInventoryPage />} />
    </Routes>
  );
};

export default AppRoutes;
