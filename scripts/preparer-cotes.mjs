// Prépare les côtes de la map à partir de Natural Earth (domaine public, dépôt nvkelso/natural-earth-vector) :
//  - oceans.geojson : la mer, négatif exact des terres au 1:10 millions, posée par-dessus les pays. Les tracés de CShapes
//    suivent mal les côtes : ce masque leur donne à tous la même côte, nette, sans débord sur la mer. Le trait de côte
//    en est tiré dans le navigateur (src/carte/lignes.js) ;
//  - glaces.geojson : calottes, glaciers et plateformes de glace, au 1:50 millions.
// Données brutes : donnees-brutes/naturalearth/geojson/ (ne_10m_land, ne_50m_glaciated_areas,
// ne_50m_antarctic_ice_shelves_polys ; hors git). Usage : node scripts/preparer-cotes.mjs
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import mapshaper from "mapshaper";

const racine = fileURLToPath(new URL("..", import.meta.url));
const brut = (nom) => join(racine, "donnees-brutes", "naturalearth", "geojson", `${nom}.geojson`).replaceAll("\\", "/");
const sortie = (nom) => join(racine, "public", "donnees", "geo", `${nom}.geojson`);
const lancer = async (commandes, noms) => {
  const r = await mapshaper.applyCommands(commandes);
  for (const nom of noms) {
    const geo = JSON.parse(r[`${nom}.geojson`].toString());
    const collection = geo.type === "FeatureCollection" ? geo
      : { type: "FeatureCollection", features: (geo.geometries ?? [geo]).map((geometry) => ({ type: "Feature", properties: {}, geometry })) };
    const texte = JSON.stringify(collection);
    await writeFile(sortie(nom), texte, "utf8");
    console.log(`${nom}.geojson : ${collection.features.length} objets, ${(texte.length / 1e3).toFixed(0)} ko`);
  }
};

// La mer est découpée en carreaux de 15° : d'un seul tenant, avec ses milliers d'îles, MapLibre la remplirait mal.
// traitDeCote (src/carte/lignes.js) retire ces coutures : garder le même pas.
const PAS = 15;
const terres = (await mapshaper.applyCommands(`-i "${brut("ne_10m_land")}" name=terres -filter-fields -simplify interval=1700 keep-shapes -clean`
  + ` -filter-islands min-area=25km2 -dissolve -o precision=0.001 terres.geojson`))["terres.geojson"];
const carreaux = [];
for (let x = -180; x < 180; x += PAS) for (let y = -90; y < 90; y += PAS) {
  carreaux.push({ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [[[x, y], [x + PAS, y], [x + PAS, y + PAS], [x, y + PAS], [x, y]]] } });
}
const mers = JSON.parse((await mapshaper.applyCommands("-i carreaux.json name=oceans -erase terres.geojson -explode -o precision=0.001 oceans.geojson",
  { "carreaux.json": JSON.stringify({ type: "FeatureCollection", features: carreaux }), "terres.geojson": terres }))["oceans.geojson"].toString());
const features = (mers.features ?? mers.geometries.map((geometry) => ({ geometry }))).map(({ geometry }) => ({ type: "Feature", properties: {}, geometry }));
await writeFile(sortie("oceans"), JSON.stringify({ type: "FeatureCollection", features }), "utf8");
console.log(`oceans.geojson : ${features.length} objets`);
await lancer(`-i "${brut("ne_50m_glaciated_areas")}" "${brut("ne_50m_antarctic_ice_shelves_polys")}" combine-files -merge-layers force`
  + ` -filter-fields -simplify interval=4000 -filter-islands min-area=2500km2 -dissolve2 -o precision=0.01 glaces.geojson`, ["glaces"]);
