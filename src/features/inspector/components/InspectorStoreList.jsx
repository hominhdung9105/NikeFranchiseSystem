import StatusBadge from "@/features/franchiseAdmin/components/statusBadge/StatusBadge.jsx";

const InspectorStoreList = ({ stores, selectedStoreId, onSelectStore }) => (
  <aside className="inspector-stores__sidebar">
    <div className="inspector-stores__panel">
      <div className="inspector-stores__panel-head">
        <div>
          <h2>Assigned Stores</h2>
          <p>Select one store to review progress and save a new update.</p>
        </div>
      </div>

      <div className="inspector-stores__store-list">
        {stores.map((store) => {
          const isActive = selectedStoreId === store.storeId;
          return (
            <button
              key={store.storeId}
              type="button"
              className={`inspector-stores__store-card ${isActive ? "inspector-stores__store-card--active" : ""}`}
              onClick={() => onSelectStore(store.storeId)}
            >
              <div className="inspector-stores__store-main">
                <strong>{store.storeName || store.storeId}</strong>
                <small>{store.region || "-"}</small>
              </div>
              <div className="inspector-stores__store-meta">
                <StatusBadge status={store.status || "Unknown"} className="inspector-stores__status-badge" />
                <span>{store.progressUpdates} updates</span>
              </div>
            </button>
          );
        })}

        {stores.length === 0 ? <div className="inspector-stores__state">No stores found.</div> : null}
      </div>
    </div>
  </aside>
);

export default InspectorStoreList;
