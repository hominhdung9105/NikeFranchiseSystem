import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import FranchiseeShell from "../../components/FranchiseeShell";
import { getFranchiseeContracts } from "../../api/franchisee";

const fmtDate = (value) => {
  if (!value) return "-";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
};

const fmtRate = (value) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";
  return `${Number(value).toFixed(2)}%`;
};

const FranchiseeContractsPage = () => {
  const navigate = useNavigate();
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      setLoading(true);
      setError("");
      try {
        const list = await getFranchiseeContracts();
        if (!cancelled) setContracts(Array.isArray(list) ? list : []);
      } catch (apiError) {
        if (!cancelled) {
          setError(apiError.message || "Khong tai duoc hop dong.");
          setContracts([]);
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
      title="Hop dong"
      subtitle="Danh sach hop dong tu endpoint GET /api/franchisee/contracts"
    >
      <section className="franchisee-card">
        <h2>Danh sach hop dong</h2>
        {loading ? <div className="franchisee-feedback">Dang tai du lieu...</div> : null}
        {error ? <div className="franchisee-feedback franchisee-feedback--error">{error}</div> : null}

        {!loading && !error ? (
          <div className="franchisee-table-wrap">
            <table className="franchisee-table">
              <thead>
                <tr>
                  <th>Ma hop dong</th>
                  <th>Package</th>
                  <th>Royalty Rate</th>
                  <th>Hieu luc tu</th>
                  <th>Hieu luc den</th>
                  <th>Trang thai</th>
                  <th>Thao tac</th>
                </tr>
              </thead>
              <tbody>
                {contracts.length === 0 ? (
                  <tr>
                    <td colSpan={7}>Chua co hop dong.</td>
                  </tr>
                ) : (
                  contracts.map((contract) => (
                    <tr key={contract.id || contract.code}>
                      <td>{contract.code || contract.contractCode || "-"}</td>
                      <td>{contract.packageName || "-"}</td>
                      <td>{fmtRate(contract.royaltyRate)}</td>
                      <td>{fmtDate(contract.startDate || contract.effectiveFrom)}</td>
                      <td>{fmtDate(contract.endDate || contract.effectiveTo)}</td>
                      <td>{contract.status || "-"}</td>
                      <td>
                        <button
                          type="button"
                          className="franchisee-btn franchisee-btn--secondary"
                          onClick={() => navigate(`/franchisee/contracts/${contract.id}`)}
                          disabled={!contract.id}
                        >
                          Xem chi tiet
                        </button>
                      </td>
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

export default FranchiseeContractsPage;
