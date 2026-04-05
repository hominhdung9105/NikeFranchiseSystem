import { useEffect, useMemo, useState } from "react";
import InspectorShell from "../components/InspectorShell.jsx";
import { getInspectorDashboard } from "../api/inspectorApi.js";
import "./InspectorDashboardPage.css";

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

  const statItems = useMemo(
    () => [
      { label: "Assigned stores", value: dashboard.totalAssignedStores },
      { label: "In construction", value: dashboard.storesInConstruction },
      { label: "Awaiting inspection", value: dashboard.storesAwaitingInspection },
      { label: "Operational", value: dashboard.operationalStores },
      { label: "Progress updates", value: dashboard.totalProgressUpdates },
    ],
    [dashboard]
  );

  return (
    <InspectorShell
      title="Inspector Dashboard"
      subtitle="Track assigned stores, construction progress, and stores that are about to move into inspection or operations."
    >
      <section className="inspector-dashboard">
        <div className="inspector-dashboard__panel">
          <div className="inspector-dashboard__panel-head">
            <div>
              <h2>Overview</h2>
              <p>A compact summary of the stores currently assigned to this inspector account.</p>
            </div>
          </div>

          <div className="inspector-dashboard__stats">
            {statItems.map((item) => (
              <article key={item.label} className="inspector-dashboard__stat">
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </article>
            ))}
          </div>
        </div>

        <section className="inspector-dashboard__panel">
          <div className="inspector-dashboard__panel-head">
            <div>
              <h2>Assigned Stores</h2>
              <p>Review store status, region, creation date, and total progress updates in one list.</p>
            </div>
          </div>

          {loading ? <div className="inspector-dashboard__state">Loading dashboard...</div> : null}
          {error ? <div className="inspector-dashboard__state inspector-dashboard__state--error">{error}</div> : null}

          {!loading && !error ? (
            <div className="inspector-dashboard__list">
              <div className="inspector-dashboard__list-head">
                <span>Store</span>
                <span>Region</span>
                <span>Status</span>
                <span>Progress</span>
                <span>Created</span>
              </div>

              {dashboard.assignedStores.map((store) => (
                <article key={store.storeId} className="inspector-dashboard__row">
                  <div className="inspector-dashboard__store">
                    <strong>{store.storeName || store.storeId}</strong>
                    <small>{store.storeId}</small>
                  </div>
                  <span>{store.region || "-"}</span>
                  <span className="inspector-dashboard__pill">{store.status || "Unknown"}</span>
                  <span>{store.progressUpdates} updates</span>
                  <span>{formatDate(store.createdAt)}</span>
                </article>
              ))}

              {dashboard.assignedStores.length === 0 ? (
                <div className="inspector-dashboard__state">No stores found for inspector dashboard.</div>
              ) : null}
            </div>
          ) : null}
        </section>
      </section>
    </InspectorShell>
  );
};

export default InspectorDashboardPage;
