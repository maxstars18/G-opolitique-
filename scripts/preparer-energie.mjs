// Prépare les couches du thème « Énergie et matières premières » dans public/donnees/energie/, à partir des fichiers
// bruts gardés hors git :
// - donnees-brutes/gem/Global-Oil-and-Gas-Extraction-Tracker-March-2026.xlsx (Global Energy Monitor, CC BY 4.0,
//   téléchargé par l'auteur avec le formulaire de globalenergymonitor.org/download-data) ;
// - donnees-brutes/eia/INTL.zip (EIA, International Energy Statistics, domaine public, api.eia.gov/bulk/INTL.zip).
// Les pays sont rattachés aux cid de la map par scripts/energie/pays.yaml ; un pays inconnu arrête le script.
// Usage : npm run energie
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { lireClasseur } from "./lib/xlsx.mjs";
import { lireZip } from "./lib/zip.mjs";
import { chargerCorrespondances } from "./energie/pays.mjs";
import { gisementsEnGeoJSON } from "./energie/gisements.mjs";
import { serieUtile, productionParCid } from "./energie/production.mjs";

const racine = fileURLToPath(new URL("..", import.meta.url));
const brut = (...chemin) => join(racine, "donnees-brutes", ...chemin);
const sortie = join(racine, "public", "donnees", "energie");
const ecrire = async (nom, donnees) => {
  const texte = JSON.stringify(donnees);
  await writeFile(join(sortie, nom), texte, "utf8");
  return `${(texte.length / 1e6).toFixed(2)} Mo`;
};

const table = chargerCorrespondances(await readFile(join(racine, "scripts", "energie", "pays.yaml"), "utf8"));
await mkdir(sortie, { recursive: true });

const goget = lireClasseur(await readFile(brut("gem", "Global-Oil-and-Gas-Extraction-Tracker-March-2026.xlsx")));
const gisements = gisementsEnGeoJSON({
  champs: goget.lignes("Field-level main data"),
  productions: goget.lignes("Field-level production data"),
  projets: goget.lignes("Project-level main data"),
  productionsProjets: goget.lignes("Project-level production data"),
  table,
});
gisements.meta = {
  source: "Global Oil and Gas Extraction Tracker, Global Energy Monitor, March 2026 release",
  licence: "CC BY 4.0 (creativecommons.org/licenses/by/4.0)",
  lien: "https://globalenergymonitor.org/projects/global-oil-gas-extraction-tracker/",
};
console.log(`gisements : ${gisements.features.length} points, ${await ecrire("gisements.geojson", gisements)}`);

const intl = lireZip(await readFile(brut("eia", "INTL.zip"))).get("INTL.txt")().toString("utf8");
const series = intl.split("\n").map(serieUtile).filter(Boolean);
const production = {
  meta: {
    source: "U.S. Energy Information Administration (EIA), International Energy Statistics",
    licence: "domaine public",
    lien: "https://www.eia.gov/international/data/world",
    series: "brut et condensats (INTL.57-1-…-TBPD), gaz sec (INTL.26-1-…-BCM), charbon (INTL.7-1-…-MT)",
  },
  ...productionParCid(series, table),
};
const resume = ["petrole", "gaz", "charbon"].map((e) => `${e} ${production[e].debut}-${production[e].fin} (${Object.keys(production[e].valeurs).length} pays)`);
console.log(`production : ${resume.join(", ")}, ${await ecrire("production.json", production)}`);
