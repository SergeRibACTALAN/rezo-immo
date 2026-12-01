import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// VITE_BASE=/rezo/ en production (site servi sous app.actalan.com/rezo/).
export default defineConfig({
  base: process.env.VITE_BASE ?? "/",
  plugins: [react()],
  server: { port: 5173, proxy: { "/api": "http://127.0.0.1:3100" } },
});
