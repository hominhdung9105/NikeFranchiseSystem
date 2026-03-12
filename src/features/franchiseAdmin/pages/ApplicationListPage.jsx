import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminMenu from "../components/adminMenu/AdminMenu";
import StatusBadge from "../components/statusBadge/StatusBadge";
import { getAdminApplications } from "../api/adminApplications";
import "./ApplicationListPage.css";

function formatDate(isoString) {
  if (!isoString) return "";
  const d = new Date(isoString);
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

const ApplicationListPage = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState("All");
  const [region, setRegion] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [data, setData] = useState({
    items: [],
    totalCount: 0,
    page: 1,
    totalPages: 1,
    hasPrevious: false,
    hasNext: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getAdminApplications({
      page,
      pageSize,
      status: status === "All" ? undefined : status,
      preferredRegion: region === "All" ? undefined : region,
    })
      .then((res) => {
        if (!cancelled) {
          setData({
            items: res.items ?? [],
            totalCount: res.totalCount ?? 0,
            page: res.page ?? 1,
            totalPages: res.totalPages ?? 1,
            hasPrevious: res.hasPrevious ?? false,
            hasNext: res.hasNext ?? false,
          });
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Không tải được danh sách.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, pageSize, status, region]);

  const normalizedSearch = search.trim().toLowerCase();
  const filteredItems = normalizedSearch
    ? data.items.filter((item) => {
        const fullName = (item.fullName || "").toLowerCase();
        const email = (item.email || "").toLowerCase();
        const code = (item.code || "").toLowerCase();
        return (
          fullName.includes(normalizedSearch) ||
          email.includes(normalizedSearch) ||
          code.includes(normalizedSearch)
        );
      })
    : data.items;

  return (
    <section className="admin-page">
      <header className="admin-page__header">
        <h1>Danh sách hồ sơ đăng ký Franchisee</h1>
        <p>Quản lý hồ sơ theo trạng thái, khu vực và thời gian nộp.</p>
      </header>

      <AdminMenu />

      <div className="filters">
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="All">Trạng thái: Tất cả</option>
          <option value="Submitted">Submitted</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>

        <select value={region} onChange={(e) => { setRegion(e.target.value); setPage(1); }}>
          <option value="All">Khu vực: Tất cả</option>
          <option value="North">North</option>
          <option value="South">South</option>
          <option value="Central">Central</option>
          <option value="Binh Duong">Binh Duong</option>
        </select>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tên / email / mã hồ sơ"
        />
      </div>

      {error && (
        <div className="application-list-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="application-list-loading">Đang tải...</div>
      ) : (
        <>
          <div className="table-wrapper">
            <table className="application-table">
              <thead>
                <tr>
                  <th>Mã hồ sơ</th>
                  <th>Tên</th>
                  <th>Email</th>
                  <th>Khu vực</th>
                  <th>Ngày nộp</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    className="application-table__row"
                    onClick={() => navigate(`/admin/applications/${item.id}`)}
                  >
                    <td>{item.code}</td>
                    <td>{item.fullName}</td>
                    <td>{item.email}</td>
                    <td>{item.preferredRegion}</td>
                    <td>{formatDate(item.createdAt)}</td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.totalPages > 1 && (
            <div className="application-list-pagination">
              <span className="application-list-pagination__info">
                Trang {data.page} / {data.totalPages} (tổng {data.totalCount} hồ sơ)
              </span>
              <div className="application-list-pagination__buttons">
                <button
                  type="button"
                  disabled={!data.hasPrevious}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Trước
                </button>
                <button
                  type="button"
                  disabled={!data.hasNext}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Sau
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default ApplicationListPage;
