import { NavLink, useNavigate } from "react-router-dom";
import { BarChart3, FileText, ShoppingCart, Store, Users, House, LogOut } from "lucide-react";
import { clearAuthSession } from "@/shared/api/http";
import "../../franchiseAdmin/pages/AdminShared.css";
import "../../franchiseAdmin/components/adminMenu/AdminMenu.css";
import "../franchisee-theme.css";

const NAV_ITEMS = [
  { to: "/franchisee/dashboard", label: "Dashboard", icon: BarChart3 },
  { to: "/franchisee/stores", label: "Stores", icon: Store },
  { to: "/franchisee/staff", label: "Accounts", icon: Users },
  { to: "/franchisee/purchase-orders", label: "Purchase Orders", icon: ShoppingCart },
  { to: "/franchisee/contracts", label: "Contracts", icon: FileText },
];

const FranchiseeShell = ({ title, subtitle, children }) => {
  const navigate = useNavigate();

  const handleSignOut = () => {
    clearAuthSession();
    navigate("/signin", { replace: true });
  };

  return (
    <section className="admin-page franchisee-page">
      <header className="admin-page__header franchisee-page__header">
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </header>

      <nav className="admin-menu franchisee-menu" aria-label="Franchisee navigation">
        <div className="admin-menu__links franchisee-menu__links">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `admin-menu__item franchisee-menu__item ${isActive ? "admin-menu__item--active" : ""}`
                }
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
            className="admin-menu__button admin-menu__button--secondary franchisee-menu__button"
            onClick={() => navigate("/")}
          >
            <House size={16} />
            <span>Home Page</span>
          </button>
          <button
            type="button"
            className="admin-menu__button admin-menu__button--primary franchisee-menu__button"
            onClick={handleSignOut}
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </nav>

      <div className="franchisee-shell__content">{children}</div>
    </section>
  );
};

export default FranchiseeShell;
