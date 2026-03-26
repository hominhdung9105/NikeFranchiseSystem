import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Button, Input } from "@/shared/components/atoms";
import { getAdminApplicationDetail } from "@/features/franchiseAdmin/api/adminApplications";
import { createContract, sendContract } from "../../api/contracts";
import "./CreateContractPage.css";

const CreateContractPage = () => {
  const [searchParams] = useSearchParams();
  const applicationId = searchParams.get("applicationId");

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(!!applicationId);
  const [error, setError] = useState(null);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [region, setRegion] = useState("");
  const [contractFileUrl, setContractFileUrl] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [sendError, setSendError] = useState(null);

  const token = typeof window !== "undefined" ? localStorage.getItem("token") || localStorage.getItem("authToken") : null;

  useEffect(() => {
    if (!applicationId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    getAdminApplicationDetail(applicationId, { token })
      .then((data) => {
        if (!cancelled) {
          setApplication(data);
          if (!region && data.preferredRegion) setRegion(data.preferredRegion);
          if (!startDate) {
            const d = new Date();
            d.setMonth(d.getMonth() + 1);
            setStartDate(d.toISOString().slice(0, 10));
          }
          if (!endDate) {
            const d = new Date();
            d.setFullYear(d.getFullYear() + 3);
            setEndDate(d.toISOString().slice(0, 10));
          }
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Unable to load application details.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [applicationId, token]);

  const handleSendContract = (e) => {
    e.preventDefault();
    const packageSelectionId = application?.packageSelectionId;
    if (!packageSelectionId) {
      setSendError("No package has been selected for this application. Consultant must select a package first (Task 1.9).");
      return;
    }
    if (!startDate || !endDate) {
      setSendError("Please enter Start Date and End Date.");
      return;
    }
    if (new Date(endDate) <= new Date(startDate)) {
      setSendError("End Date must be after Start Date.");
      return;
    }
    setSending(true);
    setSendError(null);
    createContract(
      packageSelectionId,
      { startDate, endDate, region, contractFileUrl },
      { token }
    )
      .then((created) => {
        const contractId = created?.id ?? created?.contractId;
        if (!contractId) {
          throw new Error("No contract ID was returned from the server.");
        }
        return sendContract(contractId, { token });
      })
      .then(() => {
        setSent(true);
      })
      .catch((err) => {
        setSendError(err.message || "Failed to create or send contract.");
      })
      .finally(() => {
        setSending(false);
      });
  };

  const formatVND = (value) => {
    if (value == null) return "—";
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(Number(value));
  };

  if (!applicationId) {
    return (
      <div className="create-contract-page">
        <header className="create-contract-page__header">
          <h1 className="create-contract-page__title">Create & Send Contract</h1>
          <p className="create-contract-page__subtitle">No application selected. Please choose one from the list or open from the detail page after approval.</p>
        </header>
        <div className="create-contract-card">
          <Link to="/admin/applications" className="create-contract-page__link">← Back to application list</Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="create-contract-page">
        <header className="create-contract-page__header">
          <h1 className="create-contract-page__title">Create & Send Contract</h1>
        </header>
        <div className="create-contract-card">
          <p className="create-contract-page__loading">Loading application details...</p>
        </div>
      </div>
    );
  }

  if (error || !application) {
    return (
      <div className="create-contract-page">
        <header className="create-contract-page__header">
          <h1 className="create-contract-page__title">Create & Send Contract</h1>
        </header>
        <div className="create-contract-card">
          <p className="create-contract-page__error">{error || "Application not found."}</p>
          <Link to="/admin/applications" className="create-contract-page__link">← Back to application list</Link>
        </div>
      </div>
    );
  }

  const franchisee = application;
  const packageSelectionId = application.packageSelectionId;
  const canCreate = !!packageSelectionId;

  return (
    <div className="create-contract-page">
      <header className="create-contract-page__header">
        <h1 className="create-contract-page__title">Create & Send Contract</h1>
        <p className="create-contract-page__subtitle">
          Package has been selected (PackageSelected) — fill in the contract details, create it, then send it to the Franchisee for signing.
        </p>
      </header>

      <section className="create-contract-page__franchisee create-contract-card">
        <h2>Franchisee Information</h2>
        <div className="create-contract-page__franchisee-grid">
          <div><strong>Full Name:</strong> {franchisee.fullName}</div>
          <div><strong>Email:</strong> {franchisee.email}</div>
          <div><strong>Phone Number:</strong> {franchisee.phoneNumber}</div>
          <div><strong>Preferred Region:</strong> {franchisee.preferredRegion}</div>
          <div><strong>Expected Investment Capital:</strong> {formatVND(franchisee.expectedCapital)}</div>
        </div>
      </section>

      {!canCreate && (
        <div className="create-contract-card create-contract-page__warning">
          <p><strong>Contract cannot be created yet.</strong> No package has been selected for this application (Consultant must complete Task 1.9 — Select Franchise Package). When backend returns <code>packageSelectionId</code> in application detail, the form below will be available.</p>
          <Link to="/admin/applications" className="create-contract-page__link">← Back to application list</Link>
        </div>
      )}

      {canCreate && !sent ? (
        <form onSubmit={handleSendContract} className="create-contract-page__form create-contract-card">
          <h2>Contract Information (BE Task 2.4 + 2.5)</h2>
          {sendError && <p className="create-contract-page__error">{sendError}</p>}
          <div className="create-contract-page__form-grid">
            <div className="create-contract-page__field">
              <label>Start Date (startDate)</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>
            <div className="create-contract-page__field">
              <label>End Date (endDate)</label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>
            <div className="create-contract-page__field">
              <label>Region (region)</label>
              <Input
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="e.g. Southeast Region"
              />
            </div>
            <div className="create-contract-page__field">
              <label>Contract File URL (contractFileUrl, optional)</label>
              <Input
                type="url"
                value={contractFileUrl}
                onChange={(e) => setContractFileUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
          </div>

          <section className="create-contract-page__preview create-contract-card create-contract-card--preview">
            <h3>Preview</h3>
            <div className="create-contract-page__preview-body">
              <p><strong>Franchisee:</strong> {franchisee.fullName}</p>
              <p><strong>Start Date:</strong> {startDate}</p>
              <p><strong>End Date:</strong> {endDate}</p>
              <p><strong>Region:</strong> {region || "—"}</p>
              <p className="create-contract-page__preview-note">After clicking Send: contract will be created (Drafted) and an email signing link will be sent to the Franchisee (Sent).</p>
            </div>
          </section>

          <div className="create-contract-page__actions">
            <Button type="submit" variant="primary" size="large" disabled={sending}>
              {sending ? "Creating & sending..." : "Create Contract & Send to Franchisee"}
            </Button>
          </div>
        </form>
      ) : canCreate && sent ? (
        <div className="create-contract-page__success create-contract-card">
          <h2>Contract created and sent</h2>
          <p>The contract has been sent to <strong>{franchisee.email}</strong> with a signing link.</p>
          <p><strong>Status:</strong> <span className="create-contract-page__status create-contract-page__status--sent">Sent</span></p>
          <p className="create-contract-page__next">After Franchisee signs (FranchiseeSigned) → Admin signs (Task 2.6) → FullySigned → IAM creates Franchisee account.</p>
          <Link to="/admin/applications" className="create-contract-page__link">← Back to application list</Link>
        </div>
      ) : null}
    </div>
  );
};

export default CreateContractPage;
