// Production de minerais par pays et par année, d'après les tableaux de production mondiale des Mineral Commodity
// Summaries de l'USGS (domaine public) : un fichier mcsAAAA-<code>_world.csv par minerai et par édition, chaque édition
// donnant deux années (l'année passée et l'estimation de l'année en cours). Fonctions pures, testées par
// tests/mineraux-production.test.js.
import { lireCsv } from "../lib/csv.mjs";
import { cidGem } from "../energie/pays.mjs";

// Minerai de la map → code du fichier USGS et type de production retenu (la mine, pas la raffinerie).
export const MINERAIS_USGS = {
  lithium: { code: "lithi", matiere: /^lithium/i, type: /mine production/i },
  cobalt: { code: "cobal", matiere: /^cobalt/i, type: /mine production/i },
  nickel: { code: "nicke", matiere: /^nickel/i, type: /mine production/i },
  cuivre: { code: "coppe", matiere: /^copper/i, type: /mine production/i },
  "terres-rares": { code: "raree", matiere: /^rare earths/i, type: /mine production/i },
  graphite: { code: "graph", matiere: /^graphite/i, type: /mine production/i },
  fer: { code: "feore", matiere: /^iron ore/i, type: /usable ore/i },
  or: { code: "gold", matiere: /^gold/i, type: /mine production/i },
};
const UNITES = { t: 1, kt: 1000, mt: 1e6, "metric tons": 1, "thousand metric tons": 1000, "million metric tons": 1e6 };
// Espaces normalisées (espaces insécables de certains fichiers) et appel de note enlevé (« New Caledonia11 »).
const nomDePays = (nom) => nom.replace(/\s+/g, " ").trim().replace(/(?<=[a-z)])\d+$/i, "");
const PAS_UN_PAYS = /world total|other countries|^total/i;

// Un tableau de production mondiale → [{ pays, type, valeurs: { année: tonnes ou null } }] ; « W » (chiffre gardé
// secret), « — » ou vide → null. Deux formats : un fichier par minerai (mcsAAAA-…_world.csv, éditions 2023 et 2024 :
// unité dans le nom des colonnes, Prod_kt_2021) ou un fichier de toutes les matières (éditions 2025 et suivantes :
// colonnes COMMODITY et UNIT_MEAS, PROD_2023, « PROD_EST_ 2024 ») ou une ligne par chiffre (édition 2026 : Section,
// Commodity, Statistics_detail, Unit, Year, Value) ; matiere choisit alors la matière.
export function lignesMondiales(texte, matiere = null) {
  const lignes = lireCsv(texte);
  if ("Statistics_detail" in (lignes[0] ?? {})) return lignesEnLongueur(lignes, matiere);
  const tout = "COMMODITY" in (lignes[0] ?? {});
  const colonnes = Object.keys(lignes[0] ?? {})
    .map((nom) => ({ nom, m: (tout ? /^PROD_(?:EST_)?\s*(\d{4})$/i : /^Prod_(t|kt|Mt)_(?:est_)?(\d{4})$/i).exec(nom) }))
    .filter((c) => c.m);
  return lignes
    .filter((l) => !tout || !matiere || matiere.test(l.COMMODITY.trim()))
    .map((l) => {
      const unite = tout ? UNITES[(l.UNIT_MEAS ?? "").trim().toLowerCase()] : null;
      return {
        pays: nomDePays(tout ? l.COUNTRY : l.Country),
        type: tout ? l.TYPE : l.Type,
        valeurs: Object.fromEntries(colonnes.map(({ nom, m }) => {
          const brut = (l[nom] ?? "").replace(/,/g, "").trim();
          const facteur = tout ? unite : UNITES[m[1].toLowerCase()];
          const v = facteur && /^-?\d+(\.\d+)?$/.test(brut) ? Number(brut) * facteur : null;
          return [Number(tout ? m[1] : m[2]), v];
        })),
      };
    });
}

// Édition 2026 : une ligne par pays, matière, détail et année ; on garde la section « World … Production », sans les
// chiffres arrondis, regroupée par pays et par détail.
function lignesEnLongueur(lignes, matiere) {
  const groupes = new Map();
  for (const l of lignes) {
    if (matiere && !matiere.test((l.Commodity ?? "").trim())) continue;
    if (!/^world/i.test(l.Section ?? "") || l.Statistics !== "Production" || /rounded/i.test(l.Statistics_detail)) continue;
    const pays = nomDePays(l.Country);
    const cle = `${pays}|${l.Statistics_detail}`;
    const g = groupes.get(cle) ?? { pays, type: l.Statistics_detail, valeurs: {} };
    const brut = (l.Value ?? "").replace(/,/g, "").trim();
    const facteur = UNITES[(l.Unit ?? "").trim().toLowerCase()];
    g.valeurs[Number(l.Year)] = facteur && /^-?\d+(\.\d+)?$/.test(brut) ? Number(brut) * facteur : null;
    groupes.set(cle, g);
  }
  return [...groupes.values()];
}

// fichiers : [{ minerai, edition, texte }] → { minerai: { unite, debut, fin, valeurs: { cid: [tonnes ou null par année] } } }.
// Pour une même année, l'édition la plus récente l'emporte (l'USGS révise ses chiffres), sauf quand elle ne donne pas
// de chiffre (« W ») : le chiffre publié par l'édition précédente reste.
export function productionMinerais(fichiers, table) {
  const resultat = {};
  const parMinerai = new Map();
  for (const f of [...fichiers].sort((a, b) => a.edition - b.edition)) {
    const { type, matiere } = MINERAIS_USGS[f.minerai];
    const parCid = parMinerai.get(f.minerai) ?? new Map();
    for (const l of lignesMondiales(f.texte, matiere)) {
      if (PAS_UN_PAYS.test(l.pays) || !type.test(l.type ?? "")) continue;
      if (!table.gem.has(l.pays)) throw new Error(`pays de l'USGS absent de scripts/energie/pays.yaml : « ${l.pays} »`);
      const cid = cidGem(table, l.pays);
      if (!cid) continue;
      const annees = parCid.get(cid) ?? new Map();
      for (const [annee, v] of Object.entries(l.valeurs)) if (v !== null || !annees.has(Number(annee))) annees.set(Number(annee), v);
      parCid.set(cid, annees);
    }
    parMinerai.set(f.minerai, parCid);
  }
  for (const [minerai, parCid] of parMinerai) {
    const annees = [...parCid.values()].flatMap((m) => [...m.keys()]);
    if (!annees.length) continue;
    const debut = Math.min(...annees);
    const fin = Math.max(...annees);
    const valeurs = {};
    for (const [cid, m] of parCid) valeurs[cid] = Array.from({ length: fin - debut + 1 }, (_, i) => m.get(debut + i) ?? null);
    resultat[minerai] = { unite: "tonnes par an", debut, fin, valeurs };
  }
  return resultat;
}
