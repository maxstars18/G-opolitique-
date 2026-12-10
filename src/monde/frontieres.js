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
// communauté internationale : les tracés qu'ils créent sont écartés, et le tracé précédent du même pays reste
// valide jusqu'à aujourd'hui.
const NON_RECONNUS = [
  // Annexion de la Crimée par la Russie (2014), non reconnue (résolution 68/262 de l'Assemblée générale de l'ONU).
  { cid: "365", debut: 20140318 }, { cid: "369", debut: 20140318 },
  // Territoires occupés par Israël en 1967 (résolution 242 du Conseil de sécurité) : Israël garde ses lignes de 1949,
  // l'Égypte le Sinaï, la Syrie le Golan.
  { cid: "666", debut: 19670610 }, { cid: "666", debut: 19790526 },
  { cid: "651", debut: 19670610 }, { cid: "651", debut: 19790526 },
  { cid: "652", debut: 19670610 },
  // Sahara occidental (1975-1979), territoire non autonome selon l'ONU : le Maroc et la Mauritanie gardent leurs tracés.
  { cid: "600", debut: 19751114 }, { cid: "600", debut: 19790805 },
  { cid: "435", debut: 19751114 }, { cid: "435", debut: 19790805 },
  // Annexion du Timor oriental par l'Indonésie (1976-1999), non reconnue par l'ONU.
  { cid: "850", debut: 19760717 }, { cid: "850", debut: 20020520 },
  { cid: "860", debut: 20020520 },
];

// Territoires que CShapes fait disparaître dans l'un de ces changements, et qui restent à part jusqu'à aujourd'hui.
const PROLONGES = [
  { cid: "6511", debut: 19480514 }, // Gaza
  { cid: "6631", debut: 19480514 }, // Cisjordanie
  { cid: "609", debut: 19581010 }, // Sahara espagnol, puis Sahara occidental
  { cid: "860", debut: 18860101 }, // Timor portugais, puis Timor oriental
];

export function frontieresReconnues(entites) {
  const cle = (cid, date) => `${cid}|${date}`;
  const ecartees = new Set(NON_RECONNUS.map((n) => cle(n.cid, n.debut)));
  const prolonges = new Set(PROLONGES.map((n) => cle(n.cid, n.debut)));
  return entites
    .filter((e) => !ecartees.has(cle(e.properties.cid, e.properties.debut)))
    .map((e) => {
      const { cid, debut, fin } = e.properties;
      return ecartees.has(cle(cid, fin)) || prolonges.has(cle(cid, debut))
        ? { ...e, properties: { ...e.properties, fin: FIN_OUVERTE } }
        : e;
    });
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
