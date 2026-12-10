// L'état du monde à une année donnée : la carte montre le monde au 31 décembre de cette année.
// Les périodes des tables camps.yaml et noms.yaml sont en années incluses ; « fin » absente = jusqu'à aujourd'hui.

export function dateCarte(annee) {
  return annee * 10000 + 1231;
}

// Un tracé de frontières est visible si sa validité couvre le 31 décembre de l'année.
export function filtreFrontieres(annee) {
  const d = dateCarte(annee);
  return ["all", ["<=", ["get", "debut"], d], [">", ["get", "fin"], d]];
}

const couvre = (periode, annee) => (periode.debut ?? -Infinity) <= annee && annee <= (periode.fin ?? Infinity);

const NOTES = {
  otan: (p) => `Membre de l'OTAN depuis ${p.debut}`,
  allie: () => "Allié des États-Unis par traité",
  communiste: () => "Régime communiste",
};

export function nomA(noms, proprietes, annee) {
  const periode = (noms[proprietes.cid] ?? []).find((p) => couvre(p, annee));
  return periode ? periode.nom : proprietes.nom_en;
}

// La note d'une colonie nomme sa puissance quand noms.yaml la connaît.
function noteColonie(puissance, annee, noms) {
  const nom = puissance && noms[puissance] ? nomA(noms, { cid: puissance, nom_en: null }, annee) : null;
  return nom ? `Colonie : ${nom}` : "Colonie";
}

// « independance » (une année) s'ajoute à la note d'une colonie : « Colonie : France · indépendance en 1960 ».
const avecIndependance = (note, periode) =>
  periode.independance ? `${note} · indépendance en ${periode.independance}` : note;

export function campA(camps, proprietes, annee, noms = {}) {
  if (proprietes.statut === "dependance") {
    return { camp: "colonie", note: noteColonie(proprietes.puissance, annee, noms) };
  }
  const periode = (camps[proprietes.cid] ?? []).find((p) => couvre(p, annee));
  if (!periode) return { camp: null, note: null };
  if (periode.camp === "colonie") {
    return { camp: "colonie", note: avecIndependance(periode.note ?? noteColonie(periode.puissance, annee, noms), periode) };
  }
  return { camp: periode.camp, note: periode.note ?? NOTES[periode.camp]?.(periode) ?? null };
}
