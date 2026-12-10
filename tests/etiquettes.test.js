import { describe, it, expect } from "vitest";
import { pointEtiquette, visibleSurGlobe, placerEtiquettes, donneesEtiquette } from "../src/carte/etiquettes.js";

const carre = (x, y, d) => [[[x - d, y - d], [x + d, y - d], [x + d, y + d], [x - d, y + d], [x - d, y - d]]];

describe("pointEtiquette", () => {
  it("le centre d'un pays d'un seul tenant", () => {
    const f = { type: "Feature", properties: { cap_lon: 0, cap_lat: 0 }, geometry: { type: "Polygon", coordinates: carre(10, 20, 2) } };
    const [lon, lat] = pointEtiquette(f);
    expect(lon).toBeCloseTo(10, 1);
    expect(lat).toBeCloseTo(20, 1);
  });
  it("pour un pays en plusieurs morceaux, le centre du plus grand", () => {
    const f = {
      type: "Feature", properties: { cap_lon: 0, cap_lat: 0 },
      geometry: { type: "MultiPolygon", coordinates: [carre(0, 0, 0.5), carre(40, 10, 5)] },
    };
    const [lon, lat] = pointEtiquette(f);
    expect(lon).toBeCloseTo(40, 0);
    expect(lat).toBeCloseTo(10, 0);
  });
  it("si le centre tombe hors du pays, la capitale", () => {
    // Un « U » : son centre est dans le creux, hors du polygone.
    const u = [[[0, 0], [10, 0], [10, 10], [7, 10], [7, 3], [3, 3], [3, 10], [0, 10], [0, 0]]];
    const f = { type: "Feature", properties: { cap_lon: 1.5, cap_lat: 8 }, geometry: { type: "Polygon", coordinates: u } };
    expect(pointEtiquette(f)).toEqual([1.5, 8]);
  });
});

describe("donneesEtiquette", () => {
  it("reprend le point et la surface précalculés quand le tracé les porte", () => {
    const f = { type: "Feature", properties: { lab_lon: 5, lab_lat: 6, surface: 0.25 }, geometry: { type: "Polygon", coordinates: carre(40, 10, 2) } };
    expect(donneesEtiquette(f)).toEqual({ point: [5, 6], surface: 0.25 });
  });
  it("les calcule sinon", () => {
    const f = { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: carre(40, 10, 2) } };
    const { point, surface } = donneesEtiquette(f);
    expect(point[0]).toBeCloseTo(40, 1);
    expect(surface).toBeGreaterThan(0);
  });
});

describe("visibleSurGlobe", () => {
  it("le centre de la vue est visible, son antipode non", () => {
    expect(visibleSurGlobe([10, 30], [10, 30])).toBe(true);
    expect(visibleSurGlobe([-170, -30], [10, 30])).toBe(false);
  });
  it("un point juste derrière l'horizon n'est pas visible", () => {
    expect(visibleSurGlobe([100.5, 0], [10, 0])).toBe(false);
    expect(visibleSurGlobe([80, 0], [10, 0])).toBe(true);
  });
});

describe("placerEtiquettes", () => {
  const mesurer = (texte) => texte.length * 6;
  it("deux noms qui se chevauchent : le plus prioritaire reste", () => {
    const places = placerEtiquettes([
      { texte: "PETIT", x: 100, y: 100, priorite: 1 },
      { texte: "GRAND PAYS", x: 104, y: 102, priorite: 9 },
    ], mesurer, 12);
    expect(places.map((e) => e.texte)).toEqual(["GRAND PAYS"]);
  });
  it("des noms éloignés restent tous", () => {
    const places = placerEtiquettes([
      { texte: "A", x: 10, y: 10, priorite: 1 },
      { texte: "B", x: 300, y: 300, priorite: 2 },
    ], mesurer, 12);
    expect(places.map((e) => e.texte).sort()).toEqual(["A", "B"]);
  });
});
