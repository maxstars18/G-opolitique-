import { describe, it, expect } from "vitest";
import { valeurA, classesA, texteProduction, ENERGIES_DE_LA_MAP, libellesClasses, moyennesRecentes, classesMoyenne, ANNEES_DE_LA_MOYENNE, MINERAIS_DE_LA_MAP, RESSOURCES, classesRangAnnee } from "../src/energie/production.js";

const nombre = (n, d = 0) => n.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
const PRODUCTION = {
  petrole: {
    unite: "milliers de barils par jour", debut: 1973, fin: 1976, seuils: [10, 100, 1000, 5000],
    valeurs: { 365: [8000, 9000, null, 10432], 670: [7000, 0, 6000, 5000], 220: [0, 0, 0, 0] },
  },
};

describe("valeurA", () => {
  it("donne la valeur de l'année, null hors des années connues ou sans donnée", () => {
    expect(valeurA(PRODUCTION, "petrole", "365", 1976)).toBe(10432);
    expect(valeurA(PRODUCTION, "petrole", "365", 1975)).toBeNull();
    expect(valeurA(PRODUCTION, "petrole", "365", 1960)).toBeNull();
    expect(valeurA(PRODUCTION, "petrole", "365", 1990)).toBeNull();
    expect(valeurA(PRODUCTION, "petrole", "2", 1974)).toBeNull();
    expect(valeurA(PRODUCTION, "gaz", "365", 1974)).toBeNull();
    expect(valeurA(null, "petrole", "365", 1974)).toBeNull();
  });
});

describe("classesA", () => {
  it("range chaque pays connu dans une classe ; avant les données, tous sont sans donnée", () => {
    expect(classesA(PRODUCTION, "petrole", 1976)).toEqual(new Map([["365", 4], ["670", 4], ["220", 0]]));
    expect(classesA(PRODUCTION, "petrole", 1975)).toEqual(new Map([["365", null], ["670", 4], ["220", 0]]));
    expect([...classesA(PRODUCTION, "petrole", 1960).values()]).toEqual([null, null, null]);
  });
});

describe("texteProduction", () => {
  it("écrit les volumes en français, avec des unités lisibles", () => {
    expect(texteProduction("petrole", 10432)).toBe("10,4 millions de barils par jour");
    expect(texteProduction("petrole", 1200)).toBe("1,2 million de barils par jour");
    expect(texteProduction("petrole", 870.3)).toBe(`${nombre(870000)} barils par jour`);
    expect(texteProduction("petrole", 0.4)).toBe(`moins de ${nombre(1000)} barils par jour`);
    expect(texteProduction("gaz", 642.04)).toBe("642 milliards de m³ par an");
    expect(texteProduction("gaz", 1.5)).toBe("1,5 milliard de m³ par an");
    expect(texteProduction("gaz", 0.23)).toBe("230 millions de m³ par an");
    expect(texteProduction("charbon", 4402501)).toBe(`${nombre(4403)} millions de tonnes par an`);
    expect(texteProduction("charbon", 420)).toBe(`${nombre(420000)} tonnes par an`);
    expect(texteProduction("charbon", 0)).toBe("aucune production");
    expect(texteProduction("gaz", null)).toBe("pas de donnée");
  });

  it("connaît les trois énergies de la map et leur nom", () => {
    expect(Object.keys(ENERGIES_DE_LA_MAP)).toEqual(["petrole", "gaz", "charbon"]);
    expect(ENERGIES_DE_LA_MAP.petrole.titre).toBe("Production de pétrole");
  });
});

describe("libellesClasses", () => {
  it("nomme les cinq classes de la légende avec les seuils, en mots", () => {
    expect(libellesClasses("petrole", [10, 100, 1000, 5000])).toEqual([
      `moins de ${nombre(10000)}`, `${nombre(10000)} à ${nombre(100000)}`, `${nombre(100000)} à 1 million`, "1 à 5 millions", "plus de 5 millions",
    ]);
    expect(libellesClasses("gaz", [1, 10, 50, 200])).toEqual(["moins d'un milliard", "1 à 10 milliards", "10 à 50 milliards", "50 à 200 milliards", "plus de 200 milliards"]);
    expect(libellesClasses("charbon", [1000, 10000, 100000, 500000])).toEqual(["moins d'un million", "1 à 10 millions", "10 à 100 millions", "100 à 500 millions", "plus de 500 millions"]);
    expect(ENERGIES_DE_LA_MAP.gaz.unite).toBe("m³ par an");
  });
});

describe("moyennesRecentes et classesMoyenne (vue fixe : moyenne des dernières années)", () => {
  // 25 pays fictifs sur 1990-2025 : le pays n produit n chaque année ; le pays 99 ne produit qu'à partir de 2020.
  const valeurs = {};
  for (let n = 1; n <= 25; n++) valeurs[String(n)] = Array(36).fill(n);
  valeurs["99"] = Array(36).fill(null).map((_, i) => (1990 + i >= 2020 ? 1000 : null));
  valeurs["0"] = Array(36).fill(0);
  valeurs["50"] = Array(36).fill(null);
  valeurs["7"][2025 - 1990] = null; // une année manquante ne compte pas
  valeurs["8"][1990 - 1990] = 9999; // hors de la fenêtre : ignoré
  const P = { petrole: { debut: 1990, fin: 2025, seuils: [10, 100, 1000, 5000], valeurs } };

  it("fait la moyenne annuelle sur les 20 dernières années connues, sans les années manquantes", () => {
    expect(ANNEES_DE_LA_MOYENNE).toBe(20);
    const m = moyennesRecentes(P, "petrole");
    expect([m.debut, m.fin]).toEqual([2006, 2025]);
    expect(m.classement[0]).toEqual({ cid: "99", moyenne: 1000, rang: 1 });
    expect(m.valeurs.get("8")).toBe(8);
    expect(m.valeurs.get("7")).toBe(7);
    expect(m.valeurs.get("0")).toBe(0);
    expect(m.valeurs.has("50")).toBe(false);
    expect(m.classement.map((c) => c.cid).slice(0, 4)).toEqual(["99", "25", "24", "23"]);
    expect(m.classement.find((c) => c.cid === "0")).toBeUndefined();
  });

  it("colore par rang : 5 premiers, 6e à 10e, 11e à 20e, autres producteurs, production nulle ; sans donnée à part", () => {
    const c = classesMoyenne(P, "petrole");
    // rangs : 99 → 1, puis le pays n au rang 27 − n (22 → 5e, 21 → 6e, 17 → 10e, 16 → 11e, 7 → 20e, 6 → 21e).
    expect([c.get("99"), c.get("22"), c.get("21"), c.get("17"), c.get("16"), c.get("7"), c.get("6"), c.get("1"), c.get("0")]).toEqual([4, 4, 3, 3, 2, 2, 1, 1, 0]);
    expect(c.has("50")).toBe(false);
  });
});

describe("minerais (USGS) : mêmes vues que l'énergie", () => {
  it("connaît huit minerais, rangés avec les énergies dans les ressources de la map", () => {
    expect(Object.keys(MINERAIS_DE_LA_MAP)).toEqual(["lithium", "cobalt", "nickel", "cuivre", "terres-rares", "graphite", "fer", "or"]);
    expect(MINERAIS_DE_LA_MAP.cobalt).toMatchObject({ titre: "Production de cobalt", famille: "mineraux" });
    expect(RESSOURCES.petrole.famille).toBe("energie");
    expect(Object.keys(RESSOURCES)).toHaveLength(11);
  });

  it("écrit les tonnes en français", () => {
    expect(texteProduction("lithium", 76540)).toBe(`${nombre(76500)} tonnes par an`);
    expect(texteProduction("or", 358.4)).toBe("358 tonnes par an");
    expect(texteProduction("fer", 941400000)).toBe("941 millions de tonnes par an");
    expect(texteProduction("cuivre", 5376000)).toBe("5,4 millions de tonnes par an");
    expect(texteProduction("cobalt", null)).toBe("pas de donnée");
  });

  it("année par année, colore selon le rang de l'année (mêmes classes que la moyenne)", () => {
    const valeurs = {}; for (let n = 1; n <= 25; n++) valeurs[String(n)] = [n, 26 - n];
    valeurs["0"] = [0, 0];
    const P = { cobalt: { debut: 2024, fin: 2025, valeurs } };
    const c2024 = classesRangAnnee(P, "cobalt", 2024);
    expect([c2024.get("25"), c2024.get("20"), c2024.get("15"), c2024.get("5"), c2024.get("0")]).toEqual([4, 3, 2, 1, 0]);
    expect(classesRangAnnee(P, "cobalt", 2025).get("1")).toBe(4);
    expect([...classesRangAnnee(P, "cobalt", 2010).values()].every((v) => v === null)).toBe(true);
  });
});
