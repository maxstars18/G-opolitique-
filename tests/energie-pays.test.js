import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { load as chargerYaml } from "js-yaml";
import { chargerCorrespondances, cidEia, cidGem, libelleGem } from "../scripts/energie/pays.mjs";

const EXEMPLE = `
gem:
  Saudi Arabia: "670"
  Grenada: { nom: "Grenade" }
eia:
  SAU: "670"
  SUN: { cid: "365", jusqua: 1991 }
  RUS: { cid: "365", depuis: 1992 }
  DDR: { cid: "265", jusqua: 1990 }
  DEU: { cid: "260", depuis: 1991 }
ignores_eia: [WLD]
`;

describe("correspondances des pays", () => {
  const t = chargerCorrespondances(EXEMPLE);

  it("rattache un code de l'EIA au cid de l'année : l'URSS puis la Russie, le même polygone", () => {
    expect(cidEia(t, "SUN", 1985)).toBe("365");
    expect(cidEia(t, "SUN", 1995)).toBeNull();
    expect(cidEia(t, "RUS", 1995)).toBe("365");
    expect(cidEia(t, "RUS", 1985)).toBeNull();
    expect(cidEia(t, "DDR", 1988)).toBe("265");
    expect(cidEia(t, "DEU", 1995)).toBe("260");
    expect(cidEia(t, "SAU", 2000)).toBe("670");
  });

  it("distingue un regroupement ignoré d'un code inconnu", () => {
    expect(t.ignores.has("WLD")).toBe(true);
    expect(t.eia.has("XYZ")).toBe(false);
    expect(cidEia(t, "XYZ", 2000)).toBeNull();
  });

  it("rattache un nom de GEM à un cid, ou à un nom français pour un territoire sans tracé", () => {
    expect(cidGem(t, "Saudi Arabia")).toBe("670");
    expect(cidGem(t, "Grenada")).toBeNull();
    expect(libelleGem(t, "Grenada")).toBe("Grenade");
    expect(t.gem.has("Atlantis")).toBe(false);
    expect(cidGem(t, "Atlantis")).toBeNull();
  });
});

describe("la table de scripts/energie/pays.yaml", () => {
  const t = chargerCorrespondances(readFileSync(new URL("../scripts/energie/pays.yaml", import.meta.url), "utf8"));
  const noms = chargerYaml(readFileSync(new URL("../contenu/monde/noms.yaml", import.meta.url), "utf8"));

  it("n'utilise que des cid qui ont un nom dans noms.yaml", () => {
    const cids = [...t.gem.values(), ...[...t.eia.values()].flat()].map((v) => v.cid).filter(Boolean);
    expect(cids.length).toBeGreaterThan(100);
    expect(cids.filter((cid) => !noms[cid])).toEqual([]);
  });

  it("ne donne jamais deux codes de l'EIA au même pays la même année", () => {
    const parCid = new Map();
    for (const [code, periodes] of t.eia) for (const p of periodes) parCid.set(p.cid, [...(parCid.get(p.cid) ?? []), { code, ...p }]);
    const recouvrements = [];
    for (const [cid, ps] of parCid) {
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
        const [a, b] = [ps[i], ps[j]];
        if ((a.depuis ?? -Infinity) <= (b.jusqua ?? Infinity) && (b.depuis ?? -Infinity) <= (a.jusqua ?? Infinity)) recouvrements.push(`${cid} : ${a.code} et ${b.code}`);
      }
    }
    expect(recouvrements).toEqual([]);
  });

  it("suit les États qui ont changé : URSS, Allemagnes, Tchécoslovaquie, Yougoslavie", () => {
    expect([cidEia(t, "SUN", 1985), cidEia(t, "RUS", 1995)]).toEqual(["365", "365"]);
    expect([cidEia(t, "DEUW", 1985), cidEia(t, "DDR", 1985), cidEia(t, "DEU", 1995), cidEia(t, "DEUW", 1995)]).toEqual(["260", "265", "260", null]);
    expect([cidEia(t, "CSK", 1990), cidEia(t, "CZE", 1995)]).toEqual(["315", "316"]);
    expect([cidEia(t, "YUG", 1990), cidEia(t, "SCG", 2000), cidEia(t, "SRB", 2010)]).toEqual(["345", "345", "340"]);
  });

  it("rattache les grands producteurs", () => {
    expect(["USA", "SAU", "CHN", "IRN", "IRQ", "NOR", "VEN", "NGA", "ARE", "QAT"].map((c) => cidEia(t, c, 2020)))
      .toEqual(["2", "670", "710", "630", "645", "385", "101", "475", "696", "694"]);
    expect(["United States", "Russia", "Saudi Arabia", "Germany", "Vietnam"].map((n) => cidGem(t, n))).toEqual(["2", "365", "670", "260", "816"]);
  });
});
