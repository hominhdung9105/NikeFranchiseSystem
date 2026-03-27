import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getFranchiseeDashboard } from "../../api/dashboard";
import FranchiseeShell from "../../components/FranchiseeShell";
import "./FranchiseeDashboardPage.css";

const MONTH_OPTIONS = [3, 6, 9, 12];

const formatAmount = (value) =>
  new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const defaultStats = {
  monthsBack: 6,
  totalRevenueThisMonth: 0,
  totalRoyaltyFeeThisMonth: 0,
  netProfitThisMonth: 0,
  activeStoreCount: 0,
  pendingPurchaseOrderCount: 0,
  monthlyRevenue: [],
  storeRevenues: [],
};

const FranchiseeDashboardPage = () => {
  const [stats, setStats] = useState(defaultStats);
  const [selectedMonths, setSelectedMonths] = useState(6);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    getFranchiseeDashboard({ months: selectedMonths })
      .then((data) => {
        if (cancelled) return;

        setStats({
          monthsBack: Number(data.monthsBack ?? selectedMonths),
          totalRevenueThisMonth: Number(data.totalRevenueThisMonth ?? data.totalRevenue ?? data.grossRevenue ?? 0),
          totalRoyaltyFeeThisMonth: Number(
            data.totalRoyaltyFeeThisMonth ?? data.royaltyFeeThisMonth ?? data.totalRoyaltyFee ?? 0
          ),
          netProfitThisMonth: Number(data.netProfitThisMonth ?? data.netRevenue ?? 0),
          activeStoreCount: Number(data.activeStoreCount ?? data.activeStoresCount ?? data.operationalStoresCount ?? 0),
          pendingPurchaseOrderCount: Number(
            data.pendingPurchaseOrderCount ?? data.poPendingCount ?? data.pendingPurchaseOrdersCount ?? 0
          ),
          monthlyRevenue: Array.isArray(data.monthlyRevenue) ? data.monthlyRevenue : [],
          storeRevenues: Array.isArray(data.storeRevenues) ? data.storeRevenues : [],
        });
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Unable to load dashboard.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedMonths]);

  const monthlyRevenueChartData = useMemo(
    () =>
      (stats.monthlyRevenue || []).map((item) => ({
        label: item.label || `Month ${item.month}`,
        totalRevenue: Number(item.totalRevenue || 0),
        totalRoyalty: Number(item.totalRoyalty || 0),
        netRevenue: Number(item.netRevenue || 0),
      })),
    [stats.monthlyRevenue]
  );

  const storeRevenueChartData = useMemo(
    () =>
      (stats.storeRevenues || []).map((item) => ({
        name: item.storeName || item.storeId || "Unnamed store",
        totalRevenue: Number(item.totalRevenue || 0),
        netRevenue: Number(item.netRevenue || 0),
      })),
    [stats.storeRevenues]
  );

  return (
    <FranchiseeShell
      title="Franchisee Dashboard"
      subtitle={`Overview of revenue, royalty, stores, and purchase orders over the last ${stats.monthsBack} months.`}
    >
      {loading ? <div className="franchisee-feedback">Loading dashboard data...</div> : null}
      {error ? <div className="franchisee-feedback franchisee-feedback--error">{error}</div> : null}

      {!loading && !error ? (
        <div className="franchisee-dashboard-page">
          <section className="franchisee-card">
            <div className="franchisee-dashboard-page__section-head">
              <div>
                <h2>Monthly Snapshot</h2>
                <p>Track current revenue, royalty fee, and operational backlog at a glance.</p>
              </div>
            </div>

            <div className="franchisee-kpi-grid">
              <article className="franchisee-kpi">
                <p className="franchisee-kpi__label">Revenue This Month</p>
                <p className="franchisee-kpi__value">{formatAmount(stats.totalRevenueThisMonth)}</p>
              </article>
              <article className="franchisee-kpi">
                <p className="franchisee-kpi__label">Royalty Fee This Month</p>
                <p className="franchisee-kpi__value">{formatAmount(stats.totalRoyaltyFeeThisMonth)}</p>
              </article>
              <article className="franchisee-kpi">
                <p className="franchisee-kpi__label">Net Profit This Month</p>
                <p className="franchisee-kpi__value">{formatAmount(stats.netProfitThisMonth)}</p>
              </article>
              <article className="franchisee-kpi">
                <p className="franchisee-kpi__label">Active Stores</p>
                <p className="franchisee-kpi__value">{stats.activeStoreCount}</p>
              </article>
              <article className="franchisee-kpi">
                <p className="franchisee-kpi__label">Pending Purchase Orders</p>
                <p className="franchisee-kpi__value">{stats.pendingPurchaseOrderCount}</p>
              </article>
            </div>
          </section>

          <div className="franchisee-dashboard-page__grid">
            <section className="franchisee-card franchisee-dashboard-page__card">
              <div className="franchisee-dashboard-page__section-head">
                <div>
                  <h2>Monthly Revenue Trend</h2>
                  <p>Compare revenue, royalty, and net revenue over the latest {stats.monthsBack} months.</p>
                </div>
                <label className="franchisee-dashboard-page__months-filter">
                  <span>Months</span>
                  <select
                    value={selectedMonths}
                    onChange={(event) => setSelectedMonths(Number(event.target.value) || 6)}
                    disabled={loading}
                  >
                    {MONTH_OPTIONS.map((month) => (
                      <option key={month} value={month}>
                        Last {month} months
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {monthlyRevenueChartData.length ? (
                <div className="franchisee-dashboard-page__chart">
                  <ResponsiveContainer width="100%" height={320}>
                    <LineChart data={monthlyRevenueChartData} margin={{ top: 10, right: 18, left: 6, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                      <XAxis dataKey="label" stroke="#aab5c9" tickLine={false} axisLine={false} />
                      <YAxis
                        stroke="#aab5c9"
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) => formatAmount(value)}
                      />
                      <Tooltip
                        formatter={(value) => formatAmount(value)}
                        contentStyle={{
                          background: "rgba(9, 13, 20, 0.96)",
                          border: "1px solid rgba(255,255,255,0.08)",
                          borderRadius: "16px",
                        }}
                      />
                      <Legend />
                      <Line type="monotone" dataKey="totalRevenue" name="Revenue" stroke="#ff8c1a" strokeWidth={3} dot={false} />
                      <Line type="monotone" dataKey="totalRoyalty" name="Royalty" stroke="#f87171" strokeWidth={3} dot={false} />
                      <Line type="monotone" dataKey="netRevenue" name="Net Revenue" stroke="#4ade80" strokeWidth={3} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="franchisee-dashboard-page__empty">No monthly revenue data available.</p>
              )}
            </section>

            <section className="franchisee-card franchisee-dashboard-page__card">
              <div className="franchisee-dashboard-page__section-head">
                <div>
                  <h2>Store Revenue Mix</h2>
                  <p>Review how each active store contributes to revenue and retained value.</p>
                </div>
              </div>

              {storeRevenueChartData.length ? (
                <div className="franchisee-dashboard-page__chart">
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={storeRevenueChartData} margin={{ top: 10, right: 18, left: 6, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                      <XAxis dataKey="name" stroke="#aab5c9" tickLine={false} axisLine={false} />
                      <YAxis
                        stroke="#aab5c9"
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) => formatAmount(value)}
                      />
                      <Tooltip
                        formatter={(value) => formatAmount(value)}
                        contentStyle={{
                          background: "rgba(9, 13, 20, 0.96)",
                          border: "1px solid rgba(255,255,255,0.08)",
                          borderRadius: "16px",
                        }}
                      />
                      <Legend />
                      <Bar dataKey="totalRevenue" name="Revenue" fill="#ff8c1a" radius={[8, 8, 0, 0]} />
                      <Bar dataKey="netRevenue" name="Net Revenue" fill="#4ade80" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="franchisee-dashboard-page__empty">No store revenue data available.</p>
              )}
            </section>
          </div>
        </div>
      ) : null}
    </FranchiseeShell>
  );
};

export default FranchiseeDashboardPage;
