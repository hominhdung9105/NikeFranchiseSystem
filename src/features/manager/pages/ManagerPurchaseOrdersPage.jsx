import { useEffect, useState } from "react";
import { request } from "@/shared/api/http";
import { getPurchaseOrderStatuses } from "@/shared/api/statuses.js";
import { useNavigate } from "react-router-dom";
import ManagerMenu from "../components/managerMenu/ManagerMenu";
import "./managerShared.css";
import "./ManagerPurchaseOrdersPage.css";

const PURCHASE_ORDER_STATUS_MAP = {
  1: "Draft",
  2: "Submitted",
  3: "Approved",
  4: "Shipped",
  5: "Delivered",
  6: "Rejected",
  7: "PendingFranchiseeApproval",
  8: "CancelledByFranchisee",
};

const unwrapArray = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.data?.items)) return payload.data.items;
  return [];
};

const normalizeStatus = (status) => {
  if (typeof status === "number") {
    return PURCHASE_ORDER_STATUS_MAP[status] || String(status);
  }

  return String(status || "Unknown");
};

const normalizePurchaseOrder = (order = {}) => ({
  id: order.id || order.purchaseOrderId || "",
  code: order.code || order.purchaseOrderCode || "",
  storeId: order.storeId || order.store?.id || "",
  storeName: order.storeName || order.store?.name || "",
  status: normalizeStatus(order.status),
  createdAt: order.createdAt || order.createdDate || null,
  note: order.note || "",
  rejectReason: order.rejectReason || "",
  shippedAt: order.shippedAt || null,
  deliveredAt: order.deliveredAt || null,
  items: Array.isArray(order.items)
    ? order.items.map((item, index) => ({
        id: item.id || item.purchaseOrderItemId || `item-${index + 1}`,
        productName: item.productName || item.name || "Unknown product",
        sku: item.sku || "-",
        requestedQuantity: Number(item.requestedQuantity || 0),
        approvedQuantity:
          item.approvedQuantity === null || item.approvedQuantity === undefined
            ? null
            : Number(item.approvedQuantity),
        receivedQuantity:
          item.receivedQuantity === null || item.receivedQuantity === undefined
            ? null
            : Number(item.receivedQuantity),
      }))
    : [],
});

const statusClassName = (status = "") => {
  const normalized = String(status).toLowerCase();

  if (normalized === "approved" || normalized === "delivered") {
    return "manager-po__status manager-po__status--success";
  }

  if (normalized === "shipped") {
    return "manager-po__status manager-po__status--info";
  }

  if (normalized === "rejected") {
    return "manager-po__status manager-po__status--danger";
  }

  return "manager-po__status manager-po__status--warning";
};

const getStatusLabel = (status, options = []) =>
  options.find(
    (item) =>
      item.value === String(status || "") ||
      item.name === String(status || "") ||
      (Number.isFinite(Number(status)) && item.id === Number(status))
  )?.label || status || "Unknown";

const ManagerPurchaseOrdersPage = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [error, setError] = useState("");

  const loadOrders = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await request("/api/manager/purchase-orders");
      setOrders(unwrapArray(data).map(normalizePurchaseOrder));
    } catch (apiError) {
      setOrders([]);
      setError(apiError.message || "Unable to load purchase orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  useEffect(() => {
    getPurchaseOrderStatuses()
      .then(setStatusOptions)
      .catch(() => setStatusOptions([]));
  }, []);

  const handleOpenDetail = async (orderId) => {
    try {
      setSelectedOrderId(orderId);
      setDetailLoading(true);
      const payload = await request(`/api/purchase-orders/${orderId}`);
      setSelectedOrder(normalizePurchaseOrder(payload?.data || payload));
    } catch (apiError) {
      setSelectedOrderId(null);
      setSelectedOrder(null);
      setError(apiError.message || "Unable to load purchase order detail.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCloseDetail = () => {
    setSelectedOrderId(null);
    setSelectedOrder(null);
    setDetailLoading(false);
  };

  return (
    <section className="admin-page manager-page">
      <header className="admin-page__header">
        <h1>Purchase Orders</h1>
        <p className="manager-page__lead">
          Review purchase orders created from the inventory page and monitor their franchisee approval flow.
        </p>
      </header>

      <ManagerMenu />

      <section className="manager-surface manager-schedule-board">
        <div className="manager-toolbar">
          <h2>Recent purchase orders</h2>
          <div className="manager-toolbar__meta">Review recent purchase orders created from inventory.</div>
          <button
            type="button"
            className="manager-button manager-button--primary"
            onClick={() => navigate("/manager/inventory")}
          >
            Create PO From Inventory
          </button>
        </div>

        {loading ? <div className="manager-feedback">Loading purchase orders...</div> : null}
        {error ? <div className="manager-feedback manager-feedback--error">{error}</div> : null}

        {!loading ? (
          <div className="manager-table-wrap">
            <table className="manager-table manager-po__table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Status</th>
                  <th>Created at</th>
                  <th>Items</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan="5">No purchase orders found.</td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr
                      key={order.id || order.code}
                      className="manager-po__row"
                      onClick={() => handleOpenDetail(order.id)}
                    >
                      <td>{order.code || order.purchaseOrderCode || "-"}</td>
                      <td>
                        <span className={statusClassName(order.status)}>
                          {getStatusLabel(order.status, statusOptions)}
                        </span>
                      </td>
                      <td>{order.createdAt ? new Date(order.createdAt).toLocaleString("vi-VN") : "-"}</td>
                      <td>{Array.isArray(order.items) ? order.items.length : order.itemCount || 0}</td>
                      <td>{order.note || "-"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      {selectedOrderId ? (
        <div className="manager-po__modal-overlay" onClick={handleCloseDetail}>
          <div className="manager-po__modal manager-surface" onClick={(event) => event.stopPropagation()}>
            <div className="manager-toolbar">
              <div>
                <h2>PO Detail: {selectedOrder?.code || selectedOrderId}</h2>
                <div className="manager-toolbar__meta">
                  Review the submitted order exactly as the franchisee will see it.
                </div>
              </div>
              <button
                type="button"
                className="manager-button manager-button--secondary"
                onClick={handleCloseDetail}
              >
                Close
              </button>
            </div>

            {detailLoading ? (
              <div className="manager-feedback">Loading purchase order detail...</div>
            ) : selectedOrder ? (
              <>
                <div className="manager-po__meta-grid">
                  <div className="manager-stat manager-surface">
                    <div className="manager-stat__label">Store</div>
                    <div className="manager-stat__value">{selectedOrder.storeName || selectedOrder.storeId || "-"}</div>
                  </div>
                  <div className="manager-stat manager-surface">
                    <div className="manager-stat__label">Status</div>
                    <div className="manager-stat__value">
                      <span className={statusClassName(selectedOrder.status)}>
                        {getStatusLabel(selectedOrder.status, statusOptions)}
                      </span>
                    </div>
                  </div>
                  <div className="manager-stat manager-surface">
                    <div className="manager-stat__label">Created At</div>
                    <div className="manager-stat__value">
                      {selectedOrder.createdAt ? new Date(selectedOrder.createdAt).toLocaleString("vi-VN") : "-"}
                    </div>
                  </div>
                  <div className="manager-stat manager-surface">
                    <div className="manager-stat__label">Delivered At</div>
                    <div className="manager-stat__value">
                      {selectedOrder.deliveredAt ? new Date(selectedOrder.deliveredAt).toLocaleString("vi-VN") : "-"}
                    </div>
                  </div>
                </div>

                {selectedOrder.note ? <div className="manager-feedback"><strong>Note:</strong> {selectedOrder.note}</div> : null}
                {selectedOrder.rejectReason ? (
                  <div className="manager-feedback manager-feedback--error">
                    <strong>Reject Reason:</strong> {selectedOrder.rejectReason}
                  </div>
                ) : null}

                <div className="manager-table-wrap">
                  <table className="manager-table manager-po__detail-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>SKU</th>
                        <th>Requested</th>
                        <th>Approved</th>
                        <th>Received</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrder.items.length ? (
                        selectedOrder.items.map((item) => (
                          <tr key={item.id}>
                            <td>{item.productName}</td>
                            <td>{item.sku}</td>
                            <td>{item.requestedQuantity}</td>
                            <td>{item.approvedQuantity ?? "-"}</td>
                            <td>{item.receivedQuantity ?? "-"}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="5">No items found for this purchase order.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="manager-feedback manager-feedback--error">
                Unable to load purchase order detail.
              </div>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
};

export default ManagerPurchaseOrdersPage;
