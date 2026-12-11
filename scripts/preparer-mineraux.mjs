// Prépare les couches des minerais (thème « Énergie et matières premières ») dans public/donnees/mineraux/, à partir des
// fichiers bruts gardés hors git :
// - donnees-brutes/mines/ : base ouverte des mines (Jasansky et al., 2023, Zenodo 10.5281/zenodo.7369478, CC BY 4.0),
//   archive open_database_mine_production.zip décompressée (data/facilities.gpkg, data/commodities.csv) ;
// - donnees-brutes/usgs/ : tableaux de production mondiale des Mineral Commodity Summaries de l'USGS (domaine public).
// Les pays sont rattachés aux cid de la map par scripts/energie/pays.yaml ; un pays inconnu arrête le script.
// Usage : npm run mineraux
import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { lireCsv } from "./lib/csv.mjs";
import { chargerCorrespondances } from "./energie/pays.mjs";
import { minesEnGeoJSON } from "./mineraux/mines.mjs";
import { productionMinerais, MINERAIS_USGS } from "./mineraux/production.mjs";

const racine = fileURLToPath(new URL("..", import.meta.url));
const brut = (...chemin) => join(racine, "donnees-brutes", ...chemin);
const sortie = join(racine, "public", "donnees", "mineraux");
const ecrire = async (nom, donnees) => {
  const texte = JSON.stringify(donnees);
  await writeFile(join(sortie, nom), texte, "utf8");
  return `${(texte.length / 1e6).toFixed(2)} Mo`;
};

const table = chargerCorrespondances(await readFile(join(racine, "scripts", "energie", "pays.yaml"), "utf8"));
await mkdir(sortie, { recursive: true });

const base = new DatabaseSync(brut("mines", "data", "facilities.gpkg"), { readOnly: true });
const installations = base.prepare("select facility_id, facility_name, facility_type, primary_commodity, commodities_products, facility_equipment, country, geom from facilities").all();
const productions = lireCsv(await readFile(brut("mines", "data", "commodities.csv"), "utf8"));
const minerais = lireCsv(await readFile(brut("mines", "data", "minerals.csv"), "utf8"));
const mines = minesEnGeoJSON({ installations, productions, minerais, table });
mines.meta = {
  source: "Jasansky, Lieber, Giljum et Maus, « An open database on global coal and metal mine production », Scientific Data 10, 52 (2023)",
  licence: "CC BY 4.0 (creativecommons.org/licenses/by/4.0)",
  lien: "https://doi.org/10.5281/zenodo.7369478",
};
console.log(`mines : ${mines.features.length} points, ${await ecrire("mines.geojson", mines)}`);

// Production par pays : les éditions 2023 et 2024 (un fichier par minerai), 2025 et 2026 (un fichier pour tout).
const fichiers = [];
for (const nom of await readdir(brut("usgs"))) {
  const texte = () => readFile(brut("usgs", nom), "utf8");
  const parMinerai = /^mcs(\d{4})-([a-z]+)_world\.csv$/i.exec(nom);
  const complet = /^MCS(\d{4})_(World|Commodities)_Data\.csv$/i.exec(nom);
  if (parMinerai) {
    const minerai = Object.keys(MINERAIS_USGS).find((m) => MINERAIS_USGS[m].code === parMinerai[2].toLowerCase());
    if (minerai) fichiers.push({ minerai, edition: Number(parMinerai[1]), texte: await texte() });
  } else if (complet) {
    const t = await texte();
    for (const minerai of Object.keys(MINERAIS_USGS)) fichiers.push({ minerai, edition: Number(complet[1]), texte: t });
  }
}
const production = {
  meta: {
    source: "U.S. Geological Survey, Mineral Commodity Summaries (éditions 2023 à 2026), production minière mondiale par pays",
    licence: "domaine public",
    lien: "https://www.usgs.gov/centers/national-minerals-information-center/mineral-commodity-summaries",
  },
  ...productionMinerais(fichiers, table),
};
const resume = Object.keys(MINERAIS_USGS).map((m) => `${m} ${production[m] ? `${production[m].debut}-${production[m].fin} (${Object.keys(production[m].valeurs).length} pays)` : "absent"}`);
console.log(`production : ${resume.join(", ")}, ${await ecrire("production.json", production)}`);
