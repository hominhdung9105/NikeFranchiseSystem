import { useEffect, useMemo, useState } from "react";
import StaffShell from "./StaffShell";
import { getStaffShifts } from "@/shared/api/shifts.js";

const toDateInput = (value) => {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
};

const toIsoDateRange = (fromDate, toDate) => ({
  from: `${fromDate}T00:00:00Z`,
  to: `${toDate}T23:59:59Z`,
});

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const StaffShiftPage = () => {
  const today = new Date();
  const initialFrom = toDateInput(new Date(today.getFullYear(), today.getMonth(), 1));
  const initialTo = toDateInput(new Date(today.getFullYear(), today.getMonth() + 1, 0));

  const [fromDate, setFromDate] = useState(initialFrom);
  const [toDate, setToDate] = useState(initialTo);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadShifts = async () => {
      try {
        setLoading(true);
        setError("");
        const data = await getStaffShifts(toIsoDateRange(fromDate, toDate));

        if (!cancelled) {
          setShifts(Array.isArray(data) ? data : []);
        }
      } catch (apiError) {
        if (!cancelled) {
          setError(apiError.message || "Unable to load your shifts.");
          setShifts([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadShifts();

    return () => {
      cancelled = true;
    };
  }, [fromDate, toDate]);

  const assignedShiftCount = shifts.length;
  const primaryWorkstation = useMemo(() => {
    const note = shifts.find((item) => item.note)?.note || "";
    return note || "Store floor";
  }, [shifts]);

  return (
    <StaffShell
      title="Shift Schedule"
      subtitle="Staff can review their own shifts from the new shift service and jump to POS when they are on duty."
    >
      <section className="staff-grid">
        <article className="staff-card">
          <div style={{ color: "var(--text-secondary, #b7bfcc)" }}>Assigned shifts in range</div>
          <div style={{ marginTop: 8, fontSize: "1.3rem", fontWeight: 800 }}>{assignedShiftCount}</div>
        </article>
        <article className="staff-card">
          <div style={{ color: "var(--text-secondary, #b7bfcc)" }}>Primary workstation</div>
          <div style={{ marginTop: 8, fontSize: "1.3rem", fontWeight: 800 }}>{primaryWorkstation}</div>
        </article>
      </section>

      <section className="staff-card">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
          <div>
            <h2 style={{ margin: 0 }}>My shifts</h2>
            <div style={{ marginTop: 6, color: "var(--text-secondary, #b7bfcc)" }}>
              Read-only schedule from the staff shift endpoint.
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <label style={{ display: "grid", gap: 6 }}>
              <span className="staff-pill">From</span>
              <input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
            </label>
            <label style={{ display: "grid", gap: 6 }}>
              <span className="staff-pill">To</span>
              <input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} />
            </label>
          </div>
        </div>

        {loading ? <div className="staff-pill">Loading shifts...</div> : null}
        {error ? <div className="staff-pill" style={{ color: "#ff9b9b" }}>{error}</div> : null}

        <div className="staff-table-wrap">
          <table className="staff-table">
            <thead>
              <tr>
                <th>Start</th>
                <th>End</th>
                <th>Note</th>
                <th>Created At</th>
              </tr>
            </thead>
            <tbody>
              {shifts.map((shift) => (
                <tr key={shift.id}>
                  <td>{formatDateTime(shift.startAt)}</td>
                  <td>{formatDateTime(shift.endAt)}</td>
                  <td>{shift.note || "-"}</td>
                  <td>{formatDateTime(shift.createdAt)}</td>
                </tr>
              ))}
              {!loading && shifts.length === 0 && (
                <tr>
                  <td colSpan={4}>No shifts found for this range.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </StaffShell>
  );
};

export default StaffShiftPage;
