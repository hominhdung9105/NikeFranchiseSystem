const fallbackImage = "https://placehold.co/240x180/111827/f8fafc?text=NIKE";

const PosCatalogPanel = ({
  search,
  setSearch,
  productsLoading,
  productsError,
  catalogProducts,
  selectedProduct,
  setSelectedProductKey,
  setVariantModalOpen,
  getProductPriceLabel,
}) => (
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
                <img src={product.image || fallbackImage} alt={product.productName} />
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
  </section>
);

export default PosCatalogPanel;
