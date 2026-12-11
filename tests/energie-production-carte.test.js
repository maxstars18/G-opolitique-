import { describe, it, expect } from "vitest";
import { valeurA, classesA, texteProduction, ENERGIES_DE_LA_MAP, libellesClasses } from "../src/energie/production.js";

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
