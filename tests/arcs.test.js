import { describe, it, expect } from "vitest";
import { arcGrandCercle } from "../src/carte/arcs.js";

describe("arcGrandCercle", () => {
  it("arc : extrémités et nombre de points", () => {
    const p = arcGrandCercle([37.62, 55.76], [-79.5, 22], 64);
    expect(p).toHaveLength(65);
    expect(p[0]).toEqual([37.62, 55.76]);
    expect(p[64]).toEqual([-79.5, 22]);
  });
  it("de Moscou à Cuba, l'arc passe au nord des deux villes", () => {
    const p = arcGrandCercle([37.62, 55.76], [-79.5, 22], 64);
    expect(Math.max(...p.map((q) => q[1]))).toBeGreaterThan(55.76);
  });
  it("arc Tokyo → San Francisco continu (point de vigilance 5)", () => {
    const p = arcGrandCercle([139.7, 35.7], [-122.4, 37.8]);
    p.slice(1).forEach((q, i) => expect(Math.abs(q[0] - p[i][0])).toBeLessThan(180));
    // L'arrivée est « déroulée » au-delà de 180° plutôt que ramenée à -122,4°.
    expect(p[p.length - 1][0]).toBeCloseTo(-122.4 + 360, 6);
  });
});
