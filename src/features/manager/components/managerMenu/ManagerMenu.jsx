import { NavLink, useNavigate } from "react-router-dom";
import { clearAuthSession } from "@/shared/api/http";
import "./ManagerMenu.css";

const menuItems = [
  { label: "Shift Schedule", to: "/manager/shift" },
  { label: "Inventory", to: "/manager/inventory" },
  { label: "Purchase Orders", to: "/manager/purchase-orders" },
  { label: "Sales Orders", to: "/manager/sales-orders" },
];

const ManagerMenu = () => {
  const navigate = useNavigate();

  return (
    <nav className="manager-menu-nav" aria-label="Manager navigation">
      <div className="manager-menu-nav__links">
        {menuItems.map((item) => (
          <NavLink
            key={item.label}
            to={item.to}
            className={({ isActive }) =>
              `manager-menu-nav__item ${isActive ? "manager-menu-nav__item--active" : ""}`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </div>

      <div className="manager-menu-nav__actions">
        <button
          type="button"
          className="manager-menu-nav__button manager-menu-nav__button--secondary"
          onClick={() => navigate("/")}
        >
          Home Page
        </button>
        <button
          type="button"
          className="manager-menu-nav__button manager-menu-nav__button--primary"
          onClick={() => {
            clearAuthSession();
            navigate("/signin", { replace: true });
          }}
        >
          Sign Out
        </button>
      </div>
    </nav>
  );
};

export default ManagerMenu;
