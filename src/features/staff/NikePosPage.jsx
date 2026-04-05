import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import StaffShell from "./StaffShell";
import PosCartPanel from "./components/PosCartPanel.jsx";
import PosCatalogPanel from "./components/PosCatalogPanel.jsx";
import PosVariantModal from "./components/PosVariantModal.jsx";
import PosVnpayReturnModal from "./components/PosVnpayReturnModal.jsx";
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

  const subtotal = useMemo(() => cart.reduce((total, item) => total + item.price * item.cartQuantity, 0), [cart]);
  const totalItems = useMemo(() => cart.reduce((total, item) => total + item.cartQuantity, 0), [cart]);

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

  const closeReturnModal = useCallback(() => {
    navigate("/pos", { replace: true });
  }, [navigate]);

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
        <PosCatalogPanel
          search={search}
          setSearch={setSearch}
          productsLoading={productsLoading}
          productsError={productsError}
          catalogProducts={catalogProducts}
          selectedProduct={selectedProduct}
          setSelectedProductKey={setSelectedProductKey}
          setVariantModalOpen={setVariantModalOpen}
          getProductPriceLabel={getProductPriceLabel}
        />

        <PosCartPanel
          paymentMethod={paymentMethod}
          setPaymentMethod={setPaymentMethod}
          cart={cart}
          formatCurrency={formatCurrency}
          changeQuantity={changeQuantity}
          removeFromCart={removeFromCart}
          totalItems={totalItems}
          subtotal={subtotal}
          pendingPayment={pendingPayment}
          refreshingPayment={refreshingPayment}
          refreshPendingPayment={refreshPendingPayment}
          createEmptyPending={createEmptyPending}
          setPendingPayment={setPendingPayment}
          handleCheckout={handleCheckout}
          submitting={submitting}
        />
      </section>

      <PosVariantModal
        selectedProduct={selectedProduct}
        variantModalOpen={variantModalOpen}
        setVariantModalOpen={setVariantModalOpen}
        getProductPriceLabel={getProductPriceLabel}
        formatCurrency={formatCurrency}
        addToCart={addToCart}
      />

      <PosVnpayReturnModal vnpayReturn={vnpayReturn} formatCurrency={formatCurrency} closeReturn={closeReturnModal} />
    </StaffShell>
  );
};

export default NikePosPage;
