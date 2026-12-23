import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { changementsParAnnee, nombreDeChangements } from "../src/monde/changements.js";

const trace = (cid, debut, fin, taille = 1) => ({
  properties: { cid, debut, fin, surface: taille }, geometry: { type: "Polygon", coordinates: [[[0, 0], [taille, 0], [0, taille], [0, 0]]] },
});
const camps = { 3: [{ debut: 1945, fin: 1959, camp: "colonie", puissance: "220" }] };
const calcul = (features) => changementsParAnnee({ features }, { camps, noms: {} }, 1945, 1970);
const cids = (c) => Object.fromEntries(Object.entries(c).map(([k, l]) => [k, l.map((p) => p.cid)]));

describe("changementsParAnnee", () => {
  it("un nouveau tracé de même géométrie n'est pas un changement (Brésil, 1960 : la capitale seule a bougé)", () => {
    expect(calcul([trace("1", 19000101, 19600421), trace("1", 19600421, 99991231)]).size).toBe(0);
  });
  it("frontières modifiées, apparition, disparition", () => {
    const c = calcul([trace("1", 19000101, 19600421), trace("1", 19600421, 99991231, 2), trace("2", 19600101, 99991231), trace("4", 19000101, 19600601)]);
    expect([...c.keys()]).toEqual([1960]);
    expect(cids(c.get(1960))).toEqual({ liberes: [], apparus: ["2"], modifies: ["1"], disparus: ["4"] });
    expect(nombreDeChangements(c.get(1960))).toBe(3);
  });
  it("fin de la dépendance, même sans nouveau tracé", () => {
    expect(cids(calcul([trace("3", 19000101, 99991231)]).get(1960)).liberes).toEqual(["3"]);
  });
  it("sur les vraies frontières : 1990 réunit l'Allemagne et le Yémen, 2011 voit naître le Soudan du Sud", () => {
    const vrai = changementsParAnnee(JSON.parse(readFileSync("public/donnees/frontieres.geojson", "utf8")), { camps: {}, noms: {} }, 1945, 2019);
    expect(cids(vrai.get(1990)).disparus).toContain("265");
    expect(cids(vrai.get(1990)).modifies).toContain("260");
    expect(cids(vrai.get(2011)).modifies).toEqual(["625"]);
    expect(cids(vrai.get(2011)).apparus).toHaveLength(1);
    expect([...vrai.values()].flatMap((c) => c.modifies).filter((p) => p.cid === "140")).toEqual([]);
  });
});
