import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Pochuy mene frontend. Dev server proxies the API to the FastAPI backend so the
// same code works in dev and (built) production.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:8000",
      "/health": "http://localhost:8000",
    },
  },
  build: {
    outDir: "dist",
  },
});