import { describe, it, expect } from "vitest";
import { echelleAnnees, marquesEvenements } from "../src/frise/disposition.js";

describe("echelleAnnees", () => {
  const e = echelleAnnees({ debut: 1945, fin: 2026, largeur: 1000, gauche: 170, droite: 20 });
  it("bornes", () => {
    expect(e.x(1945)).toBe(170);
    expect(e.x(2026)).toBe(980);
  });
  it("aller-retour et bornage", () => {
    expect(e.annee(e.x(1962))).toBe(1962);
    expect(e.annee(0)).toBe(1945);
    expect(e.annee(5000)).toBe(2026);
  });
  it("arrondit à l'année la plus proche", () => {
    // 81 ans sur 810 px : 10 px par an.
    expect(e.annee(e.x(1962) + 4)).toBe(1962);
    expect(e.annee(e.x(1962) + 6)).toBe(1963);
  });
});

describe("marquesEvenements", () => {
  const guerreFroide = { id: "guerre-froide", etapes: ["fin-de-l-urss"] };
  const apresGuerreFroide = { id: "apres-guerre-froide", etapes: ["fin-de-l-urss"] };
  const finURSS = { id: "fin-de-l-urss", annee: 1991, anneeFin: 1991, fils: ["guerre-froide", "apres-guerre-froide"] };

  it("un événement dans deux fils donne deux marques, une par rangée", () => {
    const m = marquesEvenements([finURSS], [guerreFroide, apresGuerreFroide]);
    expect(m.map((x) => x.rangee)).toEqual([0, 1]);
    expect(m[1]).toEqual({ id: "fin-de-l-urss", fil: "apres-guerre-froide", annee: 1991, anneeFin: 1991, rangee: 1 });
  });
  it("une période garde son année de fin", () => {
    const vietnam = { id: "guerre-du-vietnam", annee: 1955, anneeFin: 1975, fils: ["guerre-froide"] };
    expect(marquesEvenements([vietnam], [guerreFroide])[0]).toMatchObject({ annee: 1955, anneeFin: 1975, rangee: 0 });
  });
  it("un fil inconnu ne donne pas de marque", () => {
    const egare = { id: "egare", annee: 1970, anneeFin: 1970, fils: ["inconnu"] };
    expect(marquesEvenements([egare], [guerreFroide])).toEqual([]);
  });
});
