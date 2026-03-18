import React from "react";
import "./NikePOSPage.css"; 

function NikePOSPage() {
  return (
    <div className="nike-page">
      {/* Header */}
      <header className="header">
        <div className="logo">NIKE</div>
        <nav className="nav">
          <a href="/">Home</a>
          <a href="/franchise">Franchise</a>
          <a href="/contact">Contact</a>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="hero">
        <h1>Nike Franchisee System</h1>
        <p>Empowering partners to sell authentic Nike footwear at official POS locations.</p>
        <button className="cta-btn">Explore Now</button>
      </section>

      {/* Content Section */}
      <section className="content">
        <h2>About the Franchise</h2>
        <p>
          Join the Nike franchisee program and operate your own store with access to
          exclusive products, marketing support, and advanced POS technology.
        </p>
        <img
          src="https://static.nike.com/a/images/t_default/..."
          alt="Nike Shoes"
          className="shoe-img"
        />
      </section>

      {/* POS Features */}
      <section className="features">
        <h2>POS Features</h2>
        <div className="feature-grid">
          <div className="feature-card">
            <h3>Inventory Management</h3>
            <p>Track stock levels in real-time across all franchise stores.</p>
          </div>
          <div className="feature-card">
            <h3>Sales Tracking</h3>
            <p>Monitor daily transactions and revenue with ease.</p>
          </div>
          <div className="feature-card">
            <h3>Customer Engagement</h3>
            <p>Build loyalty programs and personalized shopping experiences.</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <p>© 2026 Nike Franchisee System | All Rights Reserved</p>
      </footer>
    </div>
  );
}

export default NikePOSPage;