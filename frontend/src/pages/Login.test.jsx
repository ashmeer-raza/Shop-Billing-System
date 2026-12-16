// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter, useLocation } from "react-router-dom";
import Login from "./Login";
import { store } from "../store/store";

vi.mock("../api/axios", () => ({
  default: { post: vi.fn() },
  markRefreshSession: vi.fn(),
}));
import api from "../api/axios";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  store.dispatch({ type: "auth/clearAuth" });
});

function CurrentPath() {
  return <span data-testid="current-path">{useLocation().pathname}</span>;
}

function renderLogin() {
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={["/login"]}>
        <Login />
        <CurrentPath />
      </MemoryRouter>
    </Provider>,
  );
}

describe("Login", () => {
  it("sends credentials and saves the signed-in user", async () => {
    api.post.mockResolvedValue({
      data: {
        accessToken: "token",
        user: { id: "u1", name: "Shop Owner", role: "admin" },
      },
    });
    renderLogin();
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "owner@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "secret1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() =>
      expect(store.getState().auth.user.name).toBe("Shop Owner"),
    );
    expect(store.getState().auth.isDemo).toBe(false);
    expect(screen.getByTestId("current-path").textContent).toBe("/products");
    expect(api.post).toHaveBeenCalledWith("/auth/login", {
      email: "owner@example.com",
      password: "secret1",
    });
  });

  it("logs in through the demo endpoint without visitor credentials and keeps the demo marker", async () => {
    let resolveLogin;
    api.post.mockReturnValue(new Promise((resolve) => { resolveLogin = resolve; }));
    renderLogin();

    const demoButton = screen.getByRole("button", { name: "Explore Demo" });
    fireEvent.click(demoButton);
    expect(screen.getByRole("button", { name: "Starting demo..." }).disabled).toBe(true);
    expect(screen.getByLabelText("Email address").value).toBe("");
    expect(screen.getByLabelText("Password").value).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "Starting demo..." }));
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith("/auth/demo-login");

    resolveLogin({ data: {
      accessToken: "demo-token",
      isDemo: true,
      user: { id: "demo-user", name: "Demo Staff", role: "staff" },
    } });
    await waitFor(() => expect(store.getState().auth.isDemo).toBe(true));
    expect(store.getState().auth.user.role).toBe("staff");
    expect(screen.getByTestId("current-path").textContent).toBe("/products");
  });

  it("shows a safe message when demo mode is disabled or unavailable", async () => {
    api.post.mockRejectedValue({ response: { status: 404, data: { message: "Not found" } } });
    renderLogin();
    fireEvent.click(screen.getByRole("button", { name: "Explore Demo" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Demo access is currently unavailable");
    expect(screen.queryByText("Not found")).toBeNull();
  });
});
