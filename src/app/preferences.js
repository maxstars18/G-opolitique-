// Réglages de la map gardés d'une visite à l'autre dans le navigateur (localStorage) : la vue, les couleurs des pays,
// les couches affichées et l'année. Une valeur abîmée ou inconnue est ignorée au profit du réglage par défaut.
const CLE = "la-map:preferences";

export const PREFERENCES_PAR_DEFAUT = Object.freeze({
  projection: "globe",
  couleurs: "atlas",
  annee: null,
  periodeProduction: "moyenne",
  couches: Object.freeze({
    relief: true,
    fondsMarins: true,
    quadrillage: true,
    hydrographie: true,
    reliefsNoms: true,
    mers: true,
    villes: true,
    subdivisions: true,
    frontieresActuelles: false,
    evenements: false,
    gisements: false,
    detroits: false,
    mines: false,
  }),
});

const VALEURS = { projection: ["globe", "plan"], couleurs: ["atlas", "physique", "camps", "aucune", "petrole", "gaz", "charbon", "lithium", "cobalt", "nickel", "cuivre", "terres-rares", "graphite", "fer", "or"], periodeProduction: ["moyenne", "annee"] };

export function lirePreferences(stockage) {
  let brut = {};
  try {
    brut = JSON.parse(stockage?.getItem(CLE) ?? "{}") ?? {};
  } catch {
    brut = {};
  }
  const p = { ...PREFERENCES_PAR_DEFAUT, couches: { ...PREFERENCES_PAR_DEFAUT.couches } };
  for (const [cle, permises] of Object.entries(VALEURS)) if (permises.includes(brut[cle])) p[cle] = brut[cle];
  if (Number.isInteger(brut.annee)) p.annee = brut.annee;
  for (const cle of Object.keys(p.couches)) if (typeof brut.couches?.[cle] === "boolean") p.couches[cle] = brut.couches[cle];
  return p;
}

export function ecrirePreferences(stockage, preferences) {
  try {
    stockage?.setItem(CLE, JSON.stringify(preferences));
  } catch {
    // Stockage plein ou interdit : la map marche sans.
  }
}
