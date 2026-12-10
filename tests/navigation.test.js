import { describe, it, expect } from "vitest";
import {
  sequenceDuFil, anneeAffichee, ouvrirFil, pas, selectionner, quitterFil, filsEnCours, zoomDuFil, centreDuFil,
} from "../src/fils/navigation.js";

const ev = (id, annee, extra = {}) => ({ id, annee, anneeFin: annee, focus: null, lon: 0, lat: 0, fils: ["guerre-froide"], ...extra });
const yalta = ev("yalta", 1945, { lon: 34.17, lat: 44.5 });
const cuba = ev("crise-de-cuba", 1962, { lon: -79.5, lat: 22 });
const vietnam = ev("guerre-du-vietnam", 1955, { anneeFin: 1975, focus: 1965, lon: 107, lat: 16.5 });
const finURSS = ev("fin-de-l-urss", 1991, { lon: 37.62, lat: 55.76 });
const inde = ev("inde", 1947, { fils: ["decolonisation"], lon: 77.2, lat: 28.6 });
const guerreFroide = { id: "guerre-froide", debut: 1947, fin: 1991, etapes: ["yalta", "crise-de-cuba", "guerre-du-vietnam", "fin-de-l-urss"] };
const decolonisation = { id: "decolonisation", debut: 1945, fin: 1975, etapes: ["inde"] };
const contenu = { evenements: [yalta, cuba, vietnam, finURSS, inde], fils: [guerreFroide, decolonisation] };
const parId = new Map(contenu.evenements.map((e) => [e.id, e]));
const etat0 = { annee: 1962, selection: null, filActif: null, vue: "etape", couleurs: "camps", lecture: false };
const etatSurDerniereEtape = () => ({ ...etat0, filActif: "guerre-froide", vue: "etape", selection: "fin-de-l-urss", annee: 1991 });

describe("sequenceDuFil", () => {
  it("donne les événements dans l'ordre du fil, sans les étapes inconnues", () => {
    const fil = { ...guerreFroide, etapes: ["crise-de-cuba", "inconnue", "yalta"] };
    expect(sequenceDuFil(fil, parId).map((e) => e.id)).toEqual(["crise-de-cuba", "yalta"]);
  });
});

describe("pas", () => {
  it("vue d'ensemble → première étape → … → bilan, et retour", () => {
    let s = ouvrirFil(etat0, guerreFroide);
    expect(s).toMatchObject({ vue: "ensemble", annee: 1947, selection: null, filActif: "guerre-froide" });
    s = pas(s, 1, contenu);
    expect(s).toMatchObject({ vue: "etape", selection: "yalta", annee: 1945 });
    s = pas(s, -1, contenu);
    expect(s.vue).toBe("ensemble");
    s = pas(etatSurDerniereEtape(), 1, contenu);
    expect(s).toMatchObject({ vue: "bilan", selection: null, annee: 1991 });
    s = pas(s, -1, contenu);
    expect(s).toMatchObject({ vue: "etape", selection: "fin-de-l-urss" });
  });
  it("une étape au milieu mène à la suivante, à son année de mise au point", () => {
    const s = pas({ ...etat0, filActif: "guerre-froide", selection: "crise-de-cuba", annee: 1962 }, 1, contenu);
    expect(s).toMatchObject({ vue: "etape", selection: "guerre-du-vietnam", annee: 1965 });
  });
  it("ne va pas avant la vue d'ensemble ni après le bilan", () => {
    const ensemble = ouvrirFil(etat0, guerreFroide);
    expect(pas(ensemble, -1, contenu)).toEqual(ensemble);
    const bilan = pas(etatSurDerniereEtape(), 1, contenu);
    expect(pas(bilan, 1, contenu)).toEqual(bilan);
  });
  it("hors d'un fil, ne fait rien", () => expect(pas(etat0, 1, contenu)).toEqual(etat0));
});

describe("anneeAffichee", () => {
  it("année de mise au point", () => expect(anneeAffichee(vietnam)).toBe(1965));
  it("sinon l'année de début", () => expect(anneeAffichee(cuba)).toBe(1962));
});

describe("selectionner et quitterFil", () => {
  it("choisir une étape du fil reste dans le fil", () => {
    const s = selectionner({ ...ouvrirFil(etat0, guerreFroide) }, "crise-de-cuba", contenu);
    expect(s).toMatchObject({ filActif: "guerre-froide", vue: "etape", selection: "crise-de-cuba", annee: 1962 });
  });
  it("choisir un événement hors du fil quitte le fil", () => {
    const s = selectionner({ ...ouvrirFil(etat0, guerreFroide) }, "inde", contenu);
    expect(s).toMatchObject({ filActif: null, vue: "etape", selection: "inde", annee: 1947 });
  });
  it("choisir un événement arrête la lecture", () =>
    expect(selectionner({ ...etat0, lecture: true }, "crise-de-cuba", contenu).lecture).toBe(false));
  it("quitter le fil revient à l'exploration libre", () =>
    expect(quitterFil(etatSurDerniereEtape())).toMatchObject({ filActif: null, selection: null, vue: "etape" }));
});

describe("filsEnCours", () => {
  it("les fils dont la période couvre l'année", () => {
    expect(filsEnCours(contenu.fils, 1962).map((f) => f.id)).toEqual(["guerre-froide", "decolonisation"]);
    expect(filsEnCours(contenu.fils, 1980).map((f) => f.id)).toEqual(["guerre-froide"]);
    expect(filsEnCours(contenu.fils, 1946).map((f) => f.id)).toEqual(["decolonisation"]);
  });
});

describe("centreDuFil", () => {
  it("un fil mondial se centre sur ses latitudes habitées, pas sur le pôle", () => {
    const berlin = ev("b", 1961, { lon: 13.4, lat: 52.5 });
    const [lon, lat] = centreDuFil([berlin, cuba, vietnam]);
    // Moyenne des longitudes sur le cercle : atan2(0,205 / 3, 0,863 / 3) ≈ 13,4° ; latitude moyenne (52,5 + 22 + 16,5) / 3 ≈ 30,3°.
    expect(lon).toBeCloseTo(13.4, 0);
    expect(lat).toBeCloseTo(30.3, 0);
  });
  it("deux points voisins de part et d'autre de l'antiméridien se centrent entre eux", () => {
    const [lon] = centreDuFil([ev("a", 1950, { lon: 170, lat: 0 }), ev("b", 1950, { lon: -170, lat: 0 })]);
    expect(Math.abs(Math.abs(lon) - 180)).toBeLessThan(0.001);
  });
  it("la latitude reste entre -40° et 50°", () => {
    const [, lat] = centreDuFil([ev("a", 1950, { lon: 30, lat: 80 }), ev("b", 1950, { lon: 40, lat: 85 })]);
    expect(lat).toBe(50);
  });
});

describe("zoomDuFil", () => {
  it("un fil qui fait le tour du monde se voit en entier", () =>
    expect(zoomDuFil([yalta, cuba, vietnam, finURSS])).toBe(1.6));
  it("un fil régional rapproche la vue", () => {
    const z = zoomDuFil([ev("a", 1950, { lon: 30, lat: 30 }), ev("b", 1960, { lon: 40, lat: 32 })]);
    expect(z).toBeGreaterThan(2.5);
    expect(z).toBeLessThanOrEqual(4.5);
  });
});
