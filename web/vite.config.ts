/// <reference types="vitest" />
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// In development, /api requests go to the FastAPI service on port 8000. For the public
// site, VITE_BASE is the GitHub Pages path ("/KaraGlof/") and VITE_DATA_MODE=static.
export default defineConfig(({ mode }) => ({
  base: loadEnv(mode, ".", "").VITE_BASE || "/",
  plugins: [react()],
  server: { proxy: { "/api": "http://localhost:8000" } },
  test: { environment: "jsdom", setupFiles: "./src/test/setup.ts", globals: true },
}));
