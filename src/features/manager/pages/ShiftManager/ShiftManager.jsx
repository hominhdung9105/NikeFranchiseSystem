import { useState } from "react";
import "./ShiftManager.css";

const employees = [
  { id: 1, name: "John Carter" },
  { id: 2, name: "Emma Watson" },
  { id: 3, name: "Michael Lee" },
  { id: 4, name: "Sophia Kim" },
  { id: 5, name: "David Nguyen" },
  { id: 6, name: "Lisa Tran" },
  { id: 7, name: "Kevin Pham" },
];

export default function ShiftManager() {
  const [showCalendar, setShowCalendar] = useState(false);
  const [customRange, setCustomRange] = useState({ start: null, end: null });
  const [pendingRange, setPendingRange] = useState({ start: null, end: null });
  const [currentDate, setCurrentDate] = useState(new Date());
  const [shifts, setShifts] = useState([
    {
      employeeId: 1,
      shifts: {
        0: { time: "08:00 - 16:00", type: "normal" },
        2: { time: "18:00 - 22:00", type: "overtime" },
        4: { time: "09:00 - 13:00", type: "warning" },
      },
    },
    {
      employeeId: 2,
      shifts: {
        1: { time: "10:00 - 14:00", type: "normal" },
        3: { time: "14:00 - 22:00", type: "normal" },
        6: { time: "08:00 - 12:00", type: "overtime" },
      },
    },
    {
      employeeId: 3,
      shifts: {
        0: { time: "08:00 - 16:00", type: "normal" },
        2: { time: "12:00 - 20:00", type: "normal" },
      },
    },
    {
      employeeId: 4,
      shifts: {
        1: { time: "09:00 - 17:00", type: "normal" },
        5: { time: "18:00 - 22:00", type: "overtime" },
      },
    },
    {
      employeeId: 5,
      shifts: {
        0: { time: "07:00 - 15:00", type: "normal" },
        4: { time: "13:00 - 21:00", type: "warning" },
      },
    },
    {
      employeeId: 6,
      shifts: {
        2: { time: "08:00 - 12:00", type: "normal" },
        3: { time: "12:00 - 20:00", type: "overtime" },
      },
    },
    {
      employeeId: 7,
      shifts: {
        5: { time: "09:00 - 17:00", type: "normal" },
        6: { time: "10:00 - 14:00", type: "warning" },
      },
    },
  ]);

  const [modal, setModal] = useState(null);

  const getWeekDays = (date) => {
    const start = new Date(date);
    start.setDate(start.getDate() - start.getDay() + 1); // Monday
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  };

  const days = customRange.start && customRange.end
    ? (() => {
      const start = new Date(customRange.start);
      const end = new Date(customRange.end);
      if (isNaN(start) || isNaN(end)) return getWeekDays(currentDate); // tránh crash
      const arr = [];
      let d = new Date(start);
      while (d <= end) {
        arr.push(new Date(d));
        d.setDate(d.getDate() + 1);
      }
      return arr;
    })()
    : getWeekDays(currentDate);

  const getShift = (empId, dayIndex) => {
    const emp = shifts.find((e) => e.employeeId === empId);
    return emp?.shifts[dayIndex];
  };

  const prevWeek = () => {
    setCurrentDate(new Date(currentDate.setDate(currentDate.getDate() - 7)));
  };

  const nextWeek = () => {
    setCurrentDate(new Date(currentDate.setDate(currentDate.getDate() + 7)));
  };

  const saveShift = (empId, dayIndex, newShift) => {
    setShifts((prev) =>
      prev.map((emp) =>
        emp.employeeId === empId
          ? { ...emp, shifts: { ...emp.shifts, [dayIndex]: newShift } }
          : emp
      )
    );
    setModal(null);
  };

  const deleteShift = (empId, dayIndex) => {
    setShifts((prev) =>
      prev.map((emp) =>
        emp.employeeId === empId
          ? (() => {
            const newShifts = { ...emp.shifts };
            delete newShifts[dayIndex];
            return { ...emp, shifts: newShifts };
          })()
          : emp
      )
    );
    setModal(null);
  };

  return (
    <div className="manager-container">
      {/* Sidebar */}
      <div className="sidebar">
        <h4>👤 Shift Management</h4>
        <ul>
          <li>Dashboard</li>
          <li className="active">Mangage Staff</li>
          <li>Employees</li>
          <li>Reports</li>
        </ul>
      </div>

      {/* Main */}
      <div className="main">
        {/* Table */}
        <div className="table">
          {/* Header row */}

          <div className="shift-header">
            <button onClick={prevWeek}>{"<"}</button>

            {/* Khung thời gian + icon lịch */}
            <div className="week-box">
              <span className="week-label">
                {days[0].toLocaleDateString()} - {days[days.length - 1].toLocaleDateString()}
              </span>
              <button
                className="calendar-btn"
                onClick={() => setShowCalendar(!showCalendar)}
              >
                📅
              </button>

              {showCalendar && (
                <div className="calendar-popup">
                  {/* nút đóng popup */}
                  <button
                    className="close-popup"
                    onClick={() => setShowCalendar(false)}
                  >
                    ✖
                  </button>

                  <label>
                    Start:
                    <input
                      type="date"
                      onChange={(e) =>
                        setPendingRange((prev) => ({ ...prev, start: e.target.value }))
                      }
                    />
                  </label>
                  <label>
                    End:
                    <input
                      type="date"
                      onChange={(e) =>
                        setPendingRange((prev) => ({ ...prev, end: e.target.value }))
                      }
                    />
                  </label>
                  <button
                    onClick={() => {
                      if (pendingRange.start && pendingRange.end) {
                        setCustomRange(pendingRange);
                        setShowCalendar(false);
                      }
                    }}
                  >
                    Apply
                  </button>

                </div>

              )}


            </div>

            <button onClick={nextWeek}>{">"}</button>
          </div>

          {employees.map((emp) => (
            <div key={emp.id} className="row">
              <div className="cell employee-col">{emp.name}</div>
              {days.map((_, dayIndex) => {
                const shift = getShift(emp.id, dayIndex);
                return (
                  <div key={dayIndex} className="cell">
                    {shift ? (
                      <div className={`shift ${shift.type}`}>
                        {shift.time}
                        <button
                          className="edit-btn"
                          onClick={() =>
                            setModal({ empId: emp.id, dayIndex, shift })
                          }
                        >
                          ✏️
                        </button>
                      </div>
                    ) : (
                      <button
                        className="add-btn"
                        onClick={() => setModal({ empId: emp.id, dayIndex })}
                      >
                        ➕ Add
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Modal */}
      {modal && (
        <div className="modal">
          <div className="modal-content">
            <h3>{modal.shift ? "Edit Shift" : "Add Shift"}</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const time = e.target.time.value;
                const type = e.target.type.value;
                saveShift(modal.empId, modal.dayIndex, { time, type });
              }}
            >
              <input
                type="text"
                name="time"
                defaultValue={modal.shift?.time || ""}
                placeholder="e.g. 08:00 - 16:00"
                required
              />
              <select name="type" defaultValue={modal.shift?.type || "normal"}>
                <option value="normal">Normal</option>
                <option value="overtime">Overtime</option>
                <option value="warning">Warning</option>
              </select>
              <div className="modal-actions">
                <button type="submit">Save</button>
                {modal.shift && (
                  <button
                    type="button"
                    className="delete-btn"
                    onClick={() => deleteShift(modal.empId, modal.dayIndex)}
                  >
                    Delete
                  </button>
                )}
                <button type="button" onClick={() => setModal(null)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}