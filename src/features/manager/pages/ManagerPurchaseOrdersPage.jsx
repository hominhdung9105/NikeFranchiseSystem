import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { request } from "@/shared/api/http";
import { getPurchaseOrderStatuses } from "@/shared/api/statuses.js";
import {
  getPurchaseOrderStatusClassName,
  isShippedPurchaseOrderStatus,
  normalizePurchaseOrderStatus,
} from "@/shared/utils/purchaseOrders.js";
import PurchaseOrderDetailHeader from "@/shared/components/purchaseOrders/PurchaseOrderDetailHeader.jsx";
import PurchaseOrderItemsTable from "@/shared/components/purchaseOrders/PurchaseOrderItemsTable.jsx";
import PurchaseOrderMetaGrid from "@/shared/components/purchaseOrders/PurchaseOrderMetaGrid.jsx";
import ManagerMenu from "../components/managerMenu/ManagerMenu";
import ManagerPurchaseOrderListSection from "../components/ManagerPurchaseOrderListSection.jsx";
import ManagerSectionHeader from "../components/ManagerSectionHeader.jsx";
import ManagerFeedbackMessage from "../components/ManagerFeedbackMessage.jsx";
import "./managerShared.css";
import "./ManagerPurchaseOrdersPage.css";

const unwrapArray = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.data?.items)) return payload.data.items;
  return [];
};

const normalizePurchaseOrder = (order = {}) => ({
  id: order.id || order.purchaseOrderId || "",
  code: order.code || order.purchaseOrderCode || "",
  storeId: order.storeId || order.store?.id || "",
  storeName: order.storeName || order.store?.name || "",
  status: normalizePurchaseOrderStatus(order.status),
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

const isValidReceivedQuantity = (value) => /^\d+$/.test(String(value ?? "").trim());

const statusClassName = (status = "") =>
  getPurchaseOrderStatusClassName(status, "manager-po__status");

const getStatusLabel = (status, options = []) =>
  options.find(
    (item) =>
      item.value === String(status || "") ||
      item.name === String(status || "") ||
      (Number.isFinite(Number(status)) && item.id === Number(status))
  )?.label || status || "Unknown";

const formatManagerDateTime = (value) => {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);

  return parsed.toLocaleString("en-GB", {
    hour12: false,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const ManagerPurchaseOrdersPage = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [confirmingReceipt, setConfirmingReceipt] = useState(false);
  const [receiptNote, setReceiptNote] = useState("Received from warehouse");
  const [receiptQuantities, setReceiptQuantities] = useState({});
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
      const detail = normalizePurchaseOrder(payload?.data || payload);
      setSelectedOrder(detail);
      setReceiptNote(detail.note || "Received from warehouse");
      setReceiptQuantities(
        Array.isArray(detail.items)
          ? detail.items.reduce((map, item) => {
            map[item.id] = String(
              item.receivedQuantity ?? item.approvedQuantity ?? item.requestedQuantity ?? 0
            );
            return map;
          }, {})
          : {}
      );
    } catch (apiError) {
      setSelectedOrderId(null);
      setSelectedOrder(null);
      setReceiptNote("Received from warehouse");
      setReceiptQuantities({});
      setError(apiError.message || "Unable to load purchase order detail.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCloseDetail = () => {
    setSelectedOrderId(null);
    setSelectedOrder(null);
    setDetailLoading(false);
    setConfirmingReceipt(false);
    setReceiptNote("Received from warehouse");
    setReceiptQuantities({});
  };

  const receiptItems = useMemo(
    () =>
      (selectedOrder?.items || []).map((item) => ({
        purchaseOrderItemId: item.id,
        receivedQuantity: receiptQuantities[item.id],
      })),
    [receiptQuantities, selectedOrder]
  );

  const canConfirmReceipt =
    isShippedPurchaseOrderStatus(selectedOrder?.status) &&
    !confirmingReceipt &&
    String(receiptNote || "").trim() &&
    receiptItems.length > 0 &&
    receiptItems.every((item) => isValidReceivedQuantity(item.receivedQuantity));

  const handleReceiptQuantityChange = (purchaseOrderItemId, value) => {
    setReceiptQuantities((current) => ({
      ...current,
      [purchaseOrderItemId]: value,
    }));
  };

  const handleConfirmReceipt = async () => {
    if (!selectedOrder?.id || !canConfirmReceipt) return;

    try {
      setConfirmingReceipt(true);
      await request(`/api/purchase-orders/${selectedOrder.id}/confirm-receipt`, {
        method: "PATCH",
        body: JSON.stringify({
          note: receiptNote.trim(),
          items: receiptItems.map((item) => ({
            purchaseOrderItemId: item.purchaseOrderItemId,
            receivedQuantity: Number(item.receivedQuantity),
          })),
        }),
      });

      const payload = await request(`/api/purchase-orders/${selectedOrder.id}`);
      const detail = normalizePurchaseOrder(payload?.data || payload);
      setSelectedOrder(detail);
      setReceiptNote(detail.note || "Received from warehouse");
      setReceiptQuantities(
        Array.isArray(detail.items)
          ? detail.items.reduce((map, item) => {
            map[item.id] = String(
              item.receivedQuantity ?? item.approvedQuantity ?? item.requestedQuantity ?? 0
            );
            return map;
          }, {})
          : {}
      );
      await loadOrders();
    } catch (apiError) {
      setError(apiError.message || "Unable to confirm purchase order receipt.");
    } finally {
      setConfirmingReceipt(false);
    }
  };

  const metaItems = selectedOrder
    ? [
      { label: "Store", value: selectedOrder.storeName || selectedOrder.storeId || "-" },
      {
        label: "Status",
        value: <span className={statusClassName(selectedOrder.status)}>{getStatusLabel(selectedOrder.status, statusOptions)}</span>,
      },
      { label: "Created At", value: formatManagerDateTime(selectedOrder.createdAt) },
      { label: "Delivered At", value: formatManagerDateTime(selectedOrder.deliveredAt) },
    ]
    : [];

  return (
    <section className="admin-page manager-page">
      <header className="admin-page__header manager-page__header manager-page__header--compact">
        <h1>Purchase Orders</h1>
        <p className="manager-page__lead">
          Review purchase orders created from the inventory page and monitor their franchisee approval flow.
        </p>
      </header>

      <ManagerMenu />

      <section className="manager-surface manager-schedule-board">
        <ManagerSectionHeader
          title="Recent purchase orders"
          description="Review recent purchase orders created from inventory."
          actions={
            <button
              type="button"
              className="manager-button manager-button--primary"
              onClick={() => navigate("/manager/inventory")}
            >
              Create PO From Inventory
            </button>
          }
        />

        {loading ? <ManagerFeedbackMessage>Loading purchase orders...</ManagerFeedbackMessage> : null}
        {error ? <ManagerFeedbackMessage tone="error">{error}</ManagerFeedbackMessage> : null}

        {!loading ? (
          <ManagerPurchaseOrderListSection
            orders={orders}
            statusClassName={statusClassName}
            getStatusLabel={(status) => getStatusLabel(status, statusOptions)}
            formatDateTime={formatManagerDateTime}
            handleOpenDetail={handleOpenDetail}
          />
        ) : null}
      </section>

      {selectedOrderId ? (
        <div className="manager-po__modal-overlay" onClick={handleCloseDetail}>
          <div className="manager-po__modal manager-surface" onClick={(event) => event.stopPropagation()}>
            <PurchaseOrderDetailHeader
              code={selectedOrder?.code || selectedOrderId}
              subtitle="Review the submitted order exactly as the franchisee will see it."
              onClose={handleCloseDetail}
              actionClassName={{
                header: "manager-toolbar",
                subtitle: "manager-toolbar__meta",
                button: "manager-button manager-button--secondary",
              }}
            />

            {detailLoading ? (
              <ManagerFeedbackMessage>Loading purchase order detail...</ManagerFeedbackMessage>
            ) : selectedOrder ? (
              <>
                <PurchaseOrderMetaGrid
                  items={metaItems}
                  gridClassName="manager-po__meta-grid"
                  cardClassName="manager-stat manager-surface"
                  labelClassName="manager-stat__label"
                  valueClassName="manager-stat__value"
                />

                {selectedOrder.note ? (
                  <ManagerFeedbackMessage>
                    <strong>Note:</strong> {selectedOrder.note}
                  </ManagerFeedbackMessage>
                ) : null}
                {selectedOrder.rejectReason ? (
                  <ManagerFeedbackMessage tone="error">
                    <strong>Reject Reason:</strong> {selectedOrder.rejectReason}
                  </ManagerFeedbackMessage>
                ) : null}

                <PurchaseOrderItemsTable
                  wrapClassName="manager-table-wrap"
                  tableClassName="manager-table manager-po__detail-table"
                  columns={["Product", "SKU", "Requested", "Approved", "Received"]}
                  items={selectedOrder.items}
                  emptyColSpan={5}
                  emptyText="No items found for this purchase order."
                  renderRow={(item) => (
                    <tr key={item.id}>
                      <td>{item.productName}</td>
                      <td>{item.sku}</td>
                      <td>{item.requestedQuantity}</td>
                      <td>{item.approvedQuantity ?? "-"}</td>
                      <td>
                        {isShippedPurchaseOrderStatus(selectedOrder.status) ? (
                          <input
                            type="number"
                            min="0"
                            step="1"
                            inputMode="numeric"
                            className={`manager-po__received-input ${!isValidReceivedQuantity(receiptQuantities[item.id])
                                ? "manager-po__received-input--error"
                                : ""
                              }`}
                            value={receiptQuantities[item.id] ?? ""}
                            onChange={(event) => handleReceiptQuantityChange(item.id, event.target.value)}
                          />
                        ) : (
                          item.receivedQuantity ?? "-"
                        )}
                      </td>
                    </tr>
                  )}
                />

                {isShippedPurchaseOrderStatus(selectedOrder.status) ? (
                  <div className="manager-po__receipt-form">
                    <label className="manager-po__receipt-label" htmlFor="manager-po-receipt-note">
                      Receipt Note
                    </label>
                    <textarea
                      id="manager-po-receipt-note"
                      className="manager-po__receipt-note"
                      value={receiptNote}
                      onChange={(event) => setReceiptNote(event.target.value)}
                      rows={3}
                      placeholder="Received from warehouse"
                    />
                  </div>
                ) : null}

                {isShippedPurchaseOrderStatus(selectedOrder.status) ? (
                  <div className="manager-po__actions">
                    <button
                      type="button"
                      className="manager-button manager-button--primary"
                      onClick={handleConfirmReceipt}
                      disabled={!canConfirmReceipt}
                    >
                      {confirmingReceipt ? "Confirming..." : "Confirm Receipt"}
                    </button>
                  </div>
                ) : null}
              </>
            ) : (
              <ManagerFeedbackMessage tone="error">Unable to load purchase order detail.</ManagerFeedbackMessage>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
};

export default ManagerPurchaseOrdersPage;

