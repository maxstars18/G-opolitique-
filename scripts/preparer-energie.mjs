// Prépare les couches du thème « Énergie et matières premières » dans public/donnees/energie/, à partir des fichiers
// bruts gardés hors git :
// - donnees-brutes/gem/Global-Oil-and-Gas-Extraction-Tracker-March-2026.xlsx (Global Energy Monitor, CC BY 4.0,
//   téléchargé par l'auteur avec le formulaire de globalenergymonitor.org/download-data) ;
// Les pays sont rattachés aux cid de la map par scripts/energie/pays.yaml ; un pays inconnu arrête le script.
// Usage : npm run energie
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { lireClasseur } from "./lib/xlsx.mjs";
import { chargerCorrespondances } from "./energie/pays.mjs";
import { gisementsEnGeoJSON } from "./energie/gisements.mjs";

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
