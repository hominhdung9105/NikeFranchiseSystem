import React, { useState } from 'react';
import './PurchaseOrderManagement.css';

const initialPOs = [
    {
        id: 'PO-001',
        date: '2025-03-01',
        status: 'Submitted',
        total: 2500,
        items: [{ name: 'Nike Air Max 90', qty: 10 }]
    }
];

export default function PurchaseOrderManagement() {
    const [poList, setPoList] = useState(initialPOs);
    const [selectedPO, setSelectedPO] = useState(null);
    const [reason, setReason] = useState('');

    const [statusFilter, setStatusFilter] = useState('All');

    const filteredPOs = poList.filter(po =>
        statusFilter === 'All' || po.status === statusFilter
    );

    const updateStatus = (status) => {
        setPoList(prev =>
            prev.map(po =>
                po.id === selectedPO.id ? { ...po, status, reason } : po
            )
        );
        setSelectedPO(null);
        setReason('');
    };

    return (
        <div className="admin-page">
            <h1 className="page-title">PO Management</h1>

            <div className="filter-bar">
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                >
                    <option value="All">All</option>
                    <option>Submitted</option>
                    <option>Approved</option>
                    <option>Rejected</option>
                    <option>Delivered</option>
                </select>
            </div>

            <div className="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>PO</th>
                            <th>Date</th>
                            <th>Status</th>
                            <th>Total</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredPOs.map(po => (
                            <tr key={po.id}>
                                <td>{po.id}</td>
                                <td>{po.date}</td>
                                <td>{po.status}</td>
                                <td>${po.total}</td>
                                <td>
                                    <button onClick={() => setSelectedPO(po)}>Detail</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {selectedPO && (
                <div className="modal-overlay" onClick={() => setSelectedPO(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <h2>{selectedPO.id}</h2>

                        {selectedPO.items.map((item, i) => (
                            <div key={i}>
                                {item.name} x {item.qty}
                            </div>
                        ))}

                        {selectedPO.status === 'Submitted' && (
                            <>
                                <textarea
                                    placeholder="Reason reject..."
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                />

                                <button onClick={() => updateStatus('Approved')}>
                                    Approve
                                </button>

                                <button onClick={() => updateStatus('Rejected')}>
                                    Reject
                                </button>
                            </>
                        )}

                        {selectedPO.status === 'Approved' && (
                            <button onClick={() => updateStatus('Delivered')}>
                                Mark Delivered
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}