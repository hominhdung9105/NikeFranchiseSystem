import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getStaffShifts } from "@/shared/api/shifts.js";
import StaffShiftHero from "./components/StaffShiftHero.jsx";
import StaffShiftPlannerGrid from "./components/StaffShiftPlannerGrid.jsx";
import StaffShiftPlannerToolbar from "./components/StaffShiftPlannerToolbar.jsx";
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

const formatSlotTime = (slot) => `${String(slot.startHour).padStart(2, "0")}:00 - ${String(slot.endHour).padStart(2, "0")}:00`;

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

  return SHIFT_SLOTS.find((slot) => start.getHours() >= slot.startHour && start.getHours() < slot.endHour) || SHIFT_SLOTS[SHIFT_SLOTS.length - 1];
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
  const rangeStart = useMemo(() => (viewMode === "week" ? startOfWeek(anchor) : startOfMonth(anchor)), [anchor, viewMode]);
  const rangeEnd = useMemo(() => (viewMode === "week" ? endOfWeek(anchor) : endOfMonth(anchor)), [anchor, viewMode]);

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
    [shifts]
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

  const nextShift = useMemo(() => plannerShifts.find((shift) => new Date(shift.endAt) >= now) || null, [plannerShifts, now]);

  const todayShiftCount = useMemo(
    () =>
      plannerShifts.filter((shift) => {
        const start = new Date(shift.startAt);
        return !Number.isNaN(start.getTime()) && start.toDateString() === now.toDateString();
      }).length,
    [plannerShifts, now]
  );

  const totalScheduledHours = useMemo(
    () =>
      plannerShifts.reduce((total, shift) => {
        const start = new Date(shift.startAt);
        const end = new Date(shift.endAt);
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return total;
        return total + Math.max((end - start) / 3600000, 0);
      }, 0),
    [plannerShifts]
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

      <StaffShiftHero nextShift={nextShift} formatDateTime={formatDateTime} getShiftStatus={getShiftStatus} now={now} navigate={navigate} />

      <section className="staff-card staff-shift-page__planner-shell">
        <StaffShiftPlannerToolbar
          viewMode={viewMode}
          plannerTitle={plannerTitle}
          setViewMode={setViewMode}
          movePlanner={movePlanner}
          setAnchorDate={setAnchorDate}
          toDateInput={toDateInput}
          anchorDate={anchorDate}
        />

        <div className="staff-shift-page__legend-row">
          {SHIFT_SLOTS.map((slot) => (
            <div key={slot.key} className={`staff-shift-page__legend-card staff-shift-page__legend-card--${slot.accent}`}>
              <strong>{slot.label}</strong>
              <span>{formatSlotTime(slot)}</span>
            </div>
          ))}
        </div>

        {error ? <div className="staff-shift-page__error">{error}</div> : null}

        <StaffShiftPlannerGrid
          loading={loading}
          plannerShifts={plannerShifts}
          visibleDays={visibleDays}
          viewMode={viewMode}
          weekdayLabels={WEEKDAY_LABELS}
          toDateInput={toDateInput}
          formatDayNumber={formatDayNumber}
          shiftSlots={SHIFT_SLOTS}
          plannerLookup={plannerLookup}
          formatSlotTime={formatSlotTime}
          getShiftStatus={getShiftStatus}
          now={now}
          formatShiftTimeRange={formatShiftTimeRange}
          formatShiftHours={formatShiftHours}
        />

        {!loading && plannerShifts.length === 0 ? <div className="staff-shift-page__empty">No shifts found in this planning window.</div> : null}
      </section>
    </StaffShell>
  );
};

export default StaffShiftPage;
