import { describe, it, expect } from "vitest";
import { lignesMondiales, productionMinerais, MINERAIS_USGS } from "../scripts/mineraux/production.mjs";
import { chargerCorrespondances } from "../scripts/energie/pays.mjs";

const NICKEL_2023 = `﻿Source,Country,Type,Prod_t_2021,Prod_t_est_2022,Prod_notes,Reserves_t,Reserves_notes
MCS2023,Indonesia,"Mine production - nickel, metric tons contained",1040000,1600000,,21000000,
MCS2023,Russia,"Mine production - nickel, metric tons contained",205000,220000,,7500000,
MCS2023,Other countries,"Mine production - nickel, metric tons contained",429000,440000,,20000000,
MCS2023,World total (rounded),"Mine production - nickel, metric tons contained",2730000,3300000,,">100,000,000",
`;
const NICKEL_2024 = `Source,Country,Type,Prod_t_2022,Prod_t_est_2023,Prod_notes,Reserves_t,Reserves_notes
MCS2024,Indonesia,"Mine production - nickel, metric tons contained","1,580,000",1800000,,55000000,
MCS2024,Russia,"Mine production - nickel, metric tons contained",W,200000,,8300000,
`;
const FER_2023 = `Source,Country,Type,Prod_kt_2021,Prod_kt_est_2022,Prod_notes,Reserves_Mt,Reserves_notes
MCS2023,Australia,Iron ore - mine production - usable ore -thousand metric tons,912000,880000,,51000,
MCS2023,Australia,Iron ore - mine production - iron content -thousand metric tons,569000,550000,,27000,
`;

describe("lignesMondiales", () => {
  it("lit les productions par pays et par année, en tonnes, chiffres à virgules compris ; W (secret) devient null", () => {
    expect(lignesMondiales(NICKEL_2024)).toEqual([
      { pays: "Indonesia", type: "Mine production - nickel, metric tons contained", valeurs: { 2022: 1580000, 2023: 1800000 } },
      { pays: "Russia", type: "Mine production - nickel, metric tons contained", valeurs: { 2022: null, 2023: 200000 } },
    ]);
    expect(lignesMondiales(FER_2023)[0].valeurs).toEqual({ 2021: 912000000, 2022: 880000000 });
  });

  it("normalise les espaces des noms de pays (espace insécable de certains fichiers)", () => {
    const texte = NICKEL_2024.replace("Indonesia", "United\u00a0 States");
    expect(lignesMondiales(texte)[0].pays).toBe("United States");
  });

  it("enlève l'appel de note collé au nom d'un pays (« New Caledonia11 »)", () => {
    expect(lignesMondiales(NICKEL_2024.replace("Indonesia", "New Caledonia11"))[0].pays).toBe("New Caledonia");
  });
});

const MONDE_2025 = `\uFEFFSOURCE,COMMODITY,COUNTRY,TYPE,UNIT_MEAS,PROD_2023,PROD_EST_ 2024,PROD_NOTES,CAP_2023,CAP_EST_ 2024,CAP_NOTES,RESERVES_2024,RESERVE_NOTES
MCS2025,Copper ,Chile,"Mine production, recoverable copper content",thousand metric tons,5250,5300,,,,,190000,
MCS2025,Copper ,Chile,"Refinery production, copper",thousand metric tons,1990,2000,,,,,,
MCS2025,Nickel,Indonesia,"Mine production, nickel content",metric tons,"2,030,000",2200000,,,,,55000000,
`;

describe("lignesMondiales (tableau de toutes les matières, éditions 2025 et suivantes)", () => {
  it("lit l'unité dans sa colonne et ne garde que la matière demandée", () => {
    expect(lignesMondiales(MONDE_2025, MINERAIS_USGS.cuivre.matiere)).toEqual([
      { pays: "Chile", type: "Mine production, recoverable copper content", valeurs: { 2023: 5250000, 2024: 5300000 } },
      { pays: "Chile", type: "Refinery production, copper", valeurs: { 2023: 1990000, 2024: 2000000 } },
    ]);
  });

  it("donne le même résultat qu'un tableau par minerai une fois rattaché aux pays", () => {
    const table = chargerCorrespondances(`gem: { Chile: "155", Indonesia: "850" }`);
    const p = productionMinerais([
      { minerai: "cuivre", edition: 2025, texte: MONDE_2025 },
      { minerai: "nickel", edition: 2025, texte: MONDE_2025 },
    ], table);
    expect(p.cuivre.valeurs["155"]).toEqual([5250000, 5300000]);
    expect(p.nickel.valeurs["850"]).toEqual([2030000, 2200000]);
  });
});

const DONNEES_2026 = `MCS chapter,Section,Commodity,Country,Statistics,Statistics_detail,Unit,Year,Value,Notes,Is critical mineral 2025,Other notes
IRON ORE,World Mine Production and Reserves,Iron Ore,Australia,Production,Mine production: Usable ore,thousand metric tons,2024,"930,000",,,
IRON ORE,World Mine Production and Reserves,Iron Ore,Australia,Production,"Mine production: Usable ore, rounded",thousand metric tons,2024,"930,000",,,
IRON ORE,World Mine Production and Reserves,Iron Ore,Australia,Production,Mine production: Iron content,thousand metric tons,2024,"580,000",,,
IRON ORE,World Mine Production and Reserves,Iron Ore,Australia,Production,Mine production: Usable ore,thousand metric tons,2025,"940,000",,,
IRON ORE,Import Sources,Iron Ore,Canada,Import sources 2021-2024,All,percent,202124,50,,,
GOLD,World Mine Production and Reserves:,Gold,Australia,Production,Mine production,metric tons,2025,290,,,
`;

describe("lignesMondiales (tableau en lignes, édition 2026)", () => {
  it("regroupe par pays les productions de la matière, sans les chiffres arrondis ni les autres sections", () => {
    expect(lignesMondiales(DONNEES_2026, MINERAIS_USGS.fer.matiere).filter((l) => MINERAIS_USGS.fer.type.test(l.type))).toEqual([
      { pays: "Australia", type: "Mine production: Usable ore", valeurs: { 2024: 930000000, 2025: 940000000 } },
    ]);
    const table = chargerCorrespondances(`gem: { Australia: "900" }`);
    expect(productionMinerais([{ minerai: "or", edition: 2026, texte: DONNEES_2026 }], table).or.valeurs["900"]).toEqual([290]);
  });
});

describe("productionMinerais", () => {
  const table = chargerCorrespondances(`gem: { Indonesia: "850", Russia: "365", Australia: "900" }`);

  it("rattache les pays aux cid, laisse les totaux, et préfère l'édition la plus récente pour une même année", () => {
    const p = productionMinerais([
      { minerai: "nickel", edition: 2023, texte: NICKEL_2023 },
      { minerai: "nickel", edition: 2024, texte: NICKEL_2024 },
    ], table);
    expect([p.nickel.debut, p.nickel.fin]).toEqual([2021, 2023]);
    expect(p.nickel.valeurs["850"]).toEqual([1040000, 1580000, 1800000]);
    expect(p.nickel.valeurs["365"]).toEqual([205000, 220000, 200000]);
    expect(Object.keys(p.nickel.valeurs).sort()).toEqual(["365", "850"]);
  });

  it("ne garde que le type de production du minerai (minerai de fer utilisable, pas le contenu en fer)", () => {
    expect(MINERAIS_USGS.fer.type.test("Iron ore - mine production - usable ore -thousand metric tons")).toBe(true);
    const p = productionMinerais([{ minerai: "fer", edition: 2023, texte: FER_2023 }], table);
    expect(p.fer.valeurs["900"]).toEqual([912000000, 880000000]);
  });

  it("arrête la préparation sur un pays inconnu, en le nommant", () => {
    const texte = NICKEL_2024.replace("Russia", "Atlantis");
    expect(() => productionMinerais([{ minerai: "nickel", edition: 2024, texte }], table)).toThrow(/Atlantis/);
  });
});
