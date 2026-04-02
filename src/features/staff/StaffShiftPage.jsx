import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getStaffShifts } from "@/shared/api/shifts.js";
import StaffShell from "./StaffShell";
import "./StaffShiftPage.css";

const SHIFT_SLOTS = [
  { key: "morning", label: "Morning Shift", shortLabel: "AM", startHour: 8, endHour: 12, accent: "sunrise" },
  { key: "afternoon", label: "Afternoon Shift", shortLabel: "PM", startHour: 13, endHour: 17, accent: "daylight" },
  { key: "evening", label: "Evening Shift", shortLabel: "EV", startHour: 18, endHour: 22, accent: "night" },
];

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const normalizeDate = (value) => {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return new Date();
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
};

const toDateInput = (value) => {
  const date = normalizeDate(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const addDays = (date, amount) => {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + amount);
  return copy;
};

const startOfWeek = (value) => {
  const date = normalizeDate(value);
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(date, diff);
};

const endOfWeek = (value) => addDays(startOfWeek(value), 6);

const startOfMonth = (value) => {
  const date = normalizeDate(value);
  return new Date(date.getFullYear(), date.getMonth(), 1);
};

const endOfMonth = (value) => {
  const date = normalizeDate(value);
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
};

const toIsoDateRange = (fromDate, toDate) => ({
  from: `${toDateInput(fromDate)}T00:00:00Z`,
  to: `${toDateInput(toDate)}T23:59:59Z`,
});

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const formatDayNumber = (value) =>
  new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "2-digit",
  }).format(normalizeDate(value));

const formatPlannerTitle = (viewMode, rangeStart, rangeEnd, anchorDate) => {
  if (viewMode === "week") {
    return `${formatDayNumber(rangeStart)} - ${formatDayNumber(rangeEnd)}`;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(normalizeDate(anchorDate));
};

const formatSlotTime = (slot) =>
  `${String(slot.startHour).padStart(2, "0")}:00 - ${String(slot.endHour).padStart(2, "0")}:00`;

const formatShiftTimeRange = (shift) => {
  const start = new Date(shift.startAt);
  const end = new Date(shift.endAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return "-";

  const formatter = new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  return `${formatter.format(start)} - ${formatter.format(end)}`;
};

const formatShiftHours = (shift) => {
  const start = new Date(shift.startAt);
  const end = new Date(shift.endAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return "0h";

  const hours = Math.max((end - start) / 3600000, 0);
  return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
};

const getSlotForShift = (shift) => {
  if (!shift?.startAt) return SHIFT_SLOTS[0];

  const start = new Date(shift.startAt);
  if (Number.isNaN(start.getTime())) return SHIFT_SLOTS[0];

  return (
    SHIFT_SLOTS.find((slot) => start.getHours() >= slot.startHour && start.getHours() < slot.endHour) ||
    SHIFT_SLOTS[SHIFT_SLOTS.length - 1]
  );
};

const getShiftStatus = (shift, now = new Date()) => {
  const start = new Date(shift.startAt);
  const end = new Date(shift.endAt);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return {
      label: "Unknown",
      className: "staff-shift-page__badge staff-shift-page__badge--muted",
    };
  }

  if (now >= start && now <= end) {
    return {
      label: "On duty",
      className: "staff-shift-page__badge staff-shift-page__badge--success",
    };
  }

  if (now < start) {
    return {
      label: "Upcoming",
      className: "staff-shift-page__badge staff-shift-page__badge--warning",
    };
  }

  return {
    label: "Completed",
    className: "staff-shift-page__badge staff-shift-page__badge--muted",
  };
};

const StaffShiftPage = () => {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState("week");
  const [anchorDate, setAnchorDate] = useState(toDateInput(new Date()));
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const now = new Date();
  const anchor = useMemo(() => normalizeDate(anchorDate), [anchorDate]);
  const rangeStart = useMemo(
    () => (viewMode === "week" ? startOfWeek(anchor) : startOfMonth(anchor)),
    [anchor, viewMode],
  );
  const rangeEnd = useMemo(
    () => (viewMode === "week" ? endOfWeek(anchor) : endOfMonth(anchor)),
    [anchor, viewMode],
  );

  const visibleDays = useMemo(() => {
    const days = [];
    let cursor = new Date(rangeStart);

    while (cursor <= rangeEnd) {
      days.push(new Date(cursor));
      cursor = addDays(cursor, 1);
    }

    return days;
  }, [rangeEnd, rangeStart]);

  const loadShifts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getStaffShifts(toIsoDateRange(rangeStart, rangeEnd));
      setShifts(Array.isArray(data) ? data : []);
    } catch (apiError) {
      setShifts([]);
      setError(apiError.message || "Unable to load your shifts.");
    } finally {
      setLoading(false);
    }
  }, [rangeEnd, rangeStart]);

  useEffect(() => {
    loadShifts();
  }, [loadShifts]);

  const plannerShifts = useMemo(
    () =>
      [...shifts]
        .map((shift) => ({
          ...shift,
          slot: getSlotForShift(shift),
          dayKey: toDateInput(shift.startAt),
        }))
        .sort((left, right) => new Date(left.startAt) - new Date(right.startAt)),
    [shifts],
  );

  const plannerLookup = useMemo(() => {
    const lookup = new Map();
    plannerShifts.forEach((shift) => {
      const key = `${shift.dayKey}-${shift.slot.key}`;
      const current = lookup.get(key) || [];
      current.push(shift);
      lookup.set(key, current);
    });
    return lookup;
  }, [plannerShifts]);

  const nextShift = useMemo(
    () => plannerShifts.find((shift) => new Date(shift.endAt) >= now) || null,
    [plannerShifts, now],
  );

  const todayShiftCount = useMemo(
    () =>
      plannerShifts.filter((shift) => {
        const start = new Date(shift.startAt);
        return !Number.isNaN(start.getTime()) && start.toDateString() === now.toDateString();
      }).length,
    [plannerShifts, now],
  );

  const totalScheduledHours = useMemo(
    () =>
      plannerShifts.reduce((total, shift) => {
        const start = new Date(shift.startAt);
        const end = new Date(shift.endAt);
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return total;
        return total + Math.max((end - start) / 3600000, 0);
      }, 0),
    [plannerShifts],
  );

  const plannerTitle = formatPlannerTitle(viewMode, rangeStart, rangeEnd, anchor);
  const onDuty = plannerShifts.some((shift) => getShiftStatus(shift, now).label === "On duty");

  const movePlanner = (direction) => {
    if (viewMode === "week") {
      setAnchorDate(toDateInput(addDays(anchor, direction * 7)));
      return;
    }

    setAnchorDate(toDateInput(new Date(anchor.getFullYear(), anchor.getMonth() + direction, 1)));
  };

  return (
    <StaffShell
      title="Shift Schedule"
      subtitle="Review your shift calendar by week or month, track your next working slot, and open POS when you are on duty."
    >
      <section className="staff-grid">
        <article className="staff-card staff-shift-page__kpi">
          <div className="staff-shift-page__kpi-label">Shifts in view</div>
          <div className="staff-shift-page__kpi-value">{plannerShifts.length}</div>
        </article>
        <article className="staff-card staff-shift-page__kpi">
          <div className="staff-shift-page__kpi-label">Today's shifts</div>
          <div className="staff-shift-page__kpi-value">{todayShiftCount}</div>
        </article>
        <article className="staff-card staff-shift-page__kpi">
          <div className="staff-shift-page__kpi-label">Scheduled hours</div>
          <div className="staff-shift-page__kpi-value">{totalScheduledHours.toFixed(1)}h</div>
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
              ? `${formatDateTime(nextShift.startAt)} - ${formatDateTime(nextShift.endAt)} | ${nextShift.slot.label}`
              : "Move the calendar to another week or month to review future assignments."}
          </p>
          {nextShift?.note ? <div className="staff-shift-page__note">{nextShift.note}</div> : null}
        </div>

        <div className="staff-shift-page__hero-actions">
          {nextShift ? (
            <span className={getShiftStatus(nextShift, now).className}>
              {getShiftStatus(nextShift, now).label}
            </span>
          ) : null}
          <button
            type="button"
            className="staff-shift-page__pos-button"
            onClick={() => navigate("/pos")}
          >
            Open POS
          </button>
        </div>
      </section>

      <section className="staff-card staff-shift-page__planner-shell">
        <div className="staff-shift-page__planner-header">
          <div>
            <h2 className="staff-shift-page__planner-title">
              {viewMode === "week" ? "Weekly Shift Planner" : "Monthly Shift Planner"}
            </h2>
            <p className="staff-shift-page__muted">{plannerTitle}. Your assigned shifts are shown inside each time slot.</p>
          </div>

          <div className="staff-shift-page__toolbar">
            <div className="staff-shift-page__mode-switch">
              <button
                type="button"
                className={`staff-shift-page__toolbar-btn ${
                  viewMode === "week" ? "staff-shift-page__toolbar-btn--active" : ""
                }`}
                onClick={() => setViewMode("week")}
              >
                Week
              </button>
              <button
                type="button"
                className={`staff-shift-page__toolbar-btn ${
                  viewMode === "month" ? "staff-shift-page__toolbar-btn--active" : ""
                }`}
                onClick={() => setViewMode("month")}
              >
                Month
              </button>
            </div>

            <div className="staff-shift-page__nav-controls">
              <button type="button" className="staff-shift-page__toolbar-btn" onClick={() => movePlanner(-1)}>
                Previous
              </button>
              <button
                type="button"
                className="staff-shift-page__toolbar-btn"
                onClick={() => setAnchorDate(toDateInput(new Date()))}
              >
                Today
              </button>
              <button type="button" className="staff-shift-page__toolbar-btn" onClick={() => movePlanner(1)}>
                Next
              </button>
            </div>

            <label className="staff-shift-page__date-anchor">
              <span>Schedule Anchor</span>
              <input
                type="date"
                value={anchorDate}
                onChange={(event) => setAnchorDate(event.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="staff-shift-page__legend-row">
          {SHIFT_SLOTS.map((slot) => (
            <div
              key={slot.key}
              className={`staff-shift-page__legend-card staff-shift-page__legend-card--${slot.accent}`}
            >
              <strong>{slot.label}</strong>
              <span>{formatSlotTime(slot)}</span>
            </div>
          ))}
        </div>

        {error ? <div className="staff-shift-page__error">{error}</div> : null}

        {!loading ? (
          <div className={`staff-shift-page__planner-grid staff-shift-page__planner-grid--${viewMode}`}>
            {visibleDays.map((day, dayIndex) => {
              const dayKey = toDateInput(day);
              const dayShiftCount = plannerShifts.filter((shift) => shift.dayKey === dayKey).length;

              return (
                <article key={dayKey} className="staff-shift-page__day-card">
                  <header className="staff-shift-page__day-header">
                    <div>
                      <span className="staff-shift-page__day-name">
                        {viewMode === "week"
                          ? WEEKDAY_LABELS[dayIndex] || "Day"
                          : WEEKDAY_LABELS[(day.getDay() + 6) % 7]}
                      </span>
                      <strong>{formatDayNumber(day)}</strong>
                    </div>
                    <span className="staff-shift-page__day-badge">{dayShiftCount} shifts</span>
                  </header>

                  <div className="staff-shift-page__slot-list">
                    {SHIFT_SLOTS.map((slot) => {
                      const cellShifts = plannerLookup.get(`${dayKey}-${slot.key}`) || [];

                      return (
                        <section
                          key={`${dayKey}-${slot.key}`}
                          className={`staff-shift-page__slot-card staff-shift-page__slot-card--${slot.accent}`}
                        >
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
                                    title={`${status.label} | ${formatShiftTimeRange(shift)} | ${formatShiftHours(shift)}${
                                      shift.note ? ` | ${shift.note}` : ""
                                    }`}
                                  >
                                    <div className="staff-shift-page__shift-chip-head">
                                      <strong className="staff-shift-page__shift-chip-title">
                                        {shift.slot.shortLabel} Shift
                                      </strong>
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
        ) : null}

        {!loading && plannerShifts.length === 0 ? (
          <div className="staff-shift-page__empty">No shifts found in this planning window.</div>
        ) : null}
      </section>
    </StaffShell>
  );
};

export default StaffShiftPage;
