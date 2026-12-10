// Prépare les couches géographiques de la map à partir de Natural Earth (domaine public), une fois, résultat versionné :
// terres, frontières d'aujourd'hui, lacs, fleuves, montagnes et déserts, sommets, mers, États et provinces, villes,
// et l'index des lieux pour la recherche.
// Données brutes : donnees-brutes/naturalearth/<jeu>/<jeu>.shp (téléchargées depuis naturalearthdata.com, hors git).
// Usage : node scripts/preparer-geographie.mjs
import { writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import mapshaper from "mapshaper";
import { classeVille, classeMer, classeRelief, lieuxDepuisCouches } from "../src/carte/geographie.js";

const racine = fileURLToPath(new URL("..", import.meta.url));
const brut = (jeu) => join(racine, "donnees-brutes", "naturalearth", jeu, `${jeu}.shp`).replaceAll("\\", "/");
const sortie = join(racine, "public", "donnees", "geo");

// Une commande mapshaper sur un fichier brut, résultat en GeoJSON lu en mémoire.
async function couche(jeu, commandes) {
  const resultat = await mapshaper.applyCommands(`-i "${brut(jeu)}" ${commandes} -o sortie.json format=geojson precision=0.001`);
  const geo = JSON.parse(resultat["sortie.json"].toString());
  // Sans attributs (lignes intérieures, par exemple), mapshaper écrit une GeometryCollection.
  if (geo.type === "GeometryCollection") {
    return { type: "FeatureCollection", features: geo.geometries.map((geometry) => ({ type: "Feature", properties: {}, geometry })) };
  }
  return geo;
}

const arrondir = (x) => Math.round(x * 1000) / 1000;
const nettoyer = (geo, garder) => {
  geo.features = geo.features.filter((f) => f.geometry);
  for (const f of geo.features) {
    f.properties = Object.fromEntries(garder.map((k) => [k, f.properties?.[k]]).filter(([, v]) => v !== undefined && v !== null && v !== ""));
  }
  return geo;
};
const point = (f) => f.geometry.coordinates.map(arrondir);

const couches = {
  terres: nettoyer(await couche("ne_50m_land", "-simplify 35% keep-shapes"), []),
  "frontieres-actuelles": nettoyer(await couche("ne_50m_admin_0_boundary_lines_land", "-simplify 60%"), []),
  lacs: nettoyer(await couche("ne_50m_lakes", "-each 'nom = name_fr || name; rang = scalerank'"), ["nom", "rang"]),
  fleuves: nettoyer(await couche("ne_50m_rivers_lake_centerlines",
    "-filter 'featurecla == \"River\"' -each 'nom = name_fr || name || \"\"; rang = scalerank' -simplify 60%"), ["nom", "rang"]),
  reliefs: nettoyer(await couche("ne_10m_geography_regions_polys",
    "-filter '[\"Range/mtn\", \"Desert\", \"Plateau\"].indexOf(FEATURECLA) > -1' -points inner"
    + " -each 'nom = NAME_FR || NAME; nature = FEATURECLA; rang = SCALERANK; zmin = MIN_LABEL'"), ["nom", "nature", "rang", "zmin"]),
  sommets: nettoyer(await couche("ne_10m_geography_regions_elevation_points",
    "-filter 'elevation > 0' -each 'nom = name_fr || name; alt = elevation; zmin = min_zoom'"), ["nom", "alt", "zmin"]),
  mers: nettoyer(await couche("ne_10m_geography_marine_polys",
    "-points inner -each 'nom = name_fr || name; nature = featurecla; zmin = min_label'"), ["nom", "nature", "zmin"]),
  "subdivisions-lignes": nettoyer(await couche("ne_50m_admin_1_states_provinces_lakes", "-innerlines -simplify 60%"), []),
  "subdivisions-noms": nettoyer(await couche("ne_50m_admin_1_states_provinces_lakes",
    "-each 'nom = name_fr || name; pays = admin; zmin = min_label' -points x=longitude y=latitude"), ["nom", "pays", "zmin"]),
  villes: nettoyer(await couche("ne_10m_populated_places",
    "-filter 'ADM0CAP == 1 || SCALERANK <= 4' -each 'nom = NAME_FR || NAME; capitale = ADM0CAP == 1; rang = SCALERANK; pop = POP_MAX'"),
  ["nom", "capitale", "rang", "pop"]),
};

// Classes d'affichage : chaque classe a son seuil de zoom dans le style de la carte (src/carte/couches.js).
for (const f of couches.villes.features) f.properties.classe = classeVille(f.properties);
for (const f of couches.mers.features) f.properties.classe = classeMer(f.properties);
for (const f of couches.reliefs.features) f.properties.classe = classeRelief(f.properties);
for (const nom of ["reliefs", "sommets", "mers", "subdivisions-noms", "villes"]) {
  for (const f of couches[nom].features) f.geometry.coordinates = point(f);
}

await mkdir(sortie, { recursive: true });
for (const [nom, geo] of Object.entries(couches)) {
  const texte = JSON.stringify(geo);
  await writeFile(join(sortie, `${nom}.geojson`), texte, "utf8");
  console.log(`${nom}.geojson : ${geo.features.length} objets, ${(texte.length / 1e3).toFixed(0)} ko`);
}
const lieux = lieuxDepuisCouches(couches);
await writeFile(join(sortie, "lieux.json"), JSON.stringify(lieux), "utf8");
console.log(`lieux.json : ${lieux.length} lieux pour la recherche`);
