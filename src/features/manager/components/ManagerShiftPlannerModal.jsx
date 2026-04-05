const ManagerShiftPlannerModal = ({
  modalOpen,
  closeModal,
  plannerForm,
  handleSaveShift,
  setPlannerForm,
  shiftSlots,
  formatSlotTime,
  filteredStaffDirectory,
  resolveRoleLabel,
  selectedSlot,
  selectedStaff,
  formError,
  handleDeleteShift,
  deleting,
  saving,
  staffLoading,
  staffDirectory,
}) => {
  if (!modalOpen) return null;

  return (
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
                {shiftSlots.map((slot) => (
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
  );
};

export default ManagerShiftPlannerModal;
