import { describe, it, expect } from "vitest";
import { pointEtiquette, donneesEtiquette, etiquettesPays, classePays, zoomPourSurface } from "../src/carte/etiquettes.js";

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

describe("classePays", () => {
  // Surfaces en stéradians : États-Unis ≈ 0,24, France ≈ 0,0136, Belgique ≈ 0,00074, Luxembourg ≈ 0,00006.
  it("du plus grand au plus petit, quatre classes, chacune visible à partir d'un zoom", () => {
    expect(classePays(0.24)).toBe(1);
    expect(classePays(0.0136)).toBe(2);
    expect(classePays(0.00074)).toBe(3);
    expect(classePays(0.00006)).toBe(4);
  });
});

describe("zoomPourSurface", () => {
  it("un grand pays se voit de loin, un petit de près, dans les bornes de la carte", () => {
    expect(zoomPourSurface(0.24)).toBe(1.6);
    expect(zoomPourSurface(0.0136)).toBeCloseTo(2.88, 2);
    expect(zoomPourSurface(0.00006)).toBe(6);
    expect(zoomPourSurface(0.0136)).toBeLessThan(zoomPourSurface(0.00074));
  });
});

describe("etiquettesPays", () => {
  const presents = [
    { feature: { id: 7, properties: { cid: "439", nom_en: "Burkina Faso (Upper Volta)" } }, point: [-1.5, 12.3], surface: 0.0084 },
    { feature: { id: 9, properties: { cid: "999", nom_en: "Nowhere" } }, point: [10, 10], surface: 0.3 },
  ];
  const noms = { "439": [{ fin: 1983, nom: "Haute-Volta" }, { debut: 1984, nom: "Burkina Faso" }] };

  it("un point par pays, avec le nom de l'époque, sa classe et sa priorité (les plus grands d'abord)", () => {
    const geo = etiquettesPays(presents, noms, 1975);
    expect(geo.type).toBe("FeatureCollection");
    expect(geo.features[0]).toEqual({
      type: "Feature", geometry: { type: "Point", coordinates: [-1.5, 12.3] },
      properties: { nom: "Haute-Volta", classe: 2, ordre: -0.0084 },
    });
  });
  it("le nom change avec l'année ; sans nom français, le nom anglais", () => {
    const geo = etiquettesPays(presents, noms, 1990);
    expect(geo.features[0].properties.nom).toBe("Burkina Faso");
    expect(geo.features[1].properties.nom).toBe("Nowhere");
  });
});
