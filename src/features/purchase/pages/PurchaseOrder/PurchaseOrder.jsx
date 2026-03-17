import React, { useState } from 'react';
import { toast } from 'sonner';
import './PurchaseOrder.css';

const mockCatalog = [
    { id: 1, name: "Nike Air Max 90", price: 139, maxQty: 100 },
    { id: 2, name: "Nike Dunk Low Retro", price: 125, maxQty: 80 },
    { id: 3, name: "Nike Air Jordan 1 Mid", price: 145, maxQty: 50 },
];

const initialPOs = [
    { id: 'PO-001', date: '2025-03-01', status: 'Submitted', total: 2500, itemsCount: 20, items: [] },
];

export default function PurchaseOrder() {
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [selectedItems, setSelectedItems] = useState([]);
    const [poList, setPoList] = useState(initialPOs);
    const [selectedPO, setSelectedPO] = useState(null);
    const [quantities, setQuantities] = useState({});

    const [statusFilter, setStatusFilter] = useState('All');
    const [searchTerm, setSearchTerm] = useState('');

    const filteredPOs = poList.filter(po => {
        const matchStatus = statusFilter === 'All' || po.status === statusFilter;
        const matchSearch = po.id.toLowerCase().includes(searchTerm.toLowerCase());
        return matchStatus && matchSearch;
    });

    const addToPO = (product) => {
        const qty = quantities[product.id] || 1;

        if (qty < 1 || qty > product.maxQty) {
            toast.warning(`Qty phải từ 1 - ${product.maxQty}`);
            return;
        }

        setSelectedItems(prev => {
            const existing = prev.find(item => item.id === product.id);
            if (existing) {
                return prev.map(item =>
                    item.id === product.id ? { ...item, qty: item.qty + qty } : item
                );
            }
            return [...prev, { ...product, qty }];
        });
    };

    const removeFromPO = (id) => {
        setSelectedItems(prev => prev.filter(item => item.id !== id));
    };

    const calculateTotal = () =>
        selectedItems.reduce((sum, item) => sum + item.price * item.qty, 0);

    const calculateItemsCount = () =>
        selectedItems.reduce((sum, item) => sum + item.qty, 0);

    const handleSubmitPO = () => {
        if (selectedItems.length === 0) {
            toast.warning("Chọn sản phẩm trước!");
            return;
        }

        const newPO = {
            id: `PO-${Date.now()}`,
            date: new Date().toISOString().split('T')[0],
            status: 'Submitted',
            total: calculateTotal(),
            itemsCount: calculateItemsCount(),
            items: selectedItems
        };

        setPoList(prev => [newPO, ...prev]);

        toast.success("Gửi PO thành công!");
        setSelectedItems([]);
        setShowCreateModal(false);
    };

    return (
        <div className="admin-page">
            <h1 className="page-title">My Purchase Orders</h1>

            <div className="filter-bar">
                <select
                    className="filter-select"
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                >
                    <option value="All">All</option>
                    <option>Submitted</option>
                    <option>Approved</option>
                    <option>Rejected</option>
                    <option>Delivered</option>
                </select>

                <input
                    type="text"
                    placeholder="Search PO..."
                    className="search-input"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                />
            </div>

            <div className="action-bar">
                <button className="add-btn" onClick={() => setShowCreateModal(true)}>
                    + Create PO
                </button>
            </div>

            <div className="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>PO</th>
                            <th>Date</th>
                            <th>Status</th>
                            <th>Total</th>
                            <th>Qty</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredPOs.map(po => (
                            <tr key={po.id}>
                                <td>{po.id}</td>
                                <td>{po.date}</td>
                                <td className={`status ${po.status.toLowerCase()}`}>{po.status}</td>
                                <td>${po.total}</td>
                                <td>{po.itemsCount}</td>
                                <td>
                                    <button onClick={() => setSelectedPO(po)}>Detail</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* CREATE MODAL */}
            {showCreateModal && (
                <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <h2>Create PO</h2>

                        {mockCatalog.map(p => (
                            <div key={p.id}>
                                {p.name} - ${p.price}
                                <input
                                    type="number"
                                    min="1"
                                    value={quantities[p.id] || 1}
                                    onChange={(e) =>
                                        setQuantities({
                                            ...quantities,
                                            [p.id]: Number(e.target.value)
                                        })
                                    }
                                />
                                <button onClick={() => addToPO(p)}>Add</button>
                            </div>
                        ))}

                        <div>Total: ${calculateTotal()}</div>

                        <button onClick={handleSubmitPO}>Submit</button>
                    </div>
                </div>
            )}

            {/* DETAIL MODAL */}
            {selectedPO && (
                <div className="modal-overlay" onClick={() => setSelectedPO(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <h2>{selectedPO.id}</h2>

                        {selectedPO.items.map((item, i) => (
                            <div key={i}>
                                {item.name} x {item.qty}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}