import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { getStoreStatuses } from "@/shared/api/statuses.js";
import Pagination from "@/shared/components/molecules/pagination/Pagination";
import AdminMenu from "../../components/adminMenu/AdminMenu";
import StatusBadge from "../../components/statusBadge/StatusBadge";
import { getAdminStoreInventory, getAdminStores } from "../../api/adminStores.js";
import "../AdminShared.css";
import "./StoresPage.css";

const PAGE_SIZE = 20;

const PAGE_MODE = {
  STORE_LIST: "store-list",
  INVENTORY_DETAIL: "inventory-detail",
};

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

const groupInventoryItems = (items = []) => {
  const groups = new Map();

  (Array.isArray(items) ? items : []).forEach((item) => {
    const key = item.productId || `${item.productName || "Unknown product"}::${item.storeId || ""}`;
    const existing = groups.get(key);

    if (existing) {
      existing.variants.push(item);
      existing.totalQuantity += Number(item.quantity || 0);
      existing.lowStockCount += item.isLowStock ? 1 : 0;
      existing.updatedAt = existing.updatedAt && item.updatedAt
        ? (new Date(existing.updatedAt) > new Date(item.updatedAt) ? existing.updatedAt : item.updatedAt)
        : existing.updatedAt || item.updatedAt || null;
      return;
    }

    groups.set(key, {
      key,
      productName: item.productName || "Unknown product",
      totalQuantity: Number(item.quantity || 0),
      lowStockCount: item.isLowStock ? 1 : 0,
      updatedAt: item.updatedAt || null,
      variants: [item],
    });
  });

  return Array.from(groups.values());
};

export default function StoresPage() {
  const [stores, setStores] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [pageMode, setPageMode] = useState(PAGE_MODE.STORE_LIST);
  const [selectedStore, setSelectedStore] = useState(null);
  const [inventoryList, setInventoryList] = useState([]);
  const [inventoryPage, setInventoryPage] = useState(1);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [inventoryError, setInventoryError] = useState("");
  const [expandedProducts, setExpandedProducts] = useState({});
  const [inventoryPagination, setInventoryPagination] = useState({
    totalPages: 1,
    totalCount: 0,
    hasNext: false,
    hasPrevious: false,
  });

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

  useEffect(() => {
    if (pageMode !== PAGE_MODE.INVENTORY_DETAIL || !selectedStore?.id) {
      setInventoryList([]);
      setInventoryError("");
      return;
    }

    let cancelled = false;

    const loadStoreInventory = async () => {
      try {
        setInventoryLoading(true);
        setInventoryError("");
        const response = await getAdminStoreInventory(selectedStore.id, {
          page: inventoryPage,
          pageSize: PAGE_SIZE,
        });

        if (!cancelled) {
          setInventoryList(Array.isArray(response.items) ? response.items : []);
          setInventoryPagination({
            totalPages: response.totalPages || 1,
            totalCount: response.totalCount || 0,
            hasNext: Boolean(response.hasNext),
            hasPrevious: Boolean(response.hasPrevious),
          });
        }
      } catch (error) {
        if (!cancelled) {
          const message = error.message || "Unable to load store inventory.";
          setInventoryError(message);
          setInventoryList([]);
          toast.error(message);
        }
      } finally {
        if (!cancelled) setInventoryLoading(false);
      }
    };

    loadStoreInventory();

    return () => {
      cancelled = true;
    };
  }, [inventoryPage, pageMode, selectedStore]);

  const groupedInventory = useMemo(() => groupInventoryItems(inventoryList), [inventoryList]);

  const toggleProductGroup = (groupKey) => {
    setExpandedProducts((current) => ({
      ...current,
      [groupKey]: !current[groupKey],
    }));
  };

  const openStoreInventory = (store) => {
    setSelectedStore(store);
    setInventoryPage(1);
    setInventoryError("");
    setExpandedProducts({});
    setPageMode(PAGE_MODE.INVENTORY_DETAIL);
  };

  const backToStores = () => {
    setPageMode(PAGE_MODE.STORE_LIST);
    setSelectedStore(null);
    setInventoryList([]);
    setInventoryPage(1);
    setInventoryError("");
    setExpandedProducts({});
  };

  return (
    <section className="admin-page">
      <header className="admin-page__header">
        <h1>Stores</h1>
        <p>Review all operational stores.</p>
        {!!apiError && <p className="application-list__feedback application-list__feedback--error">{apiError}</p>}
      </header>

      <AdminMenu />

      {pageMode === PAGE_MODE.STORE_LIST ? (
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
                <tr
                  key={store.id || store.code}
                  className="application-table__row stores-table__row"
                  onClick={() => openStoreInventory(store)}
                >
                  <td>
                    <div className="stores-table__primary">{store.name}</div>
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
      ) : (
        <section className="admin-surface stores-inventory">
          <div className="stores-inventory__toolbar">
            <button type="button" className="stores-inventory__back" onClick={backToStores}>
              Back
            </button>

            <div>
              <h2 className="stores-inventory__title">
                Inventory - {selectedStore?.name || "-"}
              </h2>
              <p className="stores-inventory__subtitle">
                Review current stock and low-stock thresholds for this store.
              </p>
            </div>
          </div>

          {inventoryError ? (
            <p className="application-list__feedback application-list__feedback--error">{inventoryError}</p>
          ) : null}

          <div className="stores-inventory__list">
            {groupedInventory.map((group) => {
              const isExpanded = Boolean(expandedProducts[group.key]);

              return (
                <article key={group.key} className="stores-inventory__card">
                  <button
                    type="button"
                    className="stores-inventory__card-header"
                    onClick={() => toggleProductGroup(group.key)}
                  >
                    <div className="stores-inventory__card-main">
                      <span className="stores-inventory__card-title">{group.productName}</span>
                      <span className="stores-inventory__card-subtitle">
                        {group.lowStockCount > 0
                          ? `${group.lowStockCount} variant${group.lowStockCount > 1 ? "s" : ""} below threshold`
                          : "All variants are healthy"}
                      </span>
                    </div>

                    <div className="stores-inventory__card-stats">
                      <span className="stores-inventory__stat-pill">{group.variants.length} variants</span>
                      <span className="stores-inventory__stat-pill">{group.totalQuantity} units</span>
                      <span className="stores-inventory__stat-pill">Updated {fmtDate(group.updatedAt)}</span>
                      <span className="stores-inventory__expand-pill">{isExpanded ? "Hide" : "Show"}</span>
                    </div>
                  </button>

                  {isExpanded ? (
                    <div className="stores-inventory__variants">
                      <div className="stores-inventory__variant-head stores-inventory__variant-grid">
                        <span>Variant</span>
                        <span>SKU</span>
                        <span>Quantity</span>
                        <span>Threshold</span>
                        <span>Status</span>
                        <span>Updated</span>
                      </div>

                      {group.variants.map((item) => (
                        <div
                          key={item.id || item.productVariantId}
                          className={`stores-inventory__variant-grid stores-inventory__variant-row ${item.isLowStock ? "stores-inventory__variant-row--low" : ""}`}
                        >
                          <div>
                            <div className="stores-inventory__variant-name">{item.color || "Default"}</div>
                            <div className="stores-inventory__variant-sub">Size {item.size || "-"} / Threshold {item.lowStockThreshold}</div>
                          </div>
                          <span>{item.sku || "-"}</span>
                          <span>{item.quantity}</span>
                          <span>{item.lowStockThreshold}</span>
                          <span
                            className={`stores-table__inventory-status ${
                              item.isLowStock
                                ? "stores-table__inventory-status--low"
                                : "stores-table__inventory-status--healthy"
                            }`}
                          >
                            {item.isLowStock ? "Low stock" : "Healthy"}
                          </span>
                          <span>{fmtDate(item.updatedAt)}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </article>
              );
            })}

            {!inventoryLoading && groupedInventory.length === 0 ? (
              <div className="stores-inventory__empty">No inventory found for this store.</div>
            ) : null}
          </div>

          <Pagination
            page={inventoryPage}
            totalPages={inventoryPagination.totalPages}
            totalCount={inventoryPagination.totalCount}
            hasPrevious={inventoryPagination.hasPrevious}
            hasNext={inventoryPagination.hasNext}
            onPageChange={setInventoryPage}
          />
        </section>
      )}
    </section>
  );
}





