import { NavLink, useNavigate } from "react-router-dom";
import { clearAuthSession } from "@/shared/api/http";
import "./ManagerMenu.css";

const menuItems = [
    { label: "Inventory", to: "/manager/inventory" },
];

const ManagerMenu = () => {
    const navigate = useNavigate();

    return (
        <nav className="manager-menu">
            <div className="manager-menu__links">
                {menuItems.map((item) => (
                    <NavLink
                        key={item.label}
                        to={item.to}
                        className={({ isActive }) =>
                            `manager-menu__item ${isActive ? "manager-menu__item--active" : ""}`
                        }
                    >
                        {item.label}
                    </NavLink>
                ))}
            </div>

            <div className="manager-menu__actions">
                <button onClick={() => navigate("/")}>
                    Home
                </button>
                <button
                    onClick={() => {
                        clearAuthSession();
                        navigate("/signin");
                    }}
                >
                    Sign Out
                </button>
            </div>
        </nav>
    );
};

export default ManagerMenu;