import PurchaseOrderDetailHeader from "@/shared/components/purchaseOrders/PurchaseOrderDetailHeader.jsx";
import PurchaseOrderItemsTable from "@/shared/components/purchaseOrders/PurchaseOrderItemsTable.jsx";
import PurchaseOrderMetaGrid from "@/shared/components/purchaseOrders/PurchaseOrderMetaGrid.jsx";

const FranchiseePurchaseOrderDetailModal = ({
  selectedOrderId,
  selectedOrder,
  detailLoading,
  handleCloseDetail,
  editingOrder,
  statusClassName,
  getStatusLabel,
  fmtDate,
  fmtMoney,
  editNote,
  setEditNote,
  addableProducts,
  addProductVariantId,
  setAddProductVariantId,
  addProductQuantity,
  setAddProductQuantity,
  isPositiveInteger,
  handleAddEditItem,
  productsLoading,
  editItems,
  handleEditItemChange,
  handleRemoveEditItem,
  isValidReceivedQuantity,
  receiptQuantities,
  handleReceiptQuantityChange,
  isShippedPurchaseOrderStatus,
  receiptNote,
  setReceiptNote,
  canCancelFranchiseePurchaseOrder,
  cancelReason,
  setCancelReason,
  canEditFranchiseePurchaseOrder,
  loadingEditData,
  approvingOrder,
  rejectingOrder,
  confirmingReceipt,
  handleStartEdit,
  savingOrder,
  handleCancelEdit,
  handleSaveEdit,
  canSaveEdit,
  canReviewManagerOrder,
  handleApproveOrder,
  canRejectOrder,
  handleRejectOrder,
  canConfirmReceipt,
  handleConfirmReceipt,
  canSubmitCancel,
  cancellingOrder,
  handleCancelPurchaseOrder,
  canInitVnpayPayment,
  initializingPayment,
  handleInitVnpayPayment,
}) => {
  if (!selectedOrderId) return null;

  const metaItems = selectedOrder
    ? [
        { label: "Store", value: selectedOrder.storeName || "-" },
        {
          label: "Status",
          value: <span className={statusClassName(selectedOrder.status)}>{getStatusLabel(selectedOrder.status)}</span>,
        },
        { label: "Created At", value: fmtDate(selectedOrder.createdAt) },
        { label: "Editable Until", value: fmtDate(selectedOrder.editableUntil) },
        { label: "Delivered At", value: fmtDate(selectedOrder.deliveredAt) },
        { label: "Total Amount", value: fmtMoney(selectedOrder.totalAmount) },
      ]
    : [];

  return (
    <div className="franchisee-po__modal-overlay" onClick={handleCloseDetail}>
      <div className="franchisee-po__modal" onClick={(event) => event.stopPropagation()}>
        <PurchaseOrderDetailHeader
          code={selectedOrder?.code || selectedOrderId}
          subtitle="Review details, edit within the allowed window, or confirm receipt when the shipment arrives."
          onClose={handleCloseDetail}
          actionClassName={{
            header: "franchisee-po__modal-header",
            subtitle: "franchisee-po__modal-subtitle",
            button: "franchisee-btn franchisee-btn--secondary",
          }}
        />

        {detailLoading ? (
          <div className="franchisee-feedback">Loading purchase order detail...</div>
        ) : selectedOrder ? (
          <>
            <PurchaseOrderMetaGrid
              items={metaItems}
              gridClassName="franchisee-po__meta-grid"
              cardClassName="franchisee-po__meta-card"
              labelClassName="franchisee-po__meta-label"
              valueClassName=""
            />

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
                        className="franchisee-input"
                        value={addProductVariantId}
                        onChange={(event) => setAddProductVariantId(event.target.value)}
                      >
                        <option value="">Select a product variant</option>
                        {addableProducts.map((product) => (
                          <option key={product.productVariantId} value={product.productVariantId}>
                            {product.productName} | {product.sku} | Stock {product.quantity}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="franchisee-po__edit-field franchisee-po__edit-field--compact">
                      <label className="franchisee-po__receipt-label" htmlFor="franchisee-po-add-quantity">
                        Qty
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
                      disabled={productsLoading || !addProductVariantId || !isPositiveInteger(addProductQuantity)}
                    >
                      Add Item
                    </button>
                  </div>
                </div>

                <PurchaseOrderItemsTable
                  wrapClassName="franchisee-table-wrap"
                  tableClassName="franchisee-table franchisee-po__detail-table"
                  columns={["Product", "SKU", "Quantity", "Unit Price", "Total", ""]}
                  items={editItems}
                  emptyColSpan={6}
                  emptyText="No items to edit."
                  renderRow={(item) => (
                    <tr key={item.purchaseOrderItemId || item.productVariantId}>
                      <td>{item.productName}</td>
                      <td>{item.sku}</td>
                      <td>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          inputMode="numeric"
                          className="franchisee-input franchisee-po__inline-input"
                          value={item.requestedQuantity}
                          onChange={(event) =>
                            handleEditItemChange(item.productVariantId, event.target.value)
                          }
                        />
                      </td>
                      <td>{fmtMoney(item.unitPrice)}</td>
                      <td>{fmtMoney(Number(item.requestedQuantity || 0) * Number(item.unitPrice || 0))}</td>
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
                  )}
                />
              </>
            ) : (
              <>
                <PurchaseOrderItemsTable
                  wrapClassName="franchisee-table-wrap"
                  tableClassName="franchisee-table franchisee-po__detail-table"
                  columns={["Product", "SKU", "Requested", "Approved", "Received", "Unit Price"]}
                  items={selectedOrder.items}
                  emptyColSpan={6}
                  emptyText="No items found for this purchase order."
                  renderRow={(item) => (
                    <tr key={item.purchaseOrderItemId || item.id}>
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
                            className={`franchisee-input franchisee-po__received-input ${
                              !isValidReceivedQuantity(receiptQuantities[item.purchaseOrderItemId || item.id])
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
                      <td>{fmtMoney(item.unitPrice)}</td>
                    </tr>
                  )}
                />

                {isShippedPurchaseOrderStatus(selectedOrder.status) ? (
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

                {canCancelFranchiseePurchaseOrder(selectedOrder) ? (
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
              {canInitVnpayPayment ? (
                <button
                  type="button"
                  className="franchisee-btn franchisee-btn--primary"
                  onClick={handleInitVnpayPayment}
                  disabled={initializingPayment}
                >
                  {initializingPayment ? "Redirecting..." : "Thanh toán qua VNPAY"}
                </button>
              ) : null}

              {canEditFranchiseePurchaseOrder(selectedOrder) && !editingOrder ? (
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

              {isShippedPurchaseOrderStatus(selectedOrder.status) ? (
                <button
                  type="button"
                  className="franchisee-btn franchisee-btn--primary"
                  onClick={handleConfirmReceipt}
                  disabled={!canConfirmReceipt}
                >
                  {confirmingReceipt ? "Confirming..." : "Confirm Receipt"}
                </button>
              ) : null}

              {canCancelFranchiseePurchaseOrder(selectedOrder) && !editingOrder ? (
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
  );
};

export default FranchiseePurchaseOrderDetailModal;

