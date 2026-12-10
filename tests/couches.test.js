import { describe, it, expect } from "vitest";
import { styleDeBase, ORDRE_DES_COUCHES } from "../src/carte/couches.js";

const couleursTest = {
  fond: "#0f141b", ocean: "#101b27", terre: "#2b3440", frontiere: "#0b1016", ligne: "#263140", texte: "#e4e8ee",
  texteDoux: "#8b96a5", accent: "#b39758", campOtan: "#4d6b8c", campAllie: "#6c829b", campCommuniste: "#8f4c47",
  campColonie: "#6f6247", campColonieTrait: "#4d4535", campAucun: "#2b3440",
};

describe("styleDeBase", () => {
  const s = styleDeBase(couleursTest);
  it("projection globe", () => expect(s.projection).toEqual({ type: "globe" }));
  it("aucune ressource extérieure : seulement des sources GeoJSON, aucune police à télécharger", () => {
    Object.values(s.sources).forEach((src) => expect(src.type).toBe("geojson"));
    expect(s.glyphs).toBeUndefined();
    expect(s.sprite).toBeUndefined();
    s.layers.forEach((l) => expect(l.type).not.toBe("symbol"));
  });
  it("couches dans l'ordre", () => {
    expect(s.layers.map((l) => l.id)).toEqual(ORDRE_DES_COUCHES);
    expect(ORDRE_DES_COUCHES).toEqual([
      "fond", "pays-remplissage", "pays-colonies", "pays-contour", "frontieres-actuelles", "zones",
      "selection-contour", "arcs", "trace-fil", "evenements",
    ]);
  });
  it("chaque couche lit une source qui existe", () => {
    s.layers.filter((l) => l.source).forEach((l) => expect(s.sources).toHaveProperty(l.source));
  });
  it("la couleur d'un pays suit son camp, et le fond prend la couleur de l'océan", () => {
    const remplissage = s.layers.find((l) => l.id === "pays-remplissage").paint["fill-color"];
    expect(JSON.stringify(remplissage)).toContain('["feature-state","camp"]');
    expect(JSON.stringify(remplissage)).toContain(couleursTest.campOtan);
    expect(s.layers.find((l) => l.id === "fond").paint["background-color"]).toBe(couleursTest.ocean);
  });
});
