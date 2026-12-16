// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import InvoiceDetail from "./InvoiceDetail";
import { clearAuth, setAuth, store } from "../store/store";

const { pdfDocument, autoTableMock, jsPDFMock } = vi.hoisted(() => {
  const pdfDocument = {
    internal: { pageSize: { getWidth: () => 210, getHeight: () => 297 } },
    setFont: vi.fn(), setFontSize: vi.fn(), setTextColor: vi.fn(),
    text: vi.fn(), setDrawColor: vi.fn(), line: vi.fn(), setPage: vi.fn(),
    getNumberOfPages: vi.fn(() => 1), save: vi.fn(),
  };
  return {
    pdfDocument,
    autoTableMock: vi.fn(function (doc) { doc.lastAutoTable = { finalY: 120 }; }),
    jsPDFMock: vi.fn(function () { return pdfDocument; }),
  };
});

vi.mock("../api/axios", () => ({ default: { get: vi.fn(), patch: vi.fn() } }));
vi.mock("jspdf", () => ({ jsPDF: jsPDFMock }));
vi.mock("jspdf-autotable", () => ({ default: autoTableMock }));
import api from "../api/axios";

afterEach(() => {
  cleanup();
  store.dispatch(clearAuth());
  vi.clearAllMocks();
});

describe("Invoice details for Staff", () => {
  it("loads the invoice and downloads a PDF without opening print", async () => {
    api.get.mockResolvedValue({
      data: {
        invoice: {
          _id: "invoice-id",
          invoiceNumber: "INV-TEST-1",
          customerName: "Sample Customer",
          createdAt: "2026-01-02T10:30:00.000Z",
          items: [{ name: "Demo Coffee", sku: "COF-1", price: 450, qty: 2 }],
          subtotal: 900,
          discount: 0,
          gst: 162,
          total: 1062,
          paidAmount: 0,
          status: "Due",
          paymentMethod: "Cash",
        },
      },
    });
    store.dispatch(setAuth({
      accessToken: "staff-token",
      isDemo: true,
      user: { id: "demo-user", name: "Demo Staff", role: "staff" },
    }));
    window.print = vi.fn();

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/invoices/invoice-id"]}>
          <Routes>
            <Route path="/invoices/:id" element={<InvoiceDetail />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    expect((await screen.findAllByText("INV-TEST-1")).length).toBe(2);
    expect(screen.getByText("Sample Customer")).toBeTruthy();
    expect(screen.getByText("Demo Coffee")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Download PDF" }));
    await waitFor(() => expect(pdfDocument.save).toHaveBeenCalledWith("Invoice_INV-TEST-1.pdf"));
    expect(autoTableMock.mock.calls[0][1].body[0]).toEqual([1, "Demo Coffee", "COF-1", 2, "INR 450.00", "INR 900.00"]);
    expect(window.print).not.toHaveBeenCalled();
  });
});
