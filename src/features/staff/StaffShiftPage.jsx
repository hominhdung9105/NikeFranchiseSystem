import StaffShell from "./StaffShell";

const SHIFTS = [
  { day: "Monday", time: "08:00 - 16:00", zone: "Front counter" },
  { day: "Tuesday", time: "Off", zone: "-" },
  { day: "Wednesday", time: "13:00 - 21:00", zone: "POS" },
  { day: "Thursday", time: "08:00 - 16:00", zone: "Inventory support" },
  { day: "Friday", time: "08:00 - 16:00", zone: "Front counter" },
  { day: "Saturday", time: "09:00 - 17:00", zone: "POS" },
  { day: "Sunday", time: "Off", zone: "-" },
];

const StaffShiftPage = () => {
  const assignedShifts = SHIFTS.filter((shift) => shift.time !== "Off").length;

  return (
    <StaffShell
      title="Shift Schedule"
      subtitle="Staff can review their shift calendar here and jump to POS when they are on duty."
    >
      <section className="staff-grid">
        <article className="staff-card">
          <div style={{ color: "var(--text-secondary, #b7bfcc)" }}>Assigned shifts this week</div>
          <div style={{ marginTop: 8, fontSize: "1.3rem", fontWeight: 800 }}>{assignedShifts}</div>
        </article>
        <article className="staff-card">
          <div style={{ color: "var(--text-secondary, #b7bfcc)" }}>Primary workstation</div>
          <div style={{ marginTop: 8, fontSize: "1.3rem", fontWeight: 800 }}>POS Counter</div>
        </article>
      </section>

      <section className="staff-card">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
          <h2 style={{ margin: 0 }}>This week</h2>
          <span className="staff-pill">Week of 22 Mar 2026</span>
        </div>

        <div className="staff-table-wrap">
          <table className="staff-table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Shift</th>
                <th>Work zone</th>
              </tr>
            </thead>
            <tbody>
              {SHIFTS.map((shift) => (
                <tr key={shift.day}>
                  <td>{shift.day}</td>
                  <td>{shift.time}</td>
                  <td>{shift.zone}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </StaffShell>
  );
};

export default StaffShiftPage;
