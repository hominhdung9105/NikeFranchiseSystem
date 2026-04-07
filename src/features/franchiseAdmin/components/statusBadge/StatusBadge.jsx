import "./StatusBadge.css";

const STATUS_CLASS_MAP = {
  submitted:            "status-badge--submitted",
  assigned:             "status-badge--assigned",
  appointmentscheduled: "status-badge--appointment-scheduled",
  surveysubmitted:      "status-badge--survey-submitted",
  surveyapproved:       "status-badge--survey-approved",
  surveyrejected:       "status-badge--survey-rejected",
  packageselected:      "status-badge--package-selected",
  contractdrafting:     "status-badge--contract-drafting",
  contracted:           "status-badge--contracted",
  withdrawn:            "status-badge--withdrawn",
  approvedapplication:  "status-badge--approved",
  rejectedapplication:  "status-badge--rejected",
  approvedbyadmin:      "status-badge--approved",
  rejectedbyadmin:      "status-badge--rejected",
  active:               "status-badge--approved",
  suspended:            "status-badge--rejected",
  terminated:           "status-badge--withdrawn",
  drafted:              "status-badge--submitted",
  sent:                 "status-badge--assigned",
  franchiseesigned:     "status-badge--contracted",
  fullysigned:          "status-badge--approved",
  construction:         "status-badge--submitted",
  finishing:            "status-badge--appointment-scheduled",
  inspection:           "status-badge--survey-submitted",
  operational:          "status-badge--approved",
  closed:               "status-badge--withdrawn",
  pendingfranchiseeapproval: "status-badge--appointment-scheduled",
  cancelledbyfranchisee: "status-badge--withdrawn",
  draft:     "status-badge--submitted",
  shipped:   "status-badge--appointment-scheduled",
  delivered: "status-badge--approved",
  // legacy
  pending:   "status-badge--submitted",
  approved:  "status-badge--approved",
  rejected:  "status-badge--rejected",
};

const getStatusClassName = (status = "") => {
  const key = String(status).toLowerCase().replace(/[^a-z]/g, "");
  return `status-badge ${STATUS_CLASS_MAP[key] || "status-badge--default"}`;
};

const StatusBadge = ({ status, className = "" }) => {
  const extraClassName = String(className || "").trim();
  return <span className={`${getStatusClassName(status)} ${extraClassName}`.trim()}>{status || "Unknown"}</span>;
};

export default StatusBadge;
