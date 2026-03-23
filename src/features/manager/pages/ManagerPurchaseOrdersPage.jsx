import { useEffect, useMemo, useState } from "react";
import { getAuthIdentity, request } from "@/shared/api/http";
import ManagerMenu from "../components/managerMenu/ManagerMenu";
import "./managerShared.css";

const initialItem = { productVariantId: "", requestedQuantity: 1 };

const unwrapArray = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
};

const ManagerPurchaseOrdersPage = () => {
  const identity = useMemo(() => getAuthIdentity(), []);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [form, setForm] = useState({
    note: "",
    items: [initialItem],
  });

  const loadOrders = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await request("/api/manager/purchase-orders");
      setOrders(unwrapArray(data));
    } catch (apiError) {
      setOrders([]);
      setError(apiError.message || "Unable to load purchase orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const updateItem = (index, key, value) => {
    setForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) => (itemIndex === index ? { ...item, [key]: value } : item)),
    }));
  };

  const addItem = () => {
    setForm((current) => ({
      ...current,
      items: [...current.items, initialItem],
    }));
  };

  const removeItem = (index) => {
    setForm((current) => ({
      ...current,
      items: current.items.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setFeedback("");

    try {
      const items = form.items
        .filter((item) => item.productVariantId.trim())
        .map((item) => ({
          productVariantId: item.productVariantId.trim(),
          requestedQuantity: Number(item.requestedQuantity) || 1,
        }));

      if (items.length === 0) {
        throw new Error("Add at least one product variant before creating a purchase order.");
      }

      await request("/api/manager/purchase-orders", {
        method: "POST",
        body: JSON.stringify({
          note: form.note,
          items,
        }),
      });

      setFeedback("Purchase order created successfully.");
      setForm({ note: "", items: [initialItem] });
      await loadOrders();
    } catch (apiError) {
      setError(apiError.message || "Unable to create purchase order.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="admin-page manager-page">
      <header className="admin-page__header">
        <h1>Purchase Orders</h1>
        <p className="manager-page__lead">Managers can review and create purchase orders for their assigned store from one consistent workspace.</p>
      </header>

      <ManagerMenu />

      <section className="manager-surface manager-schedule-board">
        <div className="manager-toolbar">
          <h2>Create purchase order</h2>
          <div className="manager-toolbar__meta">Signed in as {identity.displayName || "Manager"}</div>
        </div>

        <form onSubmit={handleSubmit} className="manager-form-grid">
          <textarea
            className="manager-textarea"
            placeholder="Note for the warehouse or admin team"
            value={form.note}
            onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
            style={{ gridColumn: "1 / -1" }}
          />

          {form.items.map((item, index) => (
            <div key={`item-${index}`} className="manager-surface manager-stat">
              <div className="manager-form-grid">
                <input
                  className="manager-input"
                  placeholder="Product variant ID"
                  value={item.productVariantId}
                  onChange={(event) => updateItem(index, "productVariantId", event.target.value)}
                />
                <input
                  className="manager-input"
                  type="number"
                  min="1"
                  placeholder="Requested quantity"
                  value={item.requestedQuantity}
                  onChange={(event) => updateItem(index, "requestedQuantity", event.target.value)}
                />
              </div>
              {form.items.length > 1 ? (
                <button type="button" className="manager-button manager-button--secondary" onClick={() => removeItem(index)}>
                  Remove item
                </button>
              ) : null}
            </div>
          ))}

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", gridColumn: "1 / -1" }}>
            <button type="button" className="manager-button manager-button--secondary" onClick={addItem}>
              Add line item
            </button>
            <button type="submit" className="manager-button manager-button--primary" disabled={submitting}>
              {submitting ? "Creating..." : "Create purchase order"}
            </button>
          </div>
        </form>

        {feedback ? <div className="manager-feedback">{feedback}</div> : null}
        {error ? <div className="manager-feedback manager-feedback--error">{error}</div> : null}
      </section>

      <section className="manager-surface manager-schedule-board">
        <div className="manager-toolbar">
          <h2>Recent purchase orders</h2>
          <div className="manager-toolbar__meta">Loaded from /api/manager/purchase-orders</div>
        </div>

        {loading ? <div className="manager-feedback">Loading purchase orders...</div> : null}

        {!loading ? (
          <div className="manager-table-wrap">
            <table className="manager-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Status</th>
                  <th>Created at</th>
                  <th>Items</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan="5">No purchase orders found.</td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order.id || order.code}>
                      <td>{order.code || order.purchaseOrderCode || "-"}</td>
                      <td>{order.status || "-"}</td>
                      <td>{order.createdAt ? new Date(order.createdAt).toLocaleString("vi-VN") : "-"}</td>
                      <td>{Array.isArray(order.items) ? order.items.length : order.itemCount || 0}</td>
                      <td>{order.note || "-"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </section>
  );
};

export default ManagerPurchaseOrdersPage;
