import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getContractFileUrl } from "../../api/contractApi";
import "./ContractViewPage.css";

const ContractViewPage = () => {
  const { contractId } = useParams();

  const [pdfUrl, setPdfUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!contractId) {
      setLoading(false);
      setError("No contract ID provided.");
      return;
    }

    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const url = await getContractFileUrl(contractId);
        setPdfUrl(url);
      } catch (err) {
        setError(err.message || "Failed to load contract.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [contractId]);

  return (
    <div className="contract-view">
      <header className="contract-view__header">
        <div className="contract-view__logo">Nike Franchise System</div>
        <h1 className="contract-view__title">Franchise Contract</h1>
        {contractId && (
          <p className="contract-view__code">{contractId}</p>
        )}
      </header>

      <main className="contract-view__body">
        {loading && (
          <div className="contract-view__state">
            <div className="contract-view__spinner" />
            <p>Loading contract document...</p>
          </div>
        )}

        {!loading && error && (
          <div className="contract-view__state contract-view__state--error">
            <p>{error}</p>
          </div>
        )}

        {!loading && !error && pdfUrl && (
          <div className="contract-view__pdf-wrapper">
            <div className="contract-view__pdf-actions">
              <a
                href={pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="contract-view__download-btn"
              >
                ↓ Open in new tab
              </a>
            </div>
            <iframe
              className="contract-view__iframe"
              src={pdfUrl}
              title="Franchise Contract PDF"
              allowFullScreen
            />
          </div>
        )}
      </main>
    </div>
  );
};

export default ContractViewPage;
