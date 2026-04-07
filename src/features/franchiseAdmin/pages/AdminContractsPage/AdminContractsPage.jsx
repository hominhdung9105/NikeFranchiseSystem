import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import Pagination from "@/shared/components/molecules/pagination/Pagination";
import { getContractStatuses } from "@/shared/api/statuses";
import AdminMenu from "../../components/adminMenu/AdminMenu";
import StatusBadge from "../../components/statusBadge/StatusBadge";
import { getAdminContractById, getAdminContracts, terminateAdminContract } from "../../api/adminContracts";
import "../ApplicationListPage/ApplicationListPage.css";
import "../AdminShared.css";
import "./AdminContractsPage.css";

const PAGE_SIZE = 20;

const fmtDate = (value) => {
  if (!value) return "-";
  return String(value).slice(0, 10);
};

const fmtDateTime = (value) => {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleString("en-GB", {
    hour12: false,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const fmtRate = (value) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";
  return `${Number(value).toFixed(1)}%`;
};

const fmtDuration = (months) => {
  if (months === null || months === undefined || Number.isNaN(Number(months))) return "-";
  const value = Number(months);
  return `${value} months`;
};

const getStatusDisplayName = (status, options = []) =>
  options.find(
    (item) =>
      item.value === String(status || "") ||
      item.name === String(status || "") ||
      (Number.isFinite(Number(status)) && item.id === Number(status))
  )?.displayName ||
  options.find(
    (item) =>
      String(item.value || "").toLowerCase() === String(status || "").toLowerCase() ||
      String(item.name || "").toLowerCase() === String(status || "").toLowerCase()
  )?.displayName ||
  status ||
  "Unknown";

const isFullySignedStatus = (status) =>
  String(status || "").toLowerCase().replace(/[^a-z]/g, "") === "fullysigned";

const AdminContractsPage = () => {
  const [contracts, setContracts] = useState([]);
  const [selectedContract, setSelectedContract] = useState(null);
  const [statusOptions, setStatusOptions] = useState([]);
  const [status, setStatus] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [terminating, setTerminating] = useState(false);
  const [confirmTerminateOpen, setConfirmTerminateOpen] = useState(false);
  const [apiError, setApiError] = useState("");
  const [pagination, setPagination] = useState({
    totalPages: 1,
    totalCount: 0,
    hasNext: false,
    hasPrevious: false,
  });

  useEffect(() => {
    setPage(1);
  }, [status, search]);

  useEffect(() => {
    let cancelled = false;

    const loadStatusOptions = async () => {
      try {
        const options = await getContractStatuses();
        if (!cancelled) {
          setStatusOptions(Array.isArray(options) ? options : []);
        }
      } catch {
        if (!cancelled) {
          setStatusOptions([]);
        }
      }
    };

    loadStatusOptions();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadContracts = async () => {
      try {
        setLoading(true);
        setApiError("");

        const response = await getAdminContracts({
          status,
          page,
          pageSize: PAGE_SIZE,
          searchTerm: search,
        });

        if (cancelled) return;

        setContracts(Array.isArray(response.items) ? response.items : []);
        setPagination({
          totalPages: response.totalPages || 1,
          totalCount: response.totalCount || 0,
          hasNext: Boolean(response.hasNext),
          hasPrevious: Boolean(response.hasPrevious),
        });
      } catch (error) {
        if (cancelled) return;

        const message = error.message || "Unable to load contracts.";
        setApiError(message);
        setContracts([]);
        toast.error(message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadContracts();

    return () => {
      cancelled = true;
    };
  }, [page, search, status]);

  const handleOpenDetail = async (contractId) => {
    if (!contractId) return;

    try {
      setDetailLoading(true);
      const detail = await getAdminContractById(contractId);
      setSelectedContract(detail);
    } catch (error) {
      toast.error(error.message || "Unable to load contract detail.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleTerminate = async () => {
    if (!selectedContract?.id || !isFullySignedStatus(selectedContract.status)) return;

    setConfirmTerminateOpen(true);
  };

  const handleConfirmTerminate = async () => {
    if (!selectedContract?.id || !isFullySignedStatus(selectedContract.status)) return;

    try {
      setTerminating(true);
      const message = await terminateAdminContract(selectedContract.id);

      toast.success(typeof message === "string" ? message : "Contract terminated successfully.");

      setSelectedContract((current) =>
        current
          ? {
              ...current,
              status: "Terminated",
            }
          : current,
      );

      setContracts((current) =>
        current.map((item) =>
          item.id === selectedContract.id
            ? {
                ...item,
                status: "Terminated",
              }
            : item,
        ),
      );
    } catch (error) {
      if (error?.status === 404) {
        toast.error("Contract not found.");
      } else if (error?.status === 409) {
        toast.error("Only FullySigned contracts can be terminated.");
      } else {
        toast.error(error.message || "Unable to terminate contract.");
      }
    } finally {
      setTerminating(false);
      setConfirmTerminateOpen(false);
    }
  };

  const contractCountLabel = useMemo(() => {
    if (!pagination.totalCount) return "No contracts";
    if (pagination.totalCount === 1) return "1 contract";
    return `${pagination.totalCount} contracts`;
  }, [pagination.totalCount]);

  return (
    <section className="admin-page">
      <header className="admin-page__header">
        <h1>Contracts</h1>
        <p>Review franchise contracts, status, and signed files.</p>
        {!!apiError && <p className="admin-contracts__feedback admin-contracts__feedback--error">{apiError}</p>}
      </header>

      <AdminMenu />

      <div className="admin-contracts__filters">
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="All">All</option>
          {statusOptions.map((item) => (
            <option key={item.value} value={item.value}>
              {item.displayName}
            </option>
          ))}
        </select>

        <input
          type="search"
          placeholder="Search by code, franchisee name or email"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search contracts"
        />
      </div>

      <div className="admin-table-wrap admin-surface">
        <table className="application-table admin-contracts__table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Franchisee</th>
              <th>Package</th>
              <th>Royalty</th>
              <th>Period</th>
              <th>Region</th>
              <th>Status</th>
              <th>Created At</th>
            </tr>
          </thead>
          <tbody>
            {contracts.map((item) => (
              <tr
                key={item.id || item.code}
                className="application-table__row admin-contracts__row"
                onClick={() => handleOpenDetail(item.id)}
              >
                <td>
                  <div className="admin-contracts__code">{item.code || "-"}</div>
                </td>
                <td>
                  <div>{item.franchiseeName || "-"}</div>
                  <div className="admin-contracts__sub">{item.franchiseeEmail || "-"}</div>
                </td>
                <td>{item.packageName || "-"}</td>
                <td>
                  <span className="admin-contracts__rate">{fmtRate(item.royaltyRate)}</span>
                </td>
                <td>
                  <div>{fmtDate(item.startDate)}</div>
                  <div className="admin-contracts__sub">to {fmtDate(item.endDate)}</div>
                </td>
                <td>{item.region || "-"}</td>
                <td>
                  <StatusBadge status={getStatusDisplayName(item.status, statusOptions)} />
                </td>
                <td>{fmtDate(item.createdAt)}</td>
              </tr>
            ))}

            {!loading && contracts.length === 0 && (
              <tr>
                <td colSpan={8} style={{ textAlign: "center", padding: "20px" }}>
                  No contracts found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        page={page}
        totalPages={pagination.totalPages}
        totalCount={pagination.totalCount}
        hasPrevious={pagination.hasPrevious}
        hasNext={pagination.hasNext}
        loading={loading}
        onPageChange={setPage}
      />

      <p className="admin-contracts__feedback">{contractCountLabel}</p>

      {selectedContract && (
        <div className="admin-contracts__modal-overlay" onClick={() => setSelectedContract(null)}>
          <div className="admin-contracts__modal" onClick={(event) => event.stopPropagation()}>
            <h2>Contract Detail: {selectedContract.code || "-"}</h2>

            {!detailLoading ? (
              <>
                <div className="admin-contracts__grid">
                  <p className="admin-contracts__line"><strong>Franchisee:</strong> {selectedContract.franchiseeName || "-"}</p>
                  <p className="admin-contracts__line"><strong>Email:</strong> {selectedContract.franchiseeEmail || "-"}</p>
                  <p className="admin-contracts__line"><strong>Package:</strong> {selectedContract.packageName || "-"}</p>
                  <p className="admin-contracts__line"><strong>Royalty Rate:</strong> {fmtRate(selectedContract.royaltyRate)}</p>
                  <p className="admin-contracts__line"><strong>Duration:</strong> {fmtDuration(selectedContract.durationMonths)}</p>
                  <p className="admin-contracts__line"><strong>Region:</strong> {selectedContract.region || "-"}</p>
                  <p className="admin-contracts__line"><strong>Start Date:</strong> {fmtDate(selectedContract.startDate)}</p>
                  <p className="admin-contracts__line"><strong>End Date:</strong> {fmtDate(selectedContract.endDate)}</p>
                  <p className="admin-contracts__line"><strong>Status:</strong> {getStatusDisplayName(selectedContract.status, statusOptions)}</p>
                  <p className="admin-contracts__line"><strong>Franchisee Signed At:</strong> {fmtDateTime(selectedContract.franchiseeSignedAt)}</p>
                  <p className="admin-contracts__line"><strong>Admin Signed At:</strong> {fmtDateTime(selectedContract.adminSignedAt)}</p>
                  <p className="admin-contracts__line"><strong>Created At:</strong> {fmtDateTime(selectedContract.createdAt)}</p>
                  <p className="admin-contracts__line"><strong>Updated At:</strong> {fmtDateTime(selectedContract.updatedAt)}</p>
                  <p className="admin-contracts__line"><strong>Reject Reason:</strong> {selectedContract.rejectReason || "-"}</p>
                </div>

                <div className="admin-contracts__link-row">
                  {!!selectedContract.contractFileUrl && (
                    <a
                      className="admin-contracts__link"
                      href={selectedContract.contractFileUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open Contract File
                    </a>
                  )}

                  {!!selectedContract.signedContractFileUrl && (
                    <a
                      className="admin-contracts__link"
                      href={selectedContract.signedContractFileUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open Signed Contract
                    </a>
                  )}
                </div>
              </>
            ) : null}

            <div className="admin-contracts__actions">
              {isFullySignedStatus(selectedContract.status) && (
                <button
                  className="admin-contracts__btn admin-contracts__btn--terminate"
                  type="button"
                  onClick={handleTerminate}
                  disabled={terminating || confirmTerminateOpen}
                >
                  {terminating ? "Terminating..." : "Terminate"}
                </button>
              )}
              <button className="admin-contracts__btn" type="button" onClick={() => setSelectedContract(null)}>
                Close
              </button>
            </div>
          </div>

          {confirmTerminateOpen ? (
            <div className="admin-contracts__confirm-overlay" onClick={() => setConfirmTerminateOpen(false)}>
              <div className="admin-contracts__confirm-dialog" onClick={(event) => event.stopPropagation()}>
                <h3>Confirm Termination</h3>
                <p>
                  Are you sure you want to terminate contract <strong>{selectedContract.code || "-"}</strong>?
                </p>

                <div className="admin-contracts__confirm-actions">
                  <button
                    type="button"
                    className="admin-contracts__btn"
                    onClick={() => setConfirmTerminateOpen(false)}
                    disabled={terminating}
                  >
                    Keep Contract
                  </button>
                  <button
                    type="button"
                    className="admin-contracts__btn admin-contracts__btn--terminate"
                    onClick={handleConfirmTerminate}
                    disabled={terminating}
                  >
                    {terminating ? "Terminating..." : "Confirm Terminate"}
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
};

export default AdminContractsPage;
