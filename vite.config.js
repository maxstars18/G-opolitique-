import { defineConfig } from "vite";

export default defineConfig({
  // Adresses relatives : le site marche aussi bien à la racine d'un domaine que dans un sous-dossier (GitHub Pages).
  base: "./",
  publicDir: "public",
  // Le worker de MapLibre 6 est un module ES.
  worker: { format: "es" },
  test: {
    include: ["tests/**/*.test.js"],
  },
});
