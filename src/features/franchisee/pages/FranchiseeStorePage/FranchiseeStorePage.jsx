import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Store,
  Users,
  ShoppingCart,
  FileText,
  BarChart3,
  ChevronDown,
  ChevronRight,
  Plus,
  X,
  Package,
  AlertTriangle,
  CheckCircle2,
  Clock,
  XCircle,
  Trash2,
  Eye,
  Truck,
} from "lucide-react";
import {
  getFranchiseeStores,
  getStoreInventory,
  getProducts,
  getPurchaseOrders,
  createPurchaseOrder,
} from "../../api/stores.js";
import "./FranchiseeStorePage.css";

// ── Helpers ───────────────────────────────────────────────────────────────────

const fmtDate = (iso) => {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  }).format(new Date(iso));
};

// Maps Task 3.7/3.8 PO statuses → display
// Submitted | Approved | Rejected | Shipped | Delivered
const STATUS_META = {
  Submitted: { label: "Chờ duyệt",       icon: Clock,        cls: "status--pending"   },
  Approved:  { label: "Đã duyệt",         icon: CheckCircle2, cls: "status--approved"  },
  Rejected:  { label: "Từ chối",          icon: XCircle,      cls: "status--rejected"  },
  Shipped:   { label: "Đang giao hàng",   icon: Truck,        cls: "status--shipped"   },
  Delivered: { label: "Đã nhận hàng",     icon: CheckCircle2, cls: "status--delivered" },
};

function StatusBadge({ status }) {
  const meta = STATUS_META[status] ?? { label: status, icon: Clock, cls: "status--pending" };
  const Icon = meta.icon;
  return (
    <span className={`store-status-badge ${meta.cls}`}>
      <Icon size={13} /> {meta.label}
    </span>
  );
}

// ── Store Card — lazy-loads inventory on expand (Task 4.8) ────────────────────

function StoreCard({ store, onCreateRequest }) {
  const [open, setOpen] = useState(false);
  const [inventory, setInventory] = useState(null);   // null = not loaded yet
  const [loadingInv, setLoadingInv] = useState(false);
  const [invError, setInvError] = useState(null);

  const handleToggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && inventory === null) {
      setLoadingInv(true);
      setInvError(null);
      try {
        const data = await getStoreInventory(store.id);
        setInventory(data);
      } catch (err) {
        setInvError(err.message || "Không tải được tồn kho.");
      } finally {
        setLoadingInv(false);
      }
    }
  };

  const lowCount = inventory ? inventory.filter((i) => i.isLowStock).length : 0;

  return (
    <div className="store-card">
      <div className="store-card__header" onClick={handleToggle}>
        <div className="store-card__header-left">
          <Store size={18} className="store-card__icon" />
          <div>
            <p className="store-card__name">{store.name}</p>
            <p className="store-card__address">{store.addressLine}</p>
          </div>
        </div>
        <div className="store-card__header-right">
          {lowCount > 0 && (
            <span className="store-card__low-badge">
              <AlertTriangle size={13} /> {lowCount} sắp hết
            </span>
          )}
          <button
            className="store-btn store-btn--primary store-btn--sm"
            onClick={(e) => { e.stopPropagation(); onCreateRequest(store); }}
          >
            <Plus size={14} /> Tạo Purchase Order
          </button>
          {open ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
        </div>
      </div>

      {open && (
        <div className="store-card__body">
          {loadingInv ? (
            <p className="store-loading inv-loading">Đang tải tồn kho...</p>
          ) : invError ? (
            <p className="store-error inv-error"><AlertTriangle size={14} /> {invError}</p>
          ) : !inventory || inventory.length === 0 ? (
            <p className="store-empty">Chưa có dữ liệu tồn kho.</p>
          ) : (
            // Task 4.8 response fields: productName, sku, color, size,
            //                           quantity, lowStockThreshold, isLowStock
            <table className="inventory-table">
              <thead>
                <tr>
                  <th>Sản phẩm</th>
                  <th>SKU</th>
                  <th>Màu</th>
                  <th>Size</th>
                  <th className="num">Tồn kho</th>
                  <th className="num">Ngưỡng tối thiểu</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {inventory.map((item, idx) => (
                  <tr key={`${item.sku}-${idx}`} className={item.isLowStock ? "inventory-row--low" : ""}>
                    <td className="inventory-cell--name">{item.productName}</td>
                    <td className="inventory-cell--sku">{item.sku}</td>
                    <td>{item.color}</td>
                    <td>{item.size}</td>
                    <td className="num">
                      <span className={item.isLowStock ? "qty--low" : "qty--ok"}>
                        {item.quantity}
                      </span>
                    </td>
                    <td className="num">{item.lowStockThreshold}</td>
                    <td>
                      {item.isLowStock
                        ? <span className="inv-badge inv-badge--low"><AlertTriangle size={12} /> Sắp hết</span>
                        : <span className="inv-badge inv-badge--ok"><CheckCircle2 size={12} /> Đủ hàng</span>
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

// ── Create Purchase Order Modal (Task 3.7) ────────────────────────────────────
// Body: { storeId, note, items: [{ productVariantId, requestedQuantity }] }

function CreateRequestModal({ store, onClose, onSubmit }) {
  const [items, setItems] = useState([{ productVariantId: "", requestedQuantity: 1 }]);
  const [note, setNote] = useState("");
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    getProducts({ pageSize: 100 })
      .then(setProducts)
      .catch(() => setProducts([]))
      .finally(() => setLoadingProducts(false));
  }, []);

  const addLine = () =>
    setItems((prev) => [...prev, { productVariantId: "", requestedQuantity: 1 }]);
  const removeLine = (idx) =>
    setItems((prev) => prev.filter((_, i) => i !== idx));
  const updateLine = (idx, field, value) =>
    setItems((prev) => prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item)));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    const valid = items.filter((i) => i.productVariantId && Number(i.requestedQuantity) > 0);
    if (!valid.length) {
      setError("Vui lòng chọn ít nhất một sản phẩm với số lượng hợp lệ.");
      return;
    }
    setSubmitting(true);
    try {
      // Build payload matching Task 3.7 body
      const payload = valid.map((i) => {
        const prod = products.find((p) => p.productVariantId === i.productVariantId);
        return {
          productVariantId: i.productVariantId,
          requestedQuantity: Number(i.requestedQuantity),
          // Extra fields kept for mock display only — real API derives these server-side
          productName: prod?.productName ?? "",
          sku: prod?.sku ?? "",
        };
      });
      await onSubmit({ storeId: store.id, note, items: payload });
      onClose();
    } catch (err) {
      setError(err.message || "Gửi yêu cầu thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box modal-box--lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title"><Package size={20} /> Tạo Purchase Order</h2>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="modal-meta">
          <span><Store size={14} /> {store.name}</span>
          <span className="modal-meta__admin">Gửi đến HQ Admin</span>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          {loadingProducts ? (
            <p className="store-loading">Đang tải danh sách sản phẩm...</p>
          ) : (
            <div className="req-items-list">
              {items.map((item, idx) => (
                <div key={idx} className="req-item-row">
                  <select
                    className="req-select"
                    value={item.productVariantId}
                    onChange={(e) => updateLine(idx, "productVariantId", e.target.value)}
                    required
                  >
                    <option value="">-- Chọn sản phẩm --</option>
                    {products.map((p) => (
                      <option key={p.productVariantId} value={p.productVariantId}>
                        {p.productName} — {p.color} {p.size} ({p.sku})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    className="req-qty-input"
                    value={item.requestedQuantity}
                    onChange={(e) => updateLine(idx, "requestedQuantity", e.target.value)}
                    placeholder="SL"
                  />
                  {items.length > 1 && (
                    <button type="button" className="req-remove-btn" onClick={() => removeLine(idx)}>
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            className="store-btn store-btn--ghost store-btn--sm add-line-btn"
            onClick={addLine}
            disabled={loadingProducts}
          >
            <Plus size={14} /> Thêm sản phẩm
          </button>

          <textarea
            className="req-note-input"
            placeholder="Ghi chú (không bắt buộc)..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
          />

          {error && <p className="req-error"><AlertTriangle size={14} /> {error}</p>}

          <div className="modal-footer">
            <button type="button" className="store-btn store-btn--ghost" onClick={onClose}>Hủy</button>
            <button type="submit" className="store-btn store-btn--primary" disabled={submitting || loadingProducts}>
              {submitting ? "Đang gửi..." : "Gửi PO"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── PO Detail Modal (Task 3.8) ────────────────────────────────────────────────
// Item fields: purchaseOrderItemId, productName, sku,
//              requestedQuantity, approvedQuantity, receivedQuantity
// PO fields: code, storeName, status, note, rejectReason, createdAt

function RequestDetailModal({ po, onClose }) {
  const showApproved  = po.status === "Approved" || po.status === "Shipped" || po.status === "Delivered";
  const showReceived  = po.status === "Delivered";

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box modal-box--lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title"><Package size={20} /> Chi tiết Purchase Order</h2>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="modal-body req-detail">
          <div className="req-detail__top">
            <div className="req-detail__info">
              <p><span className="req-detail__label">Mã PO:</span> <strong>{po.code}</strong></p>
              {po.storeName && <p><span className="req-detail__label">Cửa hàng:</span> {po.storeName}</p>}
              <p><span className="req-detail__label">Ngày tạo:</span> {fmtDate(po.createdAt)}</p>
              {po.note && <p><span className="req-detail__label">Ghi chú:</span> {po.note}</p>}
            </div>
            <StatusBadge status={po.status} />
          </div>

          <h3 className="req-detail__section-title">Danh sách sản phẩm</h3>
          <table className="inventory-table req-detail__table">
            <thead>
              <tr>
                <th>Sản phẩm</th>
                <th>SKU</th>
                <th className="num">Yêu cầu</th>
                {showApproved && <th className="num">Duyệt</th>}
                {showReceived && <th className="num">Đã nhận</th>}
              </tr>
            </thead>
            <tbody>
              {po.items.map((item) => (
                <tr key={item.purchaseOrderItemId}>
                  <td className="inventory-cell--name">{item.productName}</td>
                  <td className="inventory-cell--sku">{item.sku}</td>
                  <td className="num">{item.requestedQuantity}</td>
                  {showApproved && (
                    <td className="num">
                      {item.approvedQuantity != null
                        ? <span className={item.approvedQuantity < item.requestedQuantity ? "qty--low" : "qty--ok"}>
                            {item.approvedQuantity}
                          </span>
                        : "—"
                      }
                    </td>
                  )}
                  {showReceived && (
                    <td className="num">
                      {item.receivedQuantity != null ? item.receivedQuantity : "—"}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>

          {/* Status-specific blocks */}
          {po.status === "Submitted" && (
            <div className="req-review-block req-review-block--pending">
              <Clock size={16} />
              <span>Purchase Order đang chờ HQ Admin xem xét và duyệt.</span>
            </div>
          )}

          {po.status === "Approved" && (
            <div className="req-review-block req-review-block--approved">
              <div className="req-review-block__header">
                <CheckCircle2 size={18} /> <strong>Đã được duyệt</strong>
              </div>
              <p className="req-review-block__note">
                HQ Admin đã duyệt đơn hàng. Hàng sẽ được chuẩn bị xuất kho.
              </p>
            </div>
          )}

          {po.status === "Rejected" && (
            <div className="req-review-block req-review-block--rejected">
              <div className="req-review-block__header">
                <XCircle size={18} /> <strong>Bị từ chối</strong>
              </div>
              {po.rejectReason && (
                <p className="req-review-block__note">"{po.rejectReason}"</p>
              )}
            </div>
          )}

          {po.status === "Shipped" && (
            <div className="req-review-block req-review-block--shipped">
              <Truck size={16} />
              <span>Hàng đang trên đường giao. Manager cần xác nhận khi nhận được.</span>
            </div>
          )}

          {po.status === "Delivered" && (
            <div className="req-review-block req-review-block--approved">
              <div className="req-review-block__header">
                <CheckCircle2 size={18} /> <strong>Đã nhận hàng</strong>
              </div>
              <p className="req-review-block__note">
                Manager đã xác nhận nhận hàng. Tồn kho được cập nhật tự động.
              </p>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="store-btn store-btn--primary" onClick={onClose}>Đóng</button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

const FranchiseeStorePage = () => {
  const [tab, setTab] = useState("inventory");
  const [stores, setStores] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [createModal, setCreateModal] = useState(null);
  const [detailModal, setDetailModal]   = useState(null);
  const [successMsg, setSuccessMsg]     = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Load stores (Task 3.4) and PO list (Task 3.8) in parallel
      // Products catalog (Task 4.9) is loaded lazily inside the create modal
      const [s, po] = await Promise.all([
        getFranchiseeStores(),
        getPurchaseOrders(),
      ]);
      setStores(s);
      setPurchaseOrders(po);
    } catch (err) {
      setError(err.message || "Không tải được dữ liệu.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSubmitPO = async (payload) => {
    const newPo = await createPurchaseOrder(payload);
    setPurchaseOrders((prev) => [newPo, ...prev]);
    setSuccessMsg(`Purchase Order ${newPo.code} đã được gửi thành công!`);
    setTimeout(() => setSuccessMsg(null), 4000);
    setTab("requests");
  };

  const pendingCount = purchaseOrders.filter((po) => po.status === "Submitted").length;

  return (
    <div className="franchisee-store-page">
      <header className="franchisee-dashboard__header">
        <h1 className="franchisee-dashboard__title">Quản lý Store</h1>
        <p className="franchisee-dashboard__subtitle">Xem tồn kho và quản lý Purchase Order</p>
      </header>

      <nav className="franchisee-dashboard__menu">
        <Link to="/franchisee/dashboard" className="franchisee-dashboard__nav-item">
          <BarChart3 size={20} /> Dashboard
        </Link>
        <Link to="/franchisee/stores" className="franchisee-dashboard__nav-item franchisee-dashboard__nav-item--active">
          <Store size={20} /> Store
        </Link>
        <Link to="/franchisee/nhan-su" className="franchisee-dashboard__nav-item">
          <Users size={20} /> Nhân sự
        </Link>
        <Link to="/franchisee/purchase-order" className="franchisee-dashboard__nav-item">
          <ShoppingCart size={20} /> Purchase Order
        </Link>
        <Link to="/franchisee/hop-dong" className="franchisee-dashboard__nav-item">
          <FileText size={20} /> Hợp đồng
        </Link>
        <Link to="/franchisee/bao-cao" className="franchisee-dashboard__nav-item">
          <BarChart3 size={20} /> Báo cáo
        </Link>
      </nav>

      {successMsg && (
        <div className="store-success-toast">
          <CheckCircle2 size={16} /> {successMsg}
        </div>
      )}

      <div className="store-tabs">
        <button
          className={`store-tab ${tab === "inventory" ? "store-tab--active" : ""}`}
          onClick={() => setTab("inventory")}
        >
          <Package size={16} /> Kho hàng
        </button>
        <button
          className={`store-tab ${tab === "requests" ? "store-tab--active" : ""}`}
          onClick={() => setTab("requests")}
        >
          <ShoppingCart size={16} /> Purchase Orders
          {pendingCount > 0 && (
            <span className="store-tab__badge">{pendingCount}</span>
          )}
        </button>
      </div>

      {loading ? (
        <div className="store-loading">Đang tải dữ liệu...</div>
      ) : error ? (
        <div className="store-error"><AlertTriangle size={16} /> {error}</div>
      ) : tab === "inventory" ? (
        <div className="stores-list">
          {stores.length === 0
            ? <p className="store-empty">Không có store nào.</p>
            : stores.map((store) => (
              <StoreCard key={store.id} store={store} onCreateRequest={setCreateModal} />
            ))
          }
        </div>
      ) : (
        <div className="requests-section">
          <div className="requests-section__header">
            <h2 className="requests-section__title">Danh sách Purchase Order</h2>
          </div>
          {purchaseOrders.length === 0
            ? <p className="store-empty">Chưa có Purchase Order nào.</p>
            : (
              <div className="requests-list">
                {purchaseOrders.map((po) => (
                  <div key={po.id} className="request-card" onClick={() => setDetailModal(po)}>
                    <div className="request-card__left">
                      <p className="request-card__code">{po.code}</p>
                      {po.storeName && (
                        <p className="request-card__store"><Store size={13} /> {po.storeName}</p>
                      )}
                      <p className="request-card__date">{fmtDate(po.createdAt)}</p>
                    </div>
                    <div className="request-card__middle">
                      <p className="request-card__items-preview">
                        {po.items.slice(0, 2).map((i) => i.productName).join(", ")}
                        {po.items.length > 2 && ` +${po.items.length - 2} sản phẩm`}
                      </p>
                      {po.note && <p className="request-card__note">"{po.note}"</p>}
                    </div>
                    <div className="request-card__right">
                      <StatusBadge status={po.status} />
                      <button className="store-btn store-btn--ghost store-btn--sm view-btn">
                        <Eye size={14} /> Chi tiết
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          }
        </div>
      )}

      {createModal && (
        <CreateRequestModal
          store={createModal}
          onClose={() => setCreateModal(null)}
          onSubmit={handleSubmitPO}
        />
      )}

      {detailModal && (
        <RequestDetailModal
          po={detailModal}
          onClose={() => setDetailModal(null)}
        />
      )}
    </div>
  );
};

export default FranchiseeStorePage;
