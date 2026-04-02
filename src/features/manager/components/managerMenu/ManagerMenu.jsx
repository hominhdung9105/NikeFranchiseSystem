import { NavLink, useNavigate } from "react-router-dom";
import { clearAuthSession } from "@/shared/api/http";
import "../../../franchiseAdmin/components/adminMenu/AdminMenu.css";

const menuItems = [
  { label: "Shift Schedule", to: "/manager/shift" },
  { label: "Inventory", to: "/manager/inventory" },
  { label: "Purchase Orders", to: "/manager/purchase-orders" },
  { label: "Sales Orders", to: "/manager/sales-orders" },
];

const ManagerMenu = () => {
  const navigate = useNavigate();

  return (
    <nav className="admin-menu" aria-label="Manager navigation">
      <div className="admin-menu__links">
        {menuItems.map((item) => (
          <NavLink
            key={item.label}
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
  );
};

export default ManagerMenu;


