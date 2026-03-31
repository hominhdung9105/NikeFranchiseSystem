import { NavLink, useNavigate } from "react-router-dom";
import { BarChart3, ClipboardList, House, LogOut } from "lucide-react";
import { clearAuthSession } from "@/shared/api/http";
import "../../franchiseAdmin/pages/AdminShared.css";
import "../../franchiseAdmin/components/adminMenu/AdminMenu.css";

const NAV_ITEMS = [
  { to: "/inspector/dashboard", label: "Dashboard", icon: BarChart3 },
  { to: "/inspector/stores", label: "Stores", icon: ClipboardList },
];

const InspectorShell = ({ title, subtitle, children }) => {
  const navigate = useNavigate();

  const handleSignOut = () => {
    clearAuthSession();
    navigate("/signin", { replace: true });
  };

  return (
    <section className="admin-page" style={{ gap: 24 }}>
      <header className="admin-page__header">
        <h1>{title}</h1>
        {subtitle ? <p style={{ maxWidth: 760 }}>{subtitle}</p> : null}
      </header>

      <nav className="admin-menu" aria-label="Inspector navigation">
        <div className="admin-menu__links" style={{ gap: 14 }}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `admin-menu__item ${isActive ? "admin-menu__item--active" : ""}`}
                style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>

        <div className="admin-menu__actions">
          <button
            type="button"
            className="admin-menu__button admin-menu__button--secondary"
            onClick={() => navigate("/")}
            style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
          >
            <House size={16} />
            <span>Home Page</span>
          </button>
          <button
            type="button"
            className="admin-menu__button admin-menu__button--primary"
            onClick={handleSignOut}
            style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </nav>

      <div style={{ display: "grid", gap: 24 }}>{children}</div>
    </section>
  );
};

export default InspectorShell;
