import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

export default defineConfig(() => ({
  plugins: [solid()],
  root: ".",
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
