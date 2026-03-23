import { useEffect, useState } from "react";
import { getFranchiseeDashboard } from "../../api/dashboard";
import FranchiseeShell from "../../components/FranchiseeShell";

const formatVND = (n) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(Number(n));

const defaultStats = {
  totalRevenue: 0,
  royaltyFeeThisMonth: 0,
  netRevenue: 0,
  activeStoresCount: 0,
  poPendingCount: 0,
};

const FranchiseeDashboardPage = () => {
  const [stats, setStats] = useState(defaultStats);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    getFranchiseeDashboard()
      .then((data) => {
        if (cancelled) return;
        setStats({
          totalRevenue: data.totalRevenue ?? data.grossRevenue ?? 0,
          royaltyFeeThisMonth: data.royaltyFeeThisMonth ?? data.totalRoyaltyFee ?? 0,
          netRevenue: data.netRevenue ?? (data.totalRevenue - (data.royaltyFeeThisMonth ?? 0)),
          activeStoresCount: data.activeStoresCount ?? data.operationalStoresCount ?? 0,
          poPendingCount: data.poPendingCount ?? data.pendingPurchaseOrdersCount ?? 0,
        });
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Không tải được dashboard.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  return (
    <FranchiseeShell
      title="Franchisee Dashboard"
      subtitle="Tổng quan doanh thu, royalty và hoạt động kinh doanh"
    >
      {loading ? <div className="franchisee-feedback">Đang tải dữ liệu dashboard...</div> : null}
      {error ? <div className="franchisee-feedback franchisee-feedback--error">{error}</div> : null}

      {!loading && !error ? (
        <section className="franchisee-card">
          <h2>Tổng quan chính</h2>
          <div className="franchisee-kpi-grid">
            <article className="franchisee-kpi">
              <p className="franchisee-kpi__label">Tổng doanh thu</p>
              <p className="franchisee-kpi__value">{formatVND(stats.totalRevenue)}</p>
            </article>
            <article className="franchisee-kpi">
              <p className="franchisee-kpi__label">Royalty tháng này</p>
              <p className="franchisee-kpi__value">{formatVND(stats.royaltyFeeThisMonth)}</p>
            </article>
            <article className="franchisee-kpi">
              <p className="franchisee-kpi__label">Doanh thu thuần</p>
              <p className="franchisee-kpi__value">{formatVND(stats.netRevenue)}</p>
            </article>
            <article className="franchisee-kpi">
              <p className="franchisee-kpi__label">Store hoạt động</p>
              <p className="franchisee-kpi__value">{stats.activeStoresCount}</p>
            </article>
            <article className="franchisee-kpi">
              <p className="franchisee-kpi__label">PO chờ duyệt</p>
              <p className="franchisee-kpi__value">{stats.poPendingCount}</p>
            </article>
          </div>
        </section>
      ) : null}
    </FranchiseeShell>
  );
};

export default FranchiseeDashboardPage;
