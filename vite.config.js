import { defineConfig } from "vite";

export default defineConfig({
  publicDir: "public",
  test: {
    include: ["tests/**/*.test.js"],
  },
});
