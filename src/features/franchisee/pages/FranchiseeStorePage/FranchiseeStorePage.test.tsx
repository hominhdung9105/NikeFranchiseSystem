import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { toast } from "sonner";
import * as storeApi from "../../api/stores";
import FranchiseeStorePage from "./FranchiseeStorePage.jsx";

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

vi.mock("../../api/stores", () => ({
  getFranchiseeStores: vi.fn(),
  getStoreInventory: vi.fn(),
  createPurchaseOrder: vi.fn(),
  updatePurchaseOrder: vi.fn(),
}));

const renderPage = (initialEntry = "/franchisee/stores") =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <FranchiseeStorePage />
    </MemoryRouter>
  );

describe("FranchiseeStorePage", () => {
  const getFranchiseeStoresMock = vi.mocked(storeApi.getFranchiseeStores);
  const getStoreInventoryMock = vi.mocked(storeApi.getStoreInventory);
  const createPurchaseOrderMock = vi.mocked(storeApi.createPurchaseOrder);
  const updatePurchaseOrderMock = vi.mocked(storeApi.updatePurchaseOrder);

  beforeEach(() => {
    vi.clearAllMocks();

    getFranchiseeStoresMock.mockResolvedValue([
      {
        id: "store-01",
        name: "Nike Store Quan 1",
        addressLine: "123 Nguyen Hue",
        status: "Operational",
        managerName: "Manager A",
      },
      {
        id: "store-02",
        name: "Nike Store Quan 3",
        addressLine: "45 Vo Van Tan",
        status: "Operational",
        managerName: "Manager B",
      },
    ]);

    getStoreInventoryMock.mockResolvedValue([
      {
        id: "inv-01",
        storeId: "store-01",
        productVariantId: "pv1",
        productName: "Nike Air Max 90",
        sku: "AM90-WHT-42",
        color: "White",
        size: "42",
        quantity: 24,
        lowStockThreshold: 10,
        isLowStock: false,
        updatedAt: "2026-03-24T08:10:00Z",
      },
      {
        id: "inv-02",
        storeId: "store-01",
        productVariantId: "pv2",
        productName: "Nike Dunk Low Retro",
        sku: "DLR-BLK-41",
        color: "Black",
        size: "41",
        quantity: 8,
        lowStockThreshold: 10,
        isLowStock: true,
        updatedAt: "2026-03-24T08:12:00Z",
      },
    ]);

    createPurchaseOrderMock.mockResolvedValue({
      id: "po-004",
      code: "PO-2026-004",
      storeId: "store-01",
      storeName: "Nike Store Quan 1",
      status: "Submitted",
      note: "",
      createdAt: "2026-03-24T09:00:00Z",
      items: [],
    });

    updatePurchaseOrderMock.mockResolvedValue({
      id: "po-005",
      code: "PO-2026-005",
      storeId: "store-01",
      storeName: "Nike Store Quan 1",
      status: "Submitted",
      note: "",
      createdAt: "2026-03-24T09:00:00Z",
      items: [],
    });
  });

  it("renders store list first and switches to inventory detail only after selecting a store", async () => {
    renderPage();

    expect(screen.queryByText(/Inventory -/i)).not.toBeInTheDocument();
    expect(await screen.findByText("Nike Store Quan 1")).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: /View inventory/i })[0]);

    expect(await screen.findByText("Inventory - Nike Store Quan 1")).toBeInTheDocument();
    expect(await screen.findByText("Nike Air Max 90")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Back" }));

    expect(await screen.findByText("Managed Stores")).toBeInTheDocument();
    expect(screen.queryByText("Inventory - Nike Store Quan 1")).not.toBeInTheDocument();
  });

  it("resets PO draft after going back to store list", async () => {
    renderPage();

    fireEvent.click((await screen.findAllByRole("button", { name: /View inventory/i }))[0]);
    await screen.findByText("Inventory - Nike Store Quan 1");

    fireEvent.click(screen.getByRole("button", { name: /Create Purchase Order/i }));
    fireEvent.click(screen.getByLabelText("Select Nike Dunk Low Retro"));
    fireEvent.change(screen.getByLabelText("PO quantity for Nike Dunk Low Retro"), {
      target: { value: "4" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(await screen.findByText("Managed Stores")).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: /View inventory/i })[0]);
    await screen.findByText("Inventory - Nike Store Quan 1");
    fireEvent.click(screen.getByRole("button", { name: /Create Purchase Order/i }));

    expect(screen.getByLabelText("Select Nike Dunk Low Retro")).not.toBeChecked();
    expect(screen.getByLabelText("PO quantity for Nike Dunk Low Retro")).toHaveValue(null);
    expect(screen.getByLabelText("PO quantity for Nike Dunk Low Retro")).toBeDisabled();
  });

  it("creates a purchase order from selected inventory items with validated quantities", async () => {
    renderPage();

    fireEvent.click((await screen.findAllByRole("button", { name: /View inventory/i }))[0]);
    await screen.findByText("Inventory - Nike Store Quan 1");

    fireEvent.click(screen.getByRole("button", { name: /Create Purchase Order/i }));

    const completeButton = screen.getByRole("button", { name: /Complete PO/i });
    expect(completeButton).toBeDisabled();

    fireEvent.click(screen.getByLabelText("Select Nike Dunk Low Retro"));
    const quantityInput = screen.getByLabelText("PO quantity for Nike Dunk Low Retro");

    expect(quantityInput).toHaveValue(1);
    fireEvent.change(quantityInput, { target: { value: "3" } });

    await waitFor(() => expect(completeButton).toBeEnabled());

    fireEvent.click(completeButton);

    await waitFor(() =>
      expect(createPurchaseOrderMock).toHaveBeenCalledWith({
        storeId: "store-01",
        note: "",
        items: [{ productVariantId: "pv2", requestedQuantity: 3 }],
      })
    );

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Purchase order created successfully."));
    expect(screen.queryByRole("button", { name: /Complete PO/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Create Purchase Order/i })).toBeInTheDocument();
  });

  it("hydrates inventory edit mode from navigation state and updates the purchase order", async () => {
    renderPage({
      pathname: "/franchisee/stores",
      state: {
        purchaseOrderEdit: {
          purchaseOrderId: "po-005",
          code: "PO-2026-005",
          storeId: "store-01",
          storeName: "Nike Store Quan 1",
          note: "",
          managerOrder: false,
          items: [{ productVariantId: "pv2", requestedQuantity: 4 }],
        },
      },
    });

    expect(await screen.findByText("Inventory - Nike Store Quan 1")).toBeInTheDocument();
    expect(await screen.findByText(/Editing PO-2026-005/i)).toBeInTheDocument();
    expect(screen.getByLabelText("Select Nike Dunk Low Retro")).toBeChecked();
    expect(screen.getByLabelText("PO quantity for Nike Dunk Low Retro")).toHaveValue(4);

    fireEvent.change(screen.getByLabelText("PO quantity for Nike Dunk Low Retro"), {
      target: { value: "6" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save PO Changes/i }));

    await waitFor(() =>
      expect(updatePurchaseOrderMock).toHaveBeenCalledWith(
        "po-005",
        {
          note: "",
          items: [{ productVariantId: "pv2", requestedQuantity: 6 }],
        },
        { managerOrder: false }
      )
    );
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Purchase order updated successfully."));
  });
});
