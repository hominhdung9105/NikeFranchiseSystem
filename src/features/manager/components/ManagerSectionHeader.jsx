const ManagerSectionHeader = ({ title, description, actions = null, className = "" }) => (
  <div className={["manager-toolbar", className].filter(Boolean).join(" ")}>
    <div>
      <h2>{title}</h2>
      {description ? <div className="manager-toolbar__meta">{description}</div> : null}
    </div>
    {actions}
  </div>
);

export default ManagerSectionHeader;
