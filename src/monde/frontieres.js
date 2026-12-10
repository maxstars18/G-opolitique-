// Transformation d'un enregistrement de CShapes 2.0 en entité de public/donnees/frontieres.geojson.
// On lit les dates dans gwsyear/gwsmonth/gwsday et gweyear/gwemonth/gweday : les champs texte gwsdate et gwedate
// sont décalés d'une heure (« 31.12.1885 23:00:00 » pour le 1er janvier 1886).
// Le GeoJSON de CShapes ne donne ni le statut (colonie ou État) ni la puissance souveraine : statut et puissance
// restent vides ici, et les colonies viennent de contenu/monde/camps.yaml.

export const FIN_OUVERTE = 99991231;

export function dateEntiere(annee, mois, jour) {
  return annee * 10000 + mois * 100 + jour;
}

export function jourSuivant(aaaammjj) {
  const annee = Math.floor(aaaammjj / 10000);
  const mois = Math.floor(aaaammjj / 100) % 100;
  const jour = aaaammjj % 100;
  const d = new Date(Date.UTC(annee, mois - 1, jour + 1));
  return dateEntiere(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

// Changements de frontières de CShapes que la carte n'applique pas, parce qu'ils ne sont pas reconnus par la
// communauté internationale. Le tracé précédent des pays concernés reste valide jusqu'à aujourd'hui.
const NON_RECONNUS = [
  // Annexion de la Crimée par la Russie, non reconnue (résolution 68/262 de l'Assemblée générale de l'ONU, 27 mars 2014).
  { cid: "365", debut: 20140318 },
  { cid: "369", debut: 20140318 },
];

export function frontieresReconnues(entites) {
  const ecartees = (p) => NON_RECONNUS.some((n) => n.cid === p.cid && n.debut === p.debut);
  const coupures = new Set(NON_RECONNUS.map((n) => `${n.cid}|${n.debut}`));
  return entites
    .filter((e) => !ecartees(e.properties))
    .map((e) => (coupures.has(`${e.properties.cid}|${e.properties.fin}`)
      ? { ...e, properties: { ...e.properties, fin: FIN_OUVERTE } }
      : e));
}

// « fin » est exclusive : le lendemain du dernier jour de validité. Un tracé encore valide au dernier jour
// du jeu de données est prolongé jusqu'à aujourd'hui.
export function versEntite(enregistrement, { finJeu }) {
  const p = enregistrement.properties;
  const dernierJour = dateEntiere(p.gweyear, p.gwemonth, p.gweday);
  return {
    type: "Feature",
    properties: {
      cid: String(p.gwcode),
      nom_en: p.cntry_name,
      debut: dateEntiere(p.gwsyear, p.gwsmonth, p.gwsday),
      fin: dernierJour >= finJeu ? FIN_OUVERTE : jourSuivant(dernierJour),
      statut: null,
      puissance: null,
      cap_lon: p.caplong ?? null,
      cap_lat: p.caplat ?? null,
    },
    geometry: enregistrement.geometry,
  };
}
