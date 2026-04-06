import { useCallback, useEffect, useMemo, useState } from "react";
import ManagerMenu from "../components/managerMenu/ManagerMenu";
import ManagerPosOrderListSection from "../components/ManagerPosOrderListSection.jsx";
import ManagerPosOrderDetailModal from "../components/ManagerPosOrderDetailModal.jsx";
import ManagerSectionHeader from "../components/ManagerSectionHeader.jsx";
import ManagerFeedbackMessage from "../components/ManagerFeedbackMessage.jsx";
import ManagerStatCards from "../components/ManagerStatCards.jsx";
import { getPosOrderById, getPosOrderPayment, getPosOrders } from "@/shared/api/pos.js";
import "./managerShared.css";
import { formatCurrencyVnd, formatDateTime } from "@/shared/utils/formatters.js";
import "./ManagerPosOrdersPage.css";

const formatCurrency = formatCurrencyVnd;
const formatOrderDateTime = (value) => formatDateTime(value, "vi-VN");

const getStatusClassName = (status = "") => {
  const normalized = String(status).toLowerCase();
  if (normalized.includes("paid") || normalized.includes("deliver") || normalized.includes("complete")) {
    return "manager-sales-orders__badge manager-sales-orders__badge--success";
  }
  if (normalized.includes("pending") || normalized.includes("unpaid")) {
    return "manager-sales-orders__badge manager-sales-orders__badge--warning";
  }
  if (normalized.includes("fail") || normalized.includes("cancel")) {
    return "manager-sales-orders__badge manager-sales-orders__badge--danger";
  }
  return "manager-sales-orders__badge manager-sales-orders__badge--muted";
};

const ManagerPosOrdersPage = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadOrders = useCallback(async (query = "") => {
    try {
      setLoading(true);
      setError("");
      const response = await getPosOrders({ query, page: 1, pageSize: 30 });
      setOrders(Array.isArray(response.items) ? response.items : []);
    } catch (apiError) {
      setOrders([]);
      setError(apiError.message || "Unable to load sales orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      loadOrders(searchTerm.trim());
    }, 250);

    return () => window.clearTimeout(timerId);
  }, [loadOrders, searchTerm]);

  const summary = useMemo(
    () => ({
      totalOrders: orders.length,
      paidOrders: orders.filter((order) => String(order.paymentStatus || "").toLowerCase().includes("paid")).length,
      pendingOrders: orders.filter((order) => String(order.paymentStatus || "").toLowerCase().includes("pending")).length,
      totalRevenue: orders.reduce((total, order) => total + Number(order.totalAmount || 0), 0),
    }),
    [orders]
  );

  const statItems = useMemo(
    () => [
      { label: "Orders in view", value: summary.totalOrders },
      { label: "Paid orders", value: summary.paidOrders },
      { label: "Pending payments", value: summary.pendingOrders },
      { label: "Sales total", value: formatCurrency(summary.totalRevenue) },
    ],
    [summary]
  );

  const openOrderDetail = async (orderId) => {
    if (!orderId) return;

    try {
      setDetailLoading(true);
      const [orderDetail, paymentDetail] = await Promise.all([
        getPosOrderById(orderId),
        getPosOrderPayment(orderId).catch(() => null),
      ]);
      setSelectedOrder(orderDetail);
      setSelectedPayment(paymentDetail);
    } catch (apiError) {
      setSelectedOrder(null);
      setSelectedPayment(null);
      setError(apiError.message || "Unable to load order detail.");
    } finally {
      setDetailLoading(false);
    }
  };

  const closeOrderDetail = () => {
    setSelectedOrder(null);
    setSelectedPayment(null);
    setDetailLoading(false);
  };

  return (
    <section className="admin-page manager-page">
      <header className="admin-page__header">
        <h1>Sales Orders</h1>
        <p className="manager-page__lead">
          Review recent POS orders, payment status, and order line items from one manager workspace.
        </p>
      </header>

      <ManagerMenu />

      <ManagerStatCards items={statItems} />

      <section className="manager-surface manager-schedule-board manager-sales-orders-page">
        <ManagerSectionHeader
          className="manager-sales-orders__toolbar"
          title="Recent POS orders"
          description="Search by order code and click a row to inspect item detail and payment metadata."
          actions={
            <input
              type="search"
              className="manager-input manager-sales-orders__search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search order code..."
            />
          }
        />

        {loading ? <ManagerFeedbackMessage>Loading sales orders...</ManagerFeedbackMessage> : null}
        {error ? <ManagerFeedbackMessage tone="error">{error}</ManagerFeedbackMessage> : null}

        {!loading ? (
          <ManagerPosOrderListSection
            orders={orders}
            getStatusClassName={getStatusClassName}
            formatCurrency={formatCurrency}
            formatDateTime={formatOrderDateTime}
            openOrderDetail={openOrderDetail}
          />
        ) : null}
      </section>

      <ManagerPosOrderDetailModal
        selectedOrder={selectedOrder}
        selectedPayment={selectedPayment}
        detailLoading={detailLoading}
        closeOrderDetail={closeOrderDetail}
        getStatusClassName={getStatusClassName}
        formatCurrency={formatCurrency}
        formatDateTime={formatOrderDateTime}
      />
    </section>
  );
};

export default ManagerPosOrdersPage;
