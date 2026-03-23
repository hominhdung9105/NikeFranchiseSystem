import { Fragment } from "react";
import ManagerMenu from "../components/managerMenu/ManagerMenu";
import "./managerShared.css";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const TEAM_SCHEDULE = [
  {
    id: "staff-01",
    name: "Nguyen Minh",
    role: "Staff",
    shifts: ["08:00 - 16:00", "Off", "13:00 - 21:00", "08:00 - 16:00", "Off", "09:00 - 17:00", "Off"],
  },
  {
    id: "staff-02",
    name: "Le Ha",
    role: "Staff",
    shifts: ["10:00 - 18:00", "10:00 - 18:00", "Off", "12:00 - 20:00", "12:00 - 20:00", "Off", "Off"],
  },
  {
    id: "manager-01",
    name: "Tran Thanh",
    role: "Manager",
    shifts: ["09:00 - 17:00", "09:00 - 17:00", "09:00 - 17:00", "09:00 - 17:00", "09:00 - 17:00", "09:00 - 13:00", "Off"],
  },
];

const ManagerShiftSchedulePage = () => {
  const activeShiftCount = TEAM_SCHEDULE.flatMap((member) => member.shifts).filter((shift) => shift !== "Off").length;

  return (
    <section className="admin-page manager-page">
      <header className="admin-page__header">
        <h1>Shift Schedule</h1>
        <p className="manager-page__lead">Track this week's staffing plan across your store with the same visual language used in the admin workspace.</p>
      </header>

      <ManagerMenu />

      <section className="manager-stat-grid">
        <article className="manager-surface manager-stat">
          <div className="manager-stat__label">Scheduled team members</div>
          <div className="manager-stat__value">{TEAM_SCHEDULE.length}</div>
        </article>
        <article className="manager-surface manager-stat">
          <div className="manager-stat__label">Assigned shifts</div>
          <div className="manager-stat__value">{activeShiftCount}</div>
        </article>
        <article className="manager-surface manager-stat">
          <div className="manager-stat__label">Coverage window</div>
          <div className="manager-stat__value">08:00 - 21:00</div>
        </article>
      </section>

      <section className="manager-surface manager-schedule-board">
        <div className="manager-toolbar">
          <h2>Weekly overview</h2>
          <div className="manager-toolbar__meta">Week of 22 Mar 2026</div>
        </div>

        <div className="manager-schedule-grid">
          <div className="manager-schedule-cell manager-schedule-cell--header">Team member</div>
          {DAYS.map((day) => (
            <div key={day} className="manager-schedule-cell manager-schedule-cell--header">{day}</div>
          ))}

          {TEAM_SCHEDULE.map((member) => (
            <Fragment key={member.id}>
              <div className="manager-schedule-cell manager-schedule-cell--staff">
                <strong>{member.name}</strong>
                <span>{member.role}</span>
              </div>
              {member.shifts.map((shift, index) => (
                <div key={`${member.id}-${index}`} className="manager-schedule-cell">
                  <span className={`manager-shift-chip ${shift === "Off" ? "manager-shift-chip--off" : ""}`}>{shift}</span>
                </div>
              ))}
            </Fragment>
          ))}
        </div>
      </section>
    </section>
  );
};

export default ManagerShiftSchedulePage;
