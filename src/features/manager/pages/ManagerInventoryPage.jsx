import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { getAuthIdentity, request } from "@/shared/api/http";
import {
  flattenInventoryRecords,
  getInventoryGroupSubtitle,
  groupInventoryProducts,
  toInventoryArray,
} from "@/shared/utils/inventory.js";
import ManagerMenu from "../components/managerMenu/ManagerMenu";
import ManagerFeedbackMessage from "../components/ManagerFeedbackMessage.jsx";
import "./managerShared.css";
import "./ManagerInventoryPage.css";

const formatDate = (value) => {
  if (!value) return "-";
  return String(value).replace("T", " ").slice(0, 19);
};

const formatPrice = (value) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Number(value))} VND`;
};

const shortId = (value = "") => {
  const text = String(value || "");
  if (!text) return "-";
  return text.length > 14 ? `${text.slice(0, 8)}...${text.slice(-4)}` : text;
};

const normalizeInventory = (payload, storeId = "") =>
  flattenInventoryRecords(toInventoryArray(payload), {
    fallbackStoreId: storeId,
    defaultProductName: "Unknown product",
    defaultText: "-",
  });

const isPositiveInteger = (value) => /^[1-9]\d*$/.test(String(value ?? "").trim());

const ManagerInventoryPage = () => {
  const identity = useMemo(() => getAuthIdentity(), []);
  const storeId = identity?.user?.storeId || identity?.user?.StoreId || "";
  const [inventory, setInventory] = useState([]);
  const [storeName, setStoreName] = useState("");
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [poMode, setPoMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState({});
  const [draftQuantities, setDraftQuantities] = useState({});
  const [submittingPO, setSubmittingPO] = useState(false);
  const [expandedProducts, setExpandedProducts] = useState({});

  const resetPurchaseOrderDraft = () => {
    setPoMode(false);
    setSelectedItems({});
    setDraftQuantities({});
  };

  const loadInventory = async () => {
    try {
      setLoading(true);
      setApiError("");

      if (!storeId) {
        throw new Error("Store ID was not found in token. Please sign in again.");
      }

      const inventoryPayload = await request(`/api/manager/stores/${storeId}/inventory`);
      const payloadData = inventoryPayload?.data ?? inventoryPayload ?? {};
      setStoreName(payloadData.storeName || "");
      setInventory(normalizeInventory(inventoryPayload, storeId));
      setExpandedProducts({});
    } catch (error) {
      const message = error.message || "Unable to load store inventory.";
      setApiError(message);
      setStoreName("");
      setInventory([]);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, [storeId]);

  const groupedInventory = useMemo(() => groupInventoryProducts(inventory), [inventory]);

  const selectedPurchaseOrderItems = useMemo(
    () => inventory.filter((item) => selectedItems[item.productVariantId]),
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
    if (!canSubmitPO) return;

    const items = selectedPurchaseOrderItems.map((item) => ({
      productVariantId: item.productVariantId,
      requestedQuantity: Number(draftQuantities[item.productVariantId]),
    }));

    try {
      setSubmittingPO(true);
      await request("/api/manager/purchase-orders", {
        method: "POST",
        body: JSON.stringify({
          note: "",
          items,
        }),
      });
      resetPurchaseOrderDraft();
      toast.success("Purchase order created successfully.");
    } catch (error) {
      toast.error(error.message || "Unable to create purchase order.");
    } finally {
      setSubmittingPO(false);
    }
  };

  return (
    <section className="admin-page manager-page">
      <header className="admin-page__header">
        <h1>Inventory</h1>
        <p className="manager-page__lead">
          Review inventory of your assigned store and create purchase orders directly from the stock list.
        </p>
      </header>

      <ManagerMenu />

      <section className="manager-surface manager-schedule-board">
        <div className="manager-toolbar manager-inventory__toolbar">
          <div>
            <h2>Store inventory</h2>
            <div className="manager-toolbar__meta">
              {storeName || (storeId ? shortId(storeId) : "Missing store context")}
            </div>
          </div>

          <div className="manager-inventory__actions">
            {poMode ? (
              <>
                <button
                  type="button"
                  className="manager-button manager-button--secondary"
                  onClick={resetPurchaseOrderDraft}
                  disabled={submittingPO}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="manager-button manager-button--primary"
                  onClick={handleSubmitPurchaseOrder}
                  disabled={!canSubmitPO}
                >
                  {submittingPO ? "Creating..." : "Complete PO"}
                </button>
              </>
            ) : (
              <button
                type="button"
                className="manager-button manager-button--primary"
                onClick={() => setPoMode(true)}
                disabled={loading || inventory.length === 0}
              >
                Create Purchase Order
              </button>
            )}
          </div>
        </div>

        {loading ? <ManagerFeedbackMessage as="p">Loading inventory...</ManagerFeedbackMessage> : null}
        {apiError ? <ManagerFeedbackMessage as="p" tone="error">{apiError}</ManagerFeedbackMessage> : null}

        {!loading && !apiError ? (
          <>
            <div className="manager-inventory__accordion">
              {groupedInventory.length === 0 ? (
                <div className="manager-inventory__empty">No inventory found for this store.</div>
              ) : (
                groupedInventory.map((group) => {
                  const isExpanded = Boolean(expandedProducts[group.key]);

                  return (
                    <article key={group.key} className="manager-inventory__card">
                      <button
                        type="button"
                        className="manager-inventory__card-summary"
                        onClick={() => toggleProductGroup(group.key)}
                      >
                        <div className="manager-inventory__card-main">
                          <span className="manager-inventory__card-title">{group.productName}</span>
                          <span className="manager-inventory__card-subtitle">
                            {getInventoryGroupSubtitle(group)}
                          </span>
                        </div>
                        <div className="manager-inventory__card-stats">
                          <span className="manager-inventory__stat-pill">{group.variants.length} variants</span>
                          <span className="manager-inventory__stat-pill">{group.totalQuantity} units</span>
                          <span className="manager-inventory__expand-pill">{isExpanded ? "Hide" : "Show"}</span>
                        </div>
                      </button>

                      {isExpanded ? (
                        <div className="manager-inventory__card-body">
                          <div className={`manager-inventory__variant-head manager-inventory__variant-grid ${poMode ? "manager-inventory__variant-grid--po" : ""}`}>
                            {poMode ? <span>Select</span> : null}
                            <span>Variant</span>
                            <span>SKU</span>
                            <span>Quantity</span>
                            <span>Unit Price</span>
                            <span>Status</span>
                            <span>Updated</span>
                            {poMode ? <span>PO Qty</span> : null}
                          </div>

                          {group.variants.map((item) => {
                            const variantId = item.productVariantId;
                            const isSelected = Boolean(selectedItems[variantId]);
                            const quantityValue = draftQuantities[variantId] || "";

                            return (
                              <div
                                key={item.id}
                                className={`manager-inventory__variant-row manager-inventory__variant-grid ${
                                  poMode ? "manager-inventory__variant-grid--po" : ""
                                } ${item.isLowStock ? "manager-inventory__variant-row--low" : ""} ${isSelected ? "manager-inventory__variant-row--selected" : ""}`}
                              >
                                {poMode ? (
                                  <label className="manager-inventory__checkbox-wrap">
                                    <input
                                      type="checkbox"
                                      checked={isSelected}
                                      onChange={(event) => handleTogglePurchaseItem(item, event.target.checked)}
                                    />
                                  </label>
                                ) : null}

                                <div className="manager-inventory__variant-meta">
                                  <div className="manager-inventory__variant-name">{item.color || "Default"}</div>
                                  <div className="manager-inventory__variant-sub">{`Size ${item.size || "-"} / Threshold ${item.lowStockThreshold}`}</div>
                                </div>
                                <div>{item.sku}</div>
                                <div>{item.quantity}</div>
                                <div>{formatPrice(item.unitPrice)}</div>
                                <div>
                                  <span className={`manager-inventory__status ${item.isLowStock ? "manager-inventory__status--low" : "manager-inventory__status--healthy"}`}>
                                    {item.isLowStock ? "Low" : "Healthy"}
                                  </span>
                                </div>
                                <div>{formatDate(item.updatedAt)}</div>

                                {poMode ? (
                                  <div>
                                    <input
                                      type="number"
                                      min="1"
                                      step="1"
                                      className="manager-input manager-inventory__qty-input"
                                      value={quantityValue}
                                      onChange={(event) => handleQuantityChange(variantId, event.target.value)}
                                      disabled={!isSelected}
                                      placeholder="1"
                                    />
                                  </div>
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
          </>
        ) : null}
      </section>
    </section>
  );
};

export default ManagerInventoryPage;
