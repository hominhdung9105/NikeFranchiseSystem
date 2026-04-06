import PurchaseOrderListTable from "@/shared/components/purchaseOrders/PurchaseOrderListTable.jsx";

const ManagerPosOrderListSection = ({
  orders,
  getStatusClassName,
  formatCurrency,
  formatDateTime,
  openOrderDetail,
}) => (
  <PurchaseOrderListTable
    wrapClassName="manager-table-wrap"
    tableClassName="manager-table manager-sales-orders__table"
    rowClassName="manager-sales-orders__row"
    columns={[
      "Order Code",
      "Order Status",
      "Payment Status",
      "Payment Method",
      "Items",
      "Total",
      "Created At",
    ]}
    orders={orders}
    emptyColSpan={7}
    emptyText="No POS orders found."
    onRowClick={openOrderDetail}
    renderRow={(order) => (
      <>
        <td>{order.orderCode || "-"}</td>
        <td>
          <span className={getStatusClassName(order.status)}>{order.status || "Unknown"}</span>
        </td>
        <td>
          <span className={getStatusClassName(order.paymentStatus)}>{order.paymentStatus || "Unknown"}</span>
        </td>
        <td>{order.paymentMethod || "-"}</td>
        <td>{order.totalItems}</td>
        <td>{formatCurrency(order.totalAmount)}</td>
        <td>{formatDateTime(order.createdAt)}</td>
      </>
    )}
  />
);

export default ManagerPosOrderListSection;
