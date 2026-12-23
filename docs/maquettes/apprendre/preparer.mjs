// Prépare donnees.json pour la maquette « apprendre » : tracés très simplifiés, camps, noms, indépendances, pétrole,
// détroits. Tout vient des données déjà vérifiées de la map. Lancer « npm run contenu » avant.
import fs from "node:fs";
import mapshaper from "mapshaper";
import { geoArea } from "d3-geo";
import { campA, nomA, dateCarte } from "../../../src/monde/etat.js";
const lire = (f) => JSON.parse(fs.readFileSync(new URL(`../../../public/donnees/${f}`, import.meta.url)));
const contenu = lire("contenu.json");
const brut = lire("frontieres.geojson");
const sortie = await mapshaper.applyCommands("-i f.json -simplify 9% keep-shapes -o f.json format=geojson precision=0.05", { "f.json": JSON.stringify(brut) });
const vu = JSON.parse(sortie["f.json"]).features.filter((f) => f.geometry && f.properties.debut <= 20191231);
const camp = (p, a) => (p.debut <= dateCarte(a) && p.fin > dateCarte(a) ? campA(contenu.camps, p, a, contenu.noms) : null);
const estAfrique = (cid) => (+cid >= 400 && +cid <= 626) || ["651", "5200"].includes(cid);
const puissanceEn = (cid, a) => (contenu.camps[cid] ?? []).find((p) => (p.debut ?? 0) <= a && a <= (p.fin ?? 9999))?.puissance;
const traces = vu.map((f) => {
  const p = f.properties;
  // d3 attend l'extérieur dans le sens des aiguilles d'une montre.
  const polys = (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates).map((poly) =>
    poly.map((r, i) => ((geoArea({ type: "Polygon", coordinates: [r] }) > 2 * Math.PI) === (i === 0) ? [...r].reverse() : r)));
  const t = { c: p.cid, d: p.debut, f: p.fin, g: polys };
  for (const a of [1945, 1962]) { const k = camp(p, a); if (k?.camp) t[`k${a}`] = k.camp; }
  if (estAfrique(p.cid)) t.af = 1;
  return t;
});
// Afrique, année par année : statut (« puissance » ou libre) et nom.
const afrique = {};
for (let a = 1945; a <= 2019; a++) for (const f of vu) {
  const p = f.properties, k = estAfrique(p.cid) && camp(p, a);
  if (!k) continue;
  const l = (afrique[p.cid] ??= []), n = nomA(contenu.noms, p, a), s = k.camp === "colonie" ? puissanceEn(p.cid, a) ?? "?" : "";
  if (!l.length || l.at(-1)[1] !== n || l.at(-1)[2] !== s) l.push([a, n, s]);
}
// Les dix premiers producteurs de pétrole de la dernière année complète, et leur part du total.
const pet = lire("energie/production.json").petrole, an = 2024 - pet.debut;
const rang = Object.entries(pet.valeurs).map(([c, v]) => [c, v[an] ?? 0]).sort((x, y) => y[1] - x[1]);
const somme = (l) => l.reduce((t, [, v]) => t + v, 0);
const petrole = { annee: 2024, cids: rang.slice(0, 10).map(([c]) => c), part: Math.round(100 * somme(rang.slice(0, 10)) / somme(rang)) };
const detroits = contenu.detroits.map(({ nom, lon, lat }) => ({ nom, lon, lat }));
fs.writeFileSync(new URL("donnees.json", import.meta.url), JSON.stringify({ traces, afrique, petrole, detroits }));
console.log(JSON.stringify(petrole), detroits.map((d) => d.nom).join(", "), Object.values(afrique).filter((l) => l.some((e) => e[2] === "?")).map((l) => l[0][1]));
