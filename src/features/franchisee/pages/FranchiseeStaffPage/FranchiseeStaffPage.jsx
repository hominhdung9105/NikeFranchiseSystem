import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import FranchiseeShell from "../../components/FranchiseeShell";
import {
  createFranchiseeStaff,
  getFranchiseeStaff,
  toggleFranchiseeStaffStatus,
} from "../../api/franchisee";

const initialForm = {
  fullName: "",
  email: "",
  role: "Staff",
};

const toUserId = (item) => item.userId || item.id || item.accountId;
const toRole = (item) => {
  if (item?.position) return item.position;
  if (item?.role) return item.role;
  if (Array.isArray(item?.roles) && item.roles.length > 0) return item.roles.join(", ");
  return "-";
};
const toIsActive = (item) => {
  if (typeof item.isActive === "boolean") return item.isActive;
  const status = String(item.status || "").toLowerCase();
  if (!status) return true;
  return status === "active" || status === "enabled";
};

const FranchiseeStaffPage = () => {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(initialForm);
  const [creating, setCreating] = useState(false);
  const [toggleLoadingId, setToggleLoadingId] = useState("");

  const activeCount = useMemo(() => staff.filter((item) => toIsActive(item)).length, [staff]);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getFranchiseeStaff();
      setStaff(Array.isArray(list) ? list : []);
    } catch (apiError) {
      setStaff([]);
      toast.error(apiError.message || "Khong tai duoc danh sach tai khoan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const handleCreate = async (event) => {
    event.preventDefault();
    setCreating(true);

    try {
      await createFranchiseeStaff({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        role: form.role,
      });
      setForm(initialForm);
      toast.success("Tao tai khoan thanh cong.");
      await loadStaff();
    } catch (apiError) {
      toast.error(apiError.message || "Tao tai khoan that bai.");
    } finally {
      setCreating(false);
    }
  };

  const handleToggle = async (userId, isActive) => {
    if (!userId) return;
    setToggleLoadingId(userId);

    try {
      await toggleFranchiseeStaffStatus(userId, isActive);
      toast.success(isActive ? "Da vo hieu hoa tai khoan." : "Da kich hoat tai khoan.");
      await loadStaff();
    } catch (apiError) {
      toast.error(apiError.message || "Khong the thay doi trang thai tai khoan.");
    } finally {
      setToggleLoadingId("");
    }
  };

  return (
    <FranchiseeShell
      title="Quan ly tai khoan"
      subtitle="Xem nhan su, tao tai khoan Staff/Manager va bat/tat trang thai"
    >
      <div className="franchisee-kpi-grid">
        <article className="franchisee-kpi">
          <p className="franchisee-kpi__label">Tong tai khoan</p>
          <p className="franchisee-kpi__value">{staff.length}</p>
        </article>
        <article className="franchisee-kpi">
          <p className="franchisee-kpi__label">Dang hoat dong</p>
          <p className="franchisee-kpi__value">{activeCount}</p>
        </article>
        <article className="franchisee-kpi">
          <p className="franchisee-kpi__label">Da vo hieu hoa</p>
          <p className="franchisee-kpi__value">{Math.max(staff.length - activeCount, 0)}</p>
        </article>
      </div>

      <section className="franchisee-card">
        <h2>Them tai khoan</h2>
        <form className="franchisee-form-grid" onSubmit={handleCreate}>
          <input
            className="franchisee-input"
            placeholder="Ho va ten"
            value={form.fullName}
            onChange={(event) => setForm((prev) => ({ ...prev, fullName: event.target.value }))}
            required
          />
          <input
            type="email"
            className="franchisee-input"
            placeholder="Email"
            value={form.email}
            onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
            required
          />
          <select
            className="franchisee-select"
            value={form.role}
            onChange={(event) => setForm((prev) => ({ ...prev, role: event.target.value }))}
          >
            <option value="Staff">Staff</option>
            <option value="Manager">Manager</option>
          </select>
          <button className="franchisee-btn franchisee-btn--primary" type="submit" disabled={creating}>
            {creating ? "Dang tao..." : "Tao tai khoan"}
          </button>
        </form>
      </section>

      <section className="franchisee-card">
        <h2>Danh sach tai khoan</h2>

        {loading ? <div className="franchisee-feedback">Dang tai du lieu...</div> : null}

        {!loading ? (
          <div className="franchisee-table-wrap">
            <table className="franchisee-table">
              <thead>
                <tr>
                  <th>Ho ten</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Trang thai</th>
                  <th>Thao tac</th>
                </tr>
              </thead>
              <tbody>
                {staff.length === 0 ? (
                  <tr>
                    <td colSpan={5}>Chua co tai khoan nao.</td>
                  </tr>
                ) : (
                  staff.map((item) => {
                    const userId = toUserId(item);
                    const isActive = toIsActive(item);

                    return (
                      <tr key={userId || item.email}>
                        <td>{item.fullName || item.name || item.username || "-"}</td>
                        <td>{item.email || "-"}</td>
                        <td>{toRole(item)}</td>
                        <td>
                          <span className={`franchisee-badge ${isActive ? "franchisee-badge--ok" : "franchisee-badge--off"}`}>
                            {isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="franchisee-btn franchisee-btn--secondary"
                            disabled={!userId || toggleLoadingId === userId}
                            onClick={() => handleToggle(userId, isActive)}
                          >
                            {toggleLoadingId === userId ? "Dang xu ly..." : isActive ? "Vo hieu hoa" : "Kich hoat"}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </FranchiseeShell>
  );
};

export default FranchiseeStaffPage;
