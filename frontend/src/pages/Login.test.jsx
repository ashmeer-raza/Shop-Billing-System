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
import { MemoryRouter } from "react-router-dom";
import Login from "./Login";
import { store } from "../store/store";

vi.mock("../api/axios", () => ({ default: { post: vi.fn() } }));
import api from "../api/axios";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  store.dispatch({ type: "auth/clearAuth" });
});

describe("Login", () => {
  it("sends credentials and saves the signed-in user", async () => {
    api.post.mockResolvedValue({
      data: {
        accessToken: "token",
        user: { id: "u1", name: "Shop Owner", role: "admin" },
      },
    });
    render(
      <Provider store={store}>
        <MemoryRouter>
          <Login />
        </MemoryRouter>
      </Provider>,
    );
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
    expect(api.post).toHaveBeenCalledWith("/auth/login", {
      email: "owner@example.com",
      password: "secret1",
    });
  });
});
