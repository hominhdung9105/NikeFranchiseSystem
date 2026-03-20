import { useEffect, useState } from "react";
import AdminMenu from "../components/adminMenu/AdminMenu";
import StatusBadge from "../components/statusBadge/StatusBadge";
import Pagination from "@/shared/components/molecules/pagination/Pagination";
import "./AdminPurchaseOrdersPage.css";
import "./AdminShared.css";

const PAGE_SIZE = 20;

const mockPOs = [
    {
        id: "PO-001",
        franchiseeName: "Nguyễn Văn A",
        date: "2025-03-01",
        status: "Submitted",
        total: 2500,
        items: [
            { name: "Nike Air Max 90", qty: 10, price: 139 },
            { name: "Nike Dunk Low Retro", qty: 10, price: 111 },
        ],
    },
    {
        id: "PO-002",
        franchiseeName: "Trần Thị B",
        date: "2025-02-20",
        status: "Approved",
        total: 4800,
        items: [
            { name: "Nike Air Jordan 1 Mid", qty: 35, price: 137 },
        ],
    },
];

const AdminPurchaseOrdersPage = () => {
    const [poList, setPoList] = useState([]);
    const [selectedPO, setSelectedPO] = useState(null);
    const [status, setStatus] = useState("All");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);

    const [loading, setLoading] = useState(true);

    const [pagination, setPagination] = useState({
        totalPages: 1,
        totalCount: 0,
        hasNext: false,
        hasPrevious: false,
    });

    useEffect(() => {
        setPage(1);
    }, [status, search]);

    useEffect(() => {
        setLoading(true);

        const filtered = mockPOs.filter((po) => {
            const matchStatus = status === "All" || po.status === status;
            const matchSearch = po.id.toLowerCase().includes(search.toLowerCase());
            return matchStatus && matchSearch;
        });

        const start = (page - 1) * PAGE_SIZE;
        const paginated = filtered.slice(start, start + PAGE_SIZE);

        setPoList(paginated);

        setPagination({
            totalPages: Math.ceil(filtered.length / PAGE_SIZE) || 1,
            totalCount: filtered.length,
            hasNext: page * PAGE_SIZE < filtered.length,
            hasPrevious: page > 1,
        });

        setLoading(false);
    }, [status, search, page]);

    const updateStatus = (newStatus) => {
        const updated = mockPOs.map((po) =>
            po.id === selectedPO.id ? { ...po, status: newStatus } : po
        );

        setSelectedPO(null);

        const filtered = updated.filter((po) => {
            const matchStatus = status === "All" || po.status === status;
            const matchSearch = po.id.toLowerCase().includes(search.toLowerCase());
            return matchStatus && matchSearch;
        });

        setPoList(filtered);
    };

    return (
        <section className="admin-page">
            <header className="admin-page__header">
                <h1>Purchase Order Management</h1>
                <p>Review and manage all purchase orders from franchisees.</p>
                {loading && <p className="admin-po__feedback">Loading...</p>}
            </header>

            <AdminMenu />

            <div className="admin-po__filters">
                <select value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="All">Status: All</option>
                    <option value="Submitted">Submitted</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                    <option value="Delivered">Delivered</option>
                </select>

                <input
                    type="search"
                    placeholder="Search by PO code..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            <div className="admin-table-wrap admin-surface">
                <table className="admin-po__table">
                    <thead>
                        <tr>
                            <th>PO Code</th>
                            <th>Franchisee</th>
                            <th>Date</th>
                            <th>Status</th>
                            <th>Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        {poList.map((po) => (
                            <tr
                                key={po.id}
                                className="admin-po__row"
                                onClick={() => setSelectedPO(po)}
                            >
                                <td>{po.id}</td>
                                <td>{po.franchiseeName}</td>
                                <td>{po.date}</td>
                                <td>
                                    <StatusBadge status={po.status} />
                                </td>
                                <td>${po.total.toLocaleString()}</td>
                            </tr>
                        ))}

                        {!loading && poList.length === 0 && (
                            <tr>
                                <td colSpan="5" style={{ textAlign: "center", padding: "18px" }}>
                                    No purchase orders found.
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
                loading={loading}
                onPageChange={setPage}
            />

            {selectedPO && (
                <div
                    className="admin-po__modal-overlay"
                    onClick={() => setSelectedPO(null)}
                >
                    <div
                        className="admin-po__modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h2>PO Detail: {selectedPO.id}</h2>

                        <p><strong>Franchisee:</strong> {selectedPO.franchiseeName}</p>
                        <p><strong>Date:</strong> {selectedPO.date}</p>
                        <p>
                            <strong>Status:</strong>{" "}
                            <StatusBadge status={selectedPO.status} />
                        </p>

                        <table className="admin-po__items-table">
                            <thead>
                                <tr>
                                    <th>Product</th>
                                    <th>Qty</th>
                                    <th>Price</th>
                                    <th>Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {selectedPO.items.map((item, idx) => (
                                    <tr key={idx}>
                                        <td>{item.name}</td>
                                        <td>{item.qty}</td>
                                        <td>${item.price}</td>
                                        <td>${(item.price * item.qty).toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <div className="admin-po__actions">
                            {selectedPO.status === "Submitted" && (
                                <>
                                    <button
                                        className="admin-po__btn admin-po__btn--approve"
                                        onClick={() => updateStatus("Approved")}
                                    >
                                        Approve
                                    </button>

                                    <button
                                        className="admin-po__btn admin-po__btn--reject"
                                        onClick={() => updateStatus("Rejected")}
                                    >
                                        Reject
                                    </button>
                                </>
                            )}

                            {selectedPO.status === "Approved" && (
                                <button
                                    className="admin-po__btn admin-po__btn--deliver"
                                    onClick={() => updateStatus("Delivered")}
                                >
                                    Mark Delivered
                                </button>
                            )}

                            <button
                                className="admin-po__btn admin-po__btn--cancel"
                                onClick={() => setSelectedPO(null)}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
};

export default AdminPurchaseOrdersPage;