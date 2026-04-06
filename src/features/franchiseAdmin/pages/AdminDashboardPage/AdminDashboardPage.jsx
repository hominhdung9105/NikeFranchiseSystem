import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import AdminMenu from "../../components/adminMenu/AdminMenu";
import StatCard from "../../components/statCard/StatCard";
import { getAdminDashboard } from "../../api/franchiseAdminApi";
import "./AdminDashboardPage.css";

const CHART_COLORS = ["#ff8c1a", "#ffb36c", "#5da9ff", "#7dd3fc", "#4ade80"];

const formatAmount = (value) =>
  new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const formatDateTime = (value) => {
  if (!value || String(value).startsWith("0001-01-01")) return "No payment yet";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No payment yet";

  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const defaultDashboard = {
  monthsBack: 6,
  totalRoyaltyThisMonth: 0,
  totalRoyaltyThisYear: 0,
  totalRoyaltyAllTime: 0,
  activeFranchiseeCount: 0,
  franchiseeBreakdowns: [],
};

const AdminDashboardPage = () => {
  const [dashboard, setDashboard] = useState(defaultDashboard);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        setApiError("");
        const data = await getAdminDashboard();
        setDashboard({
          ...defaultDashboard,
          ...data,
        });
      } catch (error) {
        setApiError(`Unable to load dashboard API. Details: ${error.message}`);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const royaltyChartData = useMemo(
    () =>
      (dashboard.franchiseeBreakdowns || [])
        .map((item) => ({
          name: item.franchiseeName,
          monthlyRoyalty: Number(item.royaltyThisMonth || 0),
          totalRoyalty: Number(item.royaltyTotal || 0),
        }))
        .sort((a, b) => b.monthlyRoyalty - a.monthlyRoyalty)
        .slice(0, 3),
    [dashboard.franchiseeBreakdowns]
  );

  const royaltyShareData = useMemo(
    () =>
      (dashboard.franchiseeBreakdowns || [])
        .map((item) => ({
          name: item.franchiseeName,
          value: Number(item.royaltyThisMonth || 0),
        }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 3),
    [dashboard.franchiseeBreakdowns]
  );

  return (
    <section className="admin-page">
      <header className="admin-page__header">
        <h1>Admin Dashboard</h1>
        <p>Monitor royalty performance across franchisees over the last {dashboard.monthsBack} months.</p>
        {!!apiError ? <p>{apiError}</p> : null}
      </header>

      <AdminMenu />

      <div className="stats-grid">
        <StatCard title="Active Franchisees" value={dashboard.activeFranchiseeCount} />
        <StatCard title="Royalty This Month" value={formatAmount(dashboard.totalRoyaltyThisMonth)} />
        <StatCard title="Royalty This Year" value={formatAmount(dashboard.totalRoyaltyThisYear)} />
        <StatCard title="Royalty All Time" value={formatAmount(dashboard.totalRoyaltyAllTime)} />
      </div>

      {!loading && !apiError ? (
        <div className="admin-dashboard-grid">
          <article className="panel admin-surface admin-dashboard-card">
            <div className="admin-dashboard-card__header">
              <div>
                <h2>Royalty Breakdown</h2>
                <p>Compare current-month royalty with cumulative royalty by franchisee.</p>
              </div>
            </div>

            {royaltyChartData.length ? (
              <div className="admin-dashboard-chart">
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={royaltyChartData} margin={{ top: 10, right: 18, left: 28, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis dataKey="name" stroke="#aab5c9" tickLine={false} axisLine={false} />
                    <YAxis
                      width={96}
                      stroke="#aab5c9"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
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
                    <Bar dataKey="monthlyRoyalty" name="This Month" fill="#ff8c1a" radius={[8, 8, 0, 0]} />
                    <Bar dataKey="totalRoyalty" name="All Time" fill="#5da9ff" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="admin-dashboard-card__empty">No franchisee royalty data available.</p>
            )}
          </article>

          <article className="panel admin-surface admin-dashboard-card">
            <div className="admin-dashboard-card__header">
              <div>
                <h2>Current Month Share</h2>
                <p>See which franchisees contribute most to this month’s royalty total.</p>
              </div>
            </div>

            {royaltyShareData.length ? (
              <div className="admin-dashboard-chart admin-dashboard-chart--compact">
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={royaltyShareData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={58}
                      outerRadius={92}
                      paddingAngle={3}
                    >
                      {royaltyShareData.map((entry, index) => (
                        <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => formatAmount(value)}
                      contentStyle={{
                        background: "rgba(9, 13, 20, 0.96)",
                        border: "1px solid rgba(255,255,255,0.08)",
                        borderRadius: "16px",
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="admin-dashboard-card__empty">No current-month royalty data available.</p>
            )}
          </article>

          <article className="panel admin-surface admin-dashboard-card admin-dashboard-card--full">
            <div className="admin-dashboard-card__header">
              <div>
                <h2>Franchisee Payment Activity</h2>
                <p>Recent royalty positions and latest payment timestamps for each franchisee.</p>
              </div>
            </div>

            {(dashboard.franchiseeBreakdowns || []).length ? (
              <div className="admin-table-wrap">
                <table className="admin-dashboard-table">
                  <thead>
                    <tr>
                      <th>Franchisee</th>
                      <th>Royalty This Month</th>
                      <th>Total Royalty</th>
                      <th>Last Payment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.franchiseeBreakdowns.map((item) => (
                      <tr key={item.franchiseeId}>
                        <td>{item.franchiseeName}</td>
                        <td>{formatAmount(item.royaltyThisMonth)}</td>
                        <td>{formatAmount(item.royaltyTotal)}</td>
                        <td>{formatDateTime(item.lastPaymentDate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="admin-dashboard-card__empty">No franchisee payment activity available.</p>
            )}
          </article>
        </div>
      ) : null}
    </section>
  );
};

export default AdminDashboardPage;
