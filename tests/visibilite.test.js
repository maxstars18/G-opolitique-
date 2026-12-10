import { describe, it, expect } from "vitest";
import { evenementsVisibles } from "../src/fils/visibilite.js";

const ev = (id, annee, extra = {}) => ({ id, annee, anneeFin: annee, focus: null, fils: ["guerre-froide"], ...extra });
const cuba = ev("crise-de-cuba", 1962);
const vietnam = ev("guerre-du-vietnam", 1955, { anneeFin: 1975, focus: 1965 });
const yalta = ev("yalta", 1945);
const inde = ev("inde", 1947, { fils: ["decolonisation"] });
const tous = [cuba, vietnam, yalta, inde];
const guerreFroide = { id: "guerre-froide", debut: 1947, fin: 1991, etapes: ["yalta", "crise-de-cuba", "guerre-du-vietnam"] };
const contenu = { evenements: tous, fils: [guerreFroide] };
const etat0 = { annee: 1962, selection: null, filActif: null, vue: "etape", couleurs: "camps", lecture: false };

describe("evenementsVisibles", () => {
  it("visible de 1962 à 1966, estompé ensuite", () => {
    const op = (a) => evenementsVisibles([cuba], { ...etat0, annee: a }, contenu)[0]?.opacite;
    expect(op(1962)).toBe(1);
    expect(op(1964)).toBeCloseTo(0.6, 5);
    expect(op(1967)).toBeUndefined();
  });
  it("pas avant son début", () => expect(evenementsVisibles([cuba], { ...etat0, annee: 1961 }, contenu)).toEqual([]));
  it("l'opacité ne descend pas sous 0,25", () =>
    expect(evenementsVisibles([cuba], { ...etat0, annee: 1966 }, contenu)[0].opacite).toBe(0.25));
  it("une période longue reste visible quatre ans après sa fin", () => {
    const vis = (a) => evenementsVisibles([vietnam], { ...etat0, annee: a }, contenu).length;
    expect(vis(1979)).toBe(1);
    expect(vis(1980)).toBe(0);
  });
  it("l'événement choisi reste visible hors de sa période, sauf pendant la lecture", () => {
    const hors = { ...etat0, annee: 1990, selection: "crise-de-cuba" };
    expect(evenementsVisibles([cuba], hors, contenu)).toEqual([{ evenement: cuba, opacite: 1 }]);
    expect(evenementsVisibles([cuba], { ...hors, lecture: true }, contenu)).toEqual([]);
  });
  it("dans un fil, seulement ses étapes, dans l'ordre du fil, quelle que soit l'année", () =>
    expect(evenementsVisibles(tous, { ...etat0, filActif: "guerre-froide", annee: 2010 }, contenu).map((v) => v.evenement.id))
      .toEqual(guerreFroide.etapes));
});
