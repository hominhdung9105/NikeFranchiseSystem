import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import {
  getContractFileUrl,
  requestGuestContractSigningOtp,
  submitSignedContract,
  verifyGuestContractSigningOtp,
} from "../../api/contractApi";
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
  const useGuestOtpFlow = Boolean(accessToken && !hasSession);

  const [contractCode, setContractCode] = useState("");
  const [contractStatus, setContractStatus] = useState("");
  const [signingTokenExpiresAt, setSigningTokenExpiresAt] = useState("");
  const [recipientEmailMasked, setRecipientEmailMasked] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [otpCode, setOtpCode] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpFeedback, setOtpFeedback] = useState("");
  const [otpError, setOtpError] = useState("");

  const [selectedFile, setSelectedFile] = useState(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const fileInputRef = useRef(null);
  const requiresOtpVerification = useGuestOtpFlow && !verificationToken;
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
        setRecipientEmailMasked(contract.recipientEmailMasked || "");
        setOtpCode("");
        setVerificationToken("");
        setOtpFeedback("");
        setOtpError("");
        setSubmitSuccess(false);
        setSubmitError("");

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

  const handleSendOtp = async () => {
    if (!resolvedContractId || !accessToken) {
      setOtpError("Invalid or expired contract link.");
      return;
    }

    if (isTokenExpired) {
      setOtpError("This signing link has expired.");
      return;
    }

    try {
      setOtpSending(true);
      setOtpError("");
      setOtpFeedback("");
      await requestGuestContractSigningOtp(resolvedContractId, accessToken);
      setOtpFeedback(
        recipientEmailMasked
          ? `OTP has been sent to ${recipientEmailMasked}.`
          : "OTP has been sent to the contract recipient email.",
      );
      setOtpCode("");
      setVerificationToken("");
    } catch (err) {
      setOtpError(err.message || "Unable to send OTP.");
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!resolvedContractId || !accessToken) {
      setOtpError("Invalid or expired contract link.");
      return;
    }

    if (!otpCode.trim()) {
      setOtpError("Please enter the OTP code.");
      return;
    }

    if (isTokenExpired) {
      setOtpError("This signing link has expired.");
      return;
    }

    try {
      setOtpVerifying(true);
      setOtpError("");
      setOtpFeedback("");
      const verifiedToken = await verifyGuestContractSigningOtp(
        resolvedContractId,
        accessToken,
        otpCode.trim(),
      );
      setVerificationToken(verifiedToken);
      setOtpFeedback("OTP verified successfully. You can upload the signed PDF now.");
    } catch (err) {
      setVerificationToken("");
      setOtpError(err.message || "OTP verification failed.");
    } finally {
      setOtpVerifying(false);
    }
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

    if (useGuestOtpFlow && !verificationToken) {
      setSubmitError("Please verify OTP before uploading the signed PDF.");
      return;
    }

    try {
      setSubmitLoading(true);
      setSubmitError("");
      await submitSignedContract(
        resolvedContractId,
        selectedFile,
        accessToken,
        verificationToken,
      );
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

        {!loading && !error && pdfUrl && requiresOtpVerification ? (
          <div className="contract-view__locked-state">
            <h2>Email verification required</h2>
            <p>Please verify the recipient email by OTP to unlock and view this contract.</p>
          </div>
        ) : null}

        {!loading && !error && pdfUrl && !requiresOtpVerification && (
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
                  disabled={
                    submitLoading ||
                    !selectedFile ||
                    isTokenExpired ||
                    (useGuestOtpFlow && !verificationToken)
                  }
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

        {!loading && !error && pdfUrl && requiresOtpVerification ? (
          <div className="contract-view__otp-overlay">
            <section className="contract-view__otp-modal">
              <div className="contract-view__otp-modal-eyebrow">Email Verification</div>
              <h2 className="contract-view__otp-modal-title">Verify before opening contract</h2>
              <p className="contract-view__otp-modal-desc">
                We will send the OTP to the masked recipient email below. Please enter the code to unlock this contract.
              </p>

              <div className="contract-view__otp-panel">
                <div className="contract-view__otp-header">
                  <div>
                    <div className="contract-view__otp-label">Recipient Email</div>
                    <div className="contract-view__otp-email">
                      {recipientEmailMasked || "Masked email unavailable"}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="contract-view__otp-send-btn"
                    onClick={handleSendOtp}
                    disabled={otpSending || otpVerifying || isTokenExpired}
                  >
                    {otpSending ? "Sending..." : "Send OTP"}
                  </button>
                </div>

                <div className="contract-view__otp-row">
                  <input
                    type="text"
                    className="contract-view__otp-input"
                    value={otpCode}
                    onChange={(event) => setOtpCode(event.target.value)}
                    placeholder="Enter OTP code"
                    disabled={otpVerifying || isTokenExpired}
                  />
                  <button
                    type="button"
                    className="contract-view__otp-verify-btn"
                    onClick={handleVerifyOtp}
                    disabled={otpSending || otpVerifying || !otpCode.trim() || isTokenExpired}
                  >
                    {otpVerifying ? "Verifying..." : "Verify OTP"}
                  </button>
                </div>

                {otpError ? (
                  <p className="contract-view__submit-feedback contract-view__submit-feedback--error">
                    {otpError}
                  </p>
                ) : null}
                {otpFeedback ? (
                  <p className="contract-view__submit-feedback contract-view__submit-feedback--success">
                    {otpFeedback}
                  </p>
                ) : null}
              </div>
            </section>
          </div>
        ) : null}
      </main>
    </div>
  );
};

export default ContractViewPage;
