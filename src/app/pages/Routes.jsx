import { Route, Routes } from "react-router-dom";
import NotFound from "@/shared/pages/NotFound.jsx";
import { HomePage } from "@/features/home";
import { CreateContractPage } from "@/features/admin";
import { FranchiseeDashboardPage } from "@/features/franchisee";

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/admin/tao-hop-dong" element={<CreateContractPage />} />
      <Route path="/franchisee/dashboard" element={<FranchiseeDashboardPage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default AppRoutes;
