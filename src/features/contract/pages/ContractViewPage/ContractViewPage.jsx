import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { getContractFileUrl, submitSignedContract } from "../../api/contractApi";
import { getAuthIdentity } from "@/shared/api/http.js";
import "./ContractViewPage.css";

const formatExpiry = (value) => {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const ContractViewPage = () => {
  const { contractId: routeContractId } = useParams();
  const [searchParams] = useSearchParams();

  const queryContractId = searchParams.get("contractId") || "";
  const accessToken = searchParams.get("token") || "";
  const resolvedContractId = routeContractId || queryContractId;
  const hasSession = Boolean(getAuthIdentity()?.user);

  const [contractCode, setContractCode] = useState("");
  const [contractStatus, setContractStatus] = useState("");
  const [signingTokenExpiresAt, setSigningTokenExpiresAt] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedFile, setSelectedFile] = useState(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const fileInputRef = useRef(null);
  const isTokenExpired = Boolean(
    accessToken &&
      signingTokenExpiresAt &&
      !Number.isNaN(new Date(signingTokenExpiresAt).getTime()) &&
      new Date(signingTokenExpiresAt).getTime() <= Date.now()
  );

  useEffect(() => {
    if (!resolvedContractId) {
      setLoading(false);
      setError("No contract ID provided.");
      return;
    }

    if (!accessToken && !hasSession) {
      setLoading(false);
      setError("Invalid or expired contract link.");
      return;
    }

    const load = async () => {
      try {
        setLoading(true);
        setError("");

        const contract = await getContractFileUrl(resolvedContractId, accessToken);
        setPdfUrl(contract.fileUrl || "");
        setContractCode(contract.code || resolvedContractId);
        setContractStatus(contract.status || "");
        setSigningTokenExpiresAt(contract.signingTokenExpiresAt || "");

        if (!contract.fileUrl) {
          setError("Contract file is not available.");
        }
      } catch (err) {
        setError(err.message || "Failed to load contract.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [accessToken, hasSession, resolvedContractId]);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      setSubmitError("Only PDF files are accepted.");
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    setSubmitError("");
    setSubmitSuccess(false);
  };

  const handleSubmit = async () => {
    if (!resolvedContractId) {
      setSubmitError("Missing contract ID.");
      return;
    }

    if (!selectedFile) {
      setSubmitError("Please select a signed PDF file first.");
      return;
    }

    if (!accessToken && !hasSession) {
      setSubmitError("Invalid or expired contract link.");
      return;
    }

    if (isTokenExpired) {
      setSubmitError("This signing link has expired.");
      return;
    }

    try {
      setSubmitLoading(true);
      setSubmitError("");
      await submitSignedContract(resolvedContractId, selectedFile, accessToken);
      setSubmitSuccess(true);
      setContractStatus("FullySigned");
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      setSubmitError(err.message || "Submission failed.");
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <div className="contract-view">
      <header className="contract-view__header">
        <div className="contract-view__logo">Nike Franchise System</div>
        <h1 className="contract-view__title">Franchise Contract</h1>
        {resolvedContractId && <p className="contract-view__code">{contractCode || resolvedContractId}</p>}
        {contractStatus ? <p className="contract-view__code">Status: {contractStatus}</p> : null}
        {signingTokenExpiresAt ? (
          <p className="contract-view__code">
            Signing link expires: {formatExpiry(signingTokenExpiresAt)}
            {isTokenExpired ? " (expired)" : ""}
          </p>
        ) : null}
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
                Open in new tab
              </a>
            </div>

            <iframe
              className="contract-view__iframe"
              src={pdfUrl}
              title="Franchise Contract PDF"
              allowFullScreen
            />

            <div className="contract-view__submit-section">
              <h2 className="contract-view__submit-title">Submit Signed Contract</h2>
              <p className="contract-view__submit-hint">
                Download the contract, sign it, then upload the signed PDF below.
              </p>
              {isTokenExpired ? (
                <p className="contract-view__submit-feedback contract-view__submit-feedback--error">
                  This signing token has expired, so signed PDF upload is disabled.
                </p>
              ) : null}

              <div className="contract-view__file-row">
                <label className="contract-view__file-label" htmlFor="signedPdfInput">
                  {selectedFile ? selectedFile.name : "Choose signed PDF..."}
                </label>
                <input
                  id="signedPdfInput"
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf"
                  className="contract-view__file-input"
                  onChange={handleFileChange}
                />

                <button
                  type="button"
                  className="contract-view__submit-btn"
                  onClick={handleSubmit}
                  disabled={submitLoading || !selectedFile || isTokenExpired}
                >
                  {submitLoading ? "Uploading..." : "Save & Submit"}
                </button>
              </div>

              {submitError && (
                <p className="contract-view__submit-feedback contract-view__submit-feedback--error">
                  {submitError}
                </p>
              )}
              {submitSuccess && (
                <p className="contract-view__submit-feedback contract-view__submit-feedback--success">
                  Signed contract submitted successfully.
                </p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ContractViewPage;
