// Placement des noms sur la carte, sans MapLibre : un point par pays, la visibilité sur le globe, et l'évitement
// des chevauchements (les noms les plus prioritaires d'abord).
import { geoArea, geoCentroid, geoContains, geoDistance } from "d3";

// d3 attend les anneaux extérieurs dans le sens des aiguilles d'une montre ; un polygone dans l'autre sens couvrirait
// tout le reste de la sphère. On le retourne quand sa surface dépasse une demi-sphère.
function oriente(polygone) {
  if (geoArea(polygone) <= 2 * Math.PI) return polygone;
  return { type: "Polygon", coordinates: polygone.coordinates.map((anneau) => [...anneau].reverse()) };
}

// Le centre du plus grand morceau du pays ; la capitale si ce centre tombe hors du pays.
export function pointEtiquette(feature) {
  const g = feature.geometry;
  const morceaux = (g.type === "MultiPolygon" ? g.coordinates : [g.coordinates]).map((c) => oriente({ type: "Polygon", coordinates: c }));
  let plusGrand = morceaux[0];
  for (const m of morceaux) if (geoArea(m) > geoArea(plusGrand)) plusGrand = m;
  const centre = geoCentroid(plusGrand);
  if (geoContains(plusGrand, centre)) return centre;
  const { cap_lon: lon, cap_lat: lat } = feature.properties ?? {};
  return lon != null && lat != null ? [lon, lat] : centre;
}

export function surfaceDe(feature) {
  const g = feature.geometry;
  const morceaux = g.type === "MultiPolygon" ? g.coordinates : [g.coordinates];
  return morceaux.reduce((somme, c) => somme + geoArea(oriente({ type: "Polygon", coordinates: c })), 0);
}

// Le point et la surface d'un tracé : précalculés par scripts/preparer-frontieres.mjs (lab_lon, lab_lat, surface),
// sinon calculés ici.
export function donneesEtiquette(feature) {
  const p = feature.properties ?? {};
  if (p.lab_lon != null && p.lab_lat != null && p.surface != null) return { point: [p.lab_lon, p.lab_lat], surface: p.surface };
  return { point: pointEtiquette(feature), surface: surfaceDe(feature) };
}

// Un point est visible s'il est sur la face du globe tournée vers nous, avec une petite marge avant l'horizon.
export function visibleSurGlobe(point, centre, marge = 0.03) {
  return geoDistance(point, centre) < Math.PI / 2 - marge;
}

// Garde les noms qui ne se chevauchent pas, les plus prioritaires d'abord. mesurer(texte) donne la largeur en pixels.
export function placerEtiquettes(candidats, mesurer, hauteur, marge = 4) {
  const places = [];
  const boites = [];
  for (const c of [...candidats].sort((a, b) => b.priorite - a.priorite)) {
    const largeur = mesurer(c.texte);
    const boite = { x0: c.x - largeur / 2 - marge, x1: c.x + largeur / 2 + marge, y0: c.y - hauteur / 2, y1: c.y + hauteur / 2 };
    if (boites.some((b) => boite.x0 < b.x1 && b.x0 < boite.x1 && boite.y0 < b.y1 && b.y0 < boite.y1)) continue;
    boites.push(boite);
    places.push(c);
  }
  return places;
}
