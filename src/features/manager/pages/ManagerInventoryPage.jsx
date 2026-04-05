import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { getAuthIdentity, request } from "@/shared/api/http";
import ManagerMenu from "../components/managerMenu/ManagerMenu";
import "./managerShared.css";
import "./ManagerInventoryPage.css";

const formatDate = (value) => {
  if (!value) return "-";
  return String(value).replace("T", " ").slice(0, 19);
};

const shortId = (value = "") => {
  const text = String(value || "");
  if (!text) return "-";
  return text.length > 14 ? `${text.slice(0, 8)}...${text.slice(-4)}` : text;
};

const normalizeInventoryRow = (item = {}, index = 0, storeId = "") => {
  const quantity = Number(item.quantity ?? 0);
  const lowStockThreshold = Number(item.lowStockThreshold ?? 0);

  return {
    id: item.id || item.inventoryId || `${storeId || "store"}-inventory-${index + 1}`,
    storeId: item.storeId || storeId || "",
    productVariantId: item.productVariantId || item.variantId || "",
    productName: item.productName || item.product?.name || item.name || "-",
    sku: item.sku || item.product?.sku || "-",
    color: item.color || item.product?.color || "-",
    size: item.size || item.product?.size || "-",
    price: Number(item.price ?? 0),
    quantity,
    lowStockThreshold,
    updatedAt: item.updatedAt || null,
    isLowStock:
      typeof item.isLowStock === "boolean"
        ? item.isLowStock
        : quantity <= lowStockThreshold,
  };
};

const normalizeInventory = (payload, storeId = "") => {
  const data = payload?.data ?? payload;
  const items = Array.isArray(data)
    ? data
    : Array.isArray(data?.items)
      ? data.items
      : [];

  return items.flatMap((item, itemIndex) => {
    if (Array.isArray(item?.variants)) {
      return item.variants.map((variant, variantIndex) =>
        normalizeInventoryRow(
          {
            ...variant,
            storeId: item.storeId || variant.storeId || storeId,
            productVariantId: variant.productVariantId || variant.variantId || "",
            productName: item.productName || variant.productName || item.name || "-",
            sku: variant.sku || item.sku || "-",
            color: variant.color || item.color || "-",
            size: variant.size || item.size || "-",
            price: variant.price ?? item.price ?? 0,
            quantity: variant.quantity ?? item.quantity ?? 0,
            lowStockThreshold: variant.lowStockThreshold ?? item.lowStockThreshold ?? 0,
            updatedAt: variant.updatedAt || item.updatedAt || null,
            isLowStock: variant.isLowStock,
          },
          variantIndex,
          item.storeId || storeId
        )
      );
    }

    return [normalizeInventoryRow(item, itemIndex, storeId)];
  });
};

const isPositiveInteger = (value) => /^[1-9]\d*$/.test(String(value ?? "").trim());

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

const ManagerInventoryPage = () => {
  const identity = useMemo(() => getAuthIdentity(), []);
  const storeId = identity?.user?.storeId || identity?.user?.StoreId || "";
  const [inventory, setInventory] = useState([]);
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
      setInventory(normalizeInventory(inventoryPayload, storeId));
      setExpandedProducts({});
    } catch (error) {
      const message = error.message || "Unable to load store inventory.";
      setApiError(message);
      setInventory([]);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, [storeId]);

  const groupedInventory = useMemo(() => groupInventoryItems(inventory), [inventory]);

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
              {storeId ? `Store ID: ${shortId(storeId)}` : "Missing store context"}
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

        {loading ? <p className="manager-feedback">Loading inventory...</p> : null}
        {apiError ? <p className="manager-feedback manager-feedback--error">{apiError}</p> : null}

        {!loading && !apiError ? (
          <>
            <div className="manager-table-wrap">
              <table className="manager-table manager-inventory__table">
                <thead>
                  <tr>
                    {poMode ? <th>Select</th> : null}
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Color</th>
                    <th>Size</th>
                    <th>Quantity</th>
                    <th>Threshold</th>
                    <th>Status</th>
                    <th>Updated At</th>
                    {poMode ? <th>PO Quantity</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {groupedInventory.length === 0 ? (
                    <tr>
                      <td colSpan={poMode ? 10 : 8}>No inventory found for this store.</td>
                    </tr>
                  ) : (
                    groupedInventory.map((group) => {
                      const isExpanded = Boolean(expandedProducts[group.key]);

                      return (
                        <>
                          <tr className="manager-inventory__group-row" key={group.key}>
                            <td colSpan={poMode ? 10 : 8} className="manager-inventory__group-cell">
                              <button
                                type="button"
                                className="manager-inventory__group-toggle"
                                onClick={() => toggleProductGroup(group.key)}
                              >
                                <span className="manager-inventory__group-title">{group.productName}</span>
                                <span className="manager-inventory__group-meta">
                                  {group.variants.length} variants • {group.totalQuantity} units
                                  {group.lowStockCount > 0 ? ` • ${group.lowStockCount} low stock` : ""}
                                </span>
                                <span className="manager-inventory__group-chevron">{isExpanded ? "Hide" : "Show"}</span>
                              </button>
                            </td>
                          </tr>

                          {isExpanded
                            ? group.variants.map((item) => {
                                const variantId = item.productVariantId;
                                const isSelected = Boolean(selectedItems[variantId]);
                                const quantityValue = draftQuantities[variantId] || "";
                                const showInvalidQuantity = isSelected && !isPositiveInteger(quantityValue);

                                return (
                                  <tr
                                    key={item.id || item.productVariantId}
                                    className={`manager-inventory__variant-row ${item.isLowStock ? "manager-inventory__row--low" : ""}`}
                                  >
                                    {poMode ? (
                                      <td className="manager-inventory__selection-cell">
                                        <input
                                          type="checkbox"
                                          aria-label={`Select ${item.productName}`}
                                          checked={isSelected}
                                          onChange={(event) => handleTogglePurchaseItem(item, event.target.checked)}
                                        />
                                      </td>
                                    ) : null}
                                    <td><span className="manager-inventory__variant-label">Variant</span></td>
                                    <td>{item.sku || "-"}</td>
                                    <td>{item.color || "-"}</td>
                                    <td>{item.size || "-"}</td>
                                    <td>{item.quantity}</td>
                                    <td>{item.lowStockThreshold}</td>
                                    <td>
                                      <span
                                        className={`manager-inventory__status ${
                                          item.isLowStock
                                            ? "manager-inventory__status--low"
                                            : "manager-inventory__status--healthy"
                                        }`}
                                      >
                                        {item.isLowStock ? "Low stock" : "Healthy"}
                                      </span>
                                    </td>
                                    <td>{formatDate(item.updatedAt)}</td>
                                    {poMode ? (
                                      <td>
                                        <input
                                          type="number"
                                          min="1"
                                          step="1"
                                          inputMode="numeric"
                                          className={`manager-input manager-inventory__quantity-input ${
                                            showInvalidQuantity ? "manager-inventory__quantity-input--error" : ""
                                          }`}
                                          aria-label={`PO quantity for ${item.productName}`}
                                          disabled={!isSelected}
                                          value={quantityValue}
                                          onChange={(event) => handleQuantityChange(variantId, event.target.value)}
                                        />
                                      </td>
                                    ) : null}
                                  </tr>
                                );
                              })
                            : null}
                        </>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {poMode ? (
              <p className="manager-feedback manager-inventory__hint">
                Select inventory items and enter a positive quantity for each one to create a purchase order.
              </p>
            ) : null}
          </>
        ) : null}
      </section>
    </section>
  );
};

export default ManagerInventoryPage;




