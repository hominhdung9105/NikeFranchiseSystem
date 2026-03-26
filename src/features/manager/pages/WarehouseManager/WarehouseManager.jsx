import React, { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { sendWarehouseReportToFranchise } from '../../api/warehouseApi';
import './WarehouseManager.css';

const defectReasons = [
  'Missing quantity',
  'Torn goods',
  'Water-damaged goods',
  'Wrong color / wrong item',
  'Other issue',
];

const initialInboundItems = [
  { id: 1, sku: 'NK-AF1-WH-42', name: 'Nike Air Force 1 White', expectedQty: 20, receivedQty: 20, status: 'pending', reason: '' },
  { id: 2, sku: 'NK-AM90-BK-41', name: 'Nike Air Max 90 Black', expectedQty: 12, receivedQty: 10, status: 'pending', reason: '' },
  { id: 3, sku: 'NK-RN-JKT-M', name: 'Nike Running Jacket M', expectedQty: 15, receivedQty: 15, status: 'pending', reason: '' },
];

const initialOutboundItems = [
  { id: 1, sku: 'NK-TS-DRY-L', name: 'Nike Dri-FIT T-shirt L', qty: 24, destination: 'Franchise Quận 1' },
  { id: 2, sku: 'NK-CL-ESS-BL', name: 'Nike Club Essentials Blue', qty: 16, destination: 'Franchise Bình Thạnh' },
];

const createSignOff = () => ({
  managerName: '',
  signedAt: null,
});

export default function WarehouseManager() {
  const [inboundItems, setInboundItems] = useState(initialInboundItems);
  const [outboundItems] = useState(initialOutboundItems);
  const [inboundSignOff, setInboundSignOff] = useState(createSignOff());
  const [outboundSignOff, setOutboundSignOff] = useState(createSignOff());
  const [franchiseName, setFranchiseName] = useState('Franchise Quận 1');
  const [isSending, setIsSending] = useState(false);
  const [lastSentInfo, setLastSentInfo] = useState(null);

  const allItemsReviewed = inboundItems.every((item) => item.status !== 'pending');

  const report = useMemo(() => {
    const passed = inboundItems.filter((item) => item.status === 'passed');
    const failed = inboundItems.filter((item) => item.status === 'failed');

    return {
      passed,
      failed,
      total: inboundItems.length,
      generatedAt: new Date().toLocaleString('en-US'),
    };
  }, [inboundItems]);

  const updateItem = (id, updates) => {
    setInboundItems((items) =>
      items.map((item) => (item.id === id ? { ...item, ...updates } : item)),
    );
  };

  const handleStatusChange = (id, status) => {
    if (status === 'passed') {
      updateItem(id, { status, reason: '' });
      return;
    }

    updateItem(id, { status });
  };

  const handleSignOff = (type) => {
    if (type === 'inbound') {
      if (!allItemsReviewed) {
        toast.warning('You need to inspect and evaluate all items before signing inbound receipt.');
        return;
      }

      if (!inboundSignOff.managerName.trim()) {
        toast.warning('Please enter the Warehouse Manager name to sign inbound receipt.');
        return;
      }

      setInboundSignOff((prev) => ({ ...prev, signedAt: new Date().toISOString() }));
      toast.success('Inbound receipt has been signed successfully.');
      return;
    }

    if (!outboundSignOff.managerName.trim()) {
      toast.warning('Please enter the Warehouse Manager name to sign outbound shipment.');
      return;
    }

    setOutboundSignOff((prev) => ({ ...prev, signedAt: new Date().toISOString() }));
    toast.success('Outbound shipment has been signed successfully.');
  };

  const canSendReport =
    !!inboundSignOff.signedAt &&
    !!outboundSignOff.signedAt &&
    report.failed.every((item) => item.reason.trim());

  const handleSendReport = async () => {
    if (!canSendReport) {
      toast.warning('Complete inbound/outbound sign-off and ensure every failed item has a reason before sending the report.');
      return;
    }

    try {
      setIsSending(true);
      const result = await sendWarehouseReportToFranchise({
        franchiseName,
        inboundSignOff,
        outboundSignOff,
        report,
      });

      setLastSentInfo(result);
      toast.success(`Report sent to ${franchiseName}. Report ID: ${result.reportId}`);
    } catch (error) {
      toast.error('Failed to send report. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="warehouse-page">
      <h1>Warehouse Manager - Inbound/Outbound Sign-off Status</h1>

      <section className="panel">
        <h2>1) Sign outbound shipment</h2>
        <div className="signoff-row">
          <input
            type="text"
            placeholder="Warehouse Manager name"
            value={outboundSignOff.managerName}
            onChange={(e) => setOutboundSignOff((prev) => ({ ...prev, managerName: e.target.value }))}
          />
          <button type="button" onClick={() => handleSignOff('outbound')}>
            Sign outbound shipment
          </button>
          {outboundSignOff.signedAt && (
            <span className="signed-time">Signed at: {new Date(outboundSignOff.signedAt).toLocaleString('en-US')}</span>
          )}
        </div>

        <table>
          <thead>
            <tr>
              <th>SKU</th>
              <th>Product</th>
              <th>Outbound Qty</th>
              <th>Destination</th>
            </tr>
          </thead>
          <tbody>
            {outboundItems.map((item) => (
              <tr key={item.id}>
                <td>{item.sku}</td>
                <td>{item.name}</td>
                <td>{item.qty}</td>
                <td>{item.destination}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel">
        <h2>2) Quality inspection & inbound sign-off</h2>
        <p className="hint">Warehouse Manager must evaluate each item as pass/fail and provide detailed reasons for failed items.</p>

        <table>
          <thead>
            <tr>
              <th>SKU</th>
              <th>Product</th>
              <th>Expected Qty</th>
              <th>Received Qty</th>
              <th>Status</th>
              <th>Failure Reason</th>
            </tr>
          </thead>
          <tbody>
            {inboundItems.map((item) => (
              <tr key={item.id}>
                <td>{item.sku}</td>
                <td>{item.name}</td>
                <td>{item.expectedQty}</td>
                <td>
                  <input
                    className="qty-input"
                    type="number"
                    min="0"
                    value={item.receivedQty}
                    onChange={(e) => updateItem(item.id, { receivedQty: Number(e.target.value) || 0 })}
                  />
                </td>
                <td>
                  <select value={item.status} onChange={(e) => handleStatusChange(item.id, e.target.value)}>
                    <option value="pending">Pending review</option>
                    <option value="passed">Passed</option>
                    <option value="failed">Failed</option>
                  </select>
                </td>
                <td>
                  <select
                    value={item.reason}
                    disabled={item.status !== 'failed'}
                    onChange={(e) => updateItem(item.id, { reason: e.target.value })}
                  >
                    <option value="">-- Select reason --</option>
                    {defectReasons.map((reason) => (
                      <option key={reason} value={reason}>
                        {reason}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="signoff-row">
          <input
            type="text"
            placeholder="Warehouse Manager name"
            value={inboundSignOff.managerName}
            onChange={(e) => setInboundSignOff((prev) => ({ ...prev, managerName: e.target.value }))}
          />
          <button type="button" onClick={() => handleSignOff('inbound')}>
            Sign inbound receipt
          </button>
          {inboundSignOff.signedAt && (
            <span className="signed-time">Signed at: {new Date(inboundSignOff.signedAt).toLocaleString('en-US')}</span>
          )}
        </div>
      </section>

      <section className="panel report">
        <h2>3) Inspection report to Franchise</h2>
        <div className="report-header">
          <div>
            <label>Report recipient franchise</label>
            <input value={franchiseName} onChange={(e) => setFranchiseName(e.target.value)} />
          </div>
          <div>
            <button type="button" disabled={isSending} onClick={handleSendReport}>
              {isSending ? 'Sending...' : 'Send report via API/Notification'}
            </button>
          </div>
        </div>

        <div className="report-grid">
          <div>
            <h3>Passed items ({report.passed.length})</h3>
            <ul>
              {report.passed.map((item) => (
                <li key={item.id}>{item.sku} - {item.name}</li>
              ))}
              {!report.passed.length && <li>No passed items yet.</li>}
            </ul>
          </div>

          <div>
            <h3>Failed items ({report.failed.length})</h3>
            <ul>
              {report.failed.map((item) => (
                <li key={item.id}>
                  {item.sku} - {item.name} | Reason: <strong>{item.reason || 'No reason selected'}</strong>
                </li>
              ))}
              {!report.failed.length && <li>No failed items.</li>}
            </ul>
          </div>
        </div>

        <p className="hint">Generated: {report.generatedAt} | Total inspected items: {report.total}</p>
        {lastSentInfo && (
          <p className="success-note">
            Successfully sent to {lastSentInfo.recipient} ({new Date(lastSentInfo.sentAt).toLocaleString('en-US')}) - ID: {lastSentInfo.reportId}
          </p>
        )}
      </section>
    </div>
  );
}