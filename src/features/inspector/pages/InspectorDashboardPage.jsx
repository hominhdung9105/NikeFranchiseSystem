import { useEffect, useState } from "react";
import InspectorShell from "../components/InspectorShell.jsx";
import { getInspectorDashboard } from "../api/inspectorApi.js";

const cardStyle = {
  padding: 24,
  borderRadius: 24,
  background: "linear-gradient(180deg, rgba(11, 16, 29, 0.92), rgba(7, 12, 21, 0.94))",
  border: "1px solid rgba(255, 255, 255, 0.08)",
  boxShadow: "0 20px 44px rgba(0, 0, 0, 0.28)",
};

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
};

const emptyDashboard = {
  totalAssignedStores: 0,
  storesInConstruction: 0,
  storesAwaitingInspection: 0,
  operationalStores: 0,
  totalProgressUpdates: 0,
  assignedStores: [],
};

const InspectorDashboardPage = () => {
  const [dashboard, setDashboard] = useState(emptyDashboard);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");
        const data = await getInspectorDashboard();

        if (!cancelled) {
          setDashboard(data);
        }
      } catch (apiError) {
        if (!cancelled) {
          setError(apiError.message || "Unable to load inspector dashboard.");
          setDashboard(emptyDashboard);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <InspectorShell
      title="Inspector Dashboard"
      subtitle="Track assigned stores, construction progress, and stores that are about to move into inspection or operations."
    >
      <section style={{ display: "grid", gap: 20, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <article style={cardStyle}>
          <div style={{ color: "var(--text-secondary, #b7bfcc)" }}>Assigned stores</div>
          <div style={{ marginTop: 10, fontSize: "2rem", fontWeight: 800 }}>{dashboard.totalAssignedStores}</div>
        </article>
        <article style={cardStyle}>
          <div style={{ color: "var(--text-secondary, #b7bfcc)" }}>Stores in construction</div>
          <div style={{ marginTop: 10, fontSize: "2rem", fontWeight: 800 }}>{dashboard.storesInConstruction}</div>
        </article>
        <article style={cardStyle}>
          <div style={{ color: "var(--text-secondary, #b7bfcc)" }}>Awaiting inspection</div>
          <div style={{ marginTop: 10, fontSize: "2rem", fontWeight: 800 }}>{dashboard.storesAwaitingInspection}</div>
        </article>
        <article style={cardStyle}>
          <div style={{ color: "var(--text-secondary, #b7bfcc)" }}>Operational stores</div>
          <div style={{ marginTop: 10, fontSize: "2rem", fontWeight: 800 }}>{dashboard.operationalStores}</div>
        </article>
        <article style={{ ...cardStyle, gridColumn: "span 1" }}>
          <div style={{ color: "var(--text-secondary, #b7bfcc)" }}>Progress updates</div>
          <div style={{ marginTop: 10, fontSize: "2rem", fontWeight: 800 }}>{dashboard.totalProgressUpdates}</div>
        </article>
      </section>

      <section style={cardStyle}>
        <div style={{ marginBottom: 16 }}>
          <h2 style={{ margin: 0 }}>Assigned store overview</h2>
          <div style={{ marginTop: 6, color: "var(--text-secondary, #b7bfcc)" }}>
            A quick snapshot of every store assigned to the inspector account.
          </div>
        </div>

        {loading ? <div style={{ padding: 14, borderRadius: 14, background: "rgba(19, 25, 38, 0.86)" }}>Loading dashboard...</div> : null}
        {error ? <div style={{ padding: 14, borderRadius: 14, background: "rgba(19, 25, 38, 0.86)", color: "#ffb3b3" }}>{error}</div> : null}

        {!loading ? (
          <div style={{ display: "grid", gap: 12 }}>
            {dashboard.assignedStores.map((store) => (
              <div
                key={store.storeId}
                style={{
                  padding: "16px 18px",
                  borderRadius: 18,
                  background: "rgba(8, 14, 26, 0.72)",
                  border: "1px solid rgba(255, 255, 255, 0.08)",
                }}
              >
                <strong>{store.storeName || store.storeId}</strong>
                <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 10, color: "var(--text-secondary, #b7bfcc)" }}>
                  <span>Region: {store.region || "-"}</span>
                  <span>Status: {store.status || "Unknown"}</span>
                  <span>Progress updates: {store.progressUpdates}</span>
                  <span>Created: {formatDate(store.createdAt)}</span>
                </div>
              </div>
            ))}

            {!error && dashboard.assignedStores.length === 0 ? (
              <div style={{ padding: 14, borderRadius: 14, background: "rgba(19, 25, 38, 0.86)" }}>
                No stores found for inspector dashboard.
              </div>
            ) : null}
          </div>
        ) : null}
      </section>
    </InspectorShell>
  );
};

export default InspectorDashboardPage;
