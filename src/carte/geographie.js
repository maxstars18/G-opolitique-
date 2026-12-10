// Couches géographiques de la map (Natural Earth) : classes d'affichage selon l'importance, et index des lieux
// pour la recherche. Utilisé par scripts/preparer-geographie.mjs, qui écrit public/donnees/geo/.

// Classe 1 : visible de loin ; 2 : à l'échelle d'un continent ; 3 : à l'échelle d'un pays (seuils dans couches.js).
export function classeVille({ capitale, rang }) {
  if (rang <= 1) return 1;
  if (capitale || rang <= 3) return 2;
  return 3;
}

export function classeMer({ nature, zmin }) {
  if (nature === "ocean") return 1;
  return zmin <= 3 ? 2 : 3;
}

export function classeRelief({ zmin }) {
  if (zmin <= 2.5) return 1;
  return zmin <= 4 ? 2 : 3;
}

const NATURE_RELIEF = { "Range/mtn": "montagnes", Desert: "désert", Plateau: "plateau" };
const NATURE_MER = {
  ocean: "océan", sea: "mer", gulf: "golfe", bay: "baie", strait: "détroit", channel: "bras de mer", sound: "détroit",
  fjord: "fjord", lagoon: "lagune", reef: "récif", river: "estuaire",
};
const ZOOM = { capitale: 6, ville: 6, fleuve: 5, lac: 6, montagnes: 5, désert: 4, plateau: 5, océan: 2, mer: 4 };

const longueur = (c) => c.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - c[i][0], p[1] - c[i][1]), 0);
const morceaux = (g) => (g.type === "MultiLineString" ? g.coordinates : [g.coordinates]);
// Centre du contour : moyenne des sommets de l'anneau extérieur, sans répéter le point de fermeture.
function centreContour(g) {
  const anneau = (g.type === "MultiPolygon" ? g.coordinates[0][0] : g.coordinates[0]).slice(0, -1);
  const somme = anneau.reduce(([x, y], p) => [x + p[0], y + p[1]], [0, 0]);
  return somme.map((v) => Math.round((v / anneau.length) * 1000) / 1000);
}

export function lieuxDepuisCouches(couches) {
  const lieux = [];
  const vus = new Set();
  const ajouter = (n, t, c, z) => {
    const cle = `${n}|${t}`;
    if (!n || vus.has(cle)) return;
    vus.add(cle);
    lieux.push({ n, t, c, z });
  };
  // La simplification peut laisser des objets sans géométrie : on les ignore.
  const points = (nom) => (couches[nom]?.features ?? []).filter((f) => f.geometry);

  for (const f of points("villes")) {
    const t = f.properties.capitale ? "capitale" : "ville";
    ajouter(f.properties.nom, t, f.geometry.coordinates, ZOOM[t]);
  }
  // Un fleuve est découpé en morceaux : on garde le plus long, et le sommet du milieu de ce morceau.
  const fleuves = new Map();
  for (const f of points("fleuves")) {
    const nom = f.properties.nom;
    if (!nom) continue;
    for (const c of morceaux(f.geometry)) {
      const l = longueur(c);
      if (!fleuves.has(nom) || l > fleuves.get(nom).l) fleuves.set(nom, { l, c });
    }
  }
  for (const [nom, { c }] of fleuves) ajouter(nom, "fleuve", c[Math.floor(c.length / 2)], ZOOM.fleuve);
  for (const f of points("lacs")) ajouter(f.properties.nom, "lac", centreContour(f.geometry), ZOOM.lac);
  for (const f of points("reliefs")) {
    const t = NATURE_RELIEF[f.properties.nature] ?? "relief";
    ajouter(f.properties.nom, t, f.geometry.coordinates, ZOOM[t] ?? 5);
  }
  for (const f of points("sommets")) {
    ajouter(f.properties.nom, `sommet, ${f.properties.alt} m`, f.geometry.coordinates, 7);
  }
  for (const f of points("mers")) {
    const t = NATURE_MER[f.properties.nature] ?? "mer";
    ajouter(f.properties.nom, t, f.geometry.coordinates, ZOOM[t] ?? 5);
  }
  for (const f of points("subdivisions-noms")) ajouter(f.properties.nom, "État ou province", f.geometry.coordinates, 5);
  return lieux;
}
