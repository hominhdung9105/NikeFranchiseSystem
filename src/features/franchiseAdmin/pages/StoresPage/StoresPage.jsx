import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getStoreStatuses } from "@/shared/api/statuses.js";
import AdminMenu from "../../components/adminMenu/AdminMenu";
import StatusBadge from "../../components/statusBadge/StatusBadge";
import { getAdminStores } from "../../api/adminStores.js";
import "../AdminShared.css";
import "./StoresPage.css";

const fmtArea = (value) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";
  return Number(value).toLocaleString("en-US");
};

const fmtDate = (value) => {
  if (!value) return "-";
  return String(value).slice(0, 10);
};

const getStatusLabel = (status, options = []) =>
  options.find(
    (item) =>
      item.value === String(status || "") ||
      item.name === String(status || "") ||
      (Number.isFinite(Number(status)) && item.id === Number(status))
  )?.label || status || "Unknown";

export default function StoresPage() {
  const [stores, setStores] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadStores = async () => {
      try {
        setLoading(true);
        setApiError("");
        const list = await getAdminStores();
        if (!cancelled) {
          setStores(Array.isArray(list) ? list : []);
        }
      } catch (error) {
        if (!cancelled) {
          const message = error.message || "Unable to load stores.";
          setApiError(message);
          setStores([]);
          toast.error(message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadStores();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    getStoreStatuses()
      .then(setStatusOptions)
      .catch(() => setStatusOptions([]));
  }, []);

  return (
    <section className="admin-page">
      <header className="admin-page__header">
        <h1>Stores</h1>
        <p>Review all operational stores.</p>
        {loading && <p className="application-list__feedback">Loading stores...</p>}
        {!!apiError && <p className="application-list__feedback application-list__feedback--error">{apiError}</p>}
      </header>

      <AdminMenu />

      <div className="admin-table-wrap admin-surface">
        <table className="application-table stores-table">
          <thead>
            <tr>
              <th>Store Name</th>
              <th>Address</th>
              <th>Region</th>
              <th>Area (m2)</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Status</th>
              <th>Created At</th>
            </tr>
          </thead>
          <tbody>
            {stores.map((store) => (
              <tr key={store.id || store.code} className="application-table__row">
                <td>
                  <div className="stores-table__primary">{store.name}</div>
                  <div className="stores-table__secondary">{store.code || store.id}</div>
                </td>
                <td>
                  <div>{store.addressLine}</div>
                  <div className="stores-table__secondary">{store.city}</div>
                </td>
                <td>{store.region}</td>
                <td>{fmtArea(store.area)}</td>
                <td>{store.phone}</td>
                <td>{store.email}</td>
                <td>
                  <StatusBadge status={getStatusLabel(store.status, statusOptions)} />
                </td>
                <td>{fmtDate(store.createdAt)}</td>
              </tr>
            ))}

            {!loading && stores.length === 0 && (
              <tr>
                <td colSpan={8} style={{ textAlign: "center", padding: "24px", color: "var(--text-secondary)" }}>
                  No stores found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
