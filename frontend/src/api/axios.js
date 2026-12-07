import axios from "axios";
import { store, setAuth, clearAuth } from "../store/store";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL, withCredentials: true });

// BEFORE each request: attach the access token
api.interceptors.request.use((config) => {
  const token = store.getState().auth.accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// AFTER response: if 401, ask for a new access token once, then retry the same request
api.interceptors.response.use((res) => res, async (error) => {
  const original = error.config;
  if (error.response?.status === 401 && original && !original._retry && !original.url?.includes("/auth/")) {
    original._retry = true; // prevents infinite loop
    try {
      const { data } = await api.post("/auth/refresh");
      store.dispatch(setAuth(data));
      original.headers.Authorization = `Bearer ${data.accessToken}`;
      return api(original);
    } catch {
      store.dispatch(clearAuth()); // refresh failed -> user must login again
    }
  }
  return Promise.reject(error);
});

export default api;
