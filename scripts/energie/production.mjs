// Production de pétrole, de gaz et de charbon par pays et par année, d'après l'EIA (U.S. Energy Information
// Administration, International Energy Statistics, domaine public) : fichier INTL.txt de l'archive INTL.zip, une série
// JSON par ligne. Fonctions pures, testées par tests/energie-production.test.js.
import { cidEia } from "./pays.mjs";
export { classe } from "../../src/energie/classes.js";

// Les trois séries retenues : brut et condensats (milliers de barils par jour), gaz sec (milliards de m³),
// charbon (milliers de tonnes). Seuils des cinq classes de couleur, ronds et fixes pour toutes les années, choisis
// pour faire ressortir les géants : plus de 5 millions de barils par jour, de 200 milliards de m³, de 500 millions de t.
export const ENERGIES = {
  petrole: { serie: "57-1", unite: "TBPD", libelle: "milliers de barils par jour", decimales: 1, seuils: [10, 100, 1000, 5000] },
  gaz: { serie: "26-1", unite: "BCM", libelle: "milliards de mètres cubes par an", decimales: 2, seuils: [1, 10, 50, 200] },
  charbon: { serie: "7-1", unite: "MT", libelle: "milliers de tonnes par an", decimales: 0, seuils: [1000, 10000, 100000, 500000] },
};
const PAR_SERIE = new Map(Object.entries(ENERGIES).map(([energie, e]) => [`${e.serie}|${e.unite}`, energie]));
const MOTIF = /^\{"series_id":"INTL\.(\d+-\d+)-([A-Z0-9]+)-([A-Z]+)\.A"/;

// Une ligne d'INTL.txt → { energie, code, data } pour les trois séries retenues, sinon null. Les régions des
// perspectives de l'EIA (« WP27 », qui recopie les États-Unis) et les regroupements de pays sont laissés.
export function serieUtile(ligne) {
  const m = MOTIF.exec(ligne);
  if (!m) return null;
  const energie = PAR_SERIE.get(`${m[1]}|${m[3]}`);
  if (!energie) return null;
  const serie = JSON.parse(ligne);
  if (serie.geography !== m[2]) return null;
  return { energie, code: m[2], data: serie.data };
}

const nombre = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);

// Les séries → { petrole, gaz, charbon }, chacune { unite, debut, fin, seuils, valeurs: { cid: [valeur ou null par
// année, depuis debut] } }. « -- », « NA », « ie » (estimation insuffisante) deviennent null. Un pays de la table qui
// ne produit rien garde ses zéros (« aucune production », pas « pas de donnée ») ; un code absent de la table est laissé
// s'il ne produit rien, et arrête la préparation s'il produit.
export function productionParCid(series, table) {
  const resultat = {};
  for (const [energie, e] of Object.entries(ENERGIES)) {
    const retenues = [];
    for (const s of series.filter((x) => x.energie === energie)) {
      if (table.ignores.has(s.code)) continue;
      if (!table.eia.has(s.code)) {
        if (!s.data.some(([, v]) => nombre(v) > 0)) continue;
        throw new Error(`code de l'EIA absent de scripts/energie/pays.yaml : ${s.code}`);
      }
      retenues.push(s);
    }
    const annees = retenues.flatMap((s) => s.data.map(([a]) => Number(a)));
    if (annees.length === 0) continue;
    const debut = Math.min(...annees);
    const fin = Math.max(...annees);
    const valeurs = {};
    for (const s of retenues) {
      for (const [a, v] of s.data) {
        const annee = Number(a);
        const cid = cidEia(table, s.code, annee);
        if (!cid) continue;
        valeurs[cid] ??= Array(fin - debut + 1).fill(null);
        const x = nombre(v);
        if (x !== null) valeurs[cid][annee - debut] = Number(x.toFixed(e.decimales));
      }
    }
    resultat[energie] = { unite: e.libelle, debut, fin, seuils: e.seuils, valeurs };
  }
  return resultat;
}
