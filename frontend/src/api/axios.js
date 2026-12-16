import axios from "axios";
import { store, setAuth, clearAuth } from "../store/store";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});
let refreshPromise = null;
const SESSION_MARKER = "stockwise.refreshSession";

// The refresh cookie is HTTP-only, so use this small marker to avoid probing
// /refresh on every signed-out visit. It contains no credential or user data.
export function markRefreshSession() {
  window.localStorage.setItem(SESSION_MARKER, "1");
}

export function clearRefreshSessionMarker() {
  window.localStorage.removeItem(SESSION_MARKER);
}

export function hasRefreshSessionMarker() {
  return window.localStorage.getItem(SESSION_MARKER) === "1";
}

// A single refresh promise makes all 401s share one rotating refresh token.
export function refreshAccessToken() {
  if (!refreshPromise) {
    const tokenAtStart = store.getState().auth.accessToken;
    refreshPromise = api
      .post("/auth/refresh", {}, { _skipAuthRefresh: true })
      .then(({ data }) => {
        store.dispatch(setAuth(data));
        return data;
      })
      .catch((error) => {
        // Do not let a slow failed restore erase a newer successful login.
        if (store.getState().auth.accessToken === tokenAtStart) {
          store.dispatch(clearAuth());
          clearRefreshSessionMarker();
        }
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

// BEFORE each request: attach the access token
api.interceptors.request.use((config) => {
  const token = store.getState().auth.accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// AFTER response: if 401, ask for a new access token once, then retry the same request
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !original._skipAuthRefresh &&
      !original.url?.includes("/auth/")
    ) {
      original._retry = true; // prevents infinite loop
      try {
        const data = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch {
        // The shared refresh helper cleared auth because the server rejected the session.
      }
    }
    return Promise.reject(error);
  },
);

export default api;
