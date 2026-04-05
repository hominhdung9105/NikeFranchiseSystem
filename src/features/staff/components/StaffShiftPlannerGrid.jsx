const StaffShiftPlannerGrid = ({
  loading,
  plannerShifts,
  visibleDays,
  viewMode,
  weekdayLabels,
  toDateInput,
  formatDayNumber,
  shiftSlots,
  plannerLookup,
  formatSlotTime,
  getShiftStatus,
  now,
  formatShiftTimeRange,
  formatShiftHours,
}) => {
  if (loading) return null;

  return (
    <div className={`staff-shift-page__planner-grid staff-shift-page__planner-grid--${viewMode}`}>
      {visibleDays.map((day, dayIndex) => {
        const dayKey = toDateInput(day);
        const dayShiftCount = plannerShifts.filter((shift) => shift.dayKey === dayKey).length;

        return (
          <article key={dayKey} className="staff-shift-page__day-card">
            <header className="staff-shift-page__day-header">
              <div>
                <span className="staff-shift-page__day-name">
                  {viewMode === "week" ? weekdayLabels[dayIndex] || "Day" : weekdayLabels[(day.getDay() + 6) % 7]}
                </span>
                <strong>{formatDayNumber(day)}</strong>
              </div>
              <span className="staff-shift-page__day-badge">{dayShiftCount} shifts</span>
            </header>

            <div className="staff-shift-page__slot-list">
              {shiftSlots.map((slot) => {
                const cellShifts = plannerLookup.get(`${dayKey}-${slot.key}`) || [];

                return (
                  <section key={`${dayKey}-${slot.key}`} className={`staff-shift-page__slot-card staff-shift-page__slot-card--${slot.accent}`}>
                    <div className="staff-shift-page__slot-card-header">
                      <div>
                        <strong>{slot.label}</strong>
                        <small>{formatSlotTime(slot)}</small>
                      </div>
                      <span>{cellShifts.length}</span>
                    </div>

                    {cellShifts.length === 0 ? (
                      <div className="staff-shift-page__slot-empty">No shift assigned</div>
                    ) : (
                      <div className="staff-shift-page__shift-list">
                        {cellShifts.map((shift) => {
                          const status = getShiftStatus(shift, now);

                          return (
                            <article
                              key={shift.id}
                              className="staff-shift-page__shift-chip"
                              title={`${status.label} | ${formatShiftTimeRange(shift)} | ${formatShiftHours(shift)}${shift.note ? ` | ${shift.note}` : ""}`}
                            >
                              <div className="staff-shift-page__shift-chip-head">
                                <strong className="staff-shift-page__shift-chip-title">{shift.slot.shortLabel} Shift</strong>
                                <span className={status.className}>{status.label}</span>
                              </div>
                              <span className="staff-shift-page__shift-chip-meta">
                                {formatShiftTimeRange(shift)} | {formatShiftHours(shift)}
                                {shift.note ? ` | ${shift.note}` : ""}
                              </span>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          </article>
        );
      })}
    </div>
  );
};

export default StaffShiftPlannerGrid;
