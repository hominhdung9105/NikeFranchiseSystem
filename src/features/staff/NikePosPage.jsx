import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import StaffShell from "./StaffShell";
import {
  createPosOrder,
  getPosOrderPayment,
  getPosProducts,
  initPosVnpay,
  posPaymentMethods,
} from "@/shared/api/pos.js";
import "./NikePosPage.css";

const currencyFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

const formatCurrency = (value) => currencyFormatter.format(Number(value || 0));

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const formatVnpayDateTime = (value) => {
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

const getVnpayResponseLabel = (code) => {
  const normalized = String(code || "").trim();
  if (normalized === "00") return "Successful";
  if (normalized === "24") return "Cancelled by customer";
  if (normalized === "09") return "Card or account is not registered";
  if (normalized === "11") return "Payment session expired";
  if (normalized === "12") return "Card or account is locked";
  if (normalized === "51") return "Insufficient balance";
  return normalized ? `Code ${normalized}` : "Unknown";
};

const extractVnpayOrderCode = (orderInfo = "") => {
  const match = String(orderInfo || "").match(/ORD[0-9A-Za-z-]+/i);
  return match?.[0] || String(orderInfo || "-").trim() || "-";
};

const createEmptyPending = () => ({
  orderId: "",
  orderCode: "",
  paymentUrl: "",
  paymentId: "",
  transactionCode: "",
});

const getProductPriceLabel = (product) => {
  if (!product) return formatCurrency(0);
  if (product.minPrice === product.maxPrice) {
    return formatCurrency(product.minPrice);
  }

  return `From ${formatCurrency(product.minPrice)}`;
};

const NikePosPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");
  const [selectedProductKey, setSelectedProductKey] = useState("");
  const [variantModalOpen, setVariantModalOpen] = useState(false);

  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [submitting, setSubmitting] = useState(false);
  const [pendingPayment, setPendingPayment] = useState(createEmptyPending());
  const [refreshingPayment, setRefreshingPayment] = useState(false);

  const catalogProducts = useMemo(() => (Array.isArray(products) ? products : []), [products]);

  const selectedProduct = useMemo(
    () => catalogProducts.find((item) => item.productKey === selectedProductKey) || catalogProducts[0] || null,
    [catalogProducts, selectedProductKey]
  );

  useEffect(() => {
    if (catalogProducts.length === 0) {
      setSelectedProductKey("");
      setVariantModalOpen(false);
      return;
    }

    setSelectedProductKey((current) => {
      if (catalogProducts.some((item) => item.productKey === current)) {
        return current;
      }

      return catalogProducts[0].productKey;
    });
  }, [catalogProducts]);

  const vnpayReturn = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const responseCode = params.get("vnp_ResponseCode") || "";
    const transactionStatus = params.get("vnp_TransactionStatus") || "";
    const hasPayload = Array.from(params.keys()).some((key) => key.startsWith("vnp_"));

    if (!hasPayload) {
      return null;
    }

    return {
      success: responseCode === "00" && transactionStatus === "00",
      responseCode,
      transactionStatus,
      responseLabel: getVnpayResponseLabel(responseCode),
      amount: Number(params.get("vnp_Amount") || 0) / 100,
      bankCode: params.get("vnp_BankCode") || "-",
      bankTranNo: params.get("vnp_BankTranNo") || "-",
      cardType: params.get("vnp_CardType") || "-",
      orderCode: extractVnpayOrderCode(params.get("vnp_OrderInfo") || ""),
      payDate: formatVnpayDateTime(params.get("vnp_PayDate")),
      transactionNo: params.get("vnp_TransactionNo") || "-",
      txnRef: params.get("vnp_TxnRef") || "-",
    };
  }, [location.search]);

  const loadProducts = useCallback(async (keyword) => {
    try {
      setProductsLoading(true);
      setProductsError("");
      const response = await getPosProducts({ keyword, page: 1, pageSize: 24 });
      setProducts(Array.isArray(response.items) ? response.items : []);
    } catch (error) {
      setProducts([]);
      setProductsError(error.message || "Unable to load product catalog.");
    } finally {
      setProductsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadProducts(search.trim());
    }, 250);

    return () => window.clearTimeout(timer);
  }, [search, loadProducts]);

  const refreshPendingPayment = useCallback(async (silent = false) => {
    if (!pendingPayment.orderId) return;

    try {
      setRefreshingPayment(true);
      const payment = await getPosOrderPayment(pendingPayment.orderId);

      if (String(payment.status).toLowerCase() === "paid") {
        toast.success("Payment completed successfully.");
        setPendingPayment(createEmptyPending());
      } else if (!silent) {
        toast.info(`Current payment status: ${payment.status}`);
      }
    } catch (error) {
      if (!silent) {
        toast.error(error.message || "Unable to refresh payment status.");
      }
    } finally {
      setRefreshingPayment(false);
    }
  }, [pendingPayment.orderId]);

  useEffect(() => {
    if (!pendingPayment.orderId) return undefined;

    const intervalId = window.setInterval(() => {
      refreshPendingPayment(true);
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, [pendingPayment.orderId, refreshPendingPayment]);

  const addToCart = (product) => {
    setCart((current) => {
      const existing = current.find((item) => item.variantId === product.variantId);
      if (existing) {
        return current.map((item) =>
          item.variantId === product.variantId
            ? {
                ...item,
                cartQuantity: Math.min(item.cartQuantity + 1, item.availableQuantity),
              }
            : item
        );
      }

      return [
        ...current,
        {
          ...product,
          availableQuantity: product.quantity,
          cartQuantity: 1,
        },
      ];
    });

    toast.success(`${product.productName} added to cart.`);
  };

  const changeQuantity = (variantId, delta) => {
    setCart((current) =>
      current
        .map((item) => {
          if (item.variantId !== variantId) return item;
          const nextQuantity = Math.min(Math.max(item.cartQuantity + delta, 0), item.availableQuantity);
          return {
            ...item,
            cartQuantity: nextQuantity,
          };
        })
        .filter((item) => item.cartQuantity > 0)
    );
  };

  const removeFromCart = (variantId) => {
    setCart((current) => current.filter((item) => item.variantId !== variantId));
  };

  const subtotal = useMemo(
    () => cart.reduce((total, item) => total + item.price * item.cartQuantity, 0),
    [cart]
  );

  const totalItems = useMemo(
    () => cart.reduce((total, item) => total + item.cartQuantity, 0),
    [cart]
  );

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error("Please add at least one product before checkout.");
      return;
    }

    try {
      setSubmitting(true);
      const order = await createPosOrder({
        paymentMethod: paymentMethod === "cash" ? posPaymentMethods.cash : posPaymentMethods.vnpay,
        items: cart.map((item) => ({
          productVariantId: item.variantId,
          quantity: item.cartQuantity,
        })),
      });

      if (paymentMethod === "cash") {
        toast.success(`Cash order ${order.orderCode} completed.`);
        setPendingPayment(createEmptyPending());
        setCart([]);
        return;
      }

      const paymentInit = await initPosVnpay(order.orderId, `${window.location.origin}/pos`);
      setPendingPayment({
        orderId: order.orderId,
        orderCode: order.orderCode,
        paymentUrl: paymentInit.paymentUrl,
        paymentId: paymentInit.paymentId,
        transactionCode: paymentInit.transactionCode,
      });
      setCart([]);
      toast.success(`VnPay order ${order.orderCode} created. Open payment link and wait for confirmation.`);
    } catch (error) {
      toast.error(error.message || "Unable to create order.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StaffShell
      title="POS"
      subtitle="Search available products in your store, build the cart locally, and complete cash or VnPay orders with the live POS APIs."
    >
      <section className="staff-grid">
        <article className="staff-card pos-page__kpi">
          <div className="pos-page__kpi-label">Catalog results</div>
          <div className="pos-page__kpi-value">{catalogProducts.length}</div>
        </article>
        <article className="staff-card pos-page__kpi">
          <div className="pos-page__kpi-label">Items in cart</div>
          <div className="pos-page__kpi-value">{totalItems}</div>
        </article>
        <article className="staff-card pos-page__kpi">
          <div className="pos-page__kpi-label">Cart total</div>
          <div className="pos-page__kpi-value pos-page__kpi-value--money">{formatCurrency(subtotal)}</div>
        </article>
        <article className="staff-card pos-page__kpi">
          <div className="pos-page__kpi-label">Pending payment</div>
          <div className="pos-page__kpi-value">{pendingPayment.orderCode || "None"}</div>
        </article>
      </section>

      <section className="pos-page__layout">
        <section className="staff-card pos-page__catalog">
          <div className="pos-page__section-header">
            <div>
              <h2>Product search</h2>
              <p>Only products available in your assigned store are shown here.</p>
            </div>
            <input
              className="pos-page__search-input"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by product name, SKU, color, or size"
            />
          </div>

          {productsLoading ? <div className="pos-page__feedback">Loading catalog...</div> : null}
          {productsError ? <div className="pos-page__feedback pos-page__feedback--error">{productsError}</div> : null}

          <div className="pos-page__product-grid">
            {!productsLoading && catalogProducts.length === 0 ? (
              <div className="pos-page__feedback">No products match this search.</div>
            ) : (
              catalogProducts.map((product) => {
                const isActive = selectedProduct?.productKey === product.productKey;

                return (
                  <button
                    key={product.productKey}
                    type="button"
                    className={isActive ? "pos-page__product-card pos-page__product-card--active" : "pos-page__product-card"}
                    onClick={() => {
                      setSelectedProductKey(product.productKey);
                      setVariantModalOpen(true);
                    }}
                  >
                    <div className="pos-page__product-top">
                      <img
                        src={product.image || "https://placehold.co/240x180/111827/f8fafc?text=NIKE"}
                        alt={product.productName}
                      />
                      <span className={product.totalQuantity <= 3 ? "pos-page__stock pos-page__stock--low" : "pos-page__stock"}>
                        {product.totalQuantity} in stock
                      </span>
                    </div>
                    <div className="pos-page__product-body">
                      <strong>{product.productName}</strong>
                      <span>{product.variantCount} variants available</span>
                      <div className="pos-page__product-price">{getProductPriceLabel(product)}</div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {selectedProduct && variantModalOpen ? (
            <div className="pos-page__variant-overlay" onClick={() => setVariantModalOpen(false)}>
            <div className="pos-page__variant-panel" onClick={(event) => event.stopPropagation()}>
              <div className="pos-page__variant-header">
                <div className="pos-page__variant-hero">
                  <div className="pos-page__variant-hero-media">
                    <img
                      src={selectedProduct.image || "https://placehold.co/240x180/111827/f8fafc?text=NIKE"}
                      alt={selectedProduct.productName}
                    />
                  </div>
                  <div className="pos-page__variant-hero-copy">
                    <h3>{selectedProduct.productName}</h3>
                    <p>Choose the exact color and size variant before adding this product to the cart.</p>
                    <div className="pos-page__variant-summary">
                      <div>
                        <span>Price range</span>
                        <strong>{getProductPriceLabel(selectedProduct)}</strong>
                      </div>
                      <div>
                        <span>Total stock</span>
                        <strong>{selectedProduct.totalQuantity}</strong>
                      </div>
                      <div>
                        <span>Variants</span>
                        <strong>{selectedProduct.variantCount}</strong>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="pos-page__variant-header-actions">
                  <span className="pos-page__variant-pill">{selectedProduct.variantCount} variants</span>
                  <button
                    type="button"
                    className="pos-page__ghost-button"
                    onClick={() => setVariantModalOpen(false)}
                  >
                    Close
                  </button>
                </div>
              </div>

              <div className="pos-page__variant-grid">
                {selectedProduct.variants.map((variant) => (
                  <article key={variant.variantId} className="pos-page__variant-card">
                    <div className="pos-page__variant-card-main">
                      <strong>{variant.color || "Standard"} / {variant.size || "One size"}</strong>
                      <div className="pos-page__muted">{variant.sku || "No SKU"}</div>
                      <div className="pos-page__variant-price">{formatCurrency(variant.price)}</div>
                    </div>
                    <div className="pos-page__variant-actions">
                      <span className={variant.quantity <= 3 ? "pos-page__stock pos-page__stock--low pos-page__stock--inline" : "pos-page__stock pos-page__stock--inline"}>
                        {variant.quantity > 0 ? `${variant.quantity} left` : "Out of stock"}
                      </span>
                      <button
                        type="button"
                        className="pos-page__secondary-button"
                        onClick={() => addToCart(variant)}
                        disabled={variant.quantity <= 0}
                      >
                        Add variant
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
            </div>
          ) : null}
        </section>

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
      </section>

      {vnpayReturn ? (
        <div className="pos-page__return-overlay" onClick={() => navigate("/pos", { replace: true })}>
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
              <button
                type="button"
                className="pos-page__ghost-button"
                onClick={() => navigate("/pos", { replace: true })}
              >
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
      ) : null}
    </StaffShell>
  );
};

export default NikePosPage;







