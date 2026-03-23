import { useEffect, useState } from "react";
import FranchiseeShell from "../../components/FranchiseeShell";
import { getFranchiseePurchaseOrders } from "../../api/franchisee";

const fmtDate = (value) => {
  if (!value) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
};

const FranchiseePurchaseOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      setLoading(true);
      setError("");
      try {
        const list = await getFranchiseePurchaseOrders();
        if (!cancelled) setOrders(Array.isArray(list) ? list : []);
      } catch (apiError) {
        if (!cancelled) {
          setError(apiError.message || "Không tải được purchase orders.");
          setOrders([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadData();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <FranchiseeShell
      title="Purchase Orders"
      subtitle="Theo dõi toàn bộ đơn nhập hàng từ endpoint GET /api/franchisee/purchase-orders"
    >
      <section className="franchisee-card">
        <h2>Danh sách PO</h2>
        {loading ? <div className="franchisee-feedback">Đang tải dữ liệu...</div> : null}
        {error ? <div className="franchisee-feedback franchisee-feedback--error">{error}</div> : null}

        {!loading && !error ? (
          <div className="franchisee-table-wrap">
            <table className="franchisee-table">
              <thead>
                <tr>
                  <th>Mã PO</th>
                  <th>Store</th>
                  <th>Trạng thái</th>
                  <th>Ngày tạo</th>
                  <th>Số dòng SP</th>
                  <th>Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={6}>Chưa có purchase order.</td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order.id || order.code}>
                      <td>{order.code || order.purchaseOrderCode || "—"}</td>
                      <td>{order.storeName || order.store?.name || "—"}</td>
                      <td>{order.status || "—"}</td>
                      <td>{fmtDate(order.createdAt || order.createdDate)}</td>
                      <td>{Array.isArray(order.items) ? order.items.length : (order.itemCount ?? "—")}</td>
                      <td>{order.note || "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </FranchiseeShell>
  );
};

export default FranchiseePurchaseOrdersPage;
