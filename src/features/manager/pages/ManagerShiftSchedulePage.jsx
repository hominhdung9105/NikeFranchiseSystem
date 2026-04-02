import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import ManagerMenu from "../components/managerMenu/ManagerMenu";
import { getManagerStaffDirectory } from "@/shared/api/managerStaff.js";
import {
  createManagerShift,
  deleteManagerShift,
  getManagerShifts,
  updateManagerShift,
} from "@/shared/api/shifts.js";
import "./managerShared.css";
import "./ManagerShiftSchedulePage.css";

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

const setTimeOnDate = (date, hour, minute = 0) => {
  const copy = new Date(date);
  copy.setHours(hour, minute, 0, 0);
  return copy;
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

const formatDuration = (startAt, endAt) => {
  const start = new Date(startAt);
  const end = new Date(endAt);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return "-";

  const hours = Math.max((end - start) / 3600000, 0);
  return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
};

const formatMonthTitle = (value) =>
  new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(normalizeDate(value));

const formatDayNumber = (value) => new Intl.DateTimeFormat("en-US", { day: "2-digit", month: "2-digit" }).format(normalizeDate(value));

const formatSlotTime = (slot) => `${String(slot.startHour).padStart(2, "0")}:00 - ${String(slot.endHour).padStart(2, "0")}:00`;

const formatShiftHoverText = (shift) => {
  const name = shift.staff?.fullName || "Store Team Member";
  const lines = [
    name,
    `${shift.slot.label} (${formatSlotTime(shift.slot)})`,
    `${formatDateTime(shift.startAt)} - ${formatDateTime(shift.endAt)}`,
  ];

  if (shift.note) {
    lines.push(`Note: ${shift.note}`);
  }

  return lines.join("\n");
};

const resolveRoleLabel = (staff = {}) => {
  if (Array.isArray(staff.roles) && staff.roles.length > 0) {
    return staff.roles.join(", ");
  }

  return staff.position || "Staff";
};

const formatStaffDisplayLabel = (staff = {}) =>
  `${staff.fullName || "Store Team Member"} - ${resolveRoleLabel(staff)}`;

const getSlotByKey = (slotKey) => SHIFT_SLOTS.find((slot) => slot.key === slotKey) || SHIFT_SLOTS[0];

const getSlotForShift = (shift) => {
  if (!shift?.startAt) return SHIFT_SLOTS[0];

  const start = new Date(shift.startAt);
  if (Number.isNaN(start.getTime())) return SHIFT_SLOTS[0];

  const hour = start.getHours();
  return (
    SHIFT_SLOTS.find((slot) => hour >= slot.startHour && hour < slot.endHour) ||
    SHIFT_SLOTS[SHIFT_SLOTS.length - 1]
  );
};

const createInitialPlannerForm = ({ date, slotKey, staffUserId = "", shift = null } = {}) => {
  const inferredSlot = shift ? getSlotForShift(shift).key : SHIFT_SLOTS[0].key;
  const resolvedSlot = getSlotByKey(slotKey || inferredSlot);
  const baseDate = normalizeDate(date || shift?.startAt || new Date());

  return {
    id: shift?.id || "",
    date: toDateInput(baseDate),
    slotKey: resolvedSlot.key,
    staffUserId: shift?.staffUserId || staffUserId,
    note: shift?.note || "",
  };
};

const buildShiftPayload = (form) => {
  const slot = getSlotByKey(form.slotKey);
  const baseDate = normalizeDate(form.date);

  return {
    staffUserId: form.staffUserId.trim(),
    startAt: setTimeOnDate(baseDate, slot.startHour).toISOString(),
    endAt: setTimeOnDate(baseDate, slot.endHour).toISOString(),
    note: form.note.trim(),
  };
};

const intervalsOverlap = (startA, endA, startB, endB) => startA < endB && endA > startB;

const ManagerShiftSchedulePage = () => {
  const [viewMode, setViewMode] = useState("week");
  const [anchorDate, setAnchorDate] = useState(toDateInput(new Date()));
  const [searchTerm, setSearchTerm] = useState("");
  const [quickAssignStaffId, setQuickAssignStaffId] = useState("");
  const [staffDirectory, setStaffDirectory] = useState([]);
  const [staffLoading, setStaffLoading] = useState(true);
  const [staffError, setStaffError] = useState("");
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState("");
  const [plannerForm, setPlannerForm] = useState(createInitialPlannerForm());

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
  }, [rangeStart, rangeEnd]);

  const loadStaffDirectory = useCallback(async () => {
    try {
      setStaffLoading(true);
      setStaffError("");
      const response = await getManagerStaffDirectory({ page: 1, pageSize: 100 });
      setStaffDirectory(Array.isArray(response.items) ? response.items : []);
    } catch (error) {
      const message = error.message || "Unable to load the staff directory.";
      setStaffDirectory([]);
      setStaffError(message);
    } finally {
      setStaffLoading(false);
    }
  }, []);

  const loadShifts = useCallback(async () => {
    try {
      setLoading(true);
      setApiError("");
      const data = await getManagerShifts(toIsoDateRange(rangeStart, rangeEnd));
      setShifts(Array.isArray(data) ? data : []);
    } catch (error) {
      const message = error.message || "Unable to load shifts.";
      setApiError(message);
      setShifts([]);
    } finally {
      setLoading(false);
    }
  }, [rangeEnd, rangeStart]);

  useEffect(() => {
    loadStaffDirectory();
  }, [loadStaffDirectory]);

  useEffect(() => {
    loadShifts();
  }, [loadShifts]);

  const staffById = useMemo(
    () => new Map(staffDirectory.map((item) => [item.userId, item])),
    [staffDirectory]
  );

  const filteredStaffDirectory = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();
    if (!keyword) return staffDirectory;

    return staffDirectory.filter((staff) =>
      [staff.fullName, staff.email, staff.username, resolveRoleLabel(staff)]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(keyword))
    );
  }, [searchTerm, staffDirectory]);

  useEffect(() => {
    if (!filteredStaffDirectory.some((staff) => staff.userId === quickAssignStaffId)) {
      setQuickAssignStaffId("");
    }
  }, [filteredStaffDirectory, quickAssignStaffId]);

  const plannerShifts = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();

    return shifts
      .map((shift) => {
        const slot = getSlotForShift(shift);
        const staff = staffById.get(shift.staffUserId) || null;
        const dayKey = toDateInput(shift.startAt);
        return {
          ...shift,
          staff,
          slot,
          dayKey,
        };
      })
      .filter((shift) => {
        if (!keyword) return true;

        return [
          shift.note,
          shift.staffUserId,
          shift.staff?.fullName,
          shift.staff?.email,
          shift.staff?.username,
          resolveRoleLabel(shift.staff || {}),
          shift.slot.label,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(keyword));
      });
  }, [searchTerm, shifts, staffById]);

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

  const staffStats = useMemo(() => {
    const stats = new Map();
    plannerShifts.forEach((shift) => {
      const current = stats.get(shift.staffUserId) || { shiftCount: 0, hours: 0 };
      current.shiftCount += 1;
      const start = new Date(shift.startAt);
      const end = new Date(shift.endAt);
      if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
        current.hours += Math.max((end - start) / 3600000, 0);
      }
      stats.set(shift.staffUserId, current);
    });
    return stats;
  }, [plannerShifts]);

  const selectedQuickStaff = useMemo(
    () => staffDirectory.find((staff) => staff.userId === quickAssignStaffId) || null,
    [quickAssignStaffId, staffDirectory]
  );

  const selectedSlot = useMemo(() => getSlotByKey(plannerForm.slotKey), [plannerForm.slotKey]);
  const selectedStaff = useMemo(
    () => staffDirectory.find((item) => item.userId === plannerForm.staffUserId) || null,
    [plannerForm.staffUserId, staffDirectory]
  );

  const totalScheduledHours = useMemo(
    () =>
      plannerShifts.reduce((total, item) => {
        const start = new Date(item.startAt);
        const end = new Date(item.endAt);
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return total;
        return total + Math.max((end - start) / 3600000, 0);
      }, 0),
    [plannerShifts]
  );

  const filledSlotCount = useMemo(() => plannerLookup.size, [plannerLookup]);
  const totalSlotCount = visibleDays.length * SHIFT_SLOTS.length;
  const openSlotCount = Math.max(totalSlotCount - filledSlotCount, 0);

  const plannerTitle = viewMode === "week"
    ? `${formatDayNumber(rangeStart)} - ${formatDayNumber(rangeEnd)}`
    : formatMonthTitle(anchor);

  const movePlanner = (direction) => {
    if (viewMode === "week") {
      setAnchorDate(toDateInput(addDays(anchor, direction * 7)));
      return;
    }

    setAnchorDate(toDateInput(new Date(anchor.getFullYear(), anchor.getMonth() + direction, anchor.getDate())));
  };

  const openCreateModal = ({ date, slotKey, staffUserId = "" } = {}) => {
    if (staffLoading || staffError || staffDirectory.length === 0) return;

    const defaultStaffId =
      staffUserId ||
      quickAssignStaffId ||
      filteredStaffDirectory[0]?.userId ||
      staffDirectory[0]?.userId ||
      "";

    setFormError("");
    setPlannerForm(createInitialPlannerForm({ date, slotKey, staffUserId: defaultStaffId }));
    setModalOpen(true);
  };

  const openEditModal = (shift) => {
    setFormError("");
    setPlannerForm(createInitialPlannerForm({ shift }));
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setFormError("");
    setPlannerForm(createInitialPlannerForm({ date: anchorDate, slotKey: SHIFT_SLOTS[0].key, staffUserId: quickAssignStaffId }));
  };

  const validatePlannerForm = () => {
    if (!plannerForm.staffUserId.trim()) {
      return "Please choose a team member for this shift.";
    }

    if (!plannerForm.date) {
      return "Please choose a work date.";
    }

    const payload = buildShiftPayload(plannerForm);
    const startAt = new Date(payload.startAt);
    const endAt = new Date(payload.endAt);

    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
      return "The selected shift time is invalid.";
    }

    const hasOverlap = shifts.some((item) => {
      if (!item.staffUserId || item.staffUserId !== plannerForm.staffUserId.trim()) return false;
      if (plannerForm.id && item.id === plannerForm.id) return false;

      const existingStart = new Date(item.startAt);
      const existingEnd = new Date(item.endAt);
      if (Number.isNaN(existingStart.getTime()) || Number.isNaN(existingEnd.getTime())) return false;

      return intervalsOverlap(startAt, endAt, existingStart, existingEnd);
    });

    if (hasOverlap) {
      return "This team member already has another shift that overlaps this slot.";
    }

    return "";
  };

  const handleSaveShift = async (event) => {
    event.preventDefault();
    const validationMessage = validatePlannerForm();

    if (validationMessage) {
      setFormError(validationMessage);
      return;
    }

    const payload = buildShiftPayload(plannerForm);

    try {
      setSaving(true);
      setFormError("");

      if (plannerForm.id) {
        await updateManagerShift(plannerForm.id, payload);
        toast.success("Shift updated successfully.");
      } else {
        await createManagerShift(payload);
        toast.success("Shift created successfully.");
      }

      closeModal();
      await loadShifts();
    } catch (error) {
      setFormError(error.message || "Unable to save this shift.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteShift = async () => {
    if (!plannerForm.id) return;

    try {
      setDeleting(true);
      setFormError("");
      await deleteManagerShift(plannerForm.id);
      toast.success("Shift deleted successfully.");
      closeModal();
      await loadShifts();
    } catch (error) {
      setFormError(error.message || "Unable to delete this shift.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="admin-page manager-page">
      <header className="admin-page__header">
        <h1>Shift Planner</h1>
        <p className="manager-page__lead">
          Pick a team member and then click directly into Morning, Afternoon, or Evening slots to build the schedule for the week or month.
        </p>
      </header>

      <ManagerMenu />

      <section className="manager-stat-grid">
        <article className="manager-surface manager-stat">
          <div className="manager-stat__label">Store Team Members</div>
          <div className="manager-stat__value">{staffDirectory.length}</div>
        </article>
        <article className="manager-surface manager-stat">
          <div className="manager-stat__label">Filled Shift Slots</div>
          <div className="manager-stat__value">{filledSlotCount}</div>
        </article>
        <article className="manager-surface manager-stat">
          <div className="manager-stat__label">Open Shift Slots</div>
          <div className="manager-stat__value">{openSlotCount}</div>
        </article>
        <article className="manager-surface manager-stat">
          <div className="manager-stat__label">Scheduled Hours</div>
          <div className="manager-stat__value">{totalScheduledHours.toFixed(1)}h</div>
        </article>
      </section>

      <section className="manager-surface manager-shifts-page">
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

        <div className="manager-shifts-page__legend-row">
          {SHIFT_SLOTS.map((slot) => (
            <div key={slot.key} className={`manager-shifts-page__legend-card manager-shifts-page__legend-card--${slot.accent}`}>
              <strong>{slot.label}</strong>
              <span>{formatSlotTime(slot)}</span>
            </div>
          ))}
        </div>

        {selectedQuickStaff ? (
          <div className="manager-shifts-page__quick-banner">
            <div>
              <strong>Quick Assign:</strong> {selectedQuickStaff.fullName}
              <span>{resolveRoleLabel(selectedQuickStaff)}</span>
            </div>
            <button type="button" className="manager-button manager-button--secondary" onClick={() => setQuickAssignStaffId("")}>
              Clear
            </button>
          </div>
        ) : null}

        {staffLoading ? <div className="manager-feedback">Loading store staff...</div> : null}
        {staffError ? <div className="manager-feedback manager-feedback--error">{staffError}</div> : null}
        {apiError ? <div className="manager-feedback manager-feedback--error">{apiError}</div> : null}

        {!loading ? (
          <div className={`manager-shifts-page__planner-grid manager-shifts-page__planner-grid--${viewMode}`}>
            {visibleDays.map((day, dayIndex) => {
              const dayKey = toDateInput(day);
              const dayShiftCount = plannerShifts.filter((shift) => shift.dayKey === dayKey).length;

              return (
                <article key={dayKey} className="manager-shifts-page__day-card">
                  <header className="manager-shifts-page__day-header">
                    <div>
                      <span className="manager-shifts-page__day-name">
                        {viewMode === "week" ? WEEKDAY_LABELS[dayIndex] || "Day" : WEEKDAY_LABELS[(day.getDay() + 6) % 7]}
                      </span>
                      <strong>{formatDayNumber(day)}</strong>
                    </div>
                    <span className="manager-shifts-page__day-badge">{dayShiftCount} shifts</span>
                  </header>

                  <div className="manager-shifts-page__slot-list">
                    {SHIFT_SLOTS.map((slot) => {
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
                            <div className="manager-shifts-page__slot-empty">
                              {selectedQuickStaff ? `Click to assign ${selectedQuickStaff.fullName}` : "Click to assign someone to this slot"}
                            </div>
                          ) : (
                            <div className="manager-shifts-page__shift-list">
                              {cellShifts.map((shift) => (
                                <div
                                  key={shift.id}
                                  role="button"
                                  tabIndex={0}
                                  className={`manager-shifts-page__shift-chip ${quickAssignStaffId === shift.staffUserId ? "manager-shifts-page__shift-chip--active" : ""}`}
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
        ) : (
          <div className="manager-feedback">Loading shift planner...</div>
        )}
      </section>

      <section className="manager-shifts-page__bottom-grid">
        <article className="manager-surface manager-shifts-page__panel">
          <div className="manager-shifts-page__panel-head">
            <h3>Quick Assign Team</h3>
            <span>{filteredStaffDirectory.length} people</span>
          </div>
          <div className="manager-shifts-page__roster">
            {filteredStaffDirectory.length === 0 ? (
              <div className="manager-shifts-page__empty-state">No team members match the current filter.</div>
            ) : (
              filteredStaffDirectory.map((staff) => {
                const stat = staffStats.get(staff.userId) || { shiftCount: 0, hours: 0 };
                const active = quickAssignStaffId === staff.userId;

                return (
                  <button
                    type="button"
                    key={staff.userId}
                    className={`manager-shifts-page__roster-card ${active ? "manager-shifts-page__roster-card--active" : ""}`}
                    onClick={() => setQuickAssignStaffId((prev) => (prev === staff.userId ? "" : staff.userId))}
                  >
                    <div>
                      <strong>{staff.fullName}</strong>
                      <span>{resolveRoleLabel(staff)}</span>
                    </div>
                    <small>{staff.email || staff.username}</small>
                    <div className="manager-shifts-page__roster-meta">
                      <span>{stat.shiftCount} shifts</span>
                      <span>{stat.hours.toFixed(1)}h</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </article>

        <article className="manager-surface manager-shifts-page__panel">
          <div className="manager-shifts-page__panel-head">
            <h3>Recent Assignments</h3>
            <span>{plannerShifts.length} items</span>
          </div>
          <div className="manager-shifts-page__recent-list">
            {plannerShifts.length === 0 ? (
              <div className="manager-shifts-page__empty-state">No shifts in the current planning window yet.</div>
            ) : (
              plannerShifts
                .slice()
                .sort((left, right) => new Date(left.startAt) - new Date(right.startAt))
                .slice(0, 14)
                .map((shift) => (
                  <button
                    type="button"
                    key={shift.id}
                    className="manager-shifts-page__recent-item"
                    onClick={() => openEditModal(shift)}
                  >
                    <strong>{shift.staff?.fullName || "Store Team Member"}</strong>
                    <span>{`${shift.slot.label} • ${formatDateTime(shift.startAt)}`}</span>
                    <small>{formatDuration(shift.startAt, shift.endAt)}</small>
                  </button>
                ))
            )}
          </div>
        </article>
      </section>

      {modalOpen ? (
        <div className="manager-po__modal-overlay" onClick={closeModal}>
          <div className="manager-po__modal manager-surface manager-shifts-page__modal" onClick={(event) => event.stopPropagation()}>
            <div className="manager-toolbar">
              <div>
                <h2>{plannerForm.id ? "Edit Shift Assignment" : "Assign Shift"}</h2>
                <div className="manager-toolbar__meta">
                  Choose the day, pick the shift slot, and assign the right team member for that time window.
                </div>
              </div>
              <button type="button" className="manager-button manager-button--secondary" onClick={closeModal}>
                Close
              </button>
            </div>

            <form className="manager-shifts-page__planner-form" onSubmit={handleSaveShift}>
              <div className="manager-shifts-page__planner-form-grid">
                <label>
                  <span>Work Date</span>
                  <input
                    type="date"
                    value={plannerForm.date}
                    onChange={(event) => setPlannerForm((prev) => ({ ...prev, date: event.target.value }))}
                    required
                  />
                </label>

                <label>
                  <span>Shift Slot</span>
                  <select
                    value={plannerForm.slotKey}
                    onChange={(event) => setPlannerForm((prev) => ({ ...prev, slotKey: event.target.value }))}
                    required
                  >
                    {SHIFT_SLOTS.map((slot) => (
                      <option key={slot.key} value={slot.key}>
                        {`${slot.label} (${formatSlotTime(slot)})`}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label>
                <span>Assigned Team Member</span>
                <select
                  value={plannerForm.staffUserId}
                  onChange={(event) => setPlannerForm((prev) => ({ ...prev, staffUserId: event.target.value }))}
                  required
                >
                  <option value="">Select team member</option>
                  {filteredStaffDirectory.map((staff) => (
                    <option key={staff.userId} value={staff.userId}>
                      {`${staff.fullName} • ${resolveRoleLabel(staff)}`}
                    </option>
                  ))}
                </select>
              </label>

              <div className="manager-shifts-page__preview">
                <div>
                  <span>Selected Shift</span>
                  <strong>{selectedSlot.label}</strong>
                </div>
                <div>
                  <span>Time Window</span>
                  <strong>{formatSlotTime(selectedSlot)}</strong>
                </div>
                <div>
                  <span>Team Member</span>
                  <strong>{selectedStaff?.fullName || "Not selected"}</strong>
                </div>
              </div>

              <label>
                <span>Notes</span>
                <textarea
                  value={plannerForm.note}
                  onChange={(event) => setPlannerForm((prev) => ({ ...prev, note: event.target.value }))}
                  placeholder="Cashier lead, stock support, evening close..."
                  rows={4}
                />
              </label>

              {formError ? <div className="manager-feedback manager-feedback--error">{formError}</div> : null}

              <div className="manager-shifts-page__modal-actions">
                {plannerForm.id ? (
                  <button
                    type="button"
                    className="manager-button manager-button--secondary manager-shifts-page__danger"
                    onClick={handleDeleteShift}
                    disabled={deleting || saving}
                  >
                    {deleting ? "Deleting..." : "Delete Shift"}
                  </button>
                ) : null}

                <button
                  type="submit"
                  className="manager-button manager-button--primary"
                  disabled={saving || deleting || staffLoading || staffDirectory.length === 0}
                >
                  {saving ? "Saving..." : plannerForm.id ? "Save Changes" : "Assign Shift"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </section>
  );
};

export default ManagerShiftSchedulePage;


