import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getPurchaseOrderStatuses } from "@/shared/api/statuses.js";
import AdminMenu from "../components/adminMenu/AdminMenu";
import StatusBadge from "../components/statusBadge/StatusBadge";
import Pagination from "@/shared/components/molecules/pagination/Pagination";
import {
  approveAdminPurchaseOrder,
  getAdminPurchaseOrderById,
  getAdminPurchaseOrders,
  rejectAdminPurchaseOrder,
  shipAdminPurchaseOrder,
} from "../api/adminOperationsApi.js";
import "./ApplicationListPage/ApplicationListPage.css";
import "./AdminPurchaseOrdersPage.css";
import "./AdminShared.css";

const PAGE_SIZE = 20;

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Number(value) || 0);

const formatDate = (value) => {
  if (!value) return "-";
  return String(value).slice(0, 10);
};

const shortId = (value = "") => {
  const text = String(value || "");
  if (!text) return "-";
  return text.length > 12 ? `${text.slice(0, 8)}...${text.slice(-4)}` : text;
};

const getStatusLabel = (status, options = []) =>
  options.find(
    (item) =>
      item.value === String(status || "") ||
      item.name === String(status || "") ||
      (Number.isFinite(Number(status)) && item.id === Number(status))
  )?.label || status || "Unknown";

const canShipPurchaseOrder = (purchaseOrder) => {
  if (!purchaseOrder) return false;

  return Number(purchaseOrder.statusId) === 10 || String(purchaseOrder.status || "").trim() === "Paid";
};

const AdminPurchaseOrdersPage = () => {
  const [poList, setPoList] = useState([]);
  const [selectedPO, setSelectedPO] = useState(null);
  const [statusOptions, setStatusOptions] = useState([]);
  const [status, setStatus] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [pagination, setPagination] = useState({
    totalPages: 1,
    totalCount: 0,
    hasNext: false,
    hasPrevious: false,
  });

  const loadPurchaseOrders = async () => {
    try {
      setLoading(true);
      setApiError("");
      const response = await getAdminPurchaseOrders({
        status,
        page,
        pageSize: PAGE_SIZE,
        searchTerm: search,
      });

      setPoList(Array.isArray(response.items) ? response.items : []);
      setPagination({
        totalPages: response.totalPages || 1,
        totalCount: response.totalCount || 0,
        hasNext: Boolean(response.hasNext),
        hasPrevious: Boolean(response.hasPrevious),
      });
    } catch (error) {
      const message = error.message || "Unable to load purchase orders.";
      setApiError(message);
      setPoList([]);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
  }, [status, search]);

  useEffect(() => {
    getPurchaseOrderStatuses()
      .then(setStatusOptions)
      .catch(() => setStatusOptions([]));
  }, []);

  useEffect(() => {
    loadPurchaseOrders();
  }, [status, search, page]);

  const handleOpenDetail = async (poId) => {
    try {
      setDetailLoading(true);
      const detail = await getAdminPurchaseOrderById(poId);
      setSelectedPO(detail);
    } catch (error) {
      toast.error(error.message || "Unable to load purchase order detail.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!selectedPO) return;

    try {
      await approveAdminPurchaseOrder(selectedPO.id, selectedPO);
      toast.success("Purchase order approved successfully.");
      const refreshed = await getAdminPurchaseOrderById(selectedPO.id);
      setSelectedPO(refreshed);
      await loadPurchaseOrders();
    } catch (error) {
      toast.error(error.message || "Unable to approve purchase order.");
    }
  };

  const handleReject = async () => {
    if (!selectedPO) return;

    const rejectReason = window.prompt("Enter reject reason", selectedPO.rejectReason || "Rejected by admin");
    if (rejectReason === null) return;

    try {
      await rejectAdminPurchaseOrder(selectedPO.id, rejectReason || "Rejected by admin");
      toast.success("Purchase order rejected successfully.");
      const refreshed = await getAdminPurchaseOrderById(selectedPO.id);
      setSelectedPO(refreshed);
      await loadPurchaseOrders();
    } catch (error) {
      toast.error(error.message || "Unable to reject purchase order.");
    }
  };

  const handleShip = async () => {
    if (!selectedPO) return;

    try {
      await shipAdminPurchaseOrder(selectedPO.id);
      toast.success("Purchase order shipped successfully.");
      const refreshed = await getAdminPurchaseOrderById(selectedPO.id);
      setSelectedPO(refreshed);
      await loadPurchaseOrders();
    } catch (error) {
      toast.error(error.message || "Unable to ship purchase order.");
    }
  };

  return (
    <section className="admin-page">
      <header className="admin-page__header">
        <h1>Purchase Order Management</h1>
        <p>Review and manage all purchase orders from franchisees.</p>
        {!!apiError && <p className="admin-po__feedback admin-po__feedback--error">{apiError}</p>}
      </header>

      <AdminMenu />

      <div className="filters admin-po__filters">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="All">Status: All</option>
          {statusOptions.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <input
          type="search"
          placeholder="Search by PO code or store name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="admin-table-wrap admin-surface">
        <table className="application-table admin-po__table">
          <thead>
            <tr>
              <th>PO Code</th>
              <th>Store Name</th>
              <th>Date</th>
              <th>Status</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {poList.map((po) => (
              <tr
                key={po.id}
                className="application-table__row admin-po__row"
                onClick={() => handleOpenDetail(po.id)}
              >
                <td>{po.code}</td>
                <td>{po.storeName || "-"}</td>
                <td>{formatDate(po.createdAt)}</td>
                <td>
                  <StatusBadge status={getStatusLabel(po.status, statusOptions)} />
                </td>
                <td>${formatCurrency(po.totalAmount)}</td>
              </tr>
            ))}

            {!loading && poList.length === 0 && (
              <tr>
                <td colSpan="6" style={{ textAlign: "center", padding: "18px" }}>
                  No purchase orders found.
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
        loading={loading}
        onPageChange={setPage}
      />

      {selectedPO && (
        <div
          className="admin-po__modal-overlay"
          onClick={() => setSelectedPO(null)}
        >
          <div
            className="admin-po__modal"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>PO Detail: {selectedPO.code}</h2>

            {!detailLoading ? (
              <>
                <p><strong>Store Name:</strong> {selectedPO.storeName || "-"}</p>
                <p><strong>Date:</strong> {formatDate(selectedPO.createdAt)}</p>
                <p>
                  <strong>Status:</strong>{" "}
                  <StatusBadge status={getStatusLabel(selectedPO.status, statusOptions)} />
                </p>
                <p><strong>Total:</strong> ${formatCurrency(selectedPO.totalAmount)}</p>
                {!!selectedPO.note && <p><strong>Note:</strong> {selectedPO.note}</p>}
                {!!selectedPO.adminReviewNote && <p><strong>Admin Review Note:</strong> {selectedPO.adminReviewNote}</p>}
                {!!selectedPO.rejectReason && <p><strong>Reject Reason:</strong> {selectedPO.rejectReason}</p>}

                <table className="admin-po__items-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>SKU</th>
                      <th>Requested</th>
                      <th>Approved</th>
                      <th>Received</th>
                      <th>Unit Price</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedPO.items.map((item) => (
                      <tr key={item.id}>
                        <td>{item.productName}</td>
                        <td>{item.sku}</td>
                        <td>{item.requestedQuantity}</td>
                        <td>{item.approvedQuantity ?? "-"}</td>
                        <td>{item.receivedQuantity ?? "-"}</td>
                        <td>${formatCurrency(item.unitPrice)}</td>
                        <td>${formatCurrency(item.totalPrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            ) : null}

            <div className="admin-po__actions">
              {selectedPO.status === "Submitted" && (
                <>
                  <button
                    className="admin-po__btn admin-po__btn--approve"
                    onClick={handleApprove}
                  >
                    Approve
                  </button>

                  <button
                    className="admin-po__btn admin-po__btn--reject"
                    onClick={handleReject}
                  >
                    Reject
                  </button>
                </>
              )}

              {canShipPurchaseOrder(selectedPO) && (
                <button
                  className="admin-po__btn admin-po__btn--deliver"
                  onClick={handleShip}
                >
                  Mark Shipped
                </button>
              )}

              <button
                className="admin-po__btn admin-po__btn--cancel"
                onClick={() => setSelectedPO(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default AdminPurchaseOrdersPage;
