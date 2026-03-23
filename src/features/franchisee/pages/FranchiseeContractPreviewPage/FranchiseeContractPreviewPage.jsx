import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import FranchiseeShell from "../../components/FranchiseeShell";
import { getAuthenticatedContractFileUrl } from "@/features/contract/api/contractApi";
import "@/features/contract/pages/ContractViewPage/ContractViewPage.css";

const FranchiseeContractPreviewPage = () => {
  const navigate = useNavigate();
  const { contractId } = useParams();
  const [pdfUrl, setPdfUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!contractId) {
      setLoading(false);
      setError("Khong tim thay hop dong.");
      return;
    }

    let cancelled = false;

    const loadPdf = async () => {
      try {
        setLoading(true);
        setError("");
        const fileUrl = await getAuthenticatedContractFileUrl(contractId);

        if (cancelled) return;

        if (!fileUrl) {
          setError("Khong co file hop dong de hien thi.");
          return;
        }

        setPdfUrl(fileUrl);
      } catch (apiError) {
        if (cancelled) return;
        const message = apiError.message || "Khong the tai hop dong.";
        setError(message);
        toast.error(message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadPdf();
    return () => {
      cancelled = true;
    };
  }, [contractId]);

  return (
    <FranchiseeShell
      title="Chi tiet hop dong"
      subtitle="Xem file PDF hop dong cua franchisee"
    >
      <section className="franchisee-card" style={{ paddingBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
          <button
            type="button"
            className="franchisee-btn franchisee-btn--secondary"
            onClick={() => navigate("/franchisee/contracts")}
          >
            Quay lai danh sach
          </button>

          {pdfUrl ? (
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="franchisee-btn franchisee-btn--secondary"
            >
              Mo tab moi
            </a>
          ) : null}
        </div>

        <div className="contract-view__body" style={{ minHeight: 0 }}>
          {loading ? (
            <div className="contract-view__state">
              <div className="contract-view__spinner" />
              <p>Dang tai file hop dong...</p>
            </div>
          ) : null}

          {!loading && error ? (
            <div className="contract-view__state contract-view__state--error">
              <p>{error}</p>
            </div>
          ) : null}

          {!loading && !error && pdfUrl ? (
            <div className="contract-view__pdf-wrapper" style={{ padding: 0 }}>
              <iframe
                className="contract-view__iframe"
                src={pdfUrl}
                title="Franchise Contract PDF"
                allowFullScreen
                style={{ minHeight: "75vh" }}
              />
            </div>
          ) : null}
        </div>
      </section>
    </FranchiseeShell>
  );
};

export default FranchiseeContractPreviewPage;
