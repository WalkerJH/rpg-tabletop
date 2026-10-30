import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const __dirname = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(() => ({
  clearScreen: false,
  plugins: [react()],
  root: ".",
  resolve: {
    alias: {
      "@repo/scene": path.resolve(
        __dirname,
        "../../packages/scene/src/index.ts",
      ),
    },
  },
  optimizeDeps: {
    exclude: ["@repo/scene"],
  },
  server: {
    proxy: {
      "/ws": {
        target: "http://localhost:3000",
        ws: true,
      },
    },
  },
  build: {
    outDir: "dist",
    target: "esnext",
  },
}));
