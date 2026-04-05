import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import FranchiseeShell from "../../components/FranchiseeShell";
import {
  approveFranchiseePurchaseOrder,
  cancelPurchaseOrder,
  confirmPurchaseOrderReceipt,
  getPurchaseOrderById,
  getPurchaseOrderEditData,
  getPurchaseOrderStatuses,
  getPurchaseOrders,
  rejectFranchiseePurchaseOrder,
  updatePurchaseOrder,
} from "../../api/stores";
import "./FranchiseePurchaseOrdersPage.css";

const fmtDate = (value) => {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
};

const fmtMoney = (value) => {
  const amount = Number(value ?? 0);
  if (!Number.isFinite(amount)) return "-";

  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(amount);
};

const statusClassName = (status = "") => {
  const normalized = String(status).toLowerCase();

  if (normalized === "approved" || normalized === "delivered") {
    return "franchisee-po__status franchisee-po__status--success";
  }

  if (normalized === "shipped") {
    return "franchisee-po__status franchisee-po__status--info";
  }

  if (normalized === "rejected" || normalized === "cancelledbyfranchisee") {
    return "franchisee-po__status franchisee-po__status--danger";
  }

  return "franchisee-po__status franchisee-po__status--warning";
};

const normalizeStatusKey = (status = "") => String(status || "").replace(/[\s_-]+/g, "").toLowerCase();
const isPositiveInteger = (value) => /^[1-9]\d*$/.test(String(value ?? "").trim());
const isValidReceivedQuantity = (value) => /^\d+$/.test(String(value ?? "").trim());
const isPendingFranchiseeApprovalStatus = (status) =>
  normalizeStatusKey(status) === "pendingfranchiseeapproval";
const isSubmittedStatus = (status) => normalizeStatusKey(status) === "submitted";
const isShippedStatus = (status) => normalizeStatusKey(status) === "shipped";
const isClosedStatus = (status) =>
  ["approved", "delivered", "rejected", "cancelledbyfranchisee"].includes(normalizeStatusKey(status));

const isManagerCreatedOrder = (order) =>
  Boolean(order?.isManagerCreated) ||
  normalizeStatusKey(order?.sourceType) === "manager" ||
  isPendingFranchiseeApprovalStatus(order?.status);

const canEditPurchaseOrder = (order) => {
  if (!order || order.isEditable === false || isClosedStatus(order.status) || isShippedStatus(order.status)) {
    return false;
  }

  if (isManagerCreatedOrder(order)) {
    return isPendingFranchiseeApprovalStatus(order.status) || isSubmittedStatus(order.status);
  }

  return isSubmittedStatus(order.status);
};

const canCancelPurchaseOrder = (order) =>
  Boolean(order) &&
  !isManagerCreatedOrder(order) &&
  order.isEditable !== false &&
  isSubmittedStatus(order.status);

const toEditItemDraft = (item) => ({
  purchaseOrderItemId: item.purchaseOrderItemId || item.id || "",
  productVariantId: item.productVariantId || "",
  productName: item.productName || "-",
  sku: item.sku || "-",
  unitPrice: Number(item.unitPrice || 0),
  requestedQuantity: String(item.requestedQuantity ?? ""),
});

const FranchiseePurchaseOrdersPage = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editingOrder, setEditingOrder] = useState(false);
  const [loadingEditData, setLoadingEditData] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [cancellingOrder, setCancellingOrder] = useState(false);
  const [confirmingReceipt, setConfirmingReceipt] = useState(false);
  const [approvingOrder, setApprovingOrder] = useState(false);
  const [rejectingOrder, setRejectingOrder] = useState(false);
  const [receiptNote, setReceiptNote] = useState("Received from warehouse");
  const [receiptQuantities, setReceiptQuantities] = useState({});
  const [rejectReason, setRejectReason] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editItems, setEditItems] = useState([]);
  const [availableProducts, setAvailableProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [addProductVariantId, setAddProductVariantId] = useState("");
  const [addProductQuantity, setAddProductQuantity] = useState("1");

  const loadPurchaseOrders = async () => {
    try {
      setLoading(true);
      setError("");
      const list = await getPurchaseOrders();
      setOrders(Array.isArray(list) ? list : []);
    } catch (apiError) {
      setError(apiError.message || "Unable to load purchase orders.");
      setOrders([]);
      toast.error(apiError.message || "Unable to load purchase orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPurchaseOrders();
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadStatuses = async () => {
      try {
        const list = await getPurchaseOrderStatuses();
        if (!cancelled) {
          setStatusOptions(Array.isArray(list) ? list : []);
        }
      } catch {
        if (!cancelled) {
          setStatusOptions([]);
        }
      }
    };

    loadStatuses();

    return () => {
      cancelled = true;
    };
  }, []);

  const statusLabelMap = useMemo(() => {
    return statusOptions.reduce((map, item) => {
      const key = String(item.value || item.label || "").trim();
      if (key) {
        map[key] = item.label || item.value;
      }
      return map;
    }, {});
  }, [statusOptions]);

  const getStatusLabel = (status) => statusLabelMap[String(status || "").trim()] || status || "-";

  const buildReceiptDraft = (order) => {
    if (!order || !isShippedStatus(order.status)) {
      setReceiptNote("Received from warehouse");
      setReceiptQuantities({});
      return;
    }

    setReceiptNote(order.note || "Received from warehouse");
    setReceiptQuantities(
      Array.isArray(order.items)
        ? order.items.reduce((map, item) => {
            map[item.purchaseOrderItemId || item.id] = String(
              item.receivedQuantity ?? item.approvedQuantity ?? item.requestedQuantity ?? 0
            );
            return map;
          }, {})
        : {}
    );
  };

  const buildReviewDraft = (order) => {
    setRejectReason(order?.rejectReason || "");
  };

  const buildCancelDraft = (order) => {
    setCancelReason(order?.cancelReason || "");
  };

  const buildEditDraft = (order) => {
    setEditNote(order?.note || "");
    setEditItems(Array.isArray(order?.items) ? order.items.map(toEditItemDraft) : []);
    setAddProductVariantId("");
    setAddProductQuantity("1");
  };

  const resetEditState = () => {
    setEditingOrder(false);
    setLoadingEditData(false);
    setSavingOrder(false);
    setProductsLoading(false);
    setEditNote("");
    setEditItems([]);
    setAddProductVariantId("");
    setAddProductQuantity("1");
  };

  const handleOpenDetail = async (orderId) => {
    try {
      setSelectedOrderId(orderId);
      setDetailLoading(true);
      const detail = await getPurchaseOrderById(orderId);
      setSelectedOrder(detail);
      buildReceiptDraft(detail);
      buildReviewDraft(detail);
      buildCancelDraft(detail);
      resetEditState();
    } catch (apiError) {
      setSelectedOrderId(null);
      setSelectedOrder(null);
      buildReceiptDraft(null);
      buildReviewDraft(null);
      buildCancelDraft(null);
      resetEditState();
      toast.error(apiError.message || "Unable to load purchase order detail.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCloseDetail = () => {
    setSelectedOrderId(null);
    setSelectedOrder(null);
    setDetailLoading(false);
    setConfirmingReceipt(false);
    setApprovingOrder(false);
    setRejectingOrder(false);
    setCancellingOrder(false);
    buildReceiptDraft(null);
    buildReviewDraft(null);
    buildCancelDraft(null);
    resetEditState();
  };

  const handleReceiptQuantityChange = (purchaseOrderItemId, value) => {
    setReceiptQuantities((current) => ({
      ...current,
      [purchaseOrderItemId]: value,
    }));
  };

  const receiptItems = useMemo(
    () =>
      (selectedOrder?.items || []).map((item) => ({
        purchaseOrderItemId: item.purchaseOrderItemId || item.id,
        receivedQuantity: receiptQuantities[item.purchaseOrderItemId || item.id],
      })),
    [receiptQuantities, selectedOrder]
  );

  const hasInvalidReceiptInput =
    isShippedStatus(selectedOrder?.status)
      ? receiptItems.some((item) => !isValidReceivedQuantity(item.receivedQuantity))
      : false;

  const canConfirmReceipt =
    isShippedStatus(selectedOrder?.status) &&
    !editingOrder &&
    !confirmingReceipt &&
    String(receiptNote || "").trim() &&
    receiptItems.length > 0 &&
    !hasInvalidReceiptInput;

  const canReviewManagerOrder =
    isManagerCreatedOrder(selectedOrder) &&
    isPendingFranchiseeApprovalStatus(selectedOrder?.status) &&
    !editingOrder;

  const canRejectOrder =
    canReviewManagerOrder &&
    !approvingOrder &&
    !rejectingOrder &&
    String(rejectReason || "").trim();

  const editHasInvalidQuantity = editItems.some((item) => !isPositiveInteger(item.requestedQuantity));

  const canSaveEdit =
    editingOrder &&
    !loadingEditData &&
    !savingOrder &&
    editItems.length > 0 &&
    !editHasInvalidQuantity;

  const addableProducts = useMemo(() => {
    const selectedVariantIds = new Set(editItems.map((item) => item.productVariantId));
    return availableProducts.filter((product) => !selectedVariantIds.has(product.productVariantId));
  }, [availableProducts, editItems]);

  const canAddProduct =
    editingOrder &&
    addProductVariantId &&
    isPositiveInteger(addProductQuantity) &&
    !productsLoading;

  const canSubmitCancel =
    canCancelPurchaseOrder(selectedOrder) &&
    !editingOrder &&
    !cancellingOrder &&
    String(cancelReason || "").trim();

  const handleApproveOrder = async () => {
    if (!selectedOrder?.id || !canReviewManagerOrder) return;

    try {
      setApprovingOrder(true);
      const updatedOrder = await approveFranchiseePurchaseOrder(selectedOrder.id);
      const nextDetail = updatedOrder || (await getPurchaseOrderById(selectedOrder.id));
      setSelectedOrder(nextDetail);
      buildReviewDraft(nextDetail);
      buildReceiptDraft(nextDetail);
      buildCancelDraft(nextDetail);
      await loadPurchaseOrders();
      toast.success("Purchase order approved successfully.");
    } catch (apiError) {
      toast.error(apiError.message || "Unable to approve purchase order.");
    } finally {
      setApprovingOrder(false);
    }
  };

  const handleRejectOrder = async () => {
    if (!selectedOrder?.id || !canRejectOrder) return;

    try {
      setRejectingOrder(true);
      const updatedOrder = await rejectFranchiseePurchaseOrder(selectedOrder.id, rejectReason.trim());
      const nextDetail = updatedOrder || (await getPurchaseOrderById(selectedOrder.id));
      setSelectedOrder(nextDetail);
      buildReviewDraft(nextDetail);
      buildReceiptDraft(nextDetail);
      buildCancelDraft(nextDetail);
      await loadPurchaseOrders();
      toast.success("Purchase order rejected successfully.");
    } catch (apiError) {
      toast.error(apiError.message || "Unable to reject purchase order.");
    } finally {
      setRejectingOrder(false);
    }
  };

  const handleConfirmReceipt = async () => {
    if (!selectedOrder?.id || !canConfirmReceipt) return;

    try {
      setConfirmingReceipt(true);
      const updatedOrder = await confirmPurchaseOrderReceipt(selectedOrder.id, {
        note: receiptNote.trim(),
        items: receiptItems.map((item) => ({
          purchaseOrderItemId: item.purchaseOrderItemId,
          receivedQuantity: Number(item.receivedQuantity),
        })),
      });
      const nextDetail = updatedOrder || (await getPurchaseOrderById(selectedOrder.id));
      setSelectedOrder(nextDetail);
      buildReceiptDraft(nextDetail);
      buildReviewDraft(nextDetail);
      buildCancelDraft(nextDetail);
      await loadPurchaseOrders();
      toast.success("Receipt confirmed successfully.");
    } catch (apiError) {
      toast.error(apiError.message || "Unable to confirm receipt.");
    } finally {
      setConfirmingReceipt(false);
    }
  };

  const handleStartEdit = async () => {
    if (!selectedOrder?.id || !canEditPurchaseOrder(selectedOrder)) return;

    try {
      setLoadingEditData(true);
      const managerOrder = isManagerCreatedOrder(selectedOrder);
      const editData = await getPurchaseOrderEditData(selectedOrder.id, { managerOrder });

      navigate("/franchisee/stores", {
        state: {
          purchaseOrderEdit: {
            purchaseOrderId: editData.id || selectedOrder.id,
            code: editData.code || selectedOrder.code,
            storeId: selectedOrder.storeId,
            storeName: selectedOrder.storeName,
            note: editData.note || "",
            managerOrder,
            items: editData.items || [],
          },
        },
      });
    } catch (apiError) {
      toast.error(apiError.message || "Unable to load editable purchase order data.");
    } finally {
      setLoadingEditData(false);
    }
  };

  const handleCancelEdit = () => {
    buildEditDraft(selectedOrder);
    setEditingOrder(false);
  };

  const handleEditQuantityChange = (productVariantId, value) => {
    setEditItems((current) =>
      current.map((item) =>
        item.productVariantId === productVariantId
          ? {
              ...item,
              requestedQuantity: value,
            }
          : item
      )
    );
  };

  const handleRemoveEditItem = (productVariantId) => {
    setEditItems((current) => current.filter((item) => item.productVariantId !== productVariantId));
  };

  const handleAddEditItem = () => {
    if (!canAddProduct) return;

    const product = availableProducts.find((entry) => entry.productVariantId === addProductVariantId);
    if (!product) return;

    setEditItems((current) => [
      ...current,
      {
        purchaseOrderItemId: "",
        productVariantId: product.productVariantId,
        productName: product.productName || product.name || product.productVariantId,
        sku: product.sku || "-",
        unitPrice: Number(product.unitPrice ?? product.price ?? product.sellingPrice ?? 0),
        requestedQuantity: String(addProductQuantity),
      },
    ]);
    setAddProductVariantId("");
    setAddProductQuantity("1");
  };

  const handleSaveEdit = async () => {
    if (!selectedOrder?.id || !canSaveEdit) return;

    try {
      setSavingOrder(true);
      const managerOrder = isManagerCreatedOrder(selectedOrder);
      const updatedOrder = await updatePurchaseOrder(
        selectedOrder.id,
        {
          note: editNote.trim(),
          items: editItems.map((item) => ({
            productVariantId: item.productVariantId,
            requestedQuantity: Number(item.requestedQuantity),
          })),
        },
        { managerOrder }
      );
      const nextDetail = updatedOrder || (await getPurchaseOrderById(selectedOrder.id));
      setSelectedOrder(nextDetail);
      buildEditDraft(nextDetail);
      buildReviewDraft(nextDetail);
      buildReceiptDraft(nextDetail);
      buildCancelDraft(nextDetail);
      setEditingOrder(false);
      await loadPurchaseOrders();
      toast.success("Purchase order updated successfully.");
    } catch (apiError) {
      toast.error(apiError.message || "Unable to update purchase order.");
    } finally {
      setSavingOrder(false);
    }
  };

  const handleCancelPurchaseOrder = async () => {
    if (!selectedOrder?.id || !canSubmitCancel) return;

    try {
      setCancellingOrder(true);
      const updatedOrder = await cancelPurchaseOrder(selectedOrder.id, cancelReason.trim());
      const nextDetail = updatedOrder || (await getPurchaseOrderById(selectedOrder.id));
      setSelectedOrder(nextDetail);
      buildReviewDraft(nextDetail);
      buildReceiptDraft(nextDetail);
      buildCancelDraft(nextDetail);
      resetEditState();
      await loadPurchaseOrders();
      toast.success("Purchase order cancelled successfully.");
    } catch (apiError) {
      toast.error(apiError.message || "Unable to cancel purchase order.");
    } finally {
      setCancellingOrder(false);
    }
  };

  return (
    <FranchiseeShell
      title="Purchase Orders"
      subtitle="Track, edit, review, and confirm franchisee purchase orders."
    >
      <section className="franchisee-card">
        <h2>PO List</h2>
        {loading ? <div className="franchisee-feedback">Loading data...</div> : null}
        {error ? <div className="franchisee-feedback franchisee-feedback--error">{error}</div> : null}

        {!loading && !error ? (
          <div className="franchisee-table-wrap">
            <table className="franchisee-table franchisee-po__table">
              <thead>
                <tr>
                  <th>PO Code</th>
                  <th>Store</th>
                  <th>Status</th>
                  <th>Created At</th>
                  <th>Item Lines</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={6}>No purchase orders yet.</td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr
                      key={order.id || order.code}
                      className="franchisee-po__row"
                      onClick={() => handleOpenDetail(order.id)}
                    >
                      <td>{order.code || order.purchaseOrderCode || "-"}</td>
                      <td>{order.storeName || order.store?.name || "-"}</td>
                      <td>
                        <span className={statusClassName(order.status)}>{getStatusLabel(order.status)}</span>
                      </td>
                      <td>{fmtDate(order.createdAt || order.createdDate)}</td>
                      <td>{Array.isArray(order.items) ? order.items.length : order.itemCount ?? "-"}</td>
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
        <div className="franchisee-po__modal-overlay" onClick={handleCloseDetail}>
          <div className="franchisee-po__modal" onClick={(event) => event.stopPropagation()}>
            <div className="franchisee-po__modal-header">
              <div>
                <h2>PO Detail: {selectedOrder?.code || selectedOrderId}</h2>
                <p className="franchisee-po__modal-subtitle">
                  Review details, edit within the allowed window, or confirm receipt when the shipment arrives.
                </p>
              </div>
              <button
                type="button"
                className="franchisee-btn franchisee-btn--secondary"
                onClick={handleCloseDetail}
              >
                Close
              </button>
            </div>

            {detailLoading ? (
              <div className="franchisee-feedback">Loading purchase order detail...</div>
            ) : selectedOrder ? (
              <>
                <div className="franchisee-po__meta-grid">
                  <div className="franchisee-po__meta-card">
                    <span className="franchisee-po__meta-label">Store</span>
                    <strong>{selectedOrder.storeName || "-"}</strong>
                  </div>
                  <div className="franchisee-po__meta-card">
                    <span className="franchisee-po__meta-label">Status</span>
                    <strong>
                      <span className={statusClassName(selectedOrder.status)}>
                        {getStatusLabel(selectedOrder.status)}
                      </span>
                    </strong>
                  </div>
                  <div className="franchisee-po__meta-card">
                    <span className="franchisee-po__meta-label">Created At</span>
                    <strong>{fmtDate(selectedOrder.createdAt)}</strong>
                  </div>
                  <div className="franchisee-po__meta-card">
                    <span className="franchisee-po__meta-label">Editable Until</span>
                    <strong>{fmtDate(selectedOrder.editableUntil)}</strong>
                  </div>
                  <div className="franchisee-po__meta-card">
                    <span className="franchisee-po__meta-label">Delivered At</span>
                    <strong>{fmtDate(selectedOrder.deliveredAt)}</strong>
                  </div>
                  <div className="franchisee-po__meta-card">
                    <span className="franchisee-po__meta-label">Total Amount</span>
                    <strong>{fmtMoney(selectedOrder.totalAmount)}</strong>
                  </div>
                </div>

                {selectedOrder.note && !editingOrder ? (
                  <div className="franchisee-feedback">
                    <strong>Note:</strong> {selectedOrder.note}
                  </div>
                ) : null}

                {selectedOrder.rejectReason ? (
                  <div className="franchisee-feedback franchisee-feedback--error">
                    <strong>Reject Reason:</strong> {selectedOrder.rejectReason}
                  </div>
                ) : null}

                {selectedOrder.cancelReason ? (
                  <div className="franchisee-feedback franchisee-feedback--error">
                    <strong>Cancel Reason:</strong> {selectedOrder.cancelReason}
                  </div>
                ) : null}

                {editingOrder ? (
                  <>
                    <div className="franchisee-po__edit-toolbar">
                      <div className="franchisee-po__edit-field">
                        <label className="franchisee-po__receipt-label" htmlFor="franchisee-po-edit-note">
                          Note
                        </label>
                        <textarea
                          id="franchisee-po-edit-note"
                          className="franchisee-po__receipt-note"
                          value={editNote}
                          onChange={(event) => setEditNote(event.target.value)}
                          rows={3}
                          placeholder="Update purchase order note"
                        />
                      </div>

                      <div className="franchisee-po__edit-add-row">
                        <div className="franchisee-po__edit-field">
                          <label className="franchisee-po__receipt-label" htmlFor="franchisee-po-add-product">
                            Add Product
                          </label>
                          <select
                            id="franchisee-po-add-product"
                            className="franchisee-input franchisee-po__inline-input"
                            value={addProductVariantId}
                            onChange={(event) => setAddProductVariantId(event.target.value)}
                            disabled={productsLoading}
                          >
                            <option value="">Select product</option>
                            {addableProducts.map((product) => (
                              <option key={product.productVariantId} value={product.productVariantId}>
                                {(product.productName || product.name || product.productVariantId) +
                                  (product.sku ? ` | ${product.sku}` : "")}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="franchisee-po__edit-field franchisee-po__edit-field--compact">
                          <label className="franchisee-po__receipt-label" htmlFor="franchisee-po-add-quantity">
                            Quantity
                          </label>
                          <input
                            id="franchisee-po-add-quantity"
                            type="number"
                            min="1"
                            step="1"
                            inputMode="numeric"
                            className="franchisee-input franchisee-po__inline-input"
                            value={addProductQuantity}
                            onChange={(event) => setAddProductQuantity(event.target.value)}
                          />
                        </div>

                        <button
                          type="button"
                          className="franchisee-btn franchisee-btn--secondary"
                          onClick={handleAddEditItem}
                          disabled={!canAddProduct}
                        >
                          Add Item
                        </button>
                      </div>
                    </div>

                    <div className="franchisee-table-wrap">
                      <table className="franchisee-table franchisee-po__detail-table">
                        <thead>
                          <tr>
                            <th>Product</th>
                            <th>SKU</th>
                            <th>Unit Price</th>
                            <th>Requested</th>
                            <th>Line Total</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {editItems.length ? (
                            editItems.map((item) => {
                              const invalidQuantity = !isPositiveInteger(item.requestedQuantity);
                              const lineTotal = invalidQuantity
                                ? 0
                                : Number(item.requestedQuantity) * Number(item.unitPrice || 0);

                              return (
                                <tr key={item.productVariantId || item.purchaseOrderItemId}>
                                  <td>{item.productName}</td>
                                  <td>{item.sku}</td>
                                  <td>{fmtMoney(item.unitPrice)}</td>
                                  <td>
                                    <input
                                      type="number"
                                      min="1"
                                      step="1"
                                      inputMode="numeric"
                                      className={`franchisee-input franchisee-po__received-input ${
                                        invalidQuantity ? "franchisee-po__received-input--error" : ""
                                      }`}
                                      aria-label={`Requested quantity for ${item.productName}`}
                                      value={item.requestedQuantity}
                                      onChange={(event) =>
                                        handleEditQuantityChange(
                                          item.productVariantId,
                                          event.target.value
                                        )
                                      }
                                    />
                                  </td>
                                  <td>{fmtMoney(lineTotal)}</td>
                                  <td>
                                    <button
                                      type="button"
                                      className="franchisee-btn franchisee-btn--secondary franchisee-po__danger-button"
                                      onClick={() => handleRemoveEditItem(item.productVariantId)}
                                    >
                                      Remove
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          ) : (
                            <tr>
                              <td colSpan={6}>Add at least one item before saving this purchase order.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <>
                    {canReviewManagerOrder ? (
                      <div className="franchisee-po__review-form">
                        <label className="franchisee-po__receipt-label" htmlFor="franchisee-po-reject-reason">
                          Reject Reason
                        </label>
                        <textarea
                          id="franchisee-po-reject-reason"
                          className="franchisee-po__receipt-note"
                          value={rejectReason}
                          onChange={(event) => setRejectReason(event.target.value)}
                          rows={3}
                          placeholder="Enter reject reason"
                        />
                      </div>
                    ) : null}

                    <div className="franchisee-table-wrap">
                      <table className="franchisee-table franchisee-po__detail-table">
                        <thead>
                          <tr>
                            <th>Product</th>
                            <th>SKU</th>
                            <th>Unit Price</th>
                            <th>Requested</th>
                            <th>Approved</th>
                            <th>Received</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedOrder.items?.length ? (
                            selectedOrder.items.map((item) => (
                              <tr key={item.purchaseOrderItemId || item.id || item.productName}>
                                <td>{item.productName || "-"}</td>
                                <td>{item.sku || "-"}</td>
                                <td>{fmtMoney(item.unitPrice)}</td>
                                <td>{item.requestedQuantity ?? "-"}</td>
                                <td>{item.approvedQuantity ?? "-"}</td>
                                <td>
                                  {isShippedStatus(selectedOrder.status) ? (
                                    <input
                                      type="number"
                                      min="0"
                                      step="1"
                                      inputMode="numeric"
                                      className={`franchisee-input franchisee-po__received-input ${
                                        !isValidReceivedQuantity(
                                          receiptQuantities[item.purchaseOrderItemId || item.id]
                                        )
                                          ? "franchisee-po__received-input--error"
                                          : ""
                                      }`}
                                      aria-label={`Received quantity for ${item.productName}`}
                                      value={receiptQuantities[item.purchaseOrderItemId || item.id] ?? ""}
                                      onChange={(event) =>
                                        handleReceiptQuantityChange(
                                          item.purchaseOrderItemId || item.id,
                                          event.target.value
                                        )
                                      }
                                    />
                                  ) : (
                                    item.receivedQuantity ?? "-"
                                  )}
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={6}>No items found for this purchase order.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    {isShippedStatus(selectedOrder.status) ? (
                      <div className="franchisee-po__receipt-form">
                        <label className="franchisee-po__receipt-label" htmlFor="franchisee-po-receipt-note">
                          Receipt Note
                        </label>
                        <textarea
                          id="franchisee-po-receipt-note"
                          className="franchisee-po__receipt-note"
                          value={receiptNote}
                          onChange={(event) => setReceiptNote(event.target.value)}
                          rows={3}
                          placeholder="Received from warehouse"
                        />
                      </div>
                    ) : null}

                    {canCancelPurchaseOrder(selectedOrder) ? (
                      <div className="franchisee-po__review-form">
                        <label className="franchisee-po__receipt-label" htmlFor="franchisee-po-cancel-reason">
                          Cancel Reason
                        </label>
                        <textarea
                          id="franchisee-po-cancel-reason"
                          className="franchisee-po__receipt-note"
                          value={cancelReason}
                          onChange={(event) => setCancelReason(event.target.value)}
                          rows={3}
                          placeholder="Enter cancel reason"
                        />
                      </div>
                    ) : null}
                  </>
                )}

                <div className="franchisee-po__modal-actions">
                  {canEditPurchaseOrder(selectedOrder) && !editingOrder ? (
                    <button
                      type="button"
                      className="franchisee-btn franchisee-btn--secondary"
                      onClick={handleStartEdit}
                      disabled={loadingEditData || approvingOrder || rejectingOrder || confirmingReceipt}
                    >
                      {loadingEditData ? "Loading edit..." : "Edit PO"}
                    </button>
                  ) : null}

                  {editingOrder ? (
                    <>
                      <button
                        type="button"
                        className="franchisee-btn franchisee-btn--secondary"
                        onClick={handleCancelEdit}
                        disabled={savingOrder}
                      >
                        Cancel Edit
                      </button>
                      <button
                        type="button"
                        className="franchisee-btn franchisee-btn--primary"
                        onClick={handleSaveEdit}
                        disabled={!canSaveEdit}
                      >
                        {savingOrder ? "Saving..." : "Save Changes"}
                      </button>
                    </>
                  ) : null}

                  {canReviewManagerOrder ? (
                    <>
                      <button
                        type="button"
                        className="franchisee-btn franchisee-btn--primary"
                        onClick={handleApproveOrder}
                        disabled={approvingOrder || rejectingOrder}
                      >
                        {approvingOrder ? "Approving..." : "Approve"}
                      </button>
                      <button
                        type="button"
                        className="franchisee-btn franchisee-btn--secondary franchisee-po__reject-button"
                        onClick={handleRejectOrder}
                        disabled={!canRejectOrder}
                      >
                        {rejectingOrder ? "Rejecting..." : "Reject"}
                      </button>
                    </>
                  ) : null}

                  {isShippedStatus(selectedOrder.status) ? (
                    <button
                      type="button"
                      className="franchisee-btn franchisee-btn--primary"
                      onClick={handleConfirmReceipt}
                      disabled={!canConfirmReceipt}
                    >
                      {confirmingReceipt ? "Confirming..." : "Confirm Receipt"}
                    </button>
                  ) : null}

                  {canCancelPurchaseOrder(selectedOrder) && !editingOrder ? (
                    <button
                      type="button"
                      className="franchisee-btn franchisee-btn--secondary franchisee-po__danger-button"
                      onClick={handleCancelPurchaseOrder}
                      disabled={!canSubmitCancel}
                    >
                      {cancellingOrder ? "Cancelling..." : "Cancel PO"}
                    </button>
                  ) : null}

                  <button
                    type="button"
                    className="franchisee-btn franchisee-btn--secondary"
                    onClick={handleCloseDetail}
                  >
                    Close
                  </button>
                </div>
              </>
            ) : (
              <div className="franchisee-feedback franchisee-feedback--error">
                Unable to load purchase order detail.
              </div>
            )}
          </div>
        </div>
      ) : null}
    </FranchiseeShell>
  );
};

export default FranchiseePurchaseOrdersPage;
