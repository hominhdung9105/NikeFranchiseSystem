import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useLocation, useNavigate } from "react-router-dom";
import FranchiseeShell from "../../components/FranchiseeShell";
import FranchiseePurchaseOrderDetailModal from "./components/FranchiseePurchaseOrderDetailModal.jsx";
import FranchiseePurchaseOrderListSection from "./components/FranchiseePurchaseOrderListSection.jsx";
import {
  approveFranchiseePurchaseOrder,
  cancelPurchaseOrder,
  confirmPurchaseOrderReceipt,
  getPurchaseOrderById,
  getPurchaseOrderEditData,
  getPurchaseOrderStatuses,
  getPurchaseOrders,
  initPurchaseOrderVnpayPayment,
  rejectFranchiseePurchaseOrder,
  updatePurchaseOrder,
} from "../../api/stores";
import { formatCurrencyVnd, formatDateTime } from "@/shared/utils/formatters.js";
import {
  canCancelFranchiseePurchaseOrder,
  canEditFranchiseePurchaseOrder,
  getPurchaseOrderStatusClassName,
  isManagerCreatedPurchaseOrder,
  isPendingFranchiseeApprovalPurchaseOrderStatus,
  isShippedPurchaseOrderStatus,
  normalizePurchaseOrderStatusKey,
} from "@/shared/utils/purchaseOrders.js";
import "./FranchiseePurchaseOrdersPage.css";

const fmtDate = (value) => formatDateTime(value, "en-US");

const fmtMoney = formatCurrencyVnd;
const FRONTEND_BASE_URL = (import.meta.env.VITE_FRONTEND_BASE_URL || "").replace(/\/$/, "");

const statusClassName = (status = "") =>
  getPurchaseOrderStatusClassName(status, "franchisee-po__status");

const isPositiveInteger = (value) => /^[1-9]\d*$/.test(String(value ?? "").trim());
const isValidReceivedQuantity = (value) => /^\d+$/.test(String(value ?? "").trim());

const toEditItemDraft = (item) => ({
  purchaseOrderItemId: item.purchaseOrderItemId || item.id || "",
  productVariantId: item.productVariantId || "",
  productName: item.productName || "-",
  sku: item.sku || "-",
  unitPrice: Number(item.unitPrice || 0),
  requestedQuantity: String(item.requestedQuantity ?? ""),
});

const FranchiseePurchaseOrdersPage = () => {
  const location = useLocation();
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
  const [initializingPayment, setInitializingPayment] = useState(false);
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
  const [paymentPopup, setPaymentPopup] = useState(null);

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
    const params = new URLSearchParams(location.search);
    const responseCode = params.get("vnp_ResponseCode") || "";
    const transactionStatus = params.get("vnp_TransactionStatus") || "";

    if (!responseCode && !transactionStatus) return;

    const amount = Number(params.get("vnp_Amount") || 0);
    const success = responseCode === "00" && (!transactionStatus || transactionStatus === "00");

    setPaymentPopup({
      success,
      poId: params.get("poId") || "",
      txnRef: params.get("vnp_TxnRef") || "-",
      amount: amount > 0 ? amount / 100 : 0,
      responseCode: responseCode || "-",
    });

    navigate("/franchisee/purchase-orders", { replace: true });
  }, [location.search, navigate]);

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
    if (!order || !isShippedPurchaseOrderStatus(order.status)) {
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
    isShippedPurchaseOrderStatus(selectedOrder?.status)
      ? receiptItems.some((item) => !isValidReceivedQuantity(item.receivedQuantity))
      : false;

  const canConfirmReceipt =
    isShippedPurchaseOrderStatus(selectedOrder?.status) &&
    !editingOrder &&
    !confirmingReceipt &&
    String(receiptNote || "").trim() &&
    receiptItems.length > 0 &&
    !hasInvalidReceiptInput;

  const canReviewManagerOrder =
    isManagerCreatedPurchaseOrder(selectedOrder) &&
    isPendingFranchiseeApprovalPurchaseOrderStatus(selectedOrder?.status) &&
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
    canCancelFranchiseePurchaseOrder(selectedOrder) &&
    !editingOrder &&
    !cancellingOrder &&
    String(cancelReason || "").trim();

  const canInitVnpayPayment =
    Boolean(selectedOrder?.id) &&
    !editingOrder &&
    !initializingPayment &&
    (Number(selectedOrder?.statusId) === 3 ||
      normalizePurchaseOrderStatusKey(selectedOrder?.status) === "approved");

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
    if (!selectedOrder?.id || !canEditFranchiseePurchaseOrder(selectedOrder)) return;

    try {
      setLoadingEditData(true);
      const managerOrder = isManagerCreatedPurchaseOrder(selectedOrder);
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
      const managerOrder = isManagerCreatedPurchaseOrder(selectedOrder);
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

  const handleInitVnpayPayment = async () => {
    if (!selectedOrder?.id || !canInitVnpayPayment) return;

    try {
      setInitializingPayment(true);
      const returnUrl =
        `${FRONTEND_BASE_URL || window.location.origin}/franchisee/purchase-orders` +
        `?poId=${encodeURIComponent(selectedOrder.id)}`;
      const response = await initPurchaseOrderVnpayPayment(selectedOrder.id, returnUrl);
      const paymentUrl = response?.paymentUrl || response?.url || "";

      if (!paymentUrl) {
        throw new Error("Cannot initialize payment at the moment.");
      }

      window.location.href = paymentUrl;
    } catch (apiError) {
      toast.error(apiError.message || "Cannot initialize payment. Please try again.");
    } finally {
      setInitializingPayment(false);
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
          <FranchiseePurchaseOrderListSection
            loading={loading}
            orders={orders}
            statusClassName={statusClassName}
            getStatusLabel={getStatusLabel}
            fmtDate={fmtDate}
            handleOpenDetail={handleOpenDetail}
          />
        ) : null}
      </section>

      <FranchiseePurchaseOrderDetailModal
        selectedOrderId={selectedOrderId}
        selectedOrder={selectedOrder}
        detailLoading={detailLoading}
        handleCloseDetail={handleCloseDetail}
        editingOrder={editingOrder}
        statusClassName={statusClassName}
        getStatusLabel={getStatusLabel}
        fmtDate={fmtDate}
        fmtMoney={fmtMoney}
        editNote={editNote}
        setEditNote={setEditNote}
        addableProducts={addableProducts}
        addProductVariantId={addProductVariantId}
        setAddProductVariantId={setAddProductVariantId}
        addProductQuantity={addProductQuantity}
        setAddProductQuantity={setAddProductQuantity}
        isPositiveInteger={isPositiveInteger}
        handleAddEditItem={handleAddEditItem}
        productsLoading={productsLoading}
        editItems={editItems}
        handleEditItemChange={handleEditQuantityChange}
        handleRemoveEditItem={handleRemoveEditItem}
        isValidReceivedQuantity={isValidReceivedQuantity}
        receiptQuantities={receiptQuantities}
        handleReceiptQuantityChange={handleReceiptQuantityChange}
        isShippedPurchaseOrderStatus={isShippedPurchaseOrderStatus}
        receiptNote={receiptNote}
        setReceiptNote={setReceiptNote}
        canCancelFranchiseePurchaseOrder={canCancelFranchiseePurchaseOrder}
        cancelReason={cancelReason}
        setCancelReason={setCancelReason}
        canEditFranchiseePurchaseOrder={canEditFranchiseePurchaseOrder}
        loadingEditData={loadingEditData}
        approvingOrder={approvingOrder}
        rejectingOrder={rejectingOrder}
        confirmingReceipt={confirmingReceipt}
        handleStartEdit={handleStartEdit}
        savingOrder={savingOrder}
        handleCancelEdit={handleCancelEdit}
        handleSaveEdit={handleSaveEdit}
        canSaveEdit={canSaveEdit}
        canReviewManagerOrder={canReviewManagerOrder}
        handleApproveOrder={handleApproveOrder}
        canRejectOrder={canRejectOrder}
        handleRejectOrder={handleRejectOrder}
        canConfirmReceipt={canConfirmReceipt}
        handleConfirmReceipt={handleConfirmReceipt}
        canSubmitCancel={canSubmitCancel}
        cancellingOrder={cancellingOrder}
        handleCancelPurchaseOrder={handleCancelPurchaseOrder}
        canInitVnpayPayment={canInitVnpayPayment}
        initializingPayment={initializingPayment}
        handleInitVnpayPayment={handleInitVnpayPayment}
      />

      {paymentPopup ? (
        <div className="franchisee-po__payment-popup-overlay" onClick={() => setPaymentPopup(null)}>
          <div className="franchisee-po__payment-popup" onClick={(event) => event.stopPropagation()}>
            <div
              className={`franchisee-po__payment-popup-badge ${
                paymentPopup.success
                  ? "franchisee-po__payment-popup-badge--success"
                  : "franchisee-po__payment-popup-badge--error"
              }`}
            >
              {paymentPopup.success ? "Thanh toán thành công" : "Thanh toán chưa hoàn tất"}
            </div>

            <h3>
              {paymentPopup.success
                ? "Đơn hàng đã nhận thông tin thanh toán."
                : "Giao dịch chưa thành công hoặc đã bị hủy."}
            </h3>

            <p>
              PO: <strong>{paymentPopup.poId || "-"}</strong>
            </p>
            <p>
              Txn Ref: <strong>{paymentPopup.txnRef}</strong>
            </p>
            <p>
              Amount: <strong>{paymentPopup.amount ? fmtMoney(paymentPopup.amount) : "-"}</strong>
            </p>
            <p>
              Response Code: <strong>{paymentPopup.responseCode}</strong>
            </p>

            <div className="franchisee-po__payment-popup-actions">
              <button
                type="button"
                className="franchisee-btn franchisee-btn--primary"
                onClick={() => setPaymentPopup(null)}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </FranchiseeShell>
  );
};
export default FranchiseePurchaseOrdersPage;







