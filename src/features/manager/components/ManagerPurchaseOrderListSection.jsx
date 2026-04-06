import PurchaseOrderListTable from "@/shared/components/purchaseOrders/PurchaseOrderListTable.jsx";

const ManagerPurchaseOrderListSection = ({
  orders,
  statusClassName,
  getStatusLabel,
  formatDateTime,
  handleOpenDetail,
}) => (
  <PurchaseOrderListTable
    wrapClassName="manager-table-wrap"
    tableClassName="manager-table manager-po__table"
    rowClassName="manager-po__row"
    columns={["Code", "Status", "Created at", "Items", "Note"]}
    orders={orders}
    emptyColSpan={5}
    emptyText="No purchase orders found."
    onRowClick={handleOpenDetail}
    renderRow={(order) => (
      <>
        <td>{order.code || order.purchaseOrderCode || "-"}</td>
        <td>
          <span className={statusClassName(order.status)}>{getStatusLabel(order.status)}</span>
        </td>
        <td>{formatDateTime(order.createdAt)}</td>
        <td>{Array.isArray(order.items) ? order.items.length : order.itemCount || 0}</td>
        <td>{order.note || "-"}</td>
      </>
    )}
  />
);

export default ManagerPurchaseOrderListSection;
