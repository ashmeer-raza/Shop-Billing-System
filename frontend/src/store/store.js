import { configureStore, createSlice } from "@reduxjs/toolkit";

// Fresher Note: A slice = one box of global state + the functions that change it.
const authSlice = createSlice({
  name: "auth",
  initialState: { user: null, accessToken: null, ready: false, isDemo: false },
  reducers: {
    setAuth: (state, action) => { state.user = action.payload.user; state.accessToken = action.payload.accessToken; state.isDemo = Boolean(action.payload.isDemo); state.ready = true; },
    clearAuth: (state) => { state.user = null; state.accessToken = null; state.isDemo = false; state.ready = true; },
  },
});
export const { setAuth, clearAuth } = authSlice.actions;

const productSlice = createSlice({
  name: "products", initialState: { items: [], loading: false },
  reducers: { setProducts: (state, action) => { state.items = action.payload; }, setProductsLoading: (state, action) => { state.loading = action.payload; } },
});
const invoiceSlice = createSlice({
  name: "invoices", initialState: { items: [] },
  reducers: { setInvoices: (state, action) => { state.items = action.payload; } },
});
export const { setProducts, setProductsLoading } = productSlice.actions;
export const { setInvoices } = invoiceSlice.actions;

export const store = configureStore({ reducer: { auth: authSlice.reducer, products: productSlice.reducer, invoices: invoiceSlice.reducer } });
