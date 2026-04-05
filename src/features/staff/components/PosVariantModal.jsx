const fallbackImage = "https://placehold.co/240x180/111827/f8fafc?text=NIKE";

const PosVariantModal = ({
  selectedProduct,
  variantModalOpen,
  setVariantModalOpen,
  getProductPriceLabel,
  formatCurrency,
  addToCart,
}) => {
  if (!selectedProduct || !variantModalOpen) return null;

  return (
    <div className="pos-page__variant-overlay" onClick={() => setVariantModalOpen(false)}>
      <div className="pos-page__variant-panel" onClick={(event) => event.stopPropagation()}>
        <div className="pos-page__variant-header">
          <div className="pos-page__variant-hero">
            <div className="pos-page__variant-hero-media">
              <img src={selectedProduct.image || fallbackImage} alt={selectedProduct.productName} />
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
            <button type="button" className="pos-page__ghost-button" onClick={() => setVariantModalOpen(false)}>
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
  );
};

export default PosVariantModal;
