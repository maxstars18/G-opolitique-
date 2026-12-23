import { existsSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { styleDeLaMap, remplissagePays, opaciteLisere, ORDRE_DES_COUCHES, COUCHES_OPTIONNELLES } from "../src/carte/couches.js";

const c = {
  fond: "#f6f4ef", texte: "#1f2328", texteDoux: "#5f6670", accent: "#24527a", encre: "#2b3a4a",
  ocean: "#cfdde6", terre: "#efede6", frontiere: "#8c877d", frontiereActuelle: "#9a958b", subdivision: "#a39e93",
  fleuve: "#6b9bbd", lac: "#cfdde6", reliefOpacite: "0.6",
  pays0: "#eadfc4", pays1: "#dbe4c8", pays2: "#e9d6d0", pays3: "#d7dfe9", pays4: "#efe6bd", pays5: "#ddd4e6",
  campOtan: "#7fa3c7", campAllie: "#b4c8dc", campCommuniste: "#d08a80", campColonie: "#d9c7a3", campColonieTrait: "#b39d74",
  campAucun: "#ece9e1", etiquettePays: "#2f3338", etiquetteMer: "#4b7393", etiquetteRelief: "#6e5f4a",
  etiquetteFleuve: "#3f7aa6", etiquetteVille: "#2f3338", halo: "#ffffff",
};
const BASE = "https://exemple.org/la-map/";

describe("styleDeLaMap", () => {
  const s = styleDeLaMap(c, { base: BASE });

  it("globe par défaut, planisphère (Mercator) sur demande", () => {
    expect(s.projection).toEqual({ type: "globe" });
    expect(styleDeLaMap(c, { base: BASE, projection: "plan" }).projection).toEqual({ type: "mercator" });
  });
  it("aucun service extérieur : polices, relief et données viennent du site lui-même", () => {
    expect(s.glyphs).toBe(`${BASE}glyphs/{fontstack}/{range}.pbf`);
    expect(s.sources.relief).toMatchObject({ type: "raster", tiles: [`${BASE}relief/{z}/{x}/{y}.webp`], maxzoom: 6 });
    for (const src of Object.values(s.sources)) {
      if (typeof src.data === "string") expect(src.data.startsWith(BASE)).toBe(true);
      for (const t of src.tiles ?? []) expect(t.startsWith(BASE)).toBe(true);
    }
  });
  it("ne déclare au démarrage que des sources vides pour les couches qu'on allume et éteint : leurs fichiers se chargent à la demande", () => {
    const groupe = COUCHES_OPTIONNELLES.find((g) => g.id === "frontieresActuelles");
    expect(groupe.sources).toEqual({ actuelles: "donnees/geo/frontieres-actuelles.geojson" });
    expect(s.sources.actuelles.data).toEqual({ type: "FeatureCollection", features: [] });
    for (const g of COUCHES_OPTIONNELLES) {
      for (const id of Object.keys(g.sources ?? {})) {
        expect(s.sources[id], id).toBeDefined();
        expect(typeof s.sources[id].data, id).toBe("object");
      }
    }
    expect(s.sources.oceans.data).toBe(`${BASE}donnees/geo/oceans.geojson`);
  });
  it("thème énergie : gisements (chargés à la demande) et détroits, au-dessus des frontières, sous les noms des pays", () => {
    const groupes = Object.fromEntries(COUCHES_OPTIONNELLES.map((g) => [g.id, g]));
    expect(groupes.gisements).toMatchObject({ groupe: "Énergie", sources: { gisements: "donnees/energie/gisements.geojson" } });
    expect(groupes.detroits).toMatchObject({ groupe: "Énergie" });
    const ids = s.layers.map((l) => l.id);
    for (const id of [...groupes.gisements.couches, ...groupes.detroits.couches]) {
      expect(ids, id).toContain(id);
      expect(ids.indexOf(id), id).toBeGreaterThan(ids.indexOf("pays-contour"));
      expect(ids.indexOf(id), id).toBeLessThan(ids.indexOf("pays-noms-1"));
    }
    // Un pictogramme par gisement (goutte, flamme, les deux), d'autant plus grand que la production est forte ;
    // les petits passent par-dessus les gros : on peut toucher les deux quand ils se chevauchent.
    const g = s.layers.find((l) => l.id === "gisements-1");
    expect(g.type).toBe("symbol");
    for (const picto of ["picto-petrole", "picto-gaz", "picto-mixte"]) expect(JSON.stringify(g.layout["icon-image"])).toContain(picto);
    expect(JSON.stringify(g.layout["icon-size"])).toContain("bep_j");
    expect(JSON.stringify(g.layout["symbol-sort-key"])).toContain("bep_j");
    expect(g.layout["icon-allow-overlap"]).toBe(true);
    // Le nom se place à côté du pictogramme, plus loin quand il est grand.
    expect(JSON.stringify(s.layers.find((l) => l.id === "gisements-noms").layout["text-radial-offset"])).toContain("bep_j");
  });
  it("minerais : les mines, chargées à la demande, en logos (symbole chimique) à la taille de leur production", () => {
    const groupe = COUCHES_OPTIONNELLES.find((g) => g.id === "mines");
    expect(groupe).toMatchObject({ groupe: "Énergie", sources: { mines: "donnees/mineraux/mines.geojson" } });
    const m = s.layers.find((l) => l.id === "mines-1");
    expect(m.type).toBe("symbol");
    for (const picto of ["picto-or", "picto-cuivre", "picto-fer", "picto-nickel"]) expect(JSON.stringify(m.layout["icon-image"])).toContain(picto);
    expect(JSON.stringify(m.layout["icon-size"])).toContain("taille");
    const ids = s.layers.map((l) => l.id);
    for (const id of groupe.couches) expect(ids.indexOf(id), id).toBeLessThan(ids.indexOf("pays-noms-1"));
  });
  it("couches dans l'ordre : fonds, relief, eaux, frontières, noms, puis les événements par-dessus", () => {
    const ids = s.layers.map((l) => l.id);
    expect(ids).toEqual(ORDRE_DES_COUCHES);
    const avant = (a, b) => expect(ids.indexOf(a)).toBeLessThan(ids.indexOf(b));
    avant("fond", "altitudes");
    avant("altitudes", "pays-remplissage");
    avant("pays-debord", "pays-remplissage");
    avant("pays-remplissage", "relief");
    // La mer découpe les pays et les contours de mise en valeur ; ses fonds et le trait de côte sont par-dessus.
    for (const id of ["pays-remplissage", "relief", "pays-lisere", "pays-nouveaux-contour", "selection-contour", "pays-choisi-contour"]) avant(id, "mer");
    avant("mer", "fonds-marins");
    avant("fonds-marins", "cote");
    avant("mer", "lacs");
    avant("lacs", "fleuves");
    avant("fleuves", "pays-contour");
    avant("pays-contour", "villes-1");
    avant("villes-1", "pays-noms-1");
    avant("pays-noms-1", "evenements");
  });
  it("écran fin (téléphone) : des tuiles deux fois plus petites, donc deux fois plus nettes", () => {
    expect(s.sources.relief.tileSize).toBe(256);
    expect(styleDeLaMap(c, { base: BASE, finesse: 3 }).sources["fonds-marins"].tileSize).toBe(128);
  });
  it("chaque couche lit une source qui existe", () => {
    s.layers.filter((l) => l.source).forEach((l) => expect(s.sources).toHaveProperty(l.source));
  });
  it("les noms n'utilisent que les polices fournies avec le site", () => {
    const polices = new Set(s.layers.filter((l) => l.type === "symbol").flatMap((l) => l.layout["text-font"] ?? []));
    expect([...polices].every((p) => existsSync(`public/glyphs/${p}/0-255.pbf`))).toBe(true);
  });
  it("la mer prend la couleur de l'océan, et les pays la couleur de la carte politique", () => {
    expect(s.layers.find((l) => l.id === "mer").paint["fill-color"]).toBe(c.ocean);
    expect(s.layers.find((l) => l.id === "fond").paint["background-color"]).toBe(c.terre);
    expect(s.layers.find((l) => l.id === "pays-remplissage").paint["fill-color"]).toEqual(remplissagePays(c, "atlas"));
  });
  it("chaque groupe du panneau des couches nomme des couches du style", () => {
    const ids = new Set(ORDRE_DES_COUCHES);
    for (const groupe of COUCHES_OPTIONNELLES) groupe.couches.forEach((id) => expect(ids.has(id)).toBe(true));
  });
});

describe("remplissagePays", () => {
  it("carte politique : une couleur par teinte, voisins différents", () => {
    const e = JSON.stringify(remplissagePays(c, "atlas"));
    expect(e).toContain('["get","teinte"]');
    for (const k of [0, 1, 2, 3, 4, 5]) expect(e).toContain(c[`pays${k}`]);
  });
  it("camps : la couleur suit le camp de l'année", () => {
    const e = JSON.stringify(remplissagePays(c, "camps"));
    expect(e).toContain('["feature-state","camp"]');
    expect(e).toContain(c.campOtan);
    expect(e).toContain(c.campCommuniste);
  });
  it("physique : les pays deviennent transparents et leur liseré disparaît, les altitudes se voient", () => {
    expect(remplissagePays(c, "physique")).toBe("rgba(0, 0, 0, 0)");
    expect(opaciteLisere("physique")).toBe(0);
    expect(opaciteLisere("atlas")).toBeGreaterThan(0);
  });
  it("sans couleur : toutes les terres pareilles", () => expect(remplissagePays(c, "aucune")).toBe(c.terre));
  it("production : cinq teintes selon la classe de l'année, une couleur à part sans donnée", () => {
    const teintes = (e) => [0, 1, 2, 3, 4].map((k) => `#${e}${k}${k}${k}${k}${k}`);
    const cc = { ...c, sansDonnee: "#abcabc" };
    for (const [energie, nom] of [["petrole", "Petrole"], ["gaz", "Gaz"], ["charbon", "Charbon"]]) {
      teintes(energie[0] === "p" ? "a" : energie[0] === "g" ? "b" : "c").forEach((t, k) => { cc[`production${nom}${k}`] = t; });
    }
    const e = JSON.stringify(remplissagePays(cc, "gaz"));
    expect(e).toContain('["feature-state","classe"]');
    for (const t of teintes("b")) expect(e).toContain(t);
    expect(e).not.toContain("#a00000");
    expect(e).toContain(cc.sansDonnee);
    const m = { ...cc }; [0, 1, 2, 3, 4].forEach((k) => { m[`productionMinerai${k}`] = `#d${k}${k}${k}${k}${k}`; });
    const em = JSON.stringify(remplissagePays(m, "cobalt"));
    for (const k of [0, 1, 2, 3, 4]) expect(em).toContain(`#d${k}${k}${k}${k}${k}`);
  });
});
