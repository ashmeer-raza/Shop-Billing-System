// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import Navbar from "./Navbar";
import { clearAuth, setAuth, store } from "../store/store";
import api from "../api/axios";

vi.mock("../api/axios", () => ({
  default: { post: vi.fn() },
  clearRefreshSessionMarker: vi.fn(),
}));
vi.mock("socket.io-client", () => ({
  io: vi.fn(() => ({ on: vi.fn(), disconnect: vi.fn() })),
}));

afterEach(() => {
  cleanup();
  store.dispatch(clearAuth());
  vi.clearAllMocks();
});

describe("Staff navigation", () => {
  it("shows the demo notice, limits navigation, and clears the demo session on logout", async () => {
    store.dispatch(setAuth({
      accessToken: "demo-token",
      isDemo: true,
      user: { id: "demo-user", name: "Demo Staff", role: "staff" },
    }));
    render(
      <Provider store={store}>
        <MemoryRouter>
          <Navbar><div>Products page</div></Navbar>
        </MemoryRouter>
      </Provider>,
    );

    expect(screen.getByText("DEMO ACCOUNT")).toBeTruthy();
    expect(screen.getByText(/Demo data may reset periodically/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Products" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "New Bill" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Invoices" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Dashboard" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Reports" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Staff accounts" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Customers" })).toBeNull();

    api.post.mockResolvedValue({ data: { success: true } });
    fireEvent.click(screen.getByTitle("Log out"));
    await waitFor(() => expect(store.getState().auth.isDemo).toBe(false));
    expect(api.post).toHaveBeenCalledWith("/auth/logout");
    expect(screen.queryByText("DEMO ACCOUNT")).toBeNull();
  });
});
