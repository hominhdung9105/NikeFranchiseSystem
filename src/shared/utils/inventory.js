const noopResolveVariantDetails = () => ({});

export const toInventoryArray = (payload) => {
  const data = payload?.data ?? payload;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data?.items)) return payload.data.items;
  return [];
};

export const normalizeInventoryRecord = (item = {}, index = 0, options = {}) => {
  const {
    fallbackStoreId = "",
    defaultProductName = "Unknown product",
    defaultText = "-",
    resolveVariantDetails = noopResolveVariantDetails,
  } = options;

  const quantity = Number(item.quantity ?? item.stockQuantity ?? 0);
  const lowStockThreshold = Number(item.lowStockThreshold ?? item.threshold ?? 0);
  const productDetails = resolveVariantDetails(item) || {};
  const storeId = item.storeId || fallbackStoreId || "";

  return {
    id:
      item.id ||
      item.inventoryId ||
      `${storeId || "store"}-${item.productVariantId || item.variantId || index + 1}`,
    storeId,
    productId: item.productId || item.product?.id || productDetails.productId || "",
    productVariantId:
      item.productVariantId ||
      item.variantId ||
      item.product?.productVariantId ||
      item.product?.id ||
      productDetails.productVariantId ||
      "",
    productName:
      item.productName ||
      item.product?.name ||
      item.name ||
      productDetails.productName ||
      defaultProductName,
    sku: item.sku || item.productSku || item.product?.sku || productDetails.sku || defaultText,
    color:
      item.color ||
      item.colorName ||
      item.product?.color ||
      productDetails.color ||
      defaultText,
    size:
      item.size ||
      item.sizeName ||
      item.product?.size ||
      productDetails.size ||
      defaultText,
    unitPrice: Number(
      item.unitPrice ?? item.price ?? productDetails.unitPrice ?? productDetails.price ?? 0
    ),
    price: Number(item.price ?? item.unitPrice ?? productDetails.price ?? productDetails.unitPrice ?? 0),
    quantity,
    lowStockThreshold,
    updatedAt: item.updatedAt || item.lastUpdatedAt || item.lastUpdated || null,
    isLowStock:
      typeof item.isLowStock === "boolean"
        ? item.isLowStock
        : quantity <= lowStockThreshold,
  };
};

export const flattenInventoryRecords = (items = [], options = {}) =>
  (Array.isArray(items) ? items : []).flatMap((item, itemIndex) => {
    if (Array.isArray(item?.variants)) {
      return item.variants.map((variant, variantIndex) =>
        normalizeInventoryRecord(
          {
            ...variant,
            storeId: item.storeId || variant.storeId || options.fallbackStoreId || "",
            productId: item.productId || variant.productId || "",
            productVariantId: variant.productVariantId || variant.variantId || "",
            productName: item.productName || variant.productName || item.name || options.defaultProductName,
            sku: variant.sku || item.sku || item.productSku || options.defaultText,
            color: variant.color || variant.colorName || item.color || item.colorName || options.defaultText,
            size: variant.size || variant.sizeName || item.size || item.sizeName || options.defaultText,
            price: variant.price ?? item.price ?? 0,
            quantity: variant.quantity ?? item.quantity ?? 0,
            lowStockThreshold: variant.lowStockThreshold ?? item.lowStockThreshold ?? 0,
            updatedAt: variant.updatedAt || item.updatedAt || item.lastUpdatedAt || item.lastUpdated || null,
            isLowStock: variant.isLowStock,
          },
          variantIndex,
          options
        )
      );
    }

    return [normalizeInventoryRecord(item, itemIndex, options)];
  });

export const groupInventoryProducts = (items = []) => {
  const groups = new Map();

  (Array.isArray(items) ? items : []).forEach((item) => {
    const key = item.productId || `${item.productName || "Unknown product"}::${item.storeId || ""}`;
    const existing = groups.get(key);

    if (existing) {
      existing.variants.push(item);
      existing.totalQuantity += Number(item.quantity || 0);
      existing.lowStockCount += item.isLowStock ? 1 : 0;
      existing.updatedAt =
        existing.updatedAt && item.updatedAt
          ? new Date(existing.updatedAt) > new Date(item.updatedAt)
            ? existing.updatedAt
            : item.updatedAt
          : existing.updatedAt || item.updatedAt || null;
      return;
    }

    groups.set(key, {
      key,
      productName: item.productName || "Unknown product",
      totalQuantity: Number(item.quantity || 0),
      lowStockCount: item.isLowStock ? 1 : 0,
      updatedAt: item.updatedAt || null,
      variants: [item],
    });
  });

  return Array.from(groups.values());
};

export const getInventoryGroupSubtitle = (group = {}) => {
  const lowStockCount = Number(group.lowStockCount || 0);
  return lowStockCount > 0
    ? `${lowStockCount} variant${lowStockCount > 1 ? "s" : ""} below threshold`
    : "All variants are healthy";
};
