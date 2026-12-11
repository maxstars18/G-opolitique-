import { describe, it, expect } from "vitest";
import { pointGeopackage, minesEnGeoJSON } from "../scripts/mineraux/mines.mjs";
import { chargerCorrespondances } from "../scripts/energie/pays.mjs";

// Un point au format GeoPackage : en-tête « GP » (avec ou sans enveloppe), puis la géométrie en WKB.
function blob(lon, lat, { enveloppe = true, multipoint = false } = {}) {
  const point = Buffer.alloc(21);
  point.writeUInt8(1, 0);
  point.writeUInt32LE(1, 1);
  point.writeDoubleLE(lon, 5);
  point.writeDoubleLE(lat, 13);
  let wkb = point;
  if (multipoint) {
    const tete = Buffer.alloc(9);
    tete.writeUInt8(1, 0);
    tete.writeUInt32LE(4, 1);
    tete.writeUInt32LE(1, 5);
    wkb = Buffer.concat([tete, point]);
  }
  const entete = Buffer.alloc(8 + (enveloppe ? 32 : 0));
  entete.write("GP", 0, "ascii");
  entete.writeUInt8(enveloppe ? 0b011 : 0b001, 3);
  entete.writeInt32LE(4326, 4);
  if (enveloppe) [lon, lon, lat, lat].forEach((v, i) => entete.writeDoubleLE(v, 8 + 8 * i));
  return Buffer.concat([entete, wkb]);
}

describe("pointGeopackage", () => {
  it("lit la position d'un point, avec ou sans enveloppe, simple ou multiple", () => {
    expect(pointGeopackage(blob(-70.4, -24.27))).toEqual([-70.4, -24.27]);
    expect(pointGeopackage(blob(-70.4, -24.27, { enveloppe: false }))).toEqual([-70.4, -24.27]);
    expect(pointGeopackage(blob(28.5, -12.8, { enveloppe: false, multipoint: true }))).toEqual([28.5, -12.8]);
    expect(pointGeopackage(null)).toBeNull();
    // Géométrie vide (drapeau « vide » de l'en-tête) ou tronquée : pas de point, pas de plantage.
    const vide = Buffer.alloc(8);
    vide.write("GP", 0, "ascii");
    vide.writeUInt8(0b10001, 3);
    expect(pointGeopackage(vide)).toBeNull();
    expect(pointGeopackage(blob(1, 2).subarray(0, 50))).toBeNull();
  });
});

describe("minesEnGeoJSON", () => {
  const table = chargerCorrespondances(`gem: { Chile: "155", Australia: "900", Canada: "20" }`);
  const mine = (id, nom, metal, pays, lon, lat, autres = {}) => ({
    facility_id: id, facility_name: nom, facility_type: "Mine", primary_commodity: metal, commodities_products: metal,
    facility_equipment: "Open pit", country: pays, geom: blob(lon, lat), ...autres,
  });
  const prod = (id, annee, code, tonnes) => ({ facility_id: id, year: String(annee), commodity: code, value_tonnes: String(tonnes) });
  const installations = [
    mine("E", "Escondida", "Copper", "Chile", -69.0712, -24.2667, { commodities_products: "Copper, Gold, Silver" }),
    mine("C", "Chuquicamata", "Copper", "Chile", -68.9, -22.29),
    mine("S", "Super Pit", "Gold", "Australia", 121.5, -30.78),
    mine("H", "Charbon", "Coal", "Australia", 150, -32),
    { ...mine("F", "Fonderie", "Copper", "Chile", -70, -23), facility_type: "Smelter" },
    mine("N", "Sans chiffre", "Nickel", "Canada", -81, 46.5),
  ];
  const productions = [
    prod("E", 2013, "Me.Cu", 1000000), prod("E", 2014, "Me.Cu", 1200000), prod("E", 2014, "Me.Au", 5),
    prod("C", 2013, "Me.Cu", 250000), prod("S", 2015, "Me.Au", 25),
  ];
  const fc = minesEnGeoJSON({ installations, productions, table });
  const parId = Object.fromEntries(fc.features.map((f) => [f.properties.id, f]));

  it("garde les mines des métaux retenus, pas le charbon ni les fonderies", () => {
    expect(Object.keys(parId).sort()).toEqual(["C", "E", "N", "S"]);
    expect(parId.E.geometry.coordinates).toEqual([-69.071, -24.267]);
  });

  it("donne la production moyenne du métal principal et ses années", () => {
    expect(parId.E.properties).toMatchObject({ nom: "Escondida", cid: "155", minerai: "cuivre", production_t: 1100000, annees: "2013-2014", autres: "or, argent" });
    expect(parId.S.properties).toMatchObject({ minerai: "or", production_t: 25, annees: "2015" });
    expect(parId.N.properties.production_t).toBeUndefined();
  });

  it("règle la taille du logo métal par métal : 1 pour la plus grosse mine de ce métal", () => {
    expect(parId.E.properties.taille).toBe(1);
    expect(parId.S.properties.taille).toBe(1);
    expect(parId.C.properties.taille).toBeCloseTo(Math.sqrt(250000 / 1100000), 2);
    expect(parId.N.properties.taille).toBe(0);
  });

  it("prend pour une mine de fer sans chiffre de métal le minerai de fer traité (O.Fe, « Ore processed »)", () => {
    const fer = mine("I", "Carajas", "Iron", "Chile", -50, -6);
    const minerais = [
      { facility_id: "I", year: "2015", type: "Ore processed", material: "O.Fe", value_tonnes: "100000000" },
      { facility_id: "I", year: "2016", type: "Ore mined", material: "O.Fe", value_tonnes: "999" },
      { facility_id: "I", year: "2016", type: "Ore processed", material: "O.Fe", value_tonnes: "120000000" },
    ];
    const [f] = minesEnGeoJSON({ installations: [fer], productions: [], minerais, table }).features;
    expect(f.properties).toMatchObject({ minerai: "fer", production_t: 110000000, annees: "2015-2016", taille: 1 });
  });

  it("nomme en français les autres produits, sans répéter les formes du métal principal", () => {
    const m = mine("Z", "Zaldivar", "Copper", "Chile", -69, -24.2, { commodities_products: "Copper, Copper cathodes, Gold, Antimony, Refined zinc, Zicron, Iron ore pellets" });
    const [f] = minesEnGeoJSON({ installations: [m], productions: [], table }).features;
    expect(f.properties.autres).toBe("or, antimoine, zinc, zircon, minerai de fer");
    const fer = mine("I", "Fer", "Iron", "Chile", -69, -24.2, { commodities_products: "Iron ore, Iron ore pellets, Steel billets, Copper" });
    expect(minesEnGeoJSON({ installations: [fer], productions: [], table }).features[0].properties.autres).toBe("cuivre");
  });

  it("arrête la préparation sur un pays inconnu, en le nommant", () => {
    expect(() => minesEnGeoJSON({ installations: [mine("X", "X", "Gold", "Atlantis", 0, 0)], productions: [], table })).toThrow(/Atlantis/);
  });
});
