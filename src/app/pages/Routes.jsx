import { Route, Routes } from "react-router-dom";
import NotFound from "@/shared/pages/NotFound.jsx";
import { HomePage } from "@/features/home";
import { CreateContractPage } from "@/features/admin";
import { FranchiseeDashboardPage } from "@/features/franchisee";

import React from 'react';
import { Routes, Route } from 'react-router-dom';
import HomePage from '../../features/home/pages/HomePage';
import { StoreManager, StaffManager } from '../../features/manager';
import PurchaseOrder from '../../features/purchase/pages/PurchaseOrder/PurchaseOrder';
const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/admin/tao-hop-dong" element={<CreateContractPage />} />
      <Route path="/franchisee/dashboard" element={<FranchiseeDashboardPage />} />
      <Route path="*" element={<NotFound />} />
      <Route path="/manager/stores" element={<StoreManager />} />
      <Route path="/manager/staff" element={<StaffManager />} />
      <Route path="/purchase/orders" element={<PurchaseOrder />} />
    </Routes>
  );
};

export default AppRoutes;
