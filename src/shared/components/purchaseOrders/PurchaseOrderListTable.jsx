const PurchaseOrderListTable = ({
  wrapClassName,
  tableClassName,
  rowClassName,
  columns,
  orders,
  emptyColSpan,
  emptyText,
  onRowClick,
  renderRow,
}) => (
  <div className={wrapClassName}>
    <table className={tableClassName}>
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column}>{column}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {orders.length === 0 ? (
          <tr>
            <td colSpan={emptyColSpan}>{emptyText}</td>
          </tr>
        ) : (
          orders.map((order) => (
            <tr
              key={order.id || order.code}
              className={rowClassName}
              onClick={() => onRowClick(order.id)}
            >
              {renderRow(order)}
            </tr>
          ))
        )}
      </tbody>
    </table>
  </div>
);

export default PurchaseOrderListTable;
