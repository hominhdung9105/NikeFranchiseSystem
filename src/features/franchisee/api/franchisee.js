import { request } from "@/shared/api/http.js";

const USE_MOCK = import.meta.env.VITE_USE_MOCK_API === "true";

const MOCK_STAFF = [
  {
    userId: "staff-01",
    fullName: "Nguyen Minh Staff",
    email: "staff01@nikefranchise.local",
    role: "Staff",
    isActive: true,
  },
  {
    userId: "manager-01",
    fullName: "Tran Thanh Manager",
    email: "manager01@nikefranchise.local",
    role: "Manager",
    isActive: true,
  },
];

const MOCK_CONTRACTS = [
  {
    id: "contract-01",
    contractCode: "CT-2026-001",
    status: "Active",
    signedAt: "2026-01-08T10:30:00Z",
    effectiveFrom: "2026-01-10",
    effectiveTo: "2029-01-10",
  },
];

const MOCK_INVENTORY = {
  "store-01": [
    {
      id: "inv-01",
      storeId: "store-01",
      productVariantId: "variant-01",
      quantity: 24,
      lowStockThreshold: 10,
      updatedAt: "2026-03-24T08:10:00Z",
    },
    {
      id: "inv-02",
      storeId: "store-01",
      productVariantId: "variant-02",
      quantity: 8,
      lowStockThreshold: 10,
      updatedAt: "2026-03-24T08:12:00Z",
    },
  ],
  "store-02": [
    {
      id: "inv-03",
      storeId: "store-02",
      productVariantId: "variant-03",
      quantity: 12,
      lowStockThreshold: 10,
      updatedAt: "2026-03-24T08:13:00Z",
    },
  ],
};

function unwrapResponse(payload) {
  if (payload?.succeeded === false) {
    throw new Error(payload?.message || "API response failed");
  }
  return payload?.data ?? payload;
}

function toArray(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

const normalizeInventoryItem = (item = {}) => ({
  id: item.id || "",
  storeId: item.storeId || "",
  productVariantId: item.productVariantId || "",
  quantity: Number(item.quantity || 0),
  lowStockThreshold: Number(item.lowStockThreshold || 0),
  updatedAt: item.updatedAt || null,
  isLowStock: Number(item.quantity || 0) <= Number(item.lowStockThreshold || 0),
});

export async function getFranchiseeStores() {
  if (USE_MOCK) {
    return [
      {
        id: "store-01",
        name: "Nike Store Quan 1",
        addressLine: "123 Nguyen Hue, Quan 1, TP.HCM",
        status: "Operational",
        managerName: "Tran Thanh Manager",
      },
      {
        id: "store-02",
        name: "Nike Store Quan 3",
        addressLine: "45 Vo Van Tan, Quan 3, TP.HCM",
        status: "Operational",
        managerName: "Le Minh Manager",
      },
    ];
  }

  const json = await request("/api/franchisee/stores");
  return toArray(unwrapResponse(json));
}

export async function getFranchiseeStoreInventory(storeId) {
  if (!storeId) return [];

  if (USE_MOCK) {
    return (MOCK_INVENTORY[storeId] || []).map(normalizeInventoryItem);
  }

  const json = await request(`/api/franchisee/stores/${storeId}/inventory`);
  return toArray(unwrapResponse(json)).map(normalizeInventoryItem);
}

export async function getFranchiseeStaff({ role } = {}) {
  if (USE_MOCK) {
    return role ? MOCK_STAFF.filter((item) => item.role === role) : MOCK_STAFF;
  }

  const query = role ? `?role=${encodeURIComponent(role)}` : "";
  const json = await request(`/api/franchisee/staff${query}`);
  return toArray(unwrapResponse(json));
}

export async function createFranchiseeStaff(payload) {
  if (USE_MOCK) {
    const next = {
      userId: `${payload.role?.toLowerCase() || "staff"}-${Date.now()}`,
      fullName: payload.fullName,
      email: payload.email,
      role: payload.role,
      isActive: true,
    };
    MOCK_STAFF.unshift(next);
    return next;
  }

  const json = await request("/api/franchisee/staff", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return unwrapResponse(json);
}

export async function toggleFranchiseeStaffStatus(userId, isCurrentlyActive) {
  if (USE_MOCK) {
    const index = MOCK_STAFF.findIndex((item) => (item.userId || item.id) === userId);
    if (index >= 0) {
      MOCK_STAFF[index] = {
        ...MOCK_STAFF[index],
        isActive: !Boolean(MOCK_STAFF[index].isActive),
      };
      return MOCK_STAFF[index];
    }
    return null;
  }

  const action = isCurrentlyActive ? "deactivate" : "activate";
  const json = await request(`/api/franchisee/staff/${userId}/${action}`, {
    method: "POST",
  });

  return unwrapResponse(json);
}

export async function getFranchiseePurchaseOrders() {
  if (USE_MOCK) {
    return [
      {
        id: "po-01",
        code: "PO-2026-001",
        storeName: "Nike Store Quan 1",
        status: "Submitted",
        createdAt: "2026-03-18T08:40:00Z",
        note: "Bo sung hang chay thang 3",
        items: [{ id: "i1" }, { id: "i2" }],
      },
      {
        id: "po-02",
        code: "PO-2026-002",
        storeName: "Nike Store Quan 3",
        status: "Approved",
        createdAt: "2026-03-16T15:00:00Z",
        note: "Bo sung size pho thong",
        items: [{ id: "i3" }],
      },
    ];
  }

  const json = await request("/api/franchisee/purchase-orders");
  return toArray(unwrapResponse(json));
}

export async function getFranchiseeContracts() {
  if (USE_MOCK) {
    return MOCK_CONTRACTS;
  }

  const json = await request("/api/franchisee/contracts");
  return toArray(unwrapResponse(json));
}
