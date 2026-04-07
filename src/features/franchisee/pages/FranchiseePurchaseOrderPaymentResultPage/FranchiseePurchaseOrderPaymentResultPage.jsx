import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import FranchiseeShell from "../../components/FranchiseeShell";
import { getPurchaseOrderById } from "../../api/stores";
import { formatCurrencyVnd, formatDateTime } from "@/shared/utils/formatters.js";
import { normalizePurchaseOrderStatusKey } from "@/shared/utils/purchaseOrders.js";
import "./FranchiseePurchaseOrderPaymentResultPage.css";

const POLL_INTERVAL_MS = 2500;
const POLL_TIMEOUT_MS = 10000;

const isPaidStatus = (order) => {
  return Number(order?.statusId) === 10 || normalizePurchaseOrderStatusKey(order?.status) === "paid";
};

const getResponseLabel = (code) => {
  const normalized = String(code || "").trim();
  if (normalized === "00") return "Giao dich thanh cong";
  if (normalized === "24") return "Khach hang huy giao dich";
  if (normalized === "51") return "So du khong du";
  if (!normalized) return "Khong nhan duoc ma phan hoi";
  return `Ma loi ${normalized}`;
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
  return formatDateTime(date, "vi-VN", { second: "2-digit" });
};

const FranchiseePurchaseOrderPaymentResultPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [pollState, setPollState] = useState("idle");
  const [pollError, setPollError] = useState("");
  const [latestOrder, setLatestOrder] = useState(null);

  const result = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const responseCode = params.get("vnp_ResponseCode") || "";
    const rawAmount = Number(params.get("vnp_Amount") || 0);

    return {
      responseCode,
      responseLabel: getResponseLabel(responseCode),
      gatewaySuccess: responseCode === "00",
      orderId:
        params.get("poId") ||
        params.get("purchaseOrderId") ||
        params.get("vnp_TxnRef") ||
        "",
      txnRef: params.get("vnp_TxnRef") || "-",
      transactionNo: params.get("vnp_TransactionNo") || "-",
      amount: rawAmount > 0 ? rawAmount / 100 : 0,
      bankCode: params.get("vnp_BankCode") || "-",
      payDate: formatVnpPayDate(params.get("vnp_PayDate")),
    };
  }, [location.search]);

  const checkOrderStatus = async () => {
    if (!result.orderId) {
      throw new Error("Khong tim thay ma PO trong URL return.");
    }

    const order = await getPurchaseOrderById(result.orderId);
    setLatestOrder(order);
    return isPaidStatus(order);
  };

  useEffect(() => {
    if (!result.gatewaySuccess) {
      setPollState("idle");
      return undefined;
    }

    if (!result.orderId) {
      setPollState("error");
      setPollError("Khong tim thay ma PO de doi soat trang thai thanh toan.");
      return undefined;
    }

    let cancelled = false;
    let timerId = null;
    const startedAt = Date.now();

    const runPoll = async () => {
      try {
        const paid = await checkOrderStatus();
        if (cancelled) return true;

        if (paid) {
          setPollState("confirmed");
          setPollError("");
          return true;
        }

        if (Date.now() - startedAt >= POLL_TIMEOUT_MS) {
          setPollState("timeout");
          return true;
        }

        setPollState("polling");
        return false;
      } catch (error) {
        if (cancelled) return true;

        if (Date.now() - startedAt >= POLL_TIMEOUT_MS) {
          setPollState("timeout");
          return true;
        }

        setPollState("polling");
        setPollError(error.message || "Khong the kiem tra trang thai PO.");
        return false;
      }
    };

    setPollState("polling");

    (async () => {
      const done = await runPoll();
      if (done || cancelled) return;

      timerId = window.setInterval(async () => {
        const finished = await runPoll();
        if (finished && timerId) {
          window.clearInterval(timerId);
        }
      }, POLL_INTERVAL_MS);
    })();

    return () => {
      cancelled = true;
      if (timerId) {
        window.clearInterval(timerId);
      }
    };
  }, [result.gatewaySuccess, result.orderId]);

  const title = !result.gatewaySuccess
    ? "Thanh toan khong thanh cong"
    : pollState === "confirmed"
      ? "Thanh toan da xac nhan"
      : "He thong dang doi soat thanh toan";

  const message = !result.gatewaySuccess
    ? "VNPAY tra ve ma that bai hoac giao dich bi huy. Vui long thu lai."
    : pollState === "confirmed"
      ? "Giao dich da duoc backend xac nhan Paid. Ban co the tiep tuc xu ly don hang."
      : pollState === "timeout"
        ? "Thanh toan cua ban da duoc tiep nhan vong ngoai! He thong dang mat chut thoi gian dong bo hoa."
        : "Dang kiem tra trang thai PO tu backend de dam bao thanh toan duoc ghi nhan chinh xac.";

  return (
    <FranchiseeShell
      title="Payment Result"
      subtitle="Ket qua return tu VNPAY chi mang tinh thong bao. Trang thai cuoi cung duoc xac nhan bang API PO."
    >
      <section className="franchisee-payment-result">
        <article className="franchisee-card franchisee-payment-result__hero">
          {pollState === "confirmed" ? (
            <div className="franchisee-payment-result__confetti" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>
          ) : null}

          <div
            className={`franchisee-payment-result__badge ${
              pollState === "confirmed"
                ? "franchisee-payment-result__badge--success"
                : !result.gatewaySuccess
                  ? "franchisee-payment-result__badge--error"
                  : "franchisee-payment-result__badge--processing"
            }`}
          >
            {title}
          </div>

          <h2>{message}</h2>
          <p>
            Gateway response: <strong>{result.responseLabel}</strong>
          </p>

          <div className="franchisee-payment-result__actions">
            <button
              type="button"
              className="franchisee-btn franchisee-btn--primary"
              onClick={() => navigate("/franchisee/purchase-orders")}
            >
              Xem don hang
            </button>

            {pollState === "confirmed" ? (
              <button
                type="button"
                className="franchisee-btn franchisee-btn--secondary"
                onClick={() => window.print()}
              >
                In hoa don
              </button>
            ) : null}
          </div>

          {pollError ? <p className="franchisee-payment-result__hint">{pollError}</p> : null}
        </article>

        <article className="franchisee-card franchisee-payment-result__grid">
          <div>
            <span>PO ID</span>
            <strong>{result.orderId || "-"}</strong>
          </div>
          <div>
            <span>Txn Ref</span>
            <strong>{result.txnRef}</strong>
          </div>
          <div>
            <span>Transaction No</span>
            <strong>{result.transactionNo}</strong>
          </div>
          <div>
            <span>Amount</span>
            <strong>{result.amount ? formatCurrencyVnd(result.amount) : "-"}</strong>
          </div>
          <div>
            <span>Bank</span>
            <strong>{result.bankCode}</strong>
          </div>
          <div>
            <span>Pay Date</span>
            <strong>{result.payDate}</strong>
          </div>
          <div>
            <span>Latest PO Status</span>
            <strong>{latestOrder?.status || "-"}</strong>
          </div>
          <div>
            <span>Polling State</span>
            <strong>{pollState}</strong>
          </div>
        </article>
      </section>
    </FranchiseeShell>
  );
};

export default FranchiseePurchaseOrderPaymentResultPage;
