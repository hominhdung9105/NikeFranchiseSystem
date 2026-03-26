import { useEffect, useState } from "react";
import { toast } from "sonner";
import AdminMenu from "../components/adminMenu/AdminMenu";
import Pagination from "@/shared/components/molecules/pagination/Pagination";
import { getAdminInventory } from "../api/adminOperationsApi.js";
import "./AdminInventoryPage.css";
import "./AdminShared.css";

const PAGE_SIZE = 20;

const formatDate = (value) => {
  if (!value) return "-";
  return String(value).replace("T", " ").slice(0, 19);
};

const shorten = (value = "") => {
  const text = String(value || "");
  if (!text) return "-";
  return text.length > 12 ? `${text.slice(0, 8)}...${text.slice(-4)}` : text;
};

const AdminInventoryPage = () => {
  const [list, setList] = useState([]);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [pagination, setPagination] = useState({
    totalPages: 1,
    totalCount: 0,
    hasNext: false,
    hasPrevious: false,
  });

  useEffect(() => {
    setPage(1);
  }, [search]);

  useEffect(() => {
    let cancelled = false;

    const loadInventory = async () => {
      try {
        setLoading(true);
        setApiError("");

        const effectiveSearch = search.trim();
        const response = await getAdminInventory({
          page: effectiveSearch ? 1 : page,
          pageSize: effectiveSearch ? 100 : PAGE_SIZE,
        });

        let items = Array.isArray(response.items) ? response.items : [];
        if (effectiveSearch) {
          const keyword = effectiveSearch.toLowerCase();
          items = items.filter(
            (item) =>
              String(item.id).toLowerCase().includes(keyword) ||
              String(item.storeId).toLowerCase().includes(keyword) ||
              String(item.productVariantId).toLowerCase().includes(keyword),
          );
        }

        if (!cancelled) {
          setList(items);
          setPagination({
            totalPages: effectiveSearch ? 1 : response.totalPages || 1,
            totalCount: effectiveSearch ? items.length : response.totalCount || items.length,
            hasNext: effectiveSearch ? false : Boolean(response.hasNext),
            hasPrevious: effectiveSearch ? false : Boolean(response.hasPrevious),
          });
        }
      } catch (error) {
        if (!cancelled) {
          const message = error.message || "Unable to load inventory.";
          setApiError(message);
          setList([]);
          toast.error(message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadInventory();
    return () => {
      cancelled = true;
    };
  }, [search, page]);

  return (
    <section className="admin-page">
      <header className="admin-page__header">
        <h1>Inventory Management</h1>
        <p>Review stock inventory across stores.</p>
        {loading && <p className="application-list__feedback">Loading inventory...</p>}
        {!!apiError && (
          <p className="application-list__feedback application-list__feedback--error">{apiError}</p>
        )}
      </header>

      <AdminMenu />

      <div className="filters">
        <input
          type="search"
          placeholder="Search by inventory, store, or variant ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="admin-table-wrap admin-surface">
        <table className="application-table">
          <thead>
            <tr>
              <th>Inventory ID</th>
              <th>Store ID</th>
              <th>Variant ID</th>
              <th>Quantity</th>
              <th>Low Stock Threshold</th>
              <th>Updated At</th>
            </tr>
          </thead>
          <tbody>
            {list.map((item) => (
              <tr
                key={item.id}
                className="application-table__row"
                onClick={() => setSelected(item)}
              >
                <td>{shorten(item.id)}</td>
                <td>{shorten(item.storeId)}</td>
                <td>{shorten(item.productVariantId)}</td>
                <td>{item.quantity}</td>
                <td>{item.lowStockThreshold}</td>
                <td>{formatDate(item.updatedAt)}</td>
              </tr>
            ))}

            {!loading && list.length === 0 && (
              <tr>
                <td colSpan="6" style={{ textAlign: "center", padding: "18px" }}>
                  No inventory found.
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
        onPageChange={setPage}
      />

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Inventory Detail</h2>

            <div className="inventory-detail">
              <p><strong>Inventory ID:</strong> {selected.id}</p>
              <p><strong>Store ID:</strong> {selected.storeId}</p>
              <p><strong>Product Variant ID:</strong> {selected.productVariantId}</p>
              <p><strong>Quantity:</strong> {selected.quantity}</p>
              <p><strong>Low Stock Threshold:</strong> {selected.lowStockThreshold}</p>
              <p><strong>Updated At:</strong> {formatDate(selected.updatedAt)}</p>
            </div>

            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setSelected(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default AdminInventoryPage;
