const PurchaseOrderMetaGrid = ({ items, gridClassName, cardClassName, labelClassName, valueClassName }) => (
  <div className={gridClassName}>
    {items.map((item) => (
      <div key={item.label} className={cardClassName}>
        <span className={labelClassName}>{item.label}</span>
        <strong className={valueClassName}>{item.value}</strong>
      </div>
    ))}
  </div>
);

export default PurchaseOrderMetaGrid;
