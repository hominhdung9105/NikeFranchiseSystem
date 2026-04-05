const StaffShiftPlannerToolbar = ({
  viewMode,
  plannerTitle,
  setViewMode,
  movePlanner,
  setAnchorDate,
  toDateInput,
  anchorDate,
}) => (
  <div className="staff-shift-page__planner-header">
    <div>
      <h2 className="staff-shift-page__planner-title">{viewMode === "week" ? "Weekly Shift Planner" : "Monthly Shift Planner"}</h2>
      <p className="staff-shift-page__muted">{plannerTitle}. Your assigned shifts are shown inside each time slot.</p>
    </div>

    <div className="staff-shift-page__toolbar">
      <div className="staff-shift-page__mode-switch">
        <button
          type="button"
          className={`staff-shift-page__toolbar-btn ${viewMode === "week" ? "staff-shift-page__toolbar-btn--active" : ""}`}
          onClick={() => setViewMode("week")}
        >
          Week
        </button>
        <button
          type="button"
          className={`staff-shift-page__toolbar-btn ${viewMode === "month" ? "staff-shift-page__toolbar-btn--active" : ""}`}
          onClick={() => setViewMode("month")}
        >
          Month
        </button>
      </div>

      <div className="staff-shift-page__nav-controls">
        <button type="button" className="staff-shift-page__toolbar-btn" onClick={() => movePlanner(-1)}>
          Previous
        </button>
        <button type="button" className="staff-shift-page__toolbar-btn" onClick={() => setAnchorDate(toDateInput(new Date()))}>
          Today
        </button>
        <button type="button" className="staff-shift-page__toolbar-btn" onClick={() => movePlanner(1)}>
          Next
        </button>
      </div>

      <label className="staff-shift-page__date-anchor">
        <span>Schedule Anchor</span>
        <input type="date" value={anchorDate} onChange={(event) => setAnchorDate(event.target.value)} />
      </label>
    </div>
  </div>
);

export default StaffShiftPlannerToolbar;
