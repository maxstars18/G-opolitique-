import { defineConfig } from "vite";

export default defineConfig({
  publicDir: "public",
  // Le worker de MapLibre 6 est un module ES.
  worker: { format: "es" },
  test: {
    include: ["tests/**/*.test.js"],
  },
});
