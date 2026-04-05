import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import Button from "@/shared/components/atoms/button/Button.jsx";
import Input from "@/shared/components/atoms/input/Input.jsx";
import { getAdminApplicationDetail } from "@/features/franchiseAdmin/api/adminApplications";
import { createContract } from "../../api/contracts";
import "./CreateContractPage.css";

const getDefaultContractStartDate = () => {
  const now = new Date();
  const firstDayNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return firstDayNextMonth.toISOString().slice(0, 10);
};

const CreateContractPage = () => {
  const [searchParams] = useSearchParams();
  const applicationId = searchParams.get("applicationId");

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(Boolean(applicationId));
  const [error, setError] = useState(null);
  const [startDate, setStartDate] = useState(getDefaultContractStartDate());
  const [region, setRegion] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [createdContract, setCreatedContract] = useState(null);

  useEffect(() => {
    if (!applicationId) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const loadApplication = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getAdminApplicationDetail(applicationId);

        if (cancelled) return;

        setApplication(data);
        setRegion(data?.preferredRegion || "");
      } catch (apiError) {
        if (!cancelled) {
          setError(apiError.message || "Unable to load application details.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadApplication();

    return () => {
      cancelled = true;
    };
  }, [applicationId]);

  const franchiseeId =
    application?.franchiseeId ||
    application?.franchisee?.id ||
    application?.approvedFranchiseeId ||
    "";

  const canCreate = Boolean(applicationId && franchiseeId);

  const handleCreateContract = async (event) => {
    event.preventDefault();

    if (!franchiseeId) {
      setSubmitError("This application does not have a franchiseeId yet.");
      return;
    }

    if (!startDate) {
      setSubmitError("Start date is required.");
      return;
    }

    if (!region.trim()) {
      setSubmitError("Region is required.");
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError(null);
      const contract = await createContract({
        franchiseeId,
        applicationId,
        startDate: `${startDate}T00:00:00Z`,
        region: region.trim(),
      });
      setCreatedContract(contract);
    } catch (apiError) {
      setSubmitError(apiError.message || "Failed to create contract.");
    } finally {
      setSubmitting(false);
    }
  };

  const formatVND = (value) => {
    if (value == null) return "-";
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
      maximumFractionDigits: 0,
    }).format(Number(value));
  };

  if (!applicationId) {
    return (
      <div className="create-contract-page">
        <header className="create-contract-page__header">
          <h1 className="create-contract-page__title">Create Contract</h1>
          <p className="create-contract-page__subtitle">
            No application selected. Open this page from an approved application first.
          </p>
        </header>
        <div className="create-contract-card">
          <Link to="/admin/applications" className="create-contract-page__link">
            Back to application list
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="create-contract-page">
        <header className="create-contract-page__header">
          <h1 className="create-contract-page__title">Create Contract</h1>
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
          <h1 className="create-contract-page__title">Create Contract</h1>
        </header>
        <div className="create-contract-card">
          <p className="create-contract-page__error">{error || "Application not found."}</p>
          <Link to="/admin/applications" className="create-contract-page__link">
            Back to application list
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="create-contract-page">
      <header className="create-contract-page__header">
        <h1 className="create-contract-page__title">Create Contract</h1>
        <p className="create-contract-page__subtitle">
          Contract creation is now the canonical create-and-send flow. After creation, the backend issues the signing
          token/link automatically.
        </p>
      </header>

      <section className="create-contract-page__franchisee create-contract-card">
        <h2>Franchisee Information</h2>
        <div className="create-contract-page__franchisee-grid">
          <div><strong>Full Name:</strong> {application.fullName || "-"}</div>
          <div><strong>Email:</strong> {application.email || "-"}</div>
          <div><strong>Phone Number:</strong> {application.phoneNumber || "-"}</div>
          <div><strong>Preferred Region:</strong> {application.preferredRegion || "-"}</div>
          <div><strong>Expected Investment Capital:</strong> {formatVND(application.expectedCapital)}</div>
          <div><strong>Franchisee ID:</strong> {franchiseeId || "-"}</div>
        </div>
      </section>

      {!canCreate ? (
        <div className="create-contract-card create-contract-page__warning">
          <p>
            <strong>Contract cannot be created yet.</strong> This application does not have a franchisee account reference yet.
          </p>
          <Link to="/admin/applications" className="create-contract-page__link">
            Back to application list
          </Link>
        </div>
      ) : createdContract ? (
        <div className="create-contract-page__success create-contract-card">
          <h2>Contract created successfully</h2>
          <p>
            The backend has already issued the signing link for <strong>{application.email || "the franchisee"}</strong>.
          </p>
          <p><strong>Contract Code:</strong> {createdContract.code || "-"}</p>
          <p><strong>Status:</strong> <span className="create-contract-page__status create-contract-page__status--sent">{createdContract.status || "Sent"}</span></p>
          <p className="create-contract-page__next">
            The franchisee can now open the one-time signing link and upload the signed PDF with the same token.
          </p>
          <Link to="/admin/applications" className="create-contract-page__link">
            Back to application list
          </Link>
        </div>
      ) : (
        <form onSubmit={handleCreateContract} className="create-contract-page__form create-contract-card">
          <h2>Contract Information</h2>
          {submitError ? <p className="create-contract-page__error">{submitError}</p> : null}

          <div className="create-contract-page__form-grid">
            <div className="create-contract-page__field">
              <label>Start Date</label>
              <Input
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                required
              />
            </div>

            <div className="create-contract-page__field">
              <label>Region</label>
              <Input
                type="text"
                value={region}
                onChange={(event) => setRegion(event.target.value)}
                placeholder="e.g. Ho Chi Minh"
                required
              />
            </div>
          </div>

          <section className="create-contract-page__preview create-contract-card create-contract-card--preview">
            <h3>Preview</h3>
            <div className="create-contract-page__preview-body">
              <p><strong>Franchisee:</strong> {application.fullName || "-"}</p>
              <p><strong>Application ID:</strong> {applicationId}</p>
              <p><strong>Start Date:</strong> {startDate || "-"}</p>
              <p><strong>Region:</strong> {region || "-"}</p>
              <p className="create-contract-page__preview-note">
                After clicking Create, the contract is created and sent in one backend flow.
              </p>
            </div>
          </section>

          <div className="create-contract-page__actions">
            <Button type="submit" variant="primary" size="large" disabled={submitting}>
              {submitting ? "Creating contract..." : "Create Contract"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
};

export default CreateContractPage;

