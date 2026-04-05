const PosVnpayReturnModal = ({ vnpayReturn, formatCurrency, closeReturn }) => {
  if (!vnpayReturn) return null;

  return (
    <div className="pos-page__return-overlay" onClick={closeReturn}>
      <section
        className={`staff-card pos-page__return-modal ${vnpayReturn.success ? "pos-page__return-modal--success" : "pos-page__return-modal--warning"}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="pos-page__return-header">
          <div>
            <div className="pos-page__pending-label">VnPay return</div>
            <h2>{vnpayReturn.success ? "Payment Successful" : "Payment Not Completed"}</h2>
            <p>
              Order {vnpayReturn.orderCode} has returned from VnPay with status {vnpayReturn.responseLabel}.
            </p>
          </div>
          <button type="button" className="pos-page__ghost-button" onClick={closeReturn}>
            Close
          </button>
        </div>

        <div className="pos-page__return-grid">
          <div>
            <span>Amount</span>
            <strong>{vnpayReturn.amount ? formatCurrency(vnpayReturn.amount) : "-"}</strong>
          </div>
          <div>
            <span>Bank</span>
            <strong>{vnpayReturn.bankCode}</strong>
          </div>
          <div>
            <span>Transaction No</span>
            <strong>{vnpayReturn.transactionNo}</strong>
          </div>
          <div>
            <span>Paid At</span>
            <strong>{vnpayReturn.payDate}</strong>
          </div>
        </div>
      </section>
    </div>
  );
};

export default PosVnpayReturnModal;
