import { describe, it, expect } from "vitest";
import { frontieresTerrestres, traitDeCote, quadrillage } from "../src/carte/lignes.js";

const carre = (x, y, properties) => ({
  type: "Feature", properties, geometry: { type: "Polygon", coordinates: [[[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1], [x, y]]] },
});
const collection = (...features) => ({ type: "FeatureCollection", features });

describe("frontieresTerrestres", () => {
  it("ne garde que le côté commun à deux pays : les côtes n'en sont pas", () => {
    const r = frontieresTerrestres(collection(carre(0, 0, { cid: "1", debut: 1, fin: 9 }), carre(1, 0, { cid: "2", debut: 1, fin: 9 })));
    expect(r.features.map((f) => f.geometry.coordinates.length)).toEqual([1, 1]);
    expect(r.features[0].properties).toMatchObject({ cid: "1", debut: 1, fin: 9 });
  });
  it("le pays reste à droite de la ligne : son liseré va vers l'intérieur", () => {
    const [ouest, est] = frontieresTerrestres(collection(carre(0, 0, { cid: "1", debut: 1, fin: 9 }), carre(1, 0, { cid: "2", debut: 1, fin: 9 }))).features;
    expect(ouest.geometry.coordinates[0]).toEqual([[1, 1], [1, 0]]); // vers le sud : l'ouest est à droite
    expect(est.geometry.coordinates[0]).toEqual([[1, 0], [1, 1]]); // vers le nord : l'est est à droite
  });
  it("deux tracés qui ne sont jamais présents ensemble n'ont pas de frontière commune", () => {
    expect(frontieresTerrestres(collection(carre(0, 0, { cid: "1", debut: 1, fin: 5 }), carre(1, 0, { cid: "2", debut: 5, fin: 9 }))).features).toEqual([]);
  });
  it("une frontière coupée par le départ de l'anneau est recollée", () => {
    const autour = { type: "Feature", properties: { cid: "2", debut: 1, fin: 9 }, geometry: { type: "Polygon", coordinates: [[[-1, 0], [0, 0], [1, 0], [2, -1], [-1, -1], [-1, 0]], ] } };
    const haut = { type: "Feature", properties: { cid: "1", debut: 1, fin: 9 }, geometry: { type: "Polygon", coordinates: [[[0, 0], [1, 0], [1, 1], [-1, 1], [-1, 0], [0, 0]]] } };
    expect(frontieresTerrestres(collection(haut, autour)).features[0].geometry.coordinates).toEqual([[[1, 0], [0, 0], [-1, 0]]]);
  });
});

describe("traitDeCote", () => {
  it("retire les coutures du découpage en carreaux de 15°", () => {
    const mer = { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [[[0, 0], [15, 0], [15, 15], [7, 9], [0, 15], [0, 0]]] } };
    expect(traitDeCote(collection(mer)).features.map((f) => f.geometry.coordinates)).toEqual([[[15, 15], [7, 9], [0, 15]]]);
  });
});

describe("quadrillage", () => {
  it("nomme l'équateur, les tropiques et les cercles polaires, à leur latitude", () => {
    const nommees = quadrillage().features.filter((f) => f.properties.nature === "nommee");
    expect(nommees.map((f) => [f.properties.nom, f.geometry.coordinates[0][1]])).toEqual([
      ["Équateur", 0], ["Tropique du Cancer", 23.436], ["Tropique du Capricorne", -23.436],
      ["Cercle polaire arctique", 66.564], ["Cercle polaire antarctique", -66.564],
    ]);
  });
});
