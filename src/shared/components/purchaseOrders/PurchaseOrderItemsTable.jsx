const PurchaseOrderItemsTable = ({
  tableClassName,
  wrapClassName,
  columns,
  items,
  emptyColSpan,
  emptyText,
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
        {items.length > 0 ? (
          items.map(renderRow)
        ) : (
          <tr>
            <td colSpan={emptyColSpan}>{emptyText}</td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
);

export default PurchaseOrderItemsTable;
