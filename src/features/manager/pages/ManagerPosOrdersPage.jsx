import { useCallback, useEffect, useMemo, useState } from "react";
import ManagerMenu from "../components/managerMenu/ManagerMenu";
import {
  getPosOrderById,
  getPosOrderPayment,
  getPosOrders,
} from "@/shared/api/pos.js";
import "./managerShared.css";
import "./ManagerPosOrdersPage.css";

const currencyFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

const formatCurrency = (value) => currencyFormatter.format(Number(value || 0));

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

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

      <section className="manager-stat-grid">
        <article className="manager-surface manager-stat">
          <div className="manager-stat__label">Orders in view</div>
          <div className="manager-stat__value">{summary.totalOrders}</div>
        </article>
        <article className="manager-surface manager-stat">
          <div className="manager-stat__label">Paid orders</div>
          <div className="manager-stat__value">{summary.paidOrders}</div>
        </article>
        <article className="manager-surface manager-stat">
          <div className="manager-stat__label">Pending payments</div>
          <div className="manager-stat__value">{summary.pendingOrders}</div>
        </article>
        <article className="manager-surface manager-stat">
          <div className="manager-stat__label">Sales total</div>
          <div className="manager-stat__value">{formatCurrency(summary.totalRevenue)}</div>
        </article>
      </section>

      <section className="manager-surface manager-schedule-board manager-sales-orders-page">
        <div className="manager-toolbar manager-sales-orders__toolbar">
          <div>
            <h2>Recent POS orders</h2>
            <div className="manager-toolbar__meta">
              Search by order code and click a row to inspect item detail and payment metadata.
            </div>
          </div>
          <input
            type="search"
            className="manager-input manager-sales-orders__search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search order code..."
          />
        </div>

        {loading ? <div className="manager-feedback">Loading sales orders...</div> : null}
        {error ? <div className="manager-feedback manager-feedback--error">{error}</div> : null}

        {!loading ? (
          <div className="manager-table-wrap">
            <table className="manager-table manager-sales-orders__table">
              <thead>
                <tr>
                  <th>Order Code</th>
                  <th>Order Status</th>
                  <th>Payment Status</th>
                  <th>Payment Method</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Created At</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={7}>No POS orders found.</td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr
                      key={order.orderId}
                      className="manager-sales-orders__row"
                      onClick={() => openOrderDetail(order.orderId)}
                    >
                      <td>{order.orderCode || "-"}</td>
                      <td>
                        <span className={getStatusClassName(order.status)}>{order.status || "Unknown"}</span>
                      </td>
                      <td>
                        <span className={getStatusClassName(order.paymentStatus)}>
                          {order.paymentStatus || "Unknown"}
                        </span>
                      </td>
                      <td>{order.paymentMethod || "-"}</td>
                      <td>{order.totalItems}</td>
                      <td>{formatCurrency(order.totalAmount)}</td>
                      <td>{formatDateTime(order.createdAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      {selectedOrder || detailLoading ? (
        <div className="manager-sales-orders__modal-overlay" onClick={closeOrderDetail}>
          <section
            className="manager-surface manager-sales-orders__modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="manager-toolbar">
              <div>
                <h2>Order Detail {selectedOrder?.orderCode ? `- ${selectedOrder.orderCode}` : ""}</h2>
                <div className="manager-toolbar__meta">
                  Check sold items, payment method, transaction code, and current payment status.
                </div>
              </div>
              <button type="button" className="manager-button manager-button--secondary" onClick={closeOrderDetail}>
                Close
              </button>
            </div>

            {detailLoading ? (
              <div className="manager-feedback">Loading order detail...</div>
            ) : selectedOrder ? (
              <>
                <div className="manager-sales-orders__detail-grid">
                  <article className="manager-feedback">
                    <span>Order Status</span>
                    <strong className={getStatusClassName(selectedOrder.status)}>{selectedOrder.status}</strong>
                  </article>
                  <article className="manager-feedback">
                    <span>Payment Status</span>
                    <strong className={getStatusClassName(selectedPayment?.status || selectedOrder.paymentStatus)}>
                      {selectedPayment?.status || selectedOrder.paymentStatus}
                    </strong>
                  </article>
                  <article className="manager-feedback">
                    <span>Payment Method</span>
                    <strong>{selectedPayment?.method || selectedOrder.paymentMethod || "-"}</strong>
                  </article>
                  <article className="manager-feedback">
                    <span>Total Amount</span>
                    <strong>{formatCurrency(selectedOrder.totalAmount)}</strong>
                  </article>
                  <article className="manager-feedback">
                    <span>Transaction Code</span>
                    <strong>{selectedPayment?.transactionCode || "-"}</strong>
                  </article>
                  <article className="manager-feedback">
                    <span>Paid At</span>
                    <strong>{formatDateTime(selectedPayment?.paidAt)}</strong>
                  </article>
                </div>

                <div className="manager-table-wrap">
                  <table className="manager-table manager-sales-orders__detail-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>SKU</th>
                        <th>Color</th>
                        <th>Size</th>
                        <th>Quantity</th>
                        <th>Unit Price</th>
                        <th>Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrder.items.length ? (
                        selectedOrder.items.map((item) => (
                          <tr key={item.id}>
                            <td>{item.productName}</td>
                            <td>{item.sku}</td>
                            <td>{item.color || "-"}</td>
                            <td>{item.size || "-"}</td>
                            <td>{item.quantity}</td>
                            <td>{formatCurrency(item.unitPrice)}</td>
                            <td>{formatCurrency(item.subTotal)}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7}>No items found for this order.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="manager-feedback manager-feedback--error">Unable to load order detail.</div>
            )}
          </section>
        </div>
      ) : null}
    </section>
  );
};

export default ManagerPosOrdersPage;
