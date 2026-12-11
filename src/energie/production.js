// La couleur des pays selon leur production d'énergie : lecture de public/donnees/energie/production.json (EIA,
// préparé par scripts/preparer-energie.mjs) pour une année, et textes lisibles des volumes.
import { classe } from "./classes.js";

export const ENERGIES_DE_LA_MAP = {
  petrole: { titre: "Production de pétrole", detail: "brut et condensats" },
  gaz: { titre: "Production de gaz", detail: "gaz naturel sec" },
  charbon: { titre: "Production de charbon", detail: "houille et lignite" },
};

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
