// Mines de la base ouverte de Jasansky, Lieber, Giljum et Maus (« An open database on global coal and metal mine
// production », Scientific Data, 2023 ; Zenodo 10.5281/zenodo.7369478, CC BY 4.0) → points de la map. Fonctions pures,
// testées par tests/mineraux-mines.test.js ; le script scripts/preparer-mineraux.mjs les applique aux fichiers.
import { cidGem, libelleGem } from "../energie/pays.mjs";

// Métal principal retenu → minerai de la map et code de la production dans commodities.csv.
export const METAUX = {
  Gold: { minerai: "or", code: "Me.Au" },
  Copper: { minerai: "cuivre", code: "Me.Cu" },
  Iron: { minerai: "fer", code: "Me.Fe" },
  Nickel: { minerai: "nickel", code: "Me.Ni" },
};
// Les plus grosses mines de chaque métal sont dessinées à tous les zooms ; les autres de plus près.
const MINES_DE_RANG_1 = 40;

// La position d'un point GeoPackage (en-tête « GP », enveloppe facultative, puis WKB : point ou multipoint).
export function pointGeopackage(blob) {
  if (!blob) return null;
  const b = Buffer.from(blob);
  if (b.toString("ascii", 0, 2) !== "GP") return null;
  const drapeaux = b.readUInt8(3);
  if (drapeaux & 0b10000) return null; // géométrie vide
  const tailleEnveloppe = [0, 32, 48, 48, 64][(drapeaux >> 1) & 0b111] ?? 0;
  let p = 8 + tailleEnveloppe;
  const lireWkb = () => {
    if (p + 21 > b.length) return null; // géométrie tronquée
    const petit = b.readUInt8(p) === 1;
    const type = petit ? b.readUInt32LE(p + 1) : b.readUInt32BE(p + 1);
    const double = (o) => (petit ? b.readDoubleLE(o) : b.readDoubleBE(o));
    if (type % 1000 === 1) return [double(p + 5), double(p + 13)];
    if (type % 1000 === 4) {
      p += 9;
      return lireWkb();
    }
    return null;
  };
  return lireWkb();
}

const arrondi = (x) => Math.round(x * 1000) / 1000;
// Les formes du métal principal (cathodes, granulés, acier…) ne sont pas d'autres produits.
const FORMES_DU_METAL = {
  Copper: /cop+er/i, Gold: /gold|doré/i, Nickel: /nickel/i,
  Iron: /iron|steel|pellet|rebar|wire rod|billet|bar\b|angles|sinter|briquet/i,
};
// Autres produits : noms anglais de la base → français ; une forme raffinée prend le nom de sa substance.
const PRODUITS = [
  [/cop+er/i, "cuivre"], [/gold/i, "or"], [/silver/i, "argent"], [/zinc/i, "zinc"], [/lead/i, "plomb"], [/nickel/i, "nickel"],
  [/cobalt/i, "cobalt"], [/molybden/i, "molybdène"], [/iron/i, "minerai de fer"], [/uranium/i, "uranium"], [/platinum/i, "platine"],
  [/palladium/i, "palladium"], [/pgm/i, "platinoïdes"], [/diamond/i, "diamants"], [/mangan/i, "manganèse"], [/vanadium/i, "vanadium"],
  [/\btin\b/i, "étain"], [/ilmenite/i, "ilménite"], [/zi[rc]+on/i, "zircon"], [/rutile/i, "rutile"], [/monazite/i, "monazite"],
  [/antimony/i, "antimoine"], [/phosphate/i, "phosphate"], [/sulph?uric acid/i, "acide sulfurique"], [/leucoxene/i, "leucoxène"],
  [/chrom/i, "chrome"], [/pyrite/i, "pyrite"],
];
const autresProduits = (liste, principal) => [...new Set((liste ?? "")
  .split(/,\s*/)
  .map((s) => s.trim())
  .filter((s) => s && !(FORMES_DU_METAL[principal]?.test(s) ?? s.toLowerCase() === principal.toLowerCase()))
  .map((s) => PRODUITS.find(([motif]) => motif.test(s))?.[1])
  .filter(Boolean))]
  .join(", ");

// Les mines des métaux de METAUX : nom, pays (cid), minerai, production moyenne par an du métal principal (en tonnes,
// années connues ; deux lignes d'une même année s'additionnent), années couvertes, autres produits, et la taille du logo
// (racine de la production rapportée à la plus grosse mine du même métal, 0 sans chiffre).
// minerais : lignes de minerals.csv ; pour une mine de fer sans chiffre de métal (Me.Fe), le minerai de fer traité
// (O.Fe, « Ore processed ») en tient lieu.
export function minesEnGeoJSON({ installations, productions, minerais = [], table }) {
  const parMine = new Map();
  const ajouter = (cle, annee, valeur) => {
    const t = Number(valeur);
    if (valeur === "" || !Number.isFinite(t) || t <= 0) return;
    const annees = parMine.get(cle) ?? new Map();
    annees.set(Number(annee), (annees.get(Number(annee)) ?? 0) + t);
    parMine.set(cle, annees);
  };
  for (const l of productions) ajouter(`${l.facility_id}|${l.commodity}`, l.year, l.value_tonnes);
  for (const l of minerais) if (l.material === "O.Fe" && l.type === "Ore processed") ajouter(`${l.facility_id}|O.Fe`, l.year, l.value_tonnes);
  const elements = [];
  for (const m of installations) {
    const metal = METAUX[m.primary_commodity];
    if (!metal || !/\bmine\b/i.test(m.facility_type ?? "")) continue;
    const point = pointGeopackage(m.geom);
    if (!point) continue;
    if (!table.gem.has(m.country)) throw new Error(`pays de la base des mines absent de scripts/energie/pays.yaml : « ${m.country} »`);
    const cid = cidGem(table, m.country);
    const annees = parMine.get(`${m.facility_id}|${metal.code}`) ?? (metal.minerai === "fer" ? parMine.get(`${m.facility_id}|O.Fe`) : undefined);
    const liste = annees ? [...annees.keys()].sort((a, b) => a - b) : [];
    const moyenne = liste.length ? [...annees.values()].reduce((a, b) => a + b, 0) / liste.length : null;
    elements.push({
      point: [arrondi(point[0]), arrondi(point[1])],
      p: {
        id: m.facility_id, nom: m.facility_name, cid, ...(cid ? {} : { pays_nom: libelleGem(table, m.country) }),
        minerai: metal.minerai, production_t: moyenne === null ? undefined : Math.round(moyenne * 100) / 100,
        annees: liste.length ? (liste.length > 1 ? `${liste[0]}-${liste.at(-1)}` : String(liste[0])) : undefined,
        autres: autresProduits(m.commodities_products, m.primary_commodity) || undefined,
        exploitation: m.facility_equipment || undefined,
      },
    });
  }
  // Taille et rang, métal par métal.
  for (const { minerai } of Object.values(METAUX)) {
    const memes = elements.filter((e) => e.p.minerai === minerai);
    const max = Math.max(0, ...memes.map((e) => e.p.production_t ?? 0));
    const classees = memes.filter((e) => e.p.production_t).sort((a, b) => b.p.production_t - a.p.production_t);
    for (const e of memes) {
      e.p.taille = max && e.p.production_t ? Math.round(Math.sqrt(e.p.production_t / max) * 1000) / 1000 : 0;
      e.p.rang = classees.indexOf(e) > -1 && classees.indexOf(e) < MINES_DE_RANG_1 ? 1 : 2;
    }
  }
  return {
    type: "FeatureCollection",
    features: elements.map((e) => ({
      type: "Feature",
      properties: Object.fromEntries(Object.entries(e.p).filter(([k, v]) => k === "cid" || (v !== undefined && v !== null))),
      geometry: { type: "Point", coordinates: e.point },
    })),
  };
}
