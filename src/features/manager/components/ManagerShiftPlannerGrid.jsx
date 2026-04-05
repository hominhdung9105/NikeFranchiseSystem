const ManagerShiftPlannerGrid = ({
  loading,
  viewMode,
  visibleDays,
  plannerShifts,
  plannerLookup,
  shiftSlots,
  weekdayLabels,
  formatDayNumber,
  formatSlotTime,
  formatShiftHoverText,
  formatStaffDisplayLabel,
  openCreateModal,
  openEditModal,
  staffLoading,
  staffError,
  staffDirectory,
}) => {
  if (loading) {
    return <div className="manager-feedback">Loading shift planner...</div>;
  }

  return (
    <div className={`manager-shifts-page__planner-grid manager-shifts-page__planner-grid--${viewMode}`}>
      {visibleDays.map((day, dayIndex) => {
        const dayKey = day instanceof Date ? `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}` : String(day);
        const dayShiftCount = plannerShifts.filter((shift) => shift.dayKey === dayKey).length;

        return (
          <article key={dayKey} className="manager-shifts-page__day-card">
            <header className="manager-shifts-page__day-header">
              <div>
                <span className="manager-shifts-page__day-name">
                  {viewMode === "week" ? weekdayLabels[dayIndex] || "Day" : weekdayLabels[(day.getDay() + 6) % 7]}
                </span>
                <strong>{formatDayNumber(day)}</strong>
              </div>
              <span className="manager-shifts-page__day-badge">{dayShiftCount} shifts</span>
            </header>

            <div className="manager-shifts-page__slot-list">
              {shiftSlots.map((slot) => {
                const cellShifts = plannerLookup.get(`${dayKey}-${slot.key}`) || [];

                return (
                  <button
                    type="button"
                    key={`${dayKey}-${slot.key}`}
                    className={`manager-shifts-page__slot-card manager-shifts-page__slot-card--${slot.accent}`}
                    onClick={() => openCreateModal({ date: dayKey, slotKey: slot.key })}
                    disabled={staffLoading || !!staffError || staffDirectory.length === 0}
                  >
                    <div className="manager-shifts-page__slot-card-header">
                      <div>
                        <strong>{slot.label}</strong>
                        <small>{formatSlotTime(slot)}</small>
                      </div>
                      <span>{cellShifts.length}</span>
                    </div>

                    {cellShifts.length === 0 ? (
                      <div className="manager-shifts-page__slot-empty">Click to assign someone to this slot</div>
                    ) : (
                      <div className="manager-shifts-page__shift-list">
                        {cellShifts.map((shift) => (
                          <div
                            key={shift.id}
                            role="button"
                            tabIndex={0}
                            className="manager-shifts-page__shift-chip"
                            title={formatShiftHoverText(shift)}
                            aria-label={formatShiftHoverText(shift)}
                            onClick={(event) => {
                              event.stopPropagation();
                              openEditModal(shift);
                            }}
                            onKeyDown={(event) => {
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                event.stopPropagation();
                                openEditModal(shift);
                              }
                            }}
                          >
                            <strong className="manager-shifts-page__shift-chip-name">
                              {formatStaffDisplayLabel(shift.staff || {})}
                            </strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </article>
        );
      })}
    </div>
  );
};

export default ManagerShiftPlannerGrid;
