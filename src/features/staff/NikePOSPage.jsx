// NikePOS.jsx
import React, { useState } from "react";
import "./NikePosPage.css";
import { useNavigate } from "react-router-dom";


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

const stockData = [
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

export default function NikePOS() {
    const navigate = useNavigate();
    const [showStock, setShowStock] = useState(false);
    const [cart, setCart] = useState([]);
    const [search, setSearch] = useState("");
    const [cash, setCash] = useState(0);
    const [category, setCategory] = useState("All");
    const [note, setNote] = useState("");
    const [paymentMethod, setPaymentMethod] = useState("cash");
    const [showQR, setShowQR] = useState(false);
    const [phone, setPhone] = useState("");
    const [discount, setDiscount] = useState(0);
    const [loggedIn, setLoggedIn] = useState(false);

    const fakeCoupons = phone === "0123456789" ? [10, 20] : [];

    const addToCart = (product) => {
        const exist = cart.find((i) => i.id === product.id);
        if (exist) {
            setCart(cart.map(i => i.id === product.id ? { ...i, qty: i.qty + 1 } : i));
        } else {
            setCart([...cart, { ...product, qty: 1 }]);
        }
    };

    const changeQty = (id, delta) => {
        setCart(cart.map(i => i.id === id ? { ...i, qty: Math.max(1, i.qty + delta) } : i));
    };

    const removeItem = (id) => setCart(cart.filter(i => i.id !== id));

    const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
    const discountAmount = subtotal * (discount / 100);
    const vat = (subtotal - discountAmount) * 0.1;
    const total = subtotal - discountAmount + vat;
    const change = cash - total;

    const filtered = productsData.filter(p =>
        p.name.toLowerCase().includes(search.toLowerCase()) &&
        (category === "All" || p.category === category)
    );

    const checkout = () => {
        if (paymentMethod === "transfer") {
            setShowQR(true);
        } else {
            alert("Payment Success");
            reset();
        }
    };

    const reset = () => {
        setCart([]);
        setCash(0);
        setNote("");
        setDiscount(0);
        setPhone("");
    };

    return (
        <div className="pos">
            {/* HEADER */}
            <div className="topbar">
                <div className="left-header">


                    <div className="search-box">
                        🔍
                        <input
                            placeholder="Search..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                <div className="categories">
                    {["All", "Running", "Lifestyle", "Basketball", "Training", "Football"].map(c => (
                        <button
                            key={c}
                            className={category === c ? "active" : ""}
                            onClick={() => setCategory(c)}
                        >
                            {c}
                        </button>
                    ))}
                </div>

                <div className="right-header">
                    <button onClick={() => setShowStock(true)}>📦 Stock</button>
                    <button className="close-btn" onClick={() => navigate("/")}>
                        ⏻
                    </button>

                </div>

            </div>
            <div className="main">
                {/* LEFT */}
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

                        {cart.map(item => (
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

                    {/* CUSTOMER */}
                    {fakeCoupons.length > 0 && (
                        <div>
                            <p>Available Coupons:</p>
                            {fakeCoupons.map(c => (
                                <button key={c} onClick={() => setDiscount(c)}>{c}% OFF</button>
                            ))}
                        </div>
                    )}



                    {/* BILL */}
                    <div className="bill">
                        <div className="bill-left">
                            <input placeholder="Customer Phone" value={phone} onChange={e => setPhone(e.target.value)} />

                            <select onChange={e => setPaymentMethod(e.target.value)}>
                                <option value="cash">Cash</option>
                                <option value="transfer">Bank</option>
                            </select>

                            {fakeCoupons.map(c => (
                                <button key={c} onClick={() => setDiscount(c)}>{c}%</button>
                            ))}

                            <textarea placeholder="Note..." value={note} onChange={e => setNote(e.target.value)} />



                            <button className="invoice">Export Invoice</button>
                        </div>

                        <div className="bill-right">
                            <p>Subtotal: ${subtotal.toFixed(2)}</p>
                            <p>Discount: -${discountAmount.toFixed(2)}</p>
                            <p>VAT: ${vat.toFixed(2)}</p>

                            <h3>Total: ${total.toFixed(2)}</h3>

                            <input placeholder="Amount Paid" value={cash} onChange={e => setCash(Number(e.target.value))} />
                            <p>Change: ${change > 0 ? change.toFixed(2) : 0}</p>

                            <button className="checkout" onClick={checkout}>PAY</button>
                        </div>
                    </div>
                </div>

                {/* RIGHT */}
                <div className="right">
                    <div className="grid">
                        {filtered.map(p => (
                            <div className="card" key={p.id} onClick={() => addToCart(p)}>
                                <img src={p.img} alt="" />
                                <div className="name">{p.name}</div>
                                <div className="price">${p.price}</div>

                                <div className="extra">
                                    <small>Size: {p.size.join(", ")}</small>
                                    <small>Color: {p.color.join(", ")}</small>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* QR POPUP */}
            {showQR && (
                <div className="qr-overlay" onClick={() => { setShowQR(false); reset(); }}>
                    <div className="qr-box">
                        <h2>Scan QR to Pay</h2>
                        <img src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=NIKEPOSPAY" alt="qr" />
                    </div>
                </div>
            )}
            {showStock && (
                <div className="stock-modal">
                    <div className="stock-content">
                        <h2>Stock Products</h2>

                        <div className="stock-grid">
                            {stockData.map(p => (
                                <div key={p.id} className="stock-card">
                                    <b>{p.name}</b>
                                    <p>Stock: {p.stock}</p>
                                    <p>Size: {p.size.join(", ")}</p>
                                    <p>Color: {p.color.join(", ")}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

