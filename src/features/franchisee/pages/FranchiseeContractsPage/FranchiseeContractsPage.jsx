import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import FranchiseeShell from "../../components/FranchiseeShell";
import { getFranchiseeContracts } from "../../api/franchisee";

const fmtDate = (value) => {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-US", {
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
          setError(apiError.message || "Unable to load contracts.");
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
      title="Contracts"
      subtitle="Review active contracts and open each one for more details."
    >
      <section className="franchisee-card">
        <h2>Contract List</h2>
        {loading ? <div className="franchisee-feedback">Loading data...</div> : null}
        {error ? <div className="franchisee-feedback franchisee-feedback--error">{error}</div> : null}

        {!loading && !error ? (
          <div className="franchisee-table-wrap">
            <table className="franchisee-table">
              <thead>
                <tr>
                  <th>Contract Code</th>
                  <th>Package</th>
                  <th>Royalty Rate</th>
                  <th>Effective From</th>
                  <th>Effective To</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {contracts.length === 0 ? (
                  <tr>
                    <td colSpan={7}>No contracts found.</td>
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
                          View Details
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
