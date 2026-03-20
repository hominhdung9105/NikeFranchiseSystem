import { useEffect, useState } from "react";
import AdminMenu from "../components/adminMenu/AdminMenu";
import Pagination from "@/shared/components/molecules/pagination/Pagination";
import "./AdminInventoryPage.css";
import "./AdminShared.css";

const PAGE_SIZE = 20;

const mockInventory = [
    {
        id: "INV-001",
        name: "Nike Air Max 90",
        stock: 120,
        price: 139,
        category: "Shoes",
    },
    {
        id: "INV-002",
        name: "Nike Dunk Low Retro",
        stock: 80,
        price: 111,
        category: "Shoes",
    },
    {
        id: "INV-003",
        name: "Nike Air Jordan 1 Mid",
        stock: 45,
        price: 137,
        category: "Shoes",
    },
];

const AdminInventoryPage = () => {
    const [list, setList] = useState([]);
    const [selected, setSelected] = useState(null);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);

    const [pagination, setPagination] = useState({
        totalPages: 1,
        totalCount: 0,
        hasNext: false,
        hasPrevious: false,
    });

    useEffect(() => {
        const filtered = mockInventory.filter((item) =>
            item.name.toLowerCase().includes(search.toLowerCase())
        );

        setList(filtered);

        setPagination({
            totalPages: 1,
            totalCount: filtered.length,
            hasNext: false,
            hasPrevious: false,
        });
    }, [search, page]);

    return (
        <section className="admin-page">
            <header className="admin-page__header">
                <h1>Inventory Management</h1>
                <p>Manage all products and stock in system.</p>
            </header>

            <AdminMenu />

            <div className="filters">
                <input
                    type="search"
                    placeholder="Search product..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            <div className="admin-table-wrap admin-surface">
                <table className="application-table">
                    <thead>
                        <tr>
                            <th>Product Code</th>
                            <th>Name</th>
                            <th>Category</th>
                            <th>Stock</th>
                            <th>Price</th>
                        </tr>
                    </thead>
                    <tbody>
                        {list.map((item) => (
                            <tr
                                key={item.id}
                                className="application-table__row"
                                onClick={() => setSelected(item)}
                            >
                                <td>{item.id}</td>
                                <td>{item.name}</td>
                                <td>{item.category}</td>
                                <td>{item.stock}</td>
                                <td>${item.price}</td>
                            </tr>
                        ))}

                        {list.length === 0 && (
                            <tr>
                                <td colSpan="5" style={{ textAlign: "center", padding: "18px" }}>
                                    No inventory found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <Pagination
                page={page}
                totalPages={pagination.totalPages}
                totalCount={pagination.totalCount}
                hasPrevious={pagination.hasPrevious}
                hasNext={pagination.hasNext}
                onPageChange={setPage}
            />

            {selected && (
                <div className="modal-overlay" onClick={() => setSelected(null)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2>{selected.name}</h2>

                        <div className="inventory-detail">
                            <p><strong>Code:</strong> {selected.id}</p>
                            <p><strong>Category:</strong> {selected.category}</p>
                            <p><strong>Stock:</strong> {selected.stock}</p>
                            <p><strong>Price:</strong> ${selected.price}</p>
                        </div>

                        <div className="modal-actions">
                            <button className="btn-cancel" onClick={() => setSelected(null)}>
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
};

export default AdminInventoryPage;