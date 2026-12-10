// Prépare public/donnees/frontieres.geojson à partir de CShapes 2.0 (lancé une fois, résultat versionné).
// Garde les tracés encore valides après le 1er janvier 1945, les convertit avec versEntite, les simplifie
// avec mapshaper et les numérote pour MapLibre.
// Usage : node scripts/preparer-frontieres.mjs [CShapes-2.0.geojson] [frontieres.geojson]
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import mapshaper from "mapshaper";
import { dateEntiere, versEntite, frontieresReconnues } from "../src/monde/frontieres.js";
import { pointEtiquette, surfaceDe } from "../src/carte/etiquettes.js";

const racine = fileURLToPath(new URL("..", import.meta.url));
const [source = join(racine, "donnees-brutes", "CShapes-2.0.geojson"),
  sortie = join(racine, "public", "donnees", "frontieres.geojson")] = process.argv.slice(2);
const DEBUT = 19450101;

const brut = JSON.parse(await readFile(source, "utf8"));
const finJeu = Math.max(...brut.features.map((f) => dateEntiere(f.properties.gweyear, f.properties.gwemonth, f.properties.gweday)));
const entites = frontieresReconnues(brut.features.map((f) => versEntite(f, { finJeu })).filter((f) => f.properties.fin > DEBUT));

// « teinte » (0 à 5) : couleur de la carte politique, différente de celle des tracés voisins (mapshaper, non-adjacent).
const resultat = await mapshaper.applyCommands(
  "-i entree.json -simplify 25% keep-shapes -classify non-adjacent values=0,1,2,3,4,5 save-as=teinte"
  + " -o sortie.json format=geojson precision=0.001",
  { "entree.json": JSON.stringify({ type: "FeatureCollection", features: entites }) },
);
const simplifie = JSON.parse(resultat["sortie.json"].toString());
// Numéro pour MapLibre, et point et surface des noms, calculés ici une fois plutôt qu'à chaque ouverture de l'appli.
simplifie.features.forEach((f, i) => {
  f.id = i;
  const [lon, lat] = pointEtiquette(f);
  f.properties.lab_lon = Math.round(lon * 1000) / 1000;
  f.properties.lab_lat = Math.round(lat * 1000) / 1000;
  f.properties.surface = surfaceDe(f);
});

await mkdir(dirname(sortie), { recursive: true });
const texte = JSON.stringify(simplifie);
await writeFile(sortie, texte, "utf8");
console.log(`frontieres.geojson : ${simplifie.features.length} tracés, ${(texte.length / 1e6).toFixed(1)} Mo, fin du jeu de données ${finJeu}.`);
