import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import AdminMenu from "../components/adminMenu/AdminMenu";
import StatusBadge from "../components/statusBadge/StatusBadge";
import Modal from "../components/modal/Modal";
import { getAdminApplicationDetail } from "../api/adminApplications";
import "./ApplicationDetailPage.css";

function formatDate(isoString) {
  if (!isoString) return "—";
  const d = new Date(isoString);
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatVND(value) {
  if (value == null) return "—";
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(value));
}

const ApplicationDetailPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openApprove, setOpenApprove] = useState(false);
  const [openReject, setOpenReject] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const token = typeof window !== "undefined" ? localStorage.getItem("token") || localStorage.getItem("authToken") : null;

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    getAdminApplicationDetail(id, { token })
      .then((data) => {
        if (!cancelled) setApplication(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Không tải được chi tiết hồ sơ.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [id, token]);

  if (loading) {
    return (
      <section className="admin-page">
        <header className="admin-page__header">
          <h1>Chi tiết hồ sơ Franchisee</h1>
        </header>
        <AdminMenu />
        <div className="detail-panel admin-surface">
          <p className="detail-loading">Đang tải...</p>
        </div>
      </section>
    );
  }

  if (error || !application) {
    return (
      <section className="admin-page">
        <header className="admin-page__header">
          <h1>Chi tiết hồ sơ Franchisee</h1>
        </header>
        <AdminMenu />
        <div className="detail-panel admin-surface">
          <p className="detail-error">{error || "Không tìm thấy hồ sơ."}</p>
          <button className="btn btn--ghost" onClick={() => navigate("/admin/applications")}>
            Quay lại danh sách
          </button>
        </div>
      </section>
    );
  }

  const app = application;
  const historyEntries = [];
  if (app.createdAt) {
    historyEntries.push({ time: app.createdAt, status: "Submitted", note: "Hồ sơ đã được nộp." });
  }
  if (app.reviewedAt) {
    historyEntries.push({
      time: app.reviewedAt,
      status: app.status,
      note: app.rejectReason || (app.status === "Approved" ? "Hồ sơ đã được duyệt." : "Đã xử lý."),
    });
  }

  return (
    <section className="admin-page">
      <header className="admin-page__header">
        <h1>Chi tiết hồ sơ Franchisee</h1>
        <p>Theo dõi thông tin ứng viên, trạng thái xét duyệt và lịch sử xử lý hồ sơ.</p>
      </header>

      <AdminMenu />

      <article className="detail-panel admin-surface">
        <div className="detail-panel__head">
          <div>
            <p className="detail-code">Mã hồ sơ: {app.code}</p>
            <h2>{app.fullName}</h2>
          </div>
          <StatusBadge status={app.status} />
        </div>

        <div className="detail-grid">
          <p><strong>Email:</strong> {app.email}</p>
          <p><strong>Số điện thoại:</strong> {app.phoneNumber}</p>
          <p><strong>CCCD / National ID:</strong> {app.nationalId ?? "—"}</p>
          <p><strong>Khu vực mong muốn:</strong> {app.preferredRegion}</p>
          <p><strong>Ngày nộp:</strong> {formatDate(app.createdAt)}</p>
          <p><strong>Vốn dự kiến:</strong> {formatVND(app.expectedCapital)}</p>
        </div>

        <p><strong>Địa chỉ:</strong> {app.address ?? "—"}</p>
        <p><strong>Kinh nghiệm kinh doanh:</strong> {app.businessExperience ?? "—"}</p>

        {app.reviewedAt && (
          <div className="detail-grid">
            <p><strong>Ngày xử lý:</strong> {formatDate(app.reviewedAt)}</p>
            {app.reviewedBy != null && <p><strong>Người xử lý:</strong> {app.reviewedBy}</p>}
          </div>
        )}
        {app.rejectReason && (
          <p><strong>Lý do từ chối:</strong> {app.rejectReason}</p>
        )}

        <div className="detail-actions">
          <button className="btn btn--ghost" onClick={() => navigate("/admin/applications")}>
            Quay lại
          </button>
          <button className="btn btn--danger" onClick={() => setOpenReject(true)}>
            Reject
          </button>
          <button className="btn btn--primary" onClick={() => setOpenApprove(true)}>
            Approve
          </button>
        </div>
      </article>

      <article className="detail-panel admin-surface">
        <h3>Lịch sử trạng thái hồ sơ (Audit trail)</h3>
        {historyEntries.length > 0 ? (
          <ul className="history-list">
            {historyEntries.map((entry, i) => (
              <li key={i}>
                <span>{formatDate(entry.time)}</span>
                <strong>{entry.status}</strong>
                <p>{entry.note}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="detail-muted">Chưa có lịch sử.</p>
        )}
      </article>

      <Modal
        isOpen={openApprove}
        title="Xác nhận duyệt hồ sơ"
        onClose={() => setOpenApprove(false)}
        actions={
          <>
            <button className="btn btn--ghost" onClick={() => setOpenApprove(false)}>
              Hủy
            </button>
            <button
              className="btn btn--primary"
              onClick={() => {
                setOpenApprove(false);
                navigate(`/admin/tao-hop-dong?applicationId=${app.id}`);
              }}
            >
              Xác nhận Approve
            </button>
          </>
        }
      >
        Hồ sơ sẽ được chuyển bước tạo hợp đồng.
      </Modal>

      <Modal
        isOpen={openReject}
        title="Từ chối hồ sơ"
        onClose={() => setOpenReject(false)}
        actions={
          <>
            <button className="btn btn--ghost" onClick={() => setOpenReject(false)}>
              Hủy
            </button>
            <button
              className="btn btn--danger"
              onClick={() => setOpenReject(false)}
              disabled={!rejectReason.trim()}
            >
              Xác nhận Reject
            </button>
          </>
        }
      >
        <label htmlFor="rejectReason">Nhập lý do từ chối:</label>
        <textarea
          id="rejectReason"
          rows={4}
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="Ví dụ: Chưa đủ vốn theo yêu cầu khu vực..."
        />
      </Modal>
    </section>
  );
};

export default ApplicationDetailPage;
