import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./NikePosPage.css";

const productsData = [
  { id: 1, name: "Air Force 1", price: 120, category: "Lifestyle", size: ["38", "39", "40", "41"], color: ["White", "Black"], stock: 15, img: "https://static.nike.com/a/images/t_default/0c4c9a57-4c68-4a5d-8f3d-55d6e0d5bb19/air-force-1-07-shoes-WrLlWX.png" },
  { id: 2, name: "Air Max 90", price: 150, category: "Running", size: ["39", "40", "41"], color: ["Red", "Black"], stock: 10, img: "https://static.nike.com/a/images/t_default/9a5a0a90-3e2d-4f4a-8a45-6e3b7b3e1f7c/air-max-90-shoes.png" },
  { id: 3, name: "Nike Dunk Low", price: 110, category: "Lifestyle", size: ["38", "39"], color: ["Blue", "White"], stock: 8, img: "https://static.nike.com/a/images/t_default/6a5d8c9e-0c2f-4b0a-8cbe-1a2c5f3b2b8a/dunk-low-shoes.png" },
  { id: 4, name: "Jordan 1 Mid", price: 180, category: "Basketball", size: ["40", "41", "42"], color: ["Black", "Red"], stock: 12, img: "https://static.nike.com/a/images/t_default/5d0b9d2f-2f1c-4c8a-b1d0-3b0a0a9f9c3e/air-jordan-1-mid-shoes.png" },
  { id: 5, name: "Blazer Mid", price: 130, category: "Lifestyle", size: ["39", "40"], color: ["White"], stock: 6, img: "https://static.nike.com/a/images/t_default/1c2b3d4e-5f6a-789b-0c1d-2e3f4a5b6c7d/blazer-mid-shoes.png" },
  { id: 6, name: "Pegasus 40", price: 160, category: "Running", size: ["40", "41"], color: ["Gray"], stock: 7, img: "https://static.nike.com/a/images/t_default/2b3c4d5e-6f7a-8b9c-0d1e-2f3a4b5c6d7e/pegasus-40-shoes.png" },
  { id: 7, name: "Zoom Fly 5", price: 170, category: "Running", size: ["39", "40"], color: ["Green"], stock: 9, img: "https://static.nike.com/a/images/t_default/zoom-fly.png" },
  { id: 8, name: "React Infinity", price: 155, category: "Running", size: ["40", "41"], color: ["Blue"], stock: 11, img: "https://static.nike.com/a/images/t_default/react.png" },
  { id: 9, name: "Court Vision", price: 100, category: "Lifestyle", size: ["38", "39"], color: ["White"], stock: 5, img: "https://static.nike.com/a/images/t_default/court.png" },
  { id: 10, name: "Jordan Low", price: 175, category: "Basketball", size: ["41", "42"], color: ["Black"], stock: 4, img: "https://static.nike.com/a/images/t_default/jordan-low.png" },
];

const getPaymentStateMeta = (value) => {
  switch (value) {
    case "completed":
      return { label: "Completed", className: "payment-state payment-state--success" };
    case "pending":
      return { label: "Pending", className: "payment-state payment-state--warning" };
    case "failed":
      return { label: "Failed", className: "payment-state payment-state--danger" };
    case "cancelled":
      return { label: "Cancelled", className: "payment-state payment-state--muted" };
    default:
      return { label: "Draft", className: "payment-state payment-state--muted" };
  }
};

export default function NikePOS() {
  const navigate = useNavigate();
  const [showStock, setShowStock] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState("");
  const [cash, setCash] = useState("");
  const [category, setCategory] = useState("All");
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [phone, setPhone] = useState("");
  const [discount, setDiscount] = useState(0);
  const [checkoutMessage, setCheckoutMessage] = useState("");
  const [orderStatus, setOrderStatus] = useState("draft");
  const [paymentStatus, setPaymentStatus] = useState("draft");

  const fakeCoupons = phone === "0123456789" ? [10, 20] : [];

  const addToCart = (product) => {
    const existingItem = cart.find((item) => item.id === product.id);
    setCheckoutMessage("");
    setOrderStatus("draft");
    setPaymentStatus("draft");

    if (existingItem) {
      setCart((prev) =>
        prev.map((item) => (item.id === product.id ? { ...item, qty: item.qty + 1 } : item))
      );
      return;
    }

    setCart((prev) => [...prev, { ...product, qty: 1 }]);
  };

  const changeQty = (id, delta) => {
    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, qty: Math.max(1, item.qty + delta) } : item))
    );
  };

  const removeItem = (id) => setCart((prev) => prev.filter((item) => item.id !== id));

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discountAmount = subtotal * (discount / 100);
  const vat = (subtotal - discountAmount) * 0.1;
  const total = subtotal - discountAmount + vat;
  const cashAmount = Number(cash || 0);
  const change = cashAmount - total;

  const filteredProducts = useMemo(
    () =>
      productsData.filter(
        (product) =>
          product.name.toLowerCase().includes(search.toLowerCase()) &&
          (category === "All" || product.category === category)
      ),
    [search, category]
  );

  const paymentMeta = getPaymentStateMeta(paymentStatus);
  const orderMeta = getPaymentStateMeta(orderStatus === "pending_payment" ? "pending" : orderStatus);

  const resetOrder = () => {
    setCart([]);
    setCash("");
    setNote("");
    setDiscount(0);
    setPhone("");
    setShowQR(false);
  };

  const handleCheckout = () => {
    if (cart.length === 0) {
      setCheckoutMessage("Add products to cart before checkout.");
      return;
    }

    if (paymentMethod === "cash") {
      if (cashAmount < total) {
        setPaymentStatus("failed");
        setCheckoutMessage("Cash payment is not enough to complete the order.");
        return;
      }

      setPaymentStatus("completed");
      setOrderStatus("completed");
      setCheckoutMessage("Cash payment recorded. Order completed immediately.");
      resetOrder();
      return;
    }

    setPaymentStatus("pending");
    setOrderStatus("pending_payment");
    setCheckoutMessage("VnPay created. Waiting for a valid callback/IPN before completing the order.");
    setShowQR(true);
  };

  const handleVnpaySuccess = () => {
    setPaymentStatus("completed");
    setOrderStatus("completed");
    setCheckoutMessage("VnPay callback received. Order completed successfully.");
    resetOrder();
  };

  const handleCancelPending = () => {
    setPaymentStatus("cancelled");
    setOrderStatus("draft");
    setCheckoutMessage("Pending VnPay payment was cancelled.");
    setShowQR(false);
  };

  return (
    <div className="pos">
      <div className="topbar">
        <div className="left-header">
          <div className="search-box">
            Search
            <input placeholder="Search..." value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
        </div>

        <div className="categories">
          {["All", "Running", "Lifestyle", "Basketball", "Training", "Football"].map((item) => (
            <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>
              {item}
            </button>
          ))}
        </div>

        <div className="right-header">
          <button onClick={() => setShowStock(true)}>Stock</button>
          <button className="close-btn" onClick={() => navigate("/")}>
            Exit
          </button>
        </div>
      </div>

      <div className="main">
        <div className="left">
          <h3>Order</h3>

          <div className="table">
            <div className="thead">
              <span>Product</span>
              <span>Count</span>
              <span>Price</span>
              <span>Total</span>
              <span></span>
            </div>

            {cart.map((item) => (
              <div className="row" key={item.id}>
                <span>{item.name}</span>
                <span className="qty">
                  <button onClick={() => changeQty(item.id, -1)}>-</button>
                  <span>{item.qty}</span>
                  <button onClick={() => changeQty(item.id, 1)}>+</button>
                </span>
                <span className="price">${item.price}</span>
                <span className="total">${item.price * item.qty}</span>
                <button className="closeUp" onClick={() => removeItem(item.id)}>X</button>
              </div>
            ))}
          </div>

          {fakeCoupons.length > 0 ? (
            <div>
              <p>Available Coupons:</p>
              {fakeCoupons.map((item) => (
                <button key={item} onClick={() => setDiscount(item)}>{item}% OFF</button>
              ))}
            </div>
          ) : null}

          <div className="bill">
            <div className="bill-left">
              <input placeholder="Customer Phone" value={phone} onChange={(event) => setPhone(event.target.value)} />

              <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
                <option value="cash">Cash</option>
                <option value="vnpay">VnPay</option>
              </select>

              {fakeCoupons.map((item) => (
                <button key={item} onClick={() => setDiscount(item)}>{item}%</button>
              ))}

              <textarea placeholder="Note..." value={note} onChange={(event) => setNote(event.target.value)} />

              <button className="invoice">Export Invoice</button>
            </div>

            <div className="bill-right">
              <div className="pos-status-card">
                <div>
                  <span>Order</span>
                  <strong className={orderMeta.className}>{orderStatus === "pending_payment" ? "Pending Payment" : orderMeta.label}</strong>
                </div>
                <div>
                  <span>Payment</span>
                  <strong className={paymentMeta.className}>{paymentMeta.label}</strong>
                </div>
              </div>

              <p>Subtotal: ${subtotal.toFixed(2)}</p>
              <p>Discount: -${discountAmount.toFixed(2)}</p>
              <p>VAT: ${vat.toFixed(2)}</p>
              <h3>Total: ${total.toFixed(2)}</h3>

              {paymentMethod === "cash" ? (
                <>
                  <input
                    placeholder="Amount Paid"
                    value={cash}
                    onChange={(event) => setCash(event.target.value)}
                  />
                  <p>Change: ${change > 0 ? change.toFixed(2) : "0.00"}</p>
                  <p className="bill-right__hint">Cash orders complete immediately after payment is recorded.</p>
                </>
              ) : (
                <p className="bill-right__hint">
                  VnPay orders stay pending until a valid callback/IPN confirms the payment.
                </p>
              )}

              {checkoutMessage ? <p className="bill-right__hint">{checkoutMessage}</p> : null}

              <button className="checkout" onClick={handleCheckout}>
                {paymentMethod === "cash" ? "PAY CASH" : "CREATE VNPAY ORDER"}
              </button>
            </div>
          </div>
        </div>

        <div className="right">
          <div className="grid">
            {filteredProducts.map((product) => (
              <div className="card" key={product.id} onClick={() => addToCart(product)}>
                <img src={product.img} alt={product.name} />
                <div className="name">{product.name}</div>
                <div className="price">${product.price}</div>
                <div className="extra">
                  <small>Size: {product.size.join(", ")}</small>
                  <small>Color: {product.color.join(", ")}</small>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showQR ? (
        <div className="qr-overlay" onClick={() => setShowQR(false)}>
          <div className="qr-box" onClick={(event) => event.stopPropagation()}>
            <h2>Scan QR to Pay</h2>
            <p>Order is pending until VnPay callback confirms payment.</p>
            <img src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=NIKEPOSPAY" alt="qr" />
            <div className="qr-actions">
              <button className="checkout" onClick={handleVnpaySuccess}>Simulate IPN Success</button>
              <button className="invoice" onClick={handleCancelPending}>Cancel Pending</button>
            </div>
          </div>
        </div>
      ) : null}

      {showStock ? (
        <div className="stock-modal" onClick={() => setShowStock(false)}>
          <div className="stock-content" onClick={(event) => event.stopPropagation()}>
            <h2>Stock Products</h2>
            <div className="stock-grid">
              {productsData.map((product) => (
                <div key={product.id} className="stock-card">
                  <b>{product.name}</b>
                  <p>Stock: {product.stock}</p>
                  <p>Size: {product.size.join(", ")}</p>
                  <p>Color: {product.color.join(", ")}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
