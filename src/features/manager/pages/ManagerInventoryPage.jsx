import { useState } from "react";
import ManagerMenu from "../components/managerMenu/ManagerMenu";
import "./ManagerInventoryPage.css";

const mockInventory = [
    { id: 1, name: "Nike Air Max 90", stock: 50, price: 139 },
    { id: 2, name: "Nike Dunk Low", stock: 30, price: 120 },
    { id: 3, name: "Nike Jordan 1 Mid", stock: 20, price: 150 },
];

const ManagerInventoryPage = () => {
    const [inventory] = useState(mockInventory);

    return (
        <section className="manager-page">
            <header className="manager-page__header">
                <h1>Inventory</h1>
                <p>Manage store inventory.</p>
            </header>

            <ManagerMenu />

            <div className="manager-table-wrap">
                <table className="manager-table">
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Stock</th>
                            <th>Price</th>
                        </tr>
                    </thead>
                    <tbody>
                        {inventory.map((item) => (
                            <tr key={item.id}>
                                <td>{item.name}</td>
                                <td>{item.stock}</td>
                                <td>${item.price}</td>
                            </tr>
                        ))}

                        {inventory.length === 0 && (
                            <tr>
                                <td colSpan="3" style={{ textAlign: "center", padding: "16px" }}>
                                    No inventory found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
};

export default ManagerInventoryPage;