import ManagerMenu from "../components/managerMenu/ManagerMenu";
import "./managerShared.css";

const mockInventory = [
  { id: 1, name: "Nike Air Max 90", stock: 50, price: 139 },
  { id: 2, name: "Nike Dunk Low", stock: 30, price: 120 },
  { id: 3, name: "Nike Jordan 1 Mid", stock: 20, price: 150 },
];

const ManagerInventoryPage = () => {
  return (
    <section className="admin-page manager-page">
      <header className="admin-page__header">
        <h1>Inventory</h1>
        <p className="manager-page__lead">Review core inventory data with the same layout and spacing used across the admin-facing experience.</p>
      </header>

      <ManagerMenu />

      <section className="manager-surface manager-schedule-board">
        <div className="manager-toolbar">
          <h2>Store inventory</h2>
          <div className="manager-toolbar__meta">3 tracked products</div>
        </div>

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
              {mockInventory.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>{item.stock}</td>
                  <td>${item.price}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
};

export default ManagerInventoryPage;
