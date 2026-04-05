import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useLocation, useNavigate } from "react-router-dom";
import { getStoreStatuses } from "@/shared/api/statuses.js";
import FranchiseeShell from "../../components/FranchiseeShell";
import {
  createPurchaseOrder,
  getFranchiseeStores,
  getStoreInventory,
  updatePurchaseOrder,
} from "../../api/stores";
import "./FranchiseeStorePage.css";

const PAGE_MODE = {
  STORE_LIST: "store-list",
  INVENTORY_DETAIL: "inventory-detail",
};

const formatDate = (value) => {
  if (!value) return "-";
  return String(value).replace("T", " ").slice(0, 19);
};

const toQuantityValue = (value) => String(value ?? "").trim();

const isPositiveInteger = (value) => /^[1-9]\d*$/.test(toQuantityValue(value));
const getStatusLabel = (status, options = []) =>
  options.find(
    (item) =>
      item.value === String(status || "") ||
      item.name === String(status || "") ||
      (Number.isFinite(Number(status)) && item.id === Number(status))
  )?.label || status || "Unknown";

const groupInventoryItems = (items = []) => {
  const groups = new Map();

  (Array.isArray(items) ? items : []).forEach((item) => {
    const key = item.productId || `${item.productName || "Unknown product"}::${item.storeId || ""}`;
    const existing = groups.get(key);

    if (existing) {
      existing.variants.push(item);
      existing.totalQuantity += Number(item.quantity || 0);
      existing.lowStockCount += item.isLowStock ? 1 : 0;
      return;
    }

    groups.set(key, {
      key,
      productName: item.productName || "Unknown product",
      totalQuantity: Number(item.quantity || 0),
      lowStockCount: item.isLowStock ? 1 : 0,
      variants: [item],
    });
  });

  return Array.from(groups.values());
};

const FranchiseeStorePage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [stores, setStores] = useState([]);
  const [storeStatusOptions, setStoreStatusOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pageMode, setPageMode] = useState(PAGE_MODE.STORE_LIST);
  const [selectedStore, setSelectedStore] = useState(null);
  const [inventory, setInventory] = useState([]);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [inventoryError, setInventoryError] = useState("");
  const [poMode, setPoMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState({});
  const [draftQuantities, setDraftQuantities] = useState({});
  const [submittingPO, setSubmittingPO] = useState(false);
  const [editingPurchaseOrder, setEditingPurchaseOrder] = useState(null);
  const [expandedProducts, setExpandedProducts] = useState({});

  const purchaseOrderEditDraft = location.state?.purchaseOrderEdit || null;

  const resetPurchaseOrderDraft = ({ keepEditing = false } = {}) => {
    setPoMode(false);
    setSelectedItems({});
    setDraftQuantities({});
    if (!keepEditing) {
      setEditingPurchaseOrder(null);
    }
  };

  useEffect(() => {
    getStoreStatuses()
      .then(setStoreStatusOptions)
      .catch(() => setStoreStatusOptions([]));
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadStores = async () => {
      setLoading(true);
      setError("");

      try {
        const list = await getFranchiseeStores();
        if (!cancelled) {
          setStores(Array.isArray(list) ? list : []);
        }
      } catch (apiError) {
        if (!cancelled) {
          const message = apiError.message || "Unable to load store list.";
          setError(message);
          setStores([]);
          toast.error(message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadStores();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (loading || !purchaseOrderEditDraft?.storeId) {
      return;
    }

    const matchedStore =
      stores.find((store) => store.id === purchaseOrderEditDraft.storeId) ||
      stores.find((store) => store.storeId === purchaseOrderEditDraft.storeId) || {
        id: purchaseOrderEditDraft.storeId,
        name: purchaseOrderEditDraft.storeName || purchaseOrderEditDraft.storeId,
        addressLine: "",
        status: "",
      };

    setSelectedStore(matchedStore);
    setPageMode(PAGE_MODE.INVENTORY_DETAIL);
    setPoMode(true);
    setEditingPurchaseOrder({
      id: purchaseOrderEditDraft.purchaseOrderId,
      code: purchaseOrderEditDraft.code || "",
      note: purchaseOrderEditDraft.note || "",
      managerOrder: Boolean(purchaseOrderEditDraft.managerOrder),
    });
    setSelectedItems(
      (purchaseOrderEditDraft.items || []).reduce((map, item) => {
        if (item.productVariantId) {
          map[item.productVariantId] = true;
        }
        return map;
      }, {})
    );
    setDraftQuantities(
      (purchaseOrderEditDraft.items || []).reduce((map, item) => {
        if (item.productVariantId) {
          map[item.productVariantId] = String(item.requestedQuantity ?? "1");
        }
        return map;
      }, {})
    );

    navigate(location.pathname, { replace: true, state: null });
  }, [loading, purchaseOrderEditDraft, stores, navigate, location.pathname]);

  useEffect(() => {
    if (pageMode !== PAGE_MODE.INVENTORY_DETAIL || !selectedStore?.id) {
      setInventory([]);
      setInventoryError("");
      return;
    }

    let cancelled = false;

    const loadInventory = async () => {
      try {
        setInventoryLoading(true);
        setInventoryError("");
        const list = await getStoreInventory(selectedStore.id);
        if (!cancelled) {
          setInventory(Array.isArray(list) ? list : []);
        }
      } catch (apiError) {
        if (!cancelled) {
          const message = apiError.message || "Unable to load store inventory.";
          setInventoryError(message);
          setInventory([]);
          toast.error(message);
        }
      } finally {
        if (!cancelled) setInventoryLoading(false);
      }
    };

    loadInventory();

    return () => {
      cancelled = true;
    };
  }, [pageMode, selectedStore]);

  const groupedInventory = useMemo(() => groupInventoryItems(inventory), [inventory]);

  const selectedPurchaseOrderItems = useMemo(
    () =>
      inventory.filter((item) => selectedItems[item.productVariantId]),
    [inventory, selectedItems]
  );

  const hasInvalidQuantity = selectedPurchaseOrderItems.some(
    (item) => !isPositiveInteger(draftQuantities[item.productVariantId])
  );

  const canSubmitPO =
    poMode &&
    selectedPurchaseOrderItems.length > 0 &&
    !hasInvalidQuantity &&
    !submittingPO;

  const toggleProductGroup = (groupKey) => {
    setExpandedProducts((current) => ({
      ...current,
      [groupKey]: !current[groupKey],
    }));
  };

  const openInventoryDetail = (store) => {
    setSelectedStore(store);
    setPageMode(PAGE_MODE.INVENTORY_DETAIL);
    setExpandedProducts({});
    resetPurchaseOrderDraft();
  };

  const handleBackToStores = () => {
    setPageMode(PAGE_MODE.STORE_LIST);
    setSelectedStore(null);
    setInventory([]);
    setInventoryError("");
    setExpandedProducts({});
    resetPurchaseOrderDraft();
  };

  const handleTogglePurchaseItem = (item, checked) => {
    const variantId = item.productVariantId;
    if (!variantId) return;

    setSelectedItems((current) => {
      const next = { ...current };
      if (checked) {
        next[variantId] = true;
      } else {
        delete next[variantId];
      }
      return next;
    });

    setDraftQuantities((current) => {
      const next = { ...current };
      if (checked) {
        next[variantId] = current[variantId] || "1";
      } else {
        delete next[variantId];
      }
      return next;
    });
  };

  const handleQuantityChange = (variantId, value) => {
    setDraftQuantities((current) => ({
      ...current,
      [variantId]: value,
    }));
  };

  const handleSubmitPurchaseOrder = async () => {
    if (!selectedStore?.id || !canSubmitPO) return;

    const items = selectedPurchaseOrderItems.map((item) => ({
      productVariantId: item.productVariantId,
      requestedQuantity: Number(draftQuantities[item.productVariantId]),
    }));

    try {
      setSubmittingPO(true);
      if (editingPurchaseOrder?.id) {
        await updatePurchaseOrder(
          editingPurchaseOrder.id,
          {
            note: editingPurchaseOrder.note || "",
            items,
          },
          { managerOrder: Boolean(editingPurchaseOrder.managerOrder) }
        );
      } else {
        await createPurchaseOrder({
          storeId: selectedStore.id,
          note: "",
          items,
        });
      }
      resetPurchaseOrderDraft();
      toast.success(
        editingPurchaseOrder?.id
          ? "Purchase order updated successfully."
          : "Purchase order created successfully."
      );
    } catch (apiError) {
      toast.error(
        apiError.message ||
          (editingPurchaseOrder?.id
            ? "Unable to update purchase order."
            : "Unable to create purchase order.")
      );
    } finally {
      setSubmittingPO(false);
    }
  };

  return (
    <FranchiseeShell
      title="Stores"
      subtitle="Select a store to view inventory and create purchase orders."
    >
      {pageMode === PAGE_MODE.STORE_LIST ? (
        <section className="franchisee-card">
          <h2>Managed Stores</h2>
          {loading ? <div className="franchisee-feedback">Loading data...</div> : null}
          {error ? <div className="franchisee-feedback franchisee-feedback--error">{error}</div> : null}

          {!loading && !error ? (
            <div className="franchisee-table-wrap">
              <table className="franchisee-table">
                <thead>
                  <tr>
                    <th>Store Name</th>
                    <th>Address</th>
                    <th>Status</th>
                    <th>Inventory</th>
                  </tr>
                </thead>
                <tbody>
                  {stores.length === 0 ? (
                    <tr>
                      <td colSpan={4}>No stores found.</td>
                    </tr>
                  ) : (
                    stores.map((store) => (
                      <tr key={store.id || store.storeId || store.name}>
                        <td>{store.name || store.storeName || "-"}</td>
                        <td>{store.addressLine || store.address || "-"}</td>
                        <td>{getStatusLabel(store.status, storeStatusOptions)}</td>
                        <td>
                          <button
                            type="button"
                            className="store-btn store-btn--primary"
                            onClick={() => openInventoryDetail(store)}
                          >
                            View inventory
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      ) : (
        <section className="franchisee-card">
          <div className="franchisee-store-page__toolbar">
            <div className="franchisee-store-page__toolbar-left">
              <button
                type="button"
                className="store-btn store-btn--ghost"
                onClick={handleBackToStores}
              >
                Back
              </button>
              <div>
                <h2 className="franchisee-store-page__inventory-title">
                  Inventory - {selectedStore?.name || selectedStore?.storeName || "-"}
                </h2>
                <p className="franchisee-store-page__inventory-subtitle">
                  {editingPurchaseOrder?.id
                    ? `Update ${editingPurchaseOrder.code || "purchase order"} by adjusting selected inventory items.`
                    : "Review stock levels and create a purchase order from selected items."}
                </p>
              </div>
            </div>

            <div className="franchisee-store-page__toolbar-actions">
              {poMode ? (
                <>
                  <button
                    type="button"
                    className="store-btn store-btn--secondary"
                    onClick={() => resetPurchaseOrderDraft()}
                    disabled={submittingPO}
                  >
                    {editingPurchaseOrder?.id ? "Cancel Edit" : "Cancel"}
                  </button>
                  <button
                    type="button"
                    className="store-btn store-btn--primary"
                    onClick={handleSubmitPurchaseOrder}
                    disabled={!canSubmitPO}
                  >
                    {submittingPO
                      ? editingPurchaseOrder?.id
                        ? "Saving..."
                        : "Creating..."
                      : editingPurchaseOrder?.id
                        ? "Save PO Changes"
                        : "Complete PO"}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="store-btn store-btn--primary"
                  onClick={() => setPoMode(true)}
                  disabled={inventoryLoading || inventory.length === 0}
                >
                  {editingPurchaseOrder?.id ? "Resume Edit PO" : "Create Purchase Order"}
                </button>
              )}
            </div>
          </div>

          {editingPurchaseOrder?.id ? (
            <div className="franchisee-store-page__edit-banner">
              Editing {editingPurchaseOrder.code || "purchase order"}.
              Selected items and quantities were loaded from the existing PO.
            </div>
          ) : null}

          {inventoryLoading ? <div className="franchisee-feedback">Loading inventory...</div> : null}
          {inventoryError ? (
            <div className="franchisee-feedback franchisee-feedback--error">{inventoryError}</div>
          ) : null}

          {!inventoryLoading && !inventoryError ? (
            <div className="inventory-accordion">
              {groupedInventory.length === 0 ? (
                <div className="inventory-accordion__empty">No inventory found for this store.</div>
              ) : (
                groupedInventory.map((group) => {
                  const isExpanded = Boolean(expandedProducts[group.key]);

                  return (
                    <article key={group.key} className="inventory-accordion__card">
                      <button
                        type="button"
                        className="inventory-accordion__summary"
                        onClick={() => toggleProductGroup(group.key)}
                      >
                        <div className="inventory-accordion__main">
                          <span className="inventory-accordion__title">{group.productName}</span>
                          <span className="inventory-accordion__subtitle">
                            {group.lowStockCount > 0
                              ? `${group.lowStockCount} variant${group.lowStockCount > 1 ? "s" : ""} below threshold`
                              : "All variants are healthy"}
                          </span>
                        </div>
                        <div className="inventory-accordion__stats">
                          <span className="inventory-accordion__pill">{group.variants.length} variants</span>
                          <span className="inventory-accordion__pill">{group.totalQuantity} units</span>
                          <span className="inventory-accordion__expand">{isExpanded ? "Hide" : "Show"}</span>
                        </div>
                      </button>

                      {isExpanded ? (
                        <div className="inventory-accordion__body">
                          <div className={`inventory-accordion__variant-head inventory-accordion__variant-grid ${poMode ? "inventory-accordion__variant-grid--po" : ""}`}>
                            {poMode ? <span>Select</span> : null}
                            <span>Variant</span>
                            <span>SKU</span>
                            <span>Quantity</span>
                            <span>Status</span>
                            <span>Updated</span>
                            {poMode ? <span>PO Qty</span> : null}
                          </div>

                          {group.variants.map((item) => {
                            const variantId = item.productVariantId;
                            const isSelected = Boolean(selectedItems[variantId]);
                            const quantityValue = draftQuantities[variantId] || "";
                            const showInvalidQuantity = isSelected && !isPositiveInteger(quantityValue);

                            return (
                              <div
                                key={item.id || variantId}
                                className={`inventory-accordion__variant-grid ${poMode ? "inventory-accordion__variant-grid--po" : ""} inventory-accordion__variant-row ${item.isLowStock ? "inventory-accordion__variant-row--low" : ""}`}
                              >
                                {poMode ? (
                                  <label className="inventory-selection-cell">
                                    <input
                                      type="checkbox"
                                      aria-label={`Select ${item.productName}`}
                                      checked={isSelected}
                                      onChange={(event) => handleTogglePurchaseItem(item, event.target.checked)}
                                    />
                                  </label>
                                ) : null}
                                <div>
                                  <div className="inventory-accordion__variant-name">{item.color || "Default"}</div>
                                  <div className="inventory-accordion__variant-sub">Size {item.size || "-"} / Threshold {item.lowStockThreshold}</div>
                                </div>
                                <span>{item.sku || "-"}</span>
                                <span>{item.quantity}</span>
                                <span
                                  className={`inventory-status ${
                                    item.isLowStock ? "inventory-status--low" : "inventory-status--healthy"
                                  }`}
                                >
                                  {item.isLowStock ? "Low stock" : "Healthy"}
                                </span>
                                <span>{formatDate(item.updatedAt)}</span>
                                {poMode ? (
                                  <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    inputMode="numeric"
                                    aria-label={`PO quantity for ${item.productName}`}
                                    className={`inventory-quantity-input ${
                                      showInvalidQuantity ? "inventory-quantity-input--error" : ""
                                    }`}
                                    disabled={!isSelected}
                                    value={quantityValue}
                                    onChange={(event) => handleQuantityChange(variantId, event.target.value)}
                                  />
                                ) : null}
                              </div>
                            );
                          })}
                        </div>
                      ) : null}
                    </article>
                  );
                })
              )}
            </div>
          ) : null}

          {poMode ? (
            <p className="franchisee-store-page__po-hint">
              Select at least one inventory item and enter a positive quantity to complete the purchase order.
            </p>
          ) : null}
        </section>
      )}
    </FranchiseeShell>
  );
};

export default FranchiseeStorePage;






