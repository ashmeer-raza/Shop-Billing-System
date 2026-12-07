import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Keep chart libraries in a separate browser cache chunk from shop screens.
        manualChunks(id) {
          if (id.includes("node_modules") && /\/(recharts|d3-|victory-vendor)\//.test(id)) return "charts";
          if (id.includes("node_modules") && /\/(react|react-dom|react-redux|redux|@reduxjs)\//.test(id)) return "react-vendor";
        },
      },
    },
  },
});
