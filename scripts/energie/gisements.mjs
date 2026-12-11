// Gisements de pétrole et de gaz de Global Energy Monitor (GOGET) → points de la map. Fonctions pures, testées par
// tests/energie-gisements.test.js ; le script scripts/preparer-energie.mjs les applique au classeur téléchargé.
import { cidGem, libelleGem } from "./pays.mjs";

// Version de mars 2026 : un gisement dont GEM ne donne aucune année n'apparaît qu'à partir de cette année-là.
export const ANNEE_DES_DONNEES = 2026;
// Pour la taille des symboles seulement : 1 000 m³ de gaz ≈ 6,29 barils d'équivalent pétrole (convention de l'Energy
// Institute : 1 milliard de m³ ≈ 0,86 Mtep ≈ 6,3 millions de barils).
const BARILS_PAR_M3_DE_GAZ = 6.29 / 1000;
const RANG_1 = 100;
const RANG_2 = 1100;

const MOTS_DESCRIPTIFS = new Set([
  "oil", "gas", "and", "&", "condensate", "condensates", "field", "fields", "project", "asset", "assets", "(unconventional)",
  "unconventional", "conventional", "integrated", "development", "coal", "seam", "bed", "methane", "lng", "liquids", "ngl",
]);

// « Samotlorskoye Oil and Gas Field (Khanty-Mansi Autonomous Okrug, Russia) » → « Samotlor » (l'autre nom, plus court,
// commence le nom) ; « Burgan Oil and Gas Field (Kuwait) » → « Burgan ».
export function nomCourt(nom, autreNom = "") {
  // Un code d'actif collé devant le nom (« 10097UUU/ ») part ; un code de puits norvégien (« 34/4-15 ») reste.
  let s = nom.trim().replace(/^\d+[A-Z]+\//, "").replace(/\s*\([^()]*\)\s*$/, "");
  const mots = s.split(/\s+/);
  while (mots.length > 1 && MOTS_DESCRIPTIFS.has(mots.at(-1).toLowerCase().replace(/,$/, ""))) mots.pop();
  s = mots.join(" ").replace(/[\s,;-]+$/, "");
  const alias = (autreNom ?? "").split(/[,;]/)[0].trim();
  if (alias && /^\d+\/\d/.test(s)) return alias;
  if (alias && alias.length < s.length && s.toLowerCase().startsWith(alias.toLowerCase())) return alias;
  return s;
}

const annee = (v) => {
  const x = Number(v);
  return Number.isFinite(x) && x > 0 ? Math.round(x) : null;
};

export const anneeApparition = ({ decouverte, debut, statut }) => annee(decouverte) ?? annee(debut) ?? annee(statut);

// Production de la dernière année connue : liquides en milliers de barils par jour, gaz en milliards de m³ par an,
// et le total en barils d'équivalent pétrole par jour (pour la taille du symbole). null sans ligne chiffrée.
export function productionRecente(lignes) {
  const lues = lignes
    .map((l) => ({
      q: l["Quantity (converted)"] === "" ? NaN : Number(l["Quantity (converted)"]),
      unite: l["Units (converted)"],
      nature: (l["Fuel description"] ?? "").toLowerCase(),
      an: annee(l["Data Year"]),
    }))
    .filter((l) => Number.isFinite(l.q) && l.q > 0);
  if (lues.length === 0) return null;
  const derniere = Math.max(...lues.map((l) => l.an ?? 0));
  const retenues = derniere > 0 ? lues.filter((l) => l.an === derniere) : lues;
  let liquides = 0;
  let gaz = 0;
  let autres = 0;
  for (const { q, unite, nature } of retenues) {
    if (unite === "million bbl/y" || (unite === "million boe/y" && nature === "liquids")) liquides += q;
    else if (unite === "million m³/y") gaz += q;
    else if (unite === "million boe/y") autres += q;
  }
  const resultat = {};
  if (derniere > 0) resultat.annee = derniere;
  if (liquides > 0) resultat.petrole_kbj = Math.round((liquides * 1e6) / 365 / 100) / 10;
  if (gaz > 0) resultat.gaz_gm3 = Math.round(gaz / 10) / 100;
  resultat.bep_j = Math.round(((liquides + autres) * 1e6) / 365 + (gaz * 1e6 * BARILS_PAR_M3_DE_GAZ) / 365);
  return resultat.bep_j > 0 ? resultat : null;
}

const carburant = (type) => {
  const t = (type ?? "").toLowerCase();
  if (t.includes("oil") && t.includes("gas")) return "mixte";
  if (t.includes("gas")) return "gaz";
  if (t.includes("oil")) return "petrole";
  return "mixte";
};
const arrondi = (x) => Math.round(x * 1000) / 1000;
const coordonnees = (l) => {
  const [lon, lat] = [Number(l.Longitude), Number(l.Latitude)];
  if (l.Longitude === "" || l.Latitude === "" || !Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return [arrondi(lon), arrondi(lat)];
};
const sansVides = (o) => Object.fromEntries(Object.entries(o).filter(([k, v]) => k === "cid" || (v !== null && v !== undefined && v !== "")));
const grouper = (lignes, cle) => lignes.reduce((m, l) => m.set(l[cle], [...(m.get(l[cle]) ?? []), l]), new Map());

// Les points de la map : un par gisement localisé, plus un par projet qui a sa propre production (Ghawar), dont les
// gisements passent alors au rang 3 (dessinés seulement de près). rang 1 : les 100 plus gros, 2 : les 1 000 suivants.
export function gisementsEnGeoJSON({ champs, productions, projets, productionsProjets, table }) {
  const pays = (nom) => {
    if (!table.gem.has(nom)) throw new Error(`pays de GEM absent de scripts/energie/pays.yaml : « ${nom} »`);
    const cid = cidGem(table, nom);
    return cid ? { cid } : { cid: null, pays_nom: libelleGem(table, nom) };
  };
  const proprietes = (l, nom, wiki) => {
    const decouverte = annee(l["Discovery year"]);
    const debut = annee(l["Production start year"]);
    const court = nomCourt(nom, l["Name Other"]);
    const alias = (l["Name Other"] ?? "").split(/[,;]/)[0].trim();
    return {
      nom: court,
      autre_nom: alias && alias !== court ? alias : null,
      ...pays(l["Country/Area"]),
      carburant: carburant(l["Fuel type"]),
      statut: l.Status,
      decouverte,
      debut,
      apparition: anneeApparition({ decouverte, debut, statut: l["Status year"] }) ?? ANNEE_DES_DONNEES,
      exploitant: l.Operator,
      mer: l["Onshore/Offshore"] === "offshore",
      wiki: (wiki ?? "").replace(/^https?:\/\/(www\.)?gem\.wiki\//, ""),
    };
  };
  const production = (p) => (p ? { petrole_kbj: p.petrole_kbj, gaz_gm3: p.gaz_gm3, annee_prod: p.annee, bep_j: p.bep_j } : {});

  const parUnite = grouper(productions, "Unit ID");
  const parProjet = grouper(productionsProjets, "Project ID");
  const elements = [];
  const detail = new Set();
  for (const p of projets) {
    const propres = (parProjet.get(p["Project ID"]) ?? []).filter((l) => l["Data source type"] === "project level production");
    const point = coordonnees(p);
    const prod = productionRecente(propres);
    if (!point || !prod) continue;
    for (const id of (p["Units (list of IDs)"] ?? "").split(/,\s*/).filter(Boolean)) detail.add(id);
    elements.push({ point, p: { id: `P-${p["Project ID"]}`, ...proprietes(p, p["Project Name"], p["Wiki URL (project)"]), ...production(prod), projet: true } });
  }
  for (const c of champs) {
    const point = coordonnees(c);
    if (!point) continue;
    const prod = productionRecente(parUnite.get(c["Unit ID"]) ?? []);
    elements.push({ point, p: { id: c["Unit ID"], ...proprietes(c, c["Unit Name"], c["Wiki URL (field)"]), ...production(prod), projet: false }, detail: detail.has(c["Unit ID"]) });
  }

  const classes = elements.filter((e) => !e.detail && e.p.bep_j > 0).sort((a, b) => b.p.bep_j - a.p.bep_j);
  const rangs = new Map(classes.map((e, i) => [e, i < RANG_1 ? 1 : i < RANG_2 ? 2 : 3]));
  return {
    type: "FeatureCollection",
    features: elements.map((e) => ({
      type: "Feature",
      properties: sansVides({ ...e.p, rang: rangs.get(e) ?? 3 }),
      geometry: { type: "Point", coordinates: e.point },
    })),
  };
}
