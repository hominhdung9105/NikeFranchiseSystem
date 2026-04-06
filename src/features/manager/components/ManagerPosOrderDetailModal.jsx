import PurchaseOrderDetailHeader from "@/shared/components/purchaseOrders/PurchaseOrderDetailHeader.jsx";
import PurchaseOrderItemsTable from "@/shared/components/purchaseOrders/PurchaseOrderItemsTable.jsx";
import PurchaseOrderMetaGrid from "@/shared/components/purchaseOrders/PurchaseOrderMetaGrid.jsx";

const ManagerPosOrderDetailModal = ({
  selectedOrder,
  selectedPayment,
  detailLoading,
  closeOrderDetail,
  getStatusClassName,
  formatCurrency,
  formatDateTime,
}) => {
  if (!selectedOrder && !detailLoading) return null;

  const metaItems = selectedOrder
    ? [
        {
          label: "Order Status",
          value: <span className={getStatusClassName(selectedOrder.status)}>{selectedOrder.status || "Unknown"}</span>,
        },
        {
          label: "Payment Status",
          value: (
            <span className={getStatusClassName(selectedPayment?.status || selectedOrder.paymentStatus)}>
              {selectedPayment?.status || selectedOrder.paymentStatus || "Unknown"}
            </span>
          ),
        },
        { label: "Payment Method", value: selectedPayment?.method || selectedOrder.paymentMethod || "-" },
        { label: "Total Amount", value: formatCurrency(selectedOrder.totalAmount) },
        { label: "Transaction Code", value: selectedPayment?.transactionCode || "-" },
        { label: "Paid At", value: formatDateTime(selectedPayment?.paidAt) },
      ]
    : [];

  return (
    <div className="manager-sales-orders__modal-overlay" onClick={closeOrderDetail}>
      <section className="manager-surface manager-sales-orders__modal" onClick={(event) => event.stopPropagation()}>
        <PurchaseOrderDetailHeader
          code={selectedOrder?.orderCode}
          subtitle="Check sold items, payment method, transaction code, and current payment status."
          onClose={closeOrderDetail}
          actionClassName={{
            header: "manager-toolbar",
            subtitle: "manager-toolbar__meta",
            button: "manager-button manager-button--secondary",
          }}
        />

        {detailLoading ? (
          <div className="manager-feedback">Loading order detail...</div>
        ) : selectedOrder ? (
          <>
            <PurchaseOrderMetaGrid
              items={metaItems}
              gridClassName="manager-sales-orders__detail-grid"
              cardClassName="manager-feedback"
              labelClassName=""
              valueClassName=""
            />

            <PurchaseOrderItemsTable
              wrapClassName="manager-table-wrap"
              tableClassName="manager-table manager-sales-orders__detail-table"
              columns={["Product", "SKU", "Color", "Size", "Quantity", "Unit Price", "Subtotal"]}
              items={selectedOrder.items || []}
              emptyColSpan={7}
              emptyText="No items found for this order."
              renderRow={(item) => (
                <tr key={item.id}>
                  <td>{item.productName}</td>
                  <td>{item.sku}</td>
                  <td>{item.color || "-"}</td>
                  <td>{item.size || "-"}</td>
                  <td>{item.quantity}</td>
                  <td>{formatCurrency(item.unitPrice)}</td>
                  <td>{formatCurrency(item.subTotal)}</td>
                </tr>
              )}
            />
          </>
        ) : (
          <div className="manager-feedback manager-feedback--error">Unable to load order detail.</div>
        )}
      </section>
    </div>
  );
};

export default ManagerPosOrderDetailModal;
