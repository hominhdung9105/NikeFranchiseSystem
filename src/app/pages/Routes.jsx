import React from 'react';
import { Routes, Route } from 'react-router-dom';
import HomePage from '../../features/home/pages/HomePage';
import { StoreManager, StaffManager } from '../../features/manager';
import PurchaseOrder from '../../features/purchase/pages/PurchaseOrder/PurchaseOrder';
const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/manager/stores" element={<StoreManager />} />
      <Route path="/manager/staff" element={<StaffManager />} />
      <Route path="/purchase/orders" element={<PurchaseOrder />} />
    </Routes>
  );
};

export default AppRoutes;
