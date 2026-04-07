import { NavLink, useNavigate } from "react-router-dom";
import { clearAuthSession } from "@/shared/api/http";
import "../franchiseAdmin/pages/AdminShared.css";
import "../franchiseAdmin/components/adminMenu/AdminMenu.css";
import "./staff-shell.css";

const navItems = [
  { label: "Shift Schedule", to: "/staff/shifts" },
  { label: "POS", to: "/pos" },
  { label: "Sales Orders", to: "/staff/sales-orders" },
];

const StaffShell = ({ title, subtitle, children }) => {
  const navigate = useNavigate();

  return (
    <section className="admin-page staff-page">
      <header className="admin-page__header">
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </header>

      <nav className="admin-menu" aria-label="Staff navigation">
        <div className="admin-menu__links">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `admin-menu__item ${isActive ? "admin-menu__item--active" : ""}`}
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        <div className="admin-menu__actions">
          <button
            type="button"
            className="admin-menu__button admin-menu__button--secondary"
            onClick={() => navigate("/")}
          >
            Home Page
          </button>
          <button
            type="button"
            className="admin-menu__button admin-menu__button--primary"
            onClick={() => {
              clearAuthSession();
              navigate("/signin", { replace: true });
            }}
          >
            Sign Out
          </button>
        </div>
      </nav>

      <div className="staff-shell__content">{children}</div>
    </section>
  );
};

export default StaffShell;
