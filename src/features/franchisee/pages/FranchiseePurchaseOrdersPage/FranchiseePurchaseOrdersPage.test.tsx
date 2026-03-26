import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { toast } from "sonner";
import * as storeApi from "../../api/stores";
import FranchiseePurchaseOrdersPage from "./FranchiseePurchaseOrdersPage.jsx";

const mockNavigate = vi.fn();

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

vi.mock("../../api/stores", () => ({
  getPurchaseOrders: vi.fn(),
  getPurchaseOrderStatuses: vi.fn(),
  getPurchaseOrderById: vi.fn(),
  getPurchaseOrderEditData: vi.fn(),
  updatePurchaseOrder: vi.fn(),
  cancelPurchaseOrder: vi.fn(),
  getProducts: vi.fn(),
  confirmPurchaseOrderReceipt: vi.fn(),
  approveFranchiseePurchaseOrder: vi.fn(),
  rejectFranchiseePurchaseOrder: vi.fn(),
}));

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/franchisee/purchase-orders"]}>
      <FranchiseePurchaseOrdersPage />
    </MemoryRouter>
  );

describe("FranchiseePurchaseOrdersPage", () => {
  const getPurchaseOrdersMock = vi.mocked(storeApi.getPurchaseOrders);
  const getPurchaseOrderStatusesMock = vi.mocked(storeApi.getPurchaseOrderStatuses);
  const getPurchaseOrderByIdMock = vi.mocked(storeApi.getPurchaseOrderById);
  const getPurchaseOrderEditDataMock = vi.mocked(storeApi.getPurchaseOrderEditData);
  const updatePurchaseOrderMock = vi.mocked(storeApi.updatePurchaseOrder);
  const cancelPurchaseOrderMock = vi.mocked(storeApi.cancelPurchaseOrder);
  const getProductsMock = vi.mocked(storeApi.getProducts);
  const confirmPurchaseOrderReceiptMock = vi.mocked(storeApi.confirmPurchaseOrderReceipt);
  const approveFranchiseePurchaseOrderMock = vi.mocked(storeApi.approveFranchiseePurchaseOrder);
  const rejectFranchiseePurchaseOrderMock = vi.mocked(storeApi.rejectFranchiseePurchaseOrder);

  beforeEach(() => {
    vi.clearAllMocks();
    mockNavigate.mockReset();

    getPurchaseOrdersMock.mockResolvedValue([
      {
        id: "po-004",
        code: "PO-2026-004",
        storeId: "store-01",
        storeName: "Nike Store Quan 1",
        status: "Shipped",
        note: "",
        createdAt: "2026-03-24T09:00:00Z",
        items: [
          {
            purchaseOrderItemId: "poi-01",
            productVariantId: "pv2",
            productName: "Nike Dunk Low Retro",
            sku: "DLR-BLK-41",
            requestedQuantity: 3,
            approvedQuantity: 3,
            receivedQuantity: null,
          },
        ],
      },
    ]);

    getPurchaseOrderStatusesMock.mockResolvedValue([
      { id: 2, value: "Submitted", label: "Submitted" },
      { id: 4, value: "Shipped", label: "Shipped" },
      { id: 5, value: "Delivered", label: "Delivered" },
      { id: 7, value: "PendingFranchiseeApproval", label: "PendingFranchiseeApproval" },
      { id: 8, value: "CancelledByFranchisee", label: "CancelledByFranchisee" },
    ]);

    getPurchaseOrderByIdMock.mockResolvedValue({
      id: "po-004",
      code: "PO-2026-004",
      storeId: "store-01",
      storeName: "Nike Store Quan 1",
      status: "Shipped",
      note: "",
      createdAt: "2026-03-24T09:00:00Z",
      shippedAt: "2026-03-24T12:00:00Z",
      deliveredAt: null,
      items: [
        {
          purchaseOrderItemId: "poi-01",
          productVariantId: "pv2",
          productName: "Nike Dunk Low Retro",
          sku: "DLR-BLK-41",
          requestedQuantity: 3,
          approvedQuantity: 3,
          receivedQuantity: null,
        },
      ],
    });

    getPurchaseOrderEditDataMock.mockResolvedValue({
      id: "po-000",
      code: "PO-2026-000",
      storeId: "store-01",
      storeName: "Nike Store Quan 1",
      status: "Submitted",
      note: "Don hang thang 3",
      isEditable: true,
      items: [
        {
          purchaseOrderItemId: "poi-edit-01",
          productVariantId: "pv1",
          productName: "Nike Air Max 90",
          sku: "AM90-WHT-42",
          requestedQuantity: 8,
          unitPrice: 150000,
        },
      ],
    });

    updatePurchaseOrderMock.mockResolvedValue({
      id: "po-000",
      code: "PO-2026-000",
      storeId: "store-01",
      storeName: "Nike Store Quan 1",
      status: "Submitted",
      note: "Cap nhat don hang",
      isEditable: true,
      items: [
        {
          purchaseOrderItemId: "poi-edit-01",
          productVariantId: "pv1",
          productName: "Nike Air Max 90",
          sku: "AM90-WHT-42",
          requestedQuantity: 13,
          unitPrice: 150000,
        },
      ],
    });

    cancelPurchaseOrderMock.mockResolvedValue({
      id: "po-000",
      code: "PO-2026-000",
      status: "CancelledByFranchisee",
      cancelReason: "Dat nham san pham",
      updatedAt: "2026-03-25T10:13:00Z",
      items: [],
    });

    getProductsMock.mockResolvedValue([
      {
        productVariantId: "pv1",
        productName: "Nike Air Max 90",
        sku: "AM90-WHT-42",
        unitPrice: 150000,
      },
      {
        productVariantId: "pv2",
        productName: "Nike Dunk Low Retro",
        sku: "DLR-BLK-41",
        unitPrice: 170000,
      },
    ]);

    confirmPurchaseOrderReceiptMock.mockResolvedValue({
      id: "po-004",
      code: "PO-2026-004",
      storeId: "store-01",
      storeName: "Nike Store Quan 1",
      status: "Delivered",
      note: "",
      createdAt: "2026-03-24T09:00:00Z",
      shippedAt: "2026-03-24T12:00:00Z",
      deliveredAt: "2026-03-25T10:30:00Z",
      items: [
        {
          purchaseOrderItemId: "poi-01",
          productVariantId: "pv2",
          productName: "Nike Dunk Low Retro",
          sku: "DLR-BLK-41",
          requestedQuantity: 3,
          approvedQuantity: 3,
          receivedQuantity: 3,
        },
      ],
    });

    approveFranchiseePurchaseOrderMock.mockResolvedValue({
      id: "po-005",
      code: "PO-2026-005",
      storeId: "store-01",
      storeName: "Nike Store Quan 1",
      status: "Approved",
      note: "Manager created request",
      items: [],
    });

    rejectFranchiseePurchaseOrderMock.mockResolvedValue({
      id: "po-005",
      code: "PO-2026-005",
      storeId: "store-01",
      storeName: "Nike Store Quan 1",
      status: "Rejected",
      note: "Manager created request",
      rejectReason: "Insufficient budget",
      items: [],
    });
  });

  it("loads purchase orders and purchase order statuses from the shared store helper", async () => {
    renderPage();

    expect(await screen.findByText("PO-2026-004")).toBeInTheDocument();
    expect(getPurchaseOrdersMock).toHaveBeenCalledTimes(1);
    expect(getPurchaseOrderStatusesMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Nike Store Quan 1")).toBeInTheDocument();
    expect(screen.getByText("Shipped")).toBeInTheDocument();
  });

  it("opens purchase order detail when clicking a purchase order row", async () => {
    renderPage();

    fireEvent.click(await screen.findByText("PO-2026-004"));

    expect(await screen.findByText("PO Detail: PO-2026-004")).toBeInTheDocument();
    expect(getPurchaseOrderByIdMock).toHaveBeenCalledWith("po-004");
    expect(screen.getByText("Nike Dunk Low Retro")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Confirm Receipt/i })).toBeInTheDocument();
  });

  it("confirms receipt for shipped purchase orders and refreshes the list", async () => {
    renderPage();

    fireEvent.click(await screen.findByText("PO-2026-004"));
    await screen.findByText("PO Detail: PO-2026-004");

    fireEvent.change(screen.getByLabelText("Received quantity for Nike Dunk Low Retro"), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByLabelText("Receipt Note"), {
      target: { value: "Received from warehouse" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Confirm Receipt/i }));

    await waitFor(() =>
      expect(confirmPurchaseOrderReceiptMock).toHaveBeenCalledWith("po-004", {
        note: "Received from warehouse",
        items: [{ purchaseOrderItemId: "poi-01", receivedQuantity: 2 }],
      })
    );
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Receipt confirmed successfully."));
  });

  it("approves purchase orders pending franchisee approval", async () => {
    getPurchaseOrdersMock.mockResolvedValueOnce([
      {
        id: "po-005",
        code: "PO-2026-005",
        storeId: "store-01",
        storeName: "Nike Store Quan 1",
        status: "PendingFranchiseeApproval",
        note: "Manager created request",
        isManagerCreated: true,
        items: [],
      },
    ]);

    getPurchaseOrderByIdMock.mockResolvedValueOnce({
      id: "po-005",
      code: "PO-2026-005",
      storeId: "store-01",
      storeName: "Nike Store Quan 1",
      status: "PendingFranchiseeApproval",
      note: "Manager created request",
      isManagerCreated: true,
      items: [],
    });

    renderPage();

    fireEvent.click(await screen.findByText("PO-2026-005"));
    await screen.findByText("PO Detail: PO-2026-005");
    fireEvent.click(screen.getByRole("button", { name: /^Approve$/i }));

    await waitFor(() => expect(approveFranchiseePurchaseOrderMock).toHaveBeenCalledWith("po-005"));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Purchase order approved successfully."));
  });

  it("rejects purchase orders pending franchisee approval with a required reject reason", async () => {
    getPurchaseOrdersMock.mockResolvedValueOnce([
      {
        id: "po-005",
        code: "PO-2026-005",
        storeId: "store-01",
        storeName: "Nike Store Quan 1",
        status: "PendingFranchiseeApproval",
        note: "Manager created request",
        isManagerCreated: true,
        items: [],
      },
    ]);

    getPurchaseOrderByIdMock.mockResolvedValueOnce({
      id: "po-005",
      code: "PO-2026-005",
      storeId: "store-01",
      storeName: "Nike Store Quan 1",
      status: "PendingFranchiseeApproval",
      note: "Manager created request",
      isManagerCreated: true,
      items: [],
    });

    renderPage();

    fireEvent.click(await screen.findByText("PO-2026-005"));
    await screen.findByText("PO Detail: PO-2026-005");

    const rejectButton = screen.getByRole("button", { name: /^Reject$/i });
    expect(rejectButton).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Reject Reason"), {
      target: { value: "Insufficient budget" },
    });
    fireEvent.click(rejectButton);

    await waitFor(() =>
      expect(rejectFranchiseePurchaseOrderMock).toHaveBeenCalledWith("po-005", "Insufficient budget")
    );
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Purchase order rejected successfully."));
  });

  it("loads edit data and navigates back to inventory with selected variants", async () => {
    getPurchaseOrdersMock.mockResolvedValueOnce([
      {
        id: "po-000",
        code: "PO-2026-000",
        storeId: "store-01",
        storeName: "Nike Store Quan 1",
        status: "Submitted",
        note: "Don hang thang 3",
        isEditable: true,
        items: [
          {
            purchaseOrderItemId: "poi-edit-01",
            productVariantId: "pv1",
            productName: "Nike Air Max 90",
            sku: "AM90-WHT-42",
            requestedQuantity: 8,
            unitPrice: 150000,
          },
        ],
      },
    ]);

    getPurchaseOrderByIdMock.mockResolvedValueOnce({
      id: "po-000",
      code: "PO-2026-000",
      storeId: "store-01",
      storeName: "Nike Store Quan 1",
      status: "Submitted",
      note: "Don hang thang 3",
      isEditable: true,
      items: [
        {
          purchaseOrderItemId: "poi-edit-01",
          productVariantId: "pv1",
          productName: "Nike Air Max 90",
          sku: "AM90-WHT-42",
          requestedQuantity: 8,
          unitPrice: 150000,
        },
      ],
    });

    renderPage();

    fireEvent.click(await screen.findByText("PO-2026-000"));
    await screen.findByText("PO Detail: PO-2026-000");
    fireEvent.click(screen.getByRole("button", { name: /Edit PO/i }));

    await waitFor(() => expect(getPurchaseOrderEditDataMock).toHaveBeenCalledWith("po-000", { managerOrder: false }));
    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith("/franchisee/stores", {
        state: {
          purchaseOrderEdit: {
            purchaseOrderId: "po-000",
            code: "PO-2026-000",
            storeId: "store-01",
            storeName: "Nike Store Quan 1",
            note: "Don hang thang 3",
            managerOrder: false,
            items: [
              {
                purchaseOrderItemId: "poi-edit-01",
                productVariantId: "pv1",
                productName: "Nike Air Max 90",
                requestedQuantity: 8,
                unitPrice: 150000,
                sku: "AM90-WHT-42",
              },
            ],
          },
        },
      })
    );
  });

  it("cancels a franchisee-created purchase order with reason", async () => {
    getPurchaseOrdersMock.mockResolvedValueOnce([
      {
        id: "po-000",
        code: "PO-2026-000",
        storeId: "store-01",
        storeName: "Nike Store Quan 1",
        status: "Submitted",
        note: "Don hang thang 3",
        isEditable: true,
        items: [],
      },
    ]);

    getPurchaseOrderByIdMock.mockResolvedValueOnce({
      id: "po-000",
      code: "PO-2026-000",
      storeId: "store-01",
      storeName: "Nike Store Quan 1",
      status: "Submitted",
      note: "Don hang thang 3",
      isEditable: true,
      items: [],
    });

    renderPage();

    fireEvent.click(await screen.findByText("PO-2026-000"));
    await screen.findByText("PO Detail: PO-2026-000");

    const cancelButton = screen.getByRole("button", { name: /Cancel PO/i });
    expect(cancelButton).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Cancel Reason"), {
      target: { value: "Dat nham san pham" },
    });
    fireEvent.click(cancelButton);

    await waitFor(() =>
      expect(cancelPurchaseOrderMock).toHaveBeenCalledWith("po-000", "Dat nham san pham")
    );
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Purchase order cancelled successfully."));
  });

  it("uses the manager edit endpoint for manager-created purchase orders", async () => {
    getPurchaseOrdersMock.mockResolvedValueOnce([
      {
        id: "po-006",
        code: "PO-2026-006",
        storeId: "store-01",
        storeName: "Nike Store Quan 1",
        status: "PendingFranchiseeApproval",
        isEditable: true,
        isManagerCreated: true,
        items: [],
      },
    ]);

    getPurchaseOrderByIdMock.mockResolvedValueOnce({
      id: "po-006",
      code: "PO-2026-006",
      storeId: "store-01",
      storeName: "Nike Store Quan 1",
      status: "PendingFranchiseeApproval",
      isEditable: true,
      isManagerCreated: true,
      items: [],
    });

    getPurchaseOrderEditDataMock.mockResolvedValueOnce({
      id: "po-006",
      code: "PO-2026-006",
      status: "PendingFranchiseeApproval",
      isEditable: true,
      isManagerCreated: true,
      items: [],
    });

    renderPage();

    fireEvent.click(await screen.findByText("PO-2026-006"));
    await screen.findByText("PO Detail: PO-2026-006");
    fireEvent.click(screen.getByRole("button", { name: /Edit PO/i }));

    await waitFor(() => expect(getPurchaseOrderEditDataMock).toHaveBeenCalledWith("po-006", { managerOrder: true }));
    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith("/franchisee/stores", {
        state: {
          purchaseOrderEdit: expect.objectContaining({
            purchaseOrderId: "po-006",
            managerOrder: true,
            storeId: "store-01",
          }),
        },
      })
    );
  });
});
