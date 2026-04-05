const StaffShiftHero = ({ nextShift, formatDateTime, getShiftStatus, now, navigate }) => (
  <section className="staff-card staff-shift-page__hero">
    <div>
      <div className="staff-shift-page__hero-label">Next shift</div>
      <h2>{nextShift ? formatDateTime(nextShift.startAt) : "No shift scheduled"}</h2>
      <p>
        {nextShift
          ? `${formatDateTime(nextShift.startAt)} - ${formatDateTime(nextShift.endAt)} | ${nextShift.slot.label}`
          : "Move the calendar to another week or month to review future assignments."}
      </p>
      {nextShift?.note ? <div className="staff-shift-page__note">{nextShift.note}</div> : null}
    </div>

    <div className="staff-shift-page__hero-actions">
      {nextShift ? <span className={getShiftStatus(nextShift, now).className}>{getShiftStatus(nextShift, now).label}</span> : null}
      <button type="button" className="staff-shift-page__pos-button" onClick={() => navigate("/pos")}>
        Open POS
      </button>
    </div>
  </section>
);

export default StaffShiftHero;
