const ManagerStatCards = ({ items, compact = false }) => {
  const gridClassName = compact ? "manager-stat-grid manager-stat-grid--compact" : "manager-stat-grid";
  const cardClassName = compact ? "manager-surface manager-stat manager-stat--compact" : "manager-surface manager-stat";
  const labelClassName = compact ? "manager-stat__label manager-stat__label--compact" : "manager-stat__label";
  const valueClassName = compact ? "manager-stat__value manager-stat__value--compact" : "manager-stat__value";

  return (
    <section className={gridClassName}>
      {items.map((item) => (
        <article key={item.label} className={cardClassName}>
          <div className={labelClassName}>{item.label}</div>
          <div className={valueClassName}>{item.value}</div>
        </article>
      ))}
    </section>
  );
};

export default ManagerStatCards;
