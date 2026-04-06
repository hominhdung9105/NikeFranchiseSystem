import PurchaseOrderListTable from "@/shared/components/purchaseOrders/PurchaseOrderListTable.jsx";

const FranchiseePurchaseOrderListSection = ({
  orders,
  statusClassName,
  getStatusLabel,
  fmtDate,
  handleOpenDetail,
}) => (
  <PurchaseOrderListTable
    wrapClassName="franchisee-table-wrap"
    tableClassName="franchisee-table franchisee-po__table"
    rowClassName="franchisee-po__row"
    columns={["PO Code", "Store", "Status", "Created At", "Item Lines", "Note"]}
    orders={orders}
    emptyColSpan={6}
    emptyText="No purchase orders yet."
    onRowClick={handleOpenDetail}
    renderRow={(order) => (
      <>
        <td>{order.code || order.purchaseOrderCode || "-"}</td>
        <td>{order.storeName || order.store?.name || "-"}</td>
        <td>
          <span className={statusClassName(order.status)}>{getStatusLabel(order.status)}</span>
        </td>
        <td>{fmtDate(order.createdAt || order.createdDate)}</td>
        <td>{Array.isArray(order.items) ? order.items.length : order.itemCount ?? "-"}</td>
        <td>{order.note || "-"}</td>
      </>
    )}
  />
);

export default FranchiseePurchaseOrderListSection;
