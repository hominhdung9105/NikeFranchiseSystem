import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import ManagerMenu from "../components/managerMenu/ManagerMenu";
import {
  createManagerShift,
  deleteManagerShift,
  getManagerShifts,
  updateManagerShift,
} from "@/shared/api/shifts.js";
import "./managerShared.css";
import "./ManagerShiftSchedulePage.css";

const toDateInput = (value) => {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
};

const toDateTimeLocalInput = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - offset * 60 * 1000);
  return localDate.toISOString().slice(0, 16);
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

const createInitialForm = () => ({
  id: "",
  staffUserId: "",
  startAt: "",
  endAt: "",
  note: "",
});

const intervalsOverlap = (startA, endA, startB, endB) => startA < endB && endA > startB;

const ManagerShiftSchedulePage = () => {
  const today = new Date();
  const initialFrom = toDateInput(new Date(today.getFullYear(), today.getMonth(), 1));
  const initialTo = toDateInput(new Date(today.getFullYear(), today.getMonth() + 1, 0));

  const [fromDate, setFromDate] = useState(initialFrom);
  const [toDate, setToDate] = useState(initialTo);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState("");
  const [shiftForm, setShiftForm] = useState(createInitialForm());

  const loadShifts = async () => {
    try {
      setLoading(true);
      setApiError("");
      const range = toIsoDateRange(fromDate, toDate);
      const data = await getManagerShifts(range);
      setShifts(Array.isArray(data) ? data : []);
    } catch (error) {
      const message = error.message || "Unable to load shifts.";
      setApiError(message);
      setShifts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShifts();
  }, [fromDate, toDate]);

  const uniqueStaffIds = useMemo(
    () => Array.from(new Set(shifts.map((item) => item.staffUserId).filter(Boolean))),
    [shifts]
  );

  const totalShiftCount = shifts.length;
  const scheduledStaffCount = uniqueStaffIds.length;
  const coverageWindow = useMemo(() => {
    if (shifts.length === 0) return "-";

    const sorted = [...shifts]
      .filter((item) => item.startAt && item.endAt)
      .sort((left, right) => new Date(left.startAt) - new Date(right.startAt));

    if (sorted.length === 0) return "-";

    const first = new Date(sorted[0].startAt);
    const last = new Date(sorted[sorted.length - 1].endAt);

    return `${String(first.getHours()).padStart(2, "0")}:${String(first.getMinutes()).padStart(2, "0")} - ${String(last.getHours()).padStart(2, "0")}:${String(last.getMinutes()).padStart(2, "0")}`;
  }, [shifts]);

  const openCreateModal = () => {
    setFormError("");
    setShiftForm(createInitialForm());
    setModalOpen(true);
  };

  const openEditModal = (shift) => {
    setFormError("");
    setShiftForm({
      id: shift.id || "",
      staffUserId: shift.staffUserId || "",
      startAt: toDateTimeLocalInput(shift.startAt),
      endAt: toDateTimeLocalInput(shift.endAt),
      note: shift.note || "",
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setFormError("");
    setShiftForm(createInitialForm());
  };

  const validateShiftForm = () => {
    if (!shiftForm.staffUserId.trim()) {
      return "Staff user ID is required.";
    }

    if (!shiftForm.startAt || !shiftForm.endAt) {
      return "Start and end time are required.";
    }

    const startAt = new Date(shiftForm.startAt);
    const endAt = new Date(shiftForm.endAt);

    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
      return "Shift time is invalid.";
    }

    if (endAt <= startAt) {
      return "End time must be after start time.";
    }

    const hasOverlap = shifts.some((item) => {
      if (!item.staffUserId || item.staffUserId !== shiftForm.staffUserId.trim()) {
        return false;
      }

      if (shiftForm.id && item.id === shiftForm.id) {
        return false;
      }

      const existingStart = new Date(item.startAt);
      const existingEnd = new Date(item.endAt);

      if (Number.isNaN(existingStart.getTime()) || Number.isNaN(existingEnd.getTime())) {
        return false;
      }

      return intervalsOverlap(startAt, endAt, existingStart, existingEnd);
    });

    if (hasOverlap) {
      return "This shift overlaps another shift for the same staff user.";
    }

    return "";
  };

  const handleSaveShift = async (event) => {
    event.preventDefault();
    const validationMessage = validateShiftForm();

    if (validationMessage) {
      setFormError(validationMessage);
      return;
    }

    const payload = {
      staffUserId: shiftForm.staffUserId.trim(),
      startAt: new Date(shiftForm.startAt).toISOString(),
      endAt: new Date(shiftForm.endAt).toISOString(),
      note: shiftForm.note.trim(),
    };

    try {
      setSaving(true);
      setFormError("");

      if (shiftForm.id) {
        await updateManagerShift(shiftForm.id, payload);
        toast.success("Shift updated successfully.");
      } else {
        await createManagerShift(payload);
        toast.success("Shift created successfully.");
      }

      closeModal();
      await loadShifts();
    } catch (error) {
      setFormError(error.message || "Unable to save shift.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteShift = async () => {
    if (!shiftForm.id) return;

    try {
      setDeleting(true);
      setFormError("");
      await deleteManagerShift(shiftForm.id);
      toast.success("Shift deleted successfully.");
      closeModal();
      await loadShifts();
    } catch (error) {
      setFormError(error.message || "Unable to delete shift.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="admin-page manager-page">
      <header className="admin-page__header">
        <h1>Shift Schedule</h1>
        <p className="manager-page__lead">
          Manage store shifts with the new shift service. Managers can create, edit, and delete shifts for their store.
        </p>
      </header>

      <ManagerMenu />

      <section className="manager-stat-grid">
        <article className="manager-surface manager-stat">
          <div className="manager-stat__label">Scheduled team members</div>
          <div className="manager-stat__value">{scheduledStaffCount}</div>
        </article>
        <article className="manager-surface manager-stat">
          <div className="manager-stat__label">Assigned shifts</div>
          <div className="manager-stat__value">{totalShiftCount}</div>
        </article>
        <article className="manager-surface manager-stat">
          <div className="manager-stat__label">Coverage window</div>
          <div className="manager-stat__value">{coverageWindow}</div>
        </article>
      </section>

      <section className="manager-surface manager-schedule-board manager-shifts-page">
        <div className="manager-toolbar manager-shifts-page__toolbar">
          <div>
            <h2>Shift assignments</h2>
            <div className="manager-toolbar__meta">Select a range, then create or adjust shifts for your store team.</div>
          </div>

          <div className="manager-shifts-page__toolbar-actions">
            <label>
              <span>From</span>
              <input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
            </label>
            <label>
              <span>To</span>
              <input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} />
            </label>
            <button type="button" className="manager-button manager-button--primary" onClick={openCreateModal}>
              Create Shift
            </button>
          </div>
        </div>

        {loading ? <div className="manager-feedback">Loading shifts...</div> : null}
        {apiError ? <div className="manager-feedback manager-feedback--error">{apiError}</div> : null}

        {!loading ? (
          <div className="manager-table-wrap">
            <table className="manager-table manager-shifts-page__table">
              <thead>
                <tr>
                  <th>Staff User ID</th>
                  <th>Start</th>
                  <th>End</th>
                  <th>Note</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {shifts.length === 0 ? (
                  <tr>
                    <td colSpan={5}>No shifts found for this range.</td>
                  </tr>
                ) : (
                  shifts.map((shift) => (
                    <tr key={shift.id} className="manager-po__row" onClick={() => openEditModal(shift)}>
                      <td>
                        <div className="manager-shifts-page__staff-cell">
                          <strong>{shift.staffUserId || "-"}</strong>
                          <span>{shift.staffName || "Staff"}</span>
                        </div>
                      </td>
                      <td>{formatDateTime(shift.startAt)}</td>
                      <td>{formatDateTime(shift.endAt)}</td>
                      <td>{shift.note || "-"}</td>
                      <td>{formatDateTime(shift.updatedAt || shift.createdAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      {modalOpen ? (
        <div className="manager-po__modal-overlay" onClick={closeModal}>
          <div className="manager-po__modal manager-surface manager-shifts-page__modal" onClick={(event) => event.stopPropagation()}>
            <div className="manager-toolbar">
              <div>
                <h2>{shiftForm.id ? "Edit Shift" : "Create Shift"}</h2>
                <div className="manager-toolbar__meta">
                  Keep `endAt` after `startAt` and avoid overlapping shifts for the same staff user.
                </div>
              </div>
              <button type="button" className="manager-button manager-button--secondary" onClick={closeModal}>
                Close
              </button>
            </div>

            <form className="manager-shifts-page__form" onSubmit={handleSaveShift}>
              <label>
                <span>Staff User ID</span>
                <input
                  list="manager-shift-staff-options"
                  value={shiftForm.staffUserId}
                  onChange={(event) =>
                    setShiftForm((prev) => ({
                      ...prev,
                      staffUserId: event.target.value,
                    }))
                  }
                  placeholder="Enter staff user ID"
                  required
                />
              </label>

              <datalist id="manager-shift-staff-options">
                {uniqueStaffIds.map((staffId) => (
                  <option key={staffId} value={staffId} />
                ))}
              </datalist>

              <label>
                <span>Start At</span>
                <input
                  type="datetime-local"
                  value={shiftForm.startAt}
                  onChange={(event) =>
                    setShiftForm((prev) => ({
                      ...prev,
                      startAt: event.target.value,
                    }))
                  }
                  required
                />
              </label>

              <label>
                <span>End At</span>
                <input
                  type="datetime-local"
                  value={shiftForm.endAt}
                  onChange={(event) =>
                    setShiftForm((prev) => ({
                      ...prev,
                      endAt: event.target.value,
                    }))
                  }
                  required
                />
              </label>

              <label className="manager-shifts-page__form-note">
                <span>Note</span>
                <textarea
                  value={shiftForm.note}
                  onChange={(event) =>
                    setShiftForm((prev) => ({
                      ...prev,
                      note: event.target.value,
                    }))
                  }
                  placeholder="Morning shift, POS counter, inventory support..."
                  rows={4}
                />
              </label>

              {formError ? <div className="manager-feedback manager-feedback--error">{formError}</div> : null}

              <div className="manager-shifts-page__modal-actions">
                {shiftForm.id ? (
                  <button
                    type="button"
                    className="manager-button manager-button--secondary manager-shifts-page__danger"
                    onClick={handleDeleteShift}
                    disabled={deleting || saving}
                  >
                    {deleting ? "Deleting..." : "Delete Shift"}
                  </button>
                ) : null}

                <button type="submit" className="manager-button manager-button--primary" disabled={saving || deleting}>
                  {saving ? "Saving..." : shiftForm.id ? "Save Changes" : "Create Shift"}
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
