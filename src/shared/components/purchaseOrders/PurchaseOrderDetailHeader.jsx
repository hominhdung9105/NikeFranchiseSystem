const PurchaseOrderDetailHeader = ({
  code,
  subtitle,
  closeLabel = "Close",
  onClose,
  actionClassName,
  titlePrefix = "PO Detail:",
}) => (
  <div className={actionClassName.header}>
    <div>
      <h2>{titlePrefix} {code}</h2>
      <p className={actionClassName.subtitle}>{subtitle}</p>
    </div>
    <button type="button" className={actionClassName.button} onClick={onClose}>
      {closeLabel}
    </button>
  </div>
);

export default PurchaseOrderDetailHeader;
