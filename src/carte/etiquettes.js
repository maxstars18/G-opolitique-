// Noms des pays sur la carte : un point par pays (précalculé dans frontieres.geojson), le nom de l'époque et une classe
// d'importance ; MapLibre les place et évite les chevauchements.
import { geoArea, geoCentroid, geoContains } from "d3";
import { nomA } from "../monde/etat.js";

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

// Classe d'un nom de pays selon la surface du tracé (en stéradians) : 1 se lit de loin, 4 seulement de près.
// Les seuils de zoom de chaque classe sont dans le style de la carte (couches.js).
export function classePays(surface) {
  if (surface >= 0.02) return 1;
  if (surface >= 0.004) return 2;
  if (surface >= 0.0006) return 3;
  return 4;
}

// Les noms des pays présents une année donnée, pour la couche des noms de MapLibre : le nom de l'époque, la classe,
// et l'ordre de placement (les plus grands pays sont placés en premier quand deux noms se chevauchent).
export function etiquettesPays(presents, noms, annee) {
  return {
    type: "FeatureCollection",
    features: presents.map(({ feature: f, point, surface }) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: point },
      properties: { nom: nomA(noms, f.properties, annee), classe: classePays(surface), ordre: -surface },
    })),
  };
}

// Le zoom auquel voler pour voir un pays en entier : un grand pays de loin, un petit de près (bornes 1,6 et 6).
export function zoomPourSurface(surface) {
  const zoom = 1.5 + Math.log(0.01 / surface) / Math.log(4) + 1.6;
  return Math.min(6, Math.max(1.6, zoom));
}
