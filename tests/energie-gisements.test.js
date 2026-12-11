import { describe, it, expect } from "vitest";
import { nomCourt, anneeApparition, productionRecente, gisementsEnGeoJSON, ANNEE_DES_DONNEES } from "../scripts/energie/gisements.mjs";
import { chargerCorrespondances } from "../scripts/energie/pays.mjs";

describe("nomCourt", () => {
  it("garde le nom usuel d'un gisement", () => {
    expect(nomCourt("Burgan Oil and Gas Field (Kuwait)", "")).toBe("Burgan");
    expect(nomCourt("Troll Oil and Gas Field (Norway)", "")).toBe("Troll");
    expect(nomCourt("South Ghawar Gas Field (Saudi Arabia)", "")).toBe("South Ghawar");
    expect(nomCourt("Ghawar Oil and Gas Project (Saudi Arabia)", "")).toBe("Ghawar");
    expect(nomCourt("10097UUU/Athabasca Oil Asset (Alberta, Canada)", "")).toBe("Athabasca");
  });

  it("prend la forme courte de l'autre nom quand elle commence le nom (Samotlorskoye → Samotlor)", () => {
    expect(nomCourt("Samotlorskoye Oil and Gas Field (Khanty-Mansi Autonomous Okrug, Russia)", "Samotlor")).toBe("Samotlor");
    expect(nomCourt("Abdalli Oil Field (Kuwait)", "Abdali")).toBe("Abdalli");
    expect(nomCourt("Abteymour Oil Field (Iran)", "Ab-Teymour, Ab-E-Teimur")).toBe("Abteymour");
  });

  it("préfère l'autre nom à un code de puits norvégien", () => {
    expect(nomCourt("34/4-15 S & A Oil Field (Norway)", "Dugong")).toBe("Dugong");
    expect(nomCourt("16/1-34 S (Lillefix) Oil and Gas Field (Norway)", "")).toBe("16/1-34 S (Lillefix)");
  });
});

describe("anneeApparition", () => {
  it("prend la découverte, à défaut le début de la production, à défaut l'année du statut", () => {
    expect(anneeApparition({ decouverte: "1948.0", debut: "1951.0", statut: "2024.0" })).toBe(1948);
    expect(anneeApparition({ decouverte: "", debut: "1951.0", statut: "2024.0" })).toBe(1951);
    expect(anneeApparition({ decouverte: "", debut: "", statut: "2023.0" })).toBe(2023);
    expect(anneeApparition({ decouverte: "", debut: "", statut: "" })).toBeNull();
  });
});

describe("productionRecente", () => {
  const ligne = (nature, quantite, unite, annee) => ({ "Fuel description": nature, "Quantity (converted)": quantite, "Units (converted)": unite, "Data Year": annee });

  it("garde la dernière année connue et additionne les liquides et les gaz", () => {
    expect(productionRecente([
      ligne("oil", "365", "million bbl/y", "2022.0"),
      ligne("oil", "36.5", "million bbl/y", "2023.0"),
      ligne("NGL", "3.65", "million bbl/y", "2023.0"),
      ligne("gas", "1000", "million m³/y", "2023.0"),
    ])).toEqual({ annee: 2023, petrole_kbj: 110, gaz_gm3: 1, bep_j: 110000 + 17233 });
  });

  it("compte les « hydrocarbures » en équivalent pétrole sans les ranger dans le pétrole ni le gaz", () => {
    expect(productionRecente([ligne("hydrocarbons", "36.5", "million boe/y", "2024.0")])).toEqual({ annee: 2024, bep_j: 100000 });
    expect(productionRecente([ligne("liquids", "36.5", "million boe/y", "2024.0")])).toEqual({ annee: 2024, petrole_kbj: 100, bep_j: 100000 });
  });

  it("rend null sans ligne chiffrée", () => {
    expect(productionRecente([])).toBeNull();
    expect(productionRecente([ligne("oil", "", "million bbl/y", "2023.0")])).toBeNull();
  });
});

describe("gisementsEnGeoJSON", () => {
  const table = chargerCorrespondances(`gem: { Kuwait: "690", Saudi Arabia: "670", Grenada: { nom: "Grenade" } }`);
  const champ = (id, nom, autres = {}) => ({
    "Unit ID": id, "Unit Name": nom, "Fuel type": "oil and gas", "Country/Area": "Kuwait", Status: "operating", "Status year": "2021.0",
    "Discovery year": "1938.0", "Production start year": "1946.0", Operator: "Kuwait Oil Company", "Name Other": "",
    Latitude: "29.00541", Longitude: "47.96113", "Onshore/Offshore": "onshore", "Wiki URL (field)": "https://www.gem.wiki/Burgan_Oil_Field", ...autres,
  });
  const prod = (id, quantite, annee = "2023.0") => ({ "Unit ID": id, "Fuel description": "oil", "Quantity (converted)": quantite, "Units (converted)": "million bbl/y", "Data Year": annee });
  const projet = (id, membres, autres = {}) => ({
    "Project ID": id, "Project Name": "Ghawar Oil and Gas Project (Saudi Arabia)", "Fuel type": "oil and gas", "Country/Area": "Saudi Arabia",
    Status: "operating", "Status year": "2024.0", "Discovery year": "1948.0", "Production start year": "1951.0", Operator: "Saudi Arabian Oil",
    "Units (list of IDs)": membres, Latitude: "25.213", Longitude: "49.2558", "Onshore/Offshore": "onshore", "Wiki URL (project)": "https://www.gem.wiki/Ghawar", ...autres,
  });

  it("dessine un point par gisement localisé, aux coordonnées arrondies, et laisse de côté les autres", () => {
    const fc = gisementsEnGeoJSON({
      champs: [champ("A", "Burgan Oil and Gas Field (Kuwait)"), champ("B", "Sans lieu Oil Field (Kuwait)", { Latitude: "", Longitude: "" })],
      productions: [prod("A", "620.5")], projets: [], productionsProjets: [], table,
    });
    expect(fc.features).toHaveLength(1);
    const [f] = fc.features;
    expect(f.geometry.coordinates).toEqual([47.961, 29.005]);
    expect(f.properties).toMatchObject({
      id: "A", nom: "Burgan", cid: "690", carburant: "mixte", statut: "operating", decouverte: 1938, debut: 1946, apparition: 1938,
      exploitant: "Kuwait Oil Company", mer: false, petrole_kbj: 1700, annee_prod: 2023, rang: 1, projet: false, wiki: "Burgan_Oil_Field",
    });
  });

  it("fait d'un projet qui a sa propre production un seul symbole, et range ses gisements en détail", () => {
    const fc = gisementsEnGeoJSON({
      champs: [champ("U1", "Ain dar Oil Field (Saudi Arabia)", { "Country/Area": "Saudi Arabia", "Fuel type": "oil" })],
      productions: [],
      projets: [projet("P1", "U1, U2"), projet("P2", "U9", { "Project Name": "Somme Oil Project (Saudi Arabia)" })],
      productionsProjets: [
        { "Project ID": "P1", "Fuel description": "oil", "Quantity (converted)": "1109.6", "Units (converted)": "million bbl/y", "Data source type": "project level production" },
        { "Project ID": "P2", "Fuel description": "oil", "Quantity (converted)": "10", "Units (converted)": "million bbl/y", "Data source type": "production summed from fields" },
      ],
      table,
    });
    const parId = Object.fromEntries(fc.features.map((f) => [f.properties.id, f.properties]));
    expect(Object.keys(parId).sort()).toEqual(["P-P1", "U1"]);
    expect(parId["P-P1"]).toMatchObject({ nom: "Ghawar", projet: true, cid: "670", petrole_kbj: 3040, rang: 1, apparition: 1948 });
    expect(parId["P-P1"].annee_prod).toBeUndefined();
    expect(parId.U1).toMatchObject({ rang: 3, carburant: "petrole" });
  });

  it("garde l'autre nom quand il n'a pas servi de nom (Akal, aussi appelé Cantarell Akal)", () => {
    const fc = gisementsEnGeoJSON({
      champs: [
        champ("K", "Akal Oil and Gas Field (Federal Offshore, Mexico)", { "Country/Area": "Kuwait", "Name Other": "Cantarell Akal" }),
        champ("S", "Samotlorskoye Oil and Gas Field (Russia)", { "Name Other": "Samotlor" }),
      ],
      productions: [], projets: [], productionsProjets: [], table,
    });
    expect(fc.features[0].properties).toMatchObject({ nom: "Akal", autre_nom: "Cantarell Akal" });
    expect(fc.features[1].properties.nom).toBe("Samotlor");
    expect(fc.features[1].properties.autre_nom).toBeUndefined();
  });

  it("date un gisement sans aucune année de l'année des données, et nomme en français un territoire sans tracé", () => {
    const fc = gisementsEnGeoJSON({
      champs: [champ("G", "Grenade Gas Field (Grenada)", { "Country/Area": "Grenada", "Fuel type": "gas", "Discovery year": "", "Production start year": "", "Status year": "" })],
      productions: [], projets: [], productionsProjets: [], table,
    });
    expect(fc.features[0].properties).toMatchObject({ cid: null, pays_nom: "Grenade", carburant: "gaz", apparition: ANNEE_DES_DONNEES, rang: 3 });
  });

  it("arrête la préparation sur un pays inconnu, en le nommant", () => {
    expect(() => gisementsEnGeoJSON({
      champs: [champ("X", "Atlantide Oil Field (Atlantis)", { "Country/Area": "Atlantis" })], productions: [], projets: [], productionsProjets: [], table,
    })).toThrow(/Atlantis/);
  });
});
