// La couleur des pays selon leur production d'énergie : lecture de public/donnees/energie/production.json (EIA,
// préparé par scripts/preparer-energie.mjs) pour une année, et textes lisibles des volumes.
import { classe } from "./classes.js";

export const ENERGIES_DE_LA_MAP = {
  petrole: { titre: "Production de pétrole", detail: "brut et condensats", unite: "barils par jour", famille: "energie" },
  gaz: { titre: "Production de gaz", detail: "gaz naturel sec", unite: "m³ par an", famille: "energie" },
  charbon: { titre: "Production de charbon", detail: "houille et lignite", unite: "tonnes par an", famille: "energie" },
};

// Les minerais (USGS, production minière par pays ; public/donnees/mineraux/production.json, en tonnes par an).
const minerai = (titre, detail) => ({ titre, detail, unite: "tonnes par an", famille: "mineraux" });
export const MINERAIS_DE_LA_MAP = {
  lithium: minerai("Production de lithium", "contenu en lithium"),
  cobalt: minerai("Production de cobalt", "contenu en cobalt"),
  nickel: minerai("Production de nickel", "contenu en nickel"),
  cuivre: minerai("Production de cuivre", "contenu en cuivre"),
  "terres-rares": minerai("Production de terres rares", "en oxydes de terres rares"),
  graphite: minerai("Production de graphite", "graphite naturel"),
  fer: minerai("Production de minerai de fer", "minerai utilisable"),
  or: minerai("Production d'or", "contenu en or"),
};
// Toutes les ressources qu'on peut choisir dans « Couleur des pays ».
export const RESSOURCES = { ...ENERGIES_DE_LA_MAP, ...MINERAIS_DE_LA_MAP };

// La valeur d'un pays pour une année, ou null (année hors des données, pays absent, pas de donnée).
export function valeurA(production, energie, cid, annee) {
  const e = production?.[energie];
  if (!e) return null;
  const v = e.valeurs[cid]?.[annee - e.debut];
  return typeof v === "number" ? v : null;
}

// cid → classe de couleur (0 à 4) ou null, pour tous les pays de l'énergie.
export function classesA(production, energie, annee) {
  const e = production?.[energie];
  const classes = new Map();
  if (!e) return classes;
  for (const cid of Object.keys(e.valeurs)) classes.set(cid, classe(valeurA(production, energie, cid, annee), e.seuils));
  return classes;
}

const fr = (n, decimales = 0) => n.toLocaleString("fr-FR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
// « 1,5 million », « 2 millions » : le pluriel commence à deux, sur le nombre tel qu'il s'écrit.
const grand = (n, decimales, singulier, pluriel) => `${fr(n, decimales)} ${Number(n.toFixed(decimales)) >= 2 ? pluriel : singulier}`;

// Un volume de production en français : pétrole en milliers de barils par jour, gaz en milliards de m³ par an,
// charbon en milliers de tonnes par an (unités du fichier préparé).
export function texteProduction(energie, valeur) {
  if (valeur === null || valeur === undefined) return "pas de donnée";
  if (valeur === 0) return "aucune production";
  if (MINERAIS_DE_LA_MAP[energie]) {
    if (valeur >= 1e6) return `${grand(valeur / 1e6, valeur >= 1e8 ? 0 : 1, "million", "millions")} de tonnes par an`;
    return `${fr(valeur >= 1000 ? Math.round(valeur / 100) * 100 : Math.round(valeur))} tonnes par an`;
  }
  if (energie === "petrole") {
    if (valeur >= 1000) return `${grand(valeur / 1000, 1, "million", "millions")} de barils par jour`;
    if (valeur >= 1) return `${fr(Math.round(valeur) * 1000)} barils par jour`;
    return `moins de ${fr(1000)} barils par jour`;
  }
  if (energie === "gaz") {
    if (valeur >= 1) return `${grand(valeur, valeur >= 100 ? 0 : 1, "milliard", "milliards")} de m³ par an`;
    if (valeur >= 0.001) return `${fr(Math.round(valeur * 1000))} millions de m³ par an`;
    return "moins d'un million de m³ par an";
  }
  if (valeur >= 1000) return `${grand(valeur / 1000, valeur >= 100000 ? 0 : 1, "million", "millions")} de tonnes par an`;
  if (valeur >= 1) return `${fr(Math.round(valeur) * 1000)} tonnes par an`;
  return `moins de ${fr(1000)} tonnes par an`;
}

// Un seuil en mots : le nombre et, au-delà du million (ou du milliard de m³ pour le gaz), le mot qui le porte.
function enMots(energie, v) {
  if (energie === "gaz") return v >= 1 ? { n: fr(v), grand: v >= 2 ? "milliards" : "milliard" } : { n: fr(v * 1000), grand: "millions" };
  const unites = v * 1000; // barils par jour, ou tonnes par an
  if (unites >= 1e6) return { n: fr(unites / 1e6), grand: unites >= 2e6 ? "millions" : "million" };
  return { n: fr(unites), grand: "" };
}

// Les cinq classes de la légende, en mots (l'unité est dite à part : ENERGIES_DE_LA_MAP[energie].unite).
export function libellesClasses(energie, seuils) {
  const mots = seuils.map((v) => enMots(energie, v));
  const ecrire = (m) => (m.grand ? `${m.n} ${m.grand}` : m.n);
  const moins = (m) => (m.n === "1" && m.grand ? `moins d'un ${m.grand}` : `moins de ${ecrire(m)}`);
  const memeMot = (a, b) => a.grand && b.grand && a.grand.replace(/s$/, "") === b.grand.replace(/s$/, "");
  const entre = (a, b) => (memeMot(a, b) ? `${a.n} à ${ecrire(b)}` : `${ecrire(a)} à ${ecrire(b)}`);
  return [moins(mots[0]), entre(mots[0], mots[1]), entre(mots[1], mots[2]), entre(mots[2], mots[3]), `plus de ${ecrire(mots[3])}`];
}

// ---- Vue fixe : la moyenne annuelle des dernières années, pour voir d'un coup d'œil les plus gros producteurs ----
export const ANNEES_DE_LA_MOYENNE = 20;
// Classes de couleur par rang : 4 = les 5 premiers, 3 = du 6e au 10e, 2 = du 11e au 20e, 1 = les autres producteurs,
// 0 = production nulle.
export const RANGS_DES_CLASSES = [5, 10, 20];

// { debut, fin, valeurs: Map cid → moyenne annuelle (années connues seulement), classement: [{ cid, moyenne, rang }] }
// sur les ANNEES_DE_LA_MOYENNE dernières années des données ; un pays sans aucune donnée dans la fenêtre est absent.
export function moyennesRecentes(production, energie) {
  const e = production?.[energie];
  if (!e) return null;
  const fin = e.fin;
  const debut = Math.max(e.debut, fin - ANNEES_DE_LA_MOYENNE + 1);
  const valeurs = new Map();
  for (const [cid, serie] of Object.entries(e.valeurs)) {
    const connues = serie.slice(debut - e.debut, fin - e.debut + 1).filter((v) => typeof v === "number");
    if (connues.length) valeurs.set(cid, connues.reduce((a, b) => a + b, 0) / connues.length);
  }
  const classement = [...valeurs].filter(([, m]) => m > 0).sort((a, b) => b[1] - a[1]).map(([cid, moyenne], i) => ({ cid, moyenne, rang: i + 1 }));
  return { debut, fin, valeurs, classement };
}

// cid → classe de couleur selon le rang (voir RANGS_DES_CLASSES), à partir de valeurs (Map cid → valeur ou null).
function classesSelonRang(valeurs) {
  const classes = new Map();
  const classement = [...valeurs].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  for (const [cid, v] of valeurs) classes.set(cid, v === 0 ? 0 : null);
  classement.forEach(([cid], i) => {
    const rang = i + 1;
    classes.set(cid, rang <= RANGS_DES_CLASSES[0] ? 4 : rang <= RANGS_DES_CLASSES[1] ? 3 : rang <= RANGS_DES_CLASSES[2] ? 2 : 1);
  });
  return classes;
}

// cid → classe de couleur selon le rang dans la moyenne ; un pays sans donnée dans la fenêtre est absent.
export function classesMoyenne(production, energie) {
  const m = moyennesRecentes(production, energie);
  return m ? classesSelonRang(m.valeurs) : new Map();
}

// cid → classe de couleur selon le rang de l'année (minerais : pas de seuils fixes qui vaillent pour tous).
export function classesRangAnnee(production, energie, annee) {
  const e = production?.[energie];
  if (!e) return new Map();
  return classesSelonRang(new Map(Object.keys(e.valeurs).map((cid) => [cid, valeurA(production, energie, cid, annee)])));
}
