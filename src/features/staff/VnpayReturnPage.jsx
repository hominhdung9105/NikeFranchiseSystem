import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import StaffShell from "./StaffShell";
import "./VnpayReturnPage.css";

const currencyFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

const formatCurrency = (value) => currencyFormatter.format(Number(value || 0));

const normalizeRedirectPath = (redirectValue) => {
  if (!redirectValue) return "/pos";

  try {
    const redirectUrl = new URL(redirectValue, window.location.origin);
    if (redirectUrl.origin !== window.location.origin) {
      return "/pos";
    }

    return `${redirectUrl.pathname}${redirectUrl.search}${redirectUrl.hash}`;
  } catch {
    return redirectValue.startsWith("/") ? redirectValue : "/pos";
  }
};

const formatVnpPayDate = (value) => {
  const raw = String(value || "").trim();
  if (!/^\d{14}$/.test(raw)) return "-";

  const year = Number(raw.slice(0, 4));
  const month = Number(raw.slice(4, 6)) - 1;
  const day = Number(raw.slice(6, 8));
  const hour = Number(raw.slice(8, 10));
  const minute = Number(raw.slice(10, 12));
  const second = Number(raw.slice(12, 14));
  const date = new Date(year, month, day, hour, minute, second);

  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
};

const getResponseLabel = (code) => {
  const normalized = String(code || "").trim();
  if (normalized === "00") return "Successful";
  if (normalized === "24") return "Cancelled by customer";
  if (normalized === "09") return "Card or account is not registered";
  if (normalized === "11") return "Payment session expired";
  if (normalized === "12") return "Card or account is locked";
  if (normalized === "51") return "Insufficient balance";
  return normalized ? `Code ${normalized}` : "Unknown";
};

const VnpayReturnPage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const paymentResult = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const responseCode = params.get("vnp_ResponseCode") || "";
    const transactionStatus = params.get("vnp_TransactionStatus") || "";
    const success = responseCode === "00" && transactionStatus === "00";
    const redirectPath = normalizeRedirectPath(params.get("redirect"));
    const rawAmount = Number(params.get("vnp_Amount") || 0);
    const normalizedAmount = rawAmount > 0 ? rawAmount / 100 : 0;

    return {
      hasPayload: Array.from(params.keys()).length > 0,
      success,
      responseCode,
      transactionStatus,
      responseLabel: getResponseLabel(responseCode),
      redirectPath,
      orderInfo: params.get("vnp_OrderInfo") || "-",
      txnRef: params.get("vnp_TxnRef") || "-",
      amount: normalizedAmount,
      bankCode: params.get("vnp_BankCode") || "-",
      bankTranNo: params.get("vnp_BankTranNo") || "-",
      cardType: params.get("vnp_CardType") || "-",
      transactionNo: params.get("vnp_TransactionNo") || "-",
      tmnCode: params.get("vnp_TmnCode") || "-",
      payDate: formatVnpPayDate(params.get("vnp_PayDate")),
      secureHash: params.get("vnp_SecureHash") || "",
    };
  }, [location.search]);

  return (
    <StaffShell
      title="VnPay Payment Result"
      subtitle="Review the payment response returned from VnPay, then head back to POS to continue the sale flow."
    >
      <section className="vnpay-return">
        <article className="staff-card vnpay-return__hero">
          <div className={`vnpay-return__status ${paymentResult.success ? "vnpay-return__status--success" : "vnpay-return__status--warning"}`}>
            {paymentResult.success ? "Payment Successful" : "Payment Not Completed"}
          </div>
          <h2>{paymentResult.orderInfo}</h2>
          <p>
            {paymentResult.hasPayload
              ? `Response: ${paymentResult.responseLabel}. Transaction status: ${paymentResult.transactionStatus || "Unknown"}.`
              : "No VnPay response payload was found in this URL."}
          </p>

          <div className="vnpay-return__hero-actions">
            <button
              type="button"
              className="vnpay-return__primary"
              onClick={() => navigate(paymentResult.redirectPath)}
            >
              Back to POS
            </button>
            <button
              type="button"
              className="vnpay-return__secondary"
              onClick={() => navigate("/staff/shifts")}
            >
              Staff Dashboard
            </button>
          </div>
        </article>

        <section className="vnpay-return__grid">
          <article className="staff-card vnpay-return__summary">
            <h3>Payment Summary</h3>
            <div className="vnpay-return__facts">
              <div>
                <span>Amount</span>
                <strong>{paymentResult.amount ? formatCurrency(paymentResult.amount) : "-"}</strong>
              </div>
              <div>
                <span>Bank</span>
                <strong>{paymentResult.bankCode}</strong>
              </div>
              <div>
                <span>Transaction No</span>
                <strong>{paymentResult.transactionNo}</strong>
              </div>
              <div>
                <span>Paid At</span>
                <strong>{paymentResult.payDate}</strong>
              </div>
            </div>
          </article>

          <article className="staff-card vnpay-return__detail">
            <h3>Gateway Details</h3>
            <div className="vnpay-return__detail-list">
              <div>
                <span>Txn Ref</span>
                <strong>{paymentResult.txnRef}</strong>
              </div>
              <div>
                <span>Response Code</span>
                <strong>{paymentResult.responseCode || "-"}</strong>
              </div>
              <div>
                <span>Transaction Status</span>
                <strong>{paymentResult.transactionStatus || "-"}</strong>
              </div>
              <div>
                <span>Bank Tran No</span>
                <strong>{paymentResult.bankTranNo}</strong>
              </div>
              <div>
                <span>Card Type</span>
                <strong>{paymentResult.cardType}</strong>
              </div>
              <div>
                <span>Terminal Code</span>
                <strong>{paymentResult.tmnCode}</strong>
              </div>
              <div className="vnpay-return__detail-row vnpay-return__detail-row--wide">
                <span>Secure Hash</span>
                <strong>{paymentResult.secureHash || "-"}</strong>
              </div>
            </div>
          </article>
        </section>
      </section>
    </StaffShell>
  );
};

export default VnpayReturnPage;
