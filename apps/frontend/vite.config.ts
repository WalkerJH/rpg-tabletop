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
      "@repo/network": path.resolve(
        __dirname,
        "../../packages/network/src/index.ts",
      ),
      "@repo/scene": path.resolve(
        __dirname,
        "../../packages/scene/src/index.ts",
      ),
    },
  },
  optimizeDeps: {
    exclude: ["@repo/scene", "@repo/network"],
  },
  server: {
    proxy: {
      "/ws": {
        target: "http://localhost:8080",
        ws: true,
      },
      "/sessions": {
        target: "http://localhost:8080",
      },
    },
  },
  build: {
    outDir: "dist",
    target: "esnext",
  },
}));
