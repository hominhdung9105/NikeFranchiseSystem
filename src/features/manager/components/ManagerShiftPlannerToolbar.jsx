const ManagerShiftPlannerToolbar = ({
  viewMode,
  plannerTitle,
  setViewMode,
  movePlanner,
  setAnchorDate,
  toDateInput,
  searchTerm,
  setSearchTerm,
  anchorDate,
}) => (
  <div className="manager-shifts-page__planner-header">
    <div className="manager-shifts-page__headline">
      <h2>{viewMode === "week" ? "Weekly Shift Planner" : "Monthly Shift Planner"}</h2>
      <div className="manager-toolbar__meta">
        {plannerTitle}. Click any slot to assign someone quickly, or click an existing assignment inside the slot to edit it.
      </div>
    </div>

    <div className="manager-shifts-page__toolbar">
      <div className="manager-shifts-page__mode-switch">
        <button
          type="button"
          className={`manager-button ${viewMode === "week" ? "manager-button--primary" : "manager-button--secondary"}`}
          onClick={() => setViewMode("week")}
        >
          Week
        </button>
        <button
          type="button"
          className={`manager-button ${viewMode === "month" ? "manager-button--primary" : "manager-button--secondary"}`}
          onClick={() => setViewMode("month")}
        >
          Month
        </button>
      </div>

      <div className="manager-shifts-page__nav-controls">
        <button type="button" className="manager-button manager-button--secondary" onClick={() => movePlanner(-1)}>
          Previous
        </button>
        <button type="button" className="manager-button manager-button--secondary" onClick={() => setAnchorDate(toDateInput(new Date()))}>
          Today
        </button>
        <button type="button" className="manager-button manager-button--secondary" onClick={() => movePlanner(1)}>
          Next
        </button>
      </div>

      <label className="manager-shifts-page__date-anchor">
        <span>Schedule Anchor</span>
        <input type="date" value={anchorDate} onChange={(event) => setAnchorDate(event.target.value)} />
      </label>

      <label className="manager-shifts-page__search">
        <span>Search Team</span>
        <input
          type="search"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Search by name, email, or role"
        />
      </label>
    </div>
  </div>
);

export default ManagerShiftPlannerToolbar;
