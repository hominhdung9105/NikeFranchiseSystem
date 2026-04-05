const PosCartPanel = ({
  paymentMethod,
  setPaymentMethod,
  cart,
  formatCurrency,
  changeQuantity,
  removeFromCart,
  totalItems,
  subtotal,
  pendingPayment,
  refreshingPayment,
  refreshPendingPayment,
  createEmptyPending,
  setPendingPayment,
  handleCheckout,
  submitting,
}) => (
  <section className="staff-card pos-page__cart-panel">
    <div className="pos-page__section-header pos-page__section-header--stacked">
      <div>
        <h2>Current cart</h2>
        <p>Cart lives in the browser until you submit the order.</p>
      </div>
      <div className="pos-page__payment-switch">
        <button
          type="button"
          className={paymentMethod === "cash" ? "pos-page__payment-button pos-page__payment-button--active" : "pos-page__payment-button"}
          onClick={() => setPaymentMethod("cash")}
        >
          Cash
        </button>
        <button
          type="button"
          className={paymentMethod === "vnpay" ? "pos-page__payment-button pos-page__payment-button--active" : "pos-page__payment-button"}
          onClick={() => setPaymentMethod("vnpay")}
        >
          VnPay
        </button>
      </div>
    </div>

    <div className="pos-page__cart-list">
      {cart.length === 0 ? (
        <div className="pos-page__feedback">Select products from the catalog to start a sale.</div>
      ) : (
        cart.map((item) => (
          <article key={item.variantId} className="pos-page__cart-item">
            <div>
              <strong>{item.productName}</strong>
              <div className="pos-page__muted">{item.color || "Standard"} • {item.size || "One size"} • {item.sku || "No SKU"}</div>
              <div className="pos-page__muted">{formatCurrency(item.price)} each • {item.availableQuantity} available</div>
            </div>
            <div className="pos-page__cart-actions">
              <div className="pos-page__qty-control">
                <button type="button" onClick={() => changeQuantity(item.variantId, -1)}>-</button>
                <span>{item.cartQuantity}</span>
                <button type="button" onClick={() => changeQuantity(item.variantId, 1)}>+</button>
              </div>
              <strong>{formatCurrency(item.price * item.cartQuantity)}</strong>
              <button type="button" className="pos-page__remove" onClick={() => removeFromCart(item.variantId)}>Remove</button>
            </div>
          </article>
        ))
      )}
    </div>

    <div className="pos-page__totals">
      <div><span>Items</span><strong>{totalItems}</strong></div>
      <div><span>Subtotal</span><strong>{formatCurrency(subtotal)}</strong></div>
      <div><span>Payment method</span><strong>{paymentMethod === "cash" ? "Cash" : "VnPay"}</strong></div>
    </div>

    {pendingPayment.orderId ? (
      <div className="pos-page__pending-panel">
        <div>
          <div className="pos-page__pending-label">Pending VnPay order</div>
          <strong>{pendingPayment.orderCode}</strong>
          <div className="pos-page__muted">Transaction: {pendingPayment.transactionCode || "Waiting..."}</div>
        </div>
        <div className="pos-page__pending-actions">
          <button type="button" className="pos-page__secondary-button" onClick={() => window.open(pendingPayment.paymentUrl, "_blank", "noopener,noreferrer")}>
            Open VnPay
          </button>
          <button type="button" className="pos-page__secondary-button" onClick={() => refreshPendingPayment(false)} disabled={refreshingPayment}>
            {refreshingPayment ? "Checking..." : "Refresh Status"}
          </button>
          <button type="button" className="pos-page__ghost-button" onClick={() => setPendingPayment(createEmptyPending())}>
            Clear Panel
          </button>
        </div>
      </div>
    ) : null}

    <button type="button" className="pos-page__checkout" onClick={handleCheckout} disabled={submitting || cart.length === 0}>
      {submitting ? "Processing..." : paymentMethod === "cash" ? "Complete Cash Sale" : "Create VnPay Order"}
    </button>
  </section>
);

export default PosCartPanel;
