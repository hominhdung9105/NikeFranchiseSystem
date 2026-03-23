import { useEffect, useState } from "react";
import FranchiseeShell from "../../components/FranchiseeShell";
import { getFranchiseeStores } from "../../api/franchisee";

const FranchiseeStorePage = () => {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      setLoading(true);
      setError("");

      try {
        const list = await getFranchiseeStores();
        if (!cancelled) setStores(Array.isArray(list) ? list : []);
      } catch (apiError) {
        if (!cancelled) {
          setError(apiError.message || "Không tải được danh sách store.");
          setStores([]);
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
      title="Danh sách Store"
      subtitle="Dữ liệu lấy từ endpoint GET /api/franchisee/stores"
    >
      <section className="franchisee-card">
        <h2>Store thuộc quyền quản lý</h2>
        {loading ? <div className="franchisee-feedback">Đang tải dữ liệu...</div> : null}
        {error ? <div className="franchisee-feedback franchisee-feedback--error">{error}</div> : null}

        {!loading && !error ? (
          <div className="franchisee-table-wrap">
            <table className="franchisee-table">
              <thead>
                <tr>
                  <th>Tên store</th>
                  <th>Địa chỉ</th>
                  <th>Manager</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {stores.length === 0 ? (
                  <tr>
                    <td colSpan={4}>Không có store nào.</td>
                  </tr>
                ) : (
                  stores.map((store) => (
                    <tr key={store.id || store.storeId || store.name}>
                      <td>{store.name || store.storeName || "—"}</td>
                      <td>{store.addressLine || store.address || "—"}</td>
                      <td>{store.managerName || store.manager?.fullName || "—"}</td>
                      <td>{store.status || "—"}</td>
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

export default FranchiseeStorePage;
