import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import StaffShell from "./StaffShell";
import { getStaffShifts } from "@/shared/api/shifts.js";
import "./StaffShiftPage.css";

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
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const formatHours = (value) => {
  if (!value) return "0h";
  return Number.isInteger(value) ? `${value}h` : `${value.toFixed(1)}h`;
};

const getShiftStatus = (shift, now = new Date()) => {
  const start = new Date(shift.startAt);
  const end = new Date(shift.endAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { label: "Unknown", className: "staff-shift-page__badge staff-shift-page__badge--muted" };
  }

  if (now >= start && now <= end) {
    return { label: "On duty", className: "staff-shift-page__badge staff-shift-page__badge--success" };
  }

  if (now < start) {
    return { label: "Upcoming", className: "staff-shift-page__badge staff-shift-page__badge--warning" };
  }

  return { label: "Completed", className: "staff-shift-page__badge staff-shift-page__badge--muted" };
};

const getShiftHours = (shift) => {
  const start = new Date(shift.startAt);
  const end = new Date(shift.endAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  return Math.max((end - start) / 3600000, 0);
};

const StaffShiftPage = () => {
  const navigate = useNavigate();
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

  const now = new Date();
  const sortedShifts = useMemo(
    () => [...shifts].sort((left, right) => new Date(left.startAt) - new Date(right.startAt)),
    [shifts]
  );

  const nextShift = useMemo(
    () => sortedShifts.find((shift) => new Date(shift.endAt) >= now) || null,
    [sortedShifts, now]
  );

  const todayShiftCount = useMemo(
    () =>
      sortedShifts.filter((shift) => {
        const start = new Date(shift.startAt);
        return !Number.isNaN(start.getTime()) && start.toDateString() === now.toDateString();
      }).length,
    [sortedShifts, now]
  );

  const totalScheduledHours = useMemo(
    () => sortedShifts.reduce((total, shift) => total + getShiftHours(shift), 0),
    [sortedShifts]
  );

  const onDuty = useMemo(
    () => sortedShifts.some((shift) => getShiftStatus(shift, now).label === "On duty"),
    [sortedShifts, now]
  );

  return (
    <StaffShell
      title="Shift Schedule"
      subtitle="Track your assigned shifts, see the next working window at a glance, and jump to POS quickly when you are on duty."
    >
      <section className="staff-grid">
        <article className="staff-card staff-shift-page__kpi">
          <div className="staff-shift-page__kpi-label">Shifts in range</div>
          <div className="staff-shift-page__kpi-value">{sortedShifts.length}</div>
        </article>
        <article className="staff-card staff-shift-page__kpi">
          <div className="staff-shift-page__kpi-label">Today's shifts</div>
          <div className="staff-shift-page__kpi-value">{todayShiftCount}</div>
        </article>
        <article className="staff-card staff-shift-page__kpi">
          <div className="staff-shift-page__kpi-label">Scheduled hours</div>
          <div className="staff-shift-page__kpi-value">{formatHours(totalScheduledHours)}</div>
        </article>
        <article className="staff-card staff-shift-page__kpi">
          <div className="staff-shift-page__kpi-label">Current status</div>
          <div className="staff-shift-page__kpi-value">{onDuty ? "On duty" : "Off shift"}</div>
        </article>
      </section>

      <section className="staff-card staff-shift-page__hero">
        <div>
          <div className="staff-shift-page__hero-label">Next shift</div>
          <h2>{nextShift ? formatDateTime(nextShift.startAt) : "No shift scheduled"}</h2>
          <p>
            {nextShift
              ? `${formatDateTime(nextShift.startAt)} - ${formatDateTime(nextShift.endAt)}`
              : "Adjust the date range above if you want to check another period."}
          </p>
          {nextShift?.note ? <div className="staff-shift-page__note">{nextShift.note}</div> : null}
        </div>

        <div className="staff-shift-page__hero-actions">
          {nextShift ? <span className={getShiftStatus(nextShift, now).className}>{getShiftStatus(nextShift, now).label}</span> : null}
          <button type="button" className="staff-shift-page__pos-button" onClick={() => navigate("/pos")}>Open POS</button>
        </div>
      </section>

      <section className="staff-card">
        <div className="staff-shift-page__filters">
          <div>
            <h2 style={{ margin: 0 }}>My shifts</h2>
            <div className="staff-shift-page__muted">Live data from the staff shift API for your assigned store account.</div>
          </div>

          <div className="staff-shift-page__filter-controls">
            <label>
              <span className="staff-pill">From</span>
              <input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
            </label>
            <label>
              <span className="staff-pill">To</span>
              <input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} />
            </label>
          </div>
        </div>

        {loading ? <div className="staff-pill">Loading shifts...</div> : null}
        {error ? <div className="staff-shift-page__error">{error}</div> : null}

        <div className="staff-shift-page__list">
          {!loading && sortedShifts.length === 0 ? (
            <div className="staff-shift-page__empty">No shifts found for this range.</div>
          ) : (
            sortedShifts.map((shift) => {
              const status = getShiftStatus(shift, now);
              return (
                <article key={shift.id} className="staff-shift-page__item">
                  <div className="staff-shift-page__item-main">
                    <div className="staff-shift-page__item-time">{formatDateTime(shift.startAt)}</div>
                    <div className="staff-shift-page__item-separator">to</div>
                    <div className="staff-shift-page__item-time">{formatDateTime(shift.endAt)}</div>
                  </div>
                  <div className="staff-shift-page__item-meta">
                    <span className={status.className}>{status.label}</span>
                    <span className="staff-shift-page__duration">{formatHours(getShiftHours(shift))}</span>
                  </div>
                  <div className="staff-shift-page__item-note">{shift.note || "No note"}</div>
                </article>
              );
            })
          )}
        </div>
      </section>
    </StaffShell>
  );
};

export default StaffShiftPage;
