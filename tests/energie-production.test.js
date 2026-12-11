import { describe, it, expect } from "vitest";
import { serieUtile, productionParCid, classe, ENERGIES } from "../scripts/energie/production.mjs";
import { chargerCorrespondances } from "../scripts/energie/pays.mjs";

const table = chargerCorrespondances(`
eia:
  SUN: { cid: "365", jusqua: 1991 }
  RUS: { cid: "365", depuis: 1992 }
  SAU: "670"
  NOR: "385"
ignores_eia: [WLD]
`);
const ligne = (id, geo, data = []) => JSON.stringify({ series_id: id, name: "…", geography: geo, data });

describe("serieUtile", () => {
  it("reconnaît les trois séries de production retenues", () => {
    expect(serieUtile(ligne("INTL.57-1-SAU-TBPD.A", "SAU", [["2024", 9000]]))).toEqual({ energie: "petrole", code: "SAU", data: [["2024", 9000]] });
    expect(serieUtile(ligne("INTL.26-1-NOR-BCM.A", "NOR"))).toMatchObject({ energie: "gaz", code: "NOR" });
    expect(serieUtile(ligne("INTL.7-1-USA-MT.A", "USA"))).toMatchObject({ energie: "charbon", code: "USA" });
  });

  it("laisse les autres unités, les autres produits, les régions de l'EIA et les lignes qui ne sont pas des séries", () => {
    expect(serieUtile(ligne("INTL.57-1-SAU-QBTU.A", "SAU"))).toBeNull();
    expect(serieUtile(ligne("INTL.53-1-SAU-TBPD.A", "SAU"))).toBeNull();
    expect(serieUtile(ligne("INTL.7-1-WP27-MT.A", "USA"))).toBeNull();
    expect(serieUtile(ligne("INTL.7-1-WP21-MT.A", "ALB+AUT+BEL"))).toBeNull();
    expect(serieUtile('{"category_id":"1","name":"Production"}')).toBeNull();
  });
});

describe("productionParCid", () => {
  it("suit l'URSS puis la Russie sur le même polygone, et met null les années sans donnée", () => {
    const p = productionParCid([
      { energie: "petrole", code: "SUN", data: [["1985", 11000], ["1986", "--"], ["1992", 0]] },
      { energie: "petrole", code: "RUS", data: [["1995", 6000], ["1996", "NA"], ["1997", "ie"]] },
      { energie: "petrole", code: "WLD", data: [["1980", 60000]] },
    ], table);
    const { debut, fin, valeurs } = p.petrole;
    expect([debut, fin]).toEqual([1985, 1997]);
    const v = valeurs["365"];
    expect(v).toHaveLength(13);
    expect(v[1985 - debut]).toBe(11000);
    expect(v[1995 - debut]).toBe(6000);
    expect([v[1986 - debut], v[1990 - debut], v[1992 - debut], v[1996 - debut], v[1997 - debut]]).toEqual([null, null, null, null, null]);
    expect(Object.keys(valeurs)).toEqual(["365"]);
  });

  it("ignore un code inconnu qui ne produit rien et refuse un code inconnu qui produit, en le nommant", () => {
    expect(() => productionParCid([{ energie: "gaz", code: "ATL", data: [["2000", 0], ["2001", "--"]] }], table)).not.toThrow();
    expect(() => productionParCid([{ energie: "gaz", code: "ATL", data: [["2000", 3]] }], table)).toThrow(/ATL/);
  });

  it("garde à zéro un pays connu qui ne produit rien (production nulle, pas « pas de donnée »)", () => {
    const p = productionParCid([
      { energie: "charbon", code: "NOR", data: [["2023", 0], ["2024", 0]] },
      { energie: "charbon", code: "SAU", data: [["2023", 5], ["2024", "--"]] },
    ], table);
    expect(p.charbon.valeurs["385"]).toEqual([0, 0]);
    expect(p.charbon.valeurs["670"]).toEqual([5, null]);
  });

  it("arrondit les valeurs et donne les seuils fixes de l'énergie", () => {
    const p = productionParCid([
      { energie: "gaz", code: "NOR", data: [["2024", 118.04567]] },
      { energie: "gaz", code: "SAU", data: [["2024", 120.4]] },
    ], table);
    expect(p.gaz.valeurs["385"]).toEqual([118.05]);
    expect(p.gaz.seuils).toEqual(ENERGIES.gaz.seuils);
    expect(ENERGIES.petrole.seuils).toEqual([10, 100, 1000, 5000]);
  });
});

describe("classe", () => {
  it("range une valeur dans l'une des cinq classes, null sans donnée", () => {
    const s = [10, 100, 1000, 5000];
    expect(classe(null, s)).toBeNull();
    expect(classe(0, s)).toBe(0);
    expect(classe(9.9, s)).toBe(0);
    expect(classe(10, s)).toBe(1);
    expect(classe(999, s)).toBe(2);
    expect(classe(1000, s)).toBe(3);
    expect(classe(5000, s)).toBe(4);
  });
});
