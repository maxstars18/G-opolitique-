// Lignes tirées des surfaces, dans le navigateur : les frontières terrestres (les côtés communs à deux pays présents en
// même temps), le trait de côte et le quadrillage des méridiens et parallèles.

const anneauxDe = (g) => (g.type === "Polygon" ? g.coordinates : g.type === "MultiPolygon" ? g.coordinates.flat() : []);
const memeEpoque = (a, b) => a.debut < b.fin && b.debut < a.fin;
const cle = (p, q) => {
  const a = `${p[0]},${p[1]}`;
  const b = `${q[0]},${q[1]}`;
  return a < b ? `${a}|${b}` : `${b}|${a}`;
};

// Aire signée d'un anneau (positive : sens inverse des aiguilles d'une montre).
function aireSignee(anneau) {
  let s = 0;
  for (let i = 1; i < anneau.length; i++) s += anneau[i - 1][0] * anneau[i][1] - anneau[i][0] * anneau[i - 1][1];
  return s;
}

// Pour chaque pays, ses frontières avec un voisin de la même époque. Les côtes n'en font pas partie : elles ont leur
// propre trait. Les lignes gardent le pays à leur droite : le liseré de couleur se décale toujours vers l'intérieur.
export function frontieresTerrestres(collection) {
  const cotes = new Map();
  collection.features.forEach((f, i) => {
    for (const anneau of anneauxDe(f.geometry)) {
      for (let k = 1; k < anneau.length; k++) {
        const c = cle(anneau[k - 1], anneau[k]);
        const liste = cotes.get(c);
        if (liste) liste.push(i);
        else cotes.set(c, [i]);
      }
    }
  });
  const features = [];
  collection.features.forEach((f, i) => {
    const commun = (p, q) => cotes.get(cle(p, q)).some((j) => j !== i && memeEpoque(f.properties, collection.features[j].properties));
    const lignes = [];
    const morceaux = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const polygone of morceaux) {
      polygone.forEach((brut, rang) => {
        // Contour extérieur dans le sens des aiguilles d'une montre, trous dans l'autre sens : le pays reste à droite.
        const horaire = aireSignee(brut) < 0;
        const anneau = horaire === (rang === 0) ? brut : [...brut].reverse();
        const premiers = lignes.length;
        let ligne = null;
        for (let k = 1; k < anneau.length; k++) {
          if (commun(anneau[k - 1], anneau[k])) {
            if (ligne) ligne.push(anneau[k]);
            else lignes.push(ligne = [anneau[k - 1], anneau[k]]);
          } else ligne = null;
        }
        // L'anneau commence au milieu d'une frontière : on recolle la fin au début.
        const premiere = lignes[premiers];
        const derniere = lignes.at(-1);
        if (premiere && ligne && derniere !== premiere && premiere[0][0] === derniere.at(-1)[0] && premiere[0][1] === derniere.at(-1)[1]) {
          lignes[premiers] = [...derniere, ...premiere.slice(1)];
          lignes.pop();
        }
      });
    }
    if (!lignes.length) return;
    const { cid, debut, fin, teinte } = f.properties;
    features.push({ type: "Feature", properties: { cid, debut, fin, teinte }, geometry: { type: "MultiLineString", coordinates: lignes } });
  });
  return { type: "FeatureCollection", features };
}

// Le bord de la mer, sans les coutures du fichier, découpé en carreaux de 15° (scripts/preparer-cotes.mjs).
export function traitDeCote(mers) {
  const couture = (p, q) => [0, 1].some((i) => p[i] === q[i] && p[i] % 15 === 0);
  const lignes = [];
  for (const f of mers.features) {
    for (const anneau of anneauxDe(f.geometry)) {
      let ligne = null;
      for (let k = 1; k < anneau.length; k++) {
        if (couture(anneau[k - 1], anneau[k])) ligne = null;
        else if (ligne) ligne.push(anneau[k]);
        else lignes.push(ligne = [anneau[k - 1], anneau[k]]);
      }
    }
  }
  return { type: "FeatureCollection", features: lignes.map((coordinates) => ({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates } })) };
}

// Méridiens et parallèles tous les 15°, et les lignes qui portent un nom.
const OBLIQUITE = 23.436;
export function quadrillage() {
  const suite = (de, a, pas) => Array.from({ length: Math.round((a - de) / pas) + 1 }, (_, i) => de + i * pas);
  const ligne = (coordinates, proprietes) => ({ type: "Feature", properties: proprietes, geometry: { type: "LineString", coordinates } });
  const parallele = (lat, proprietes) => ligne(suite(-180, 180, 3).map((lon) => [lon, lat]), proprietes);
  return {
    type: "FeatureCollection",
    features: [
      ...suite(-180, 165, 15).map((lon) => ligne(suite(-84, 84, 3).map((lat) => [lon, lat]), { nature: "grille" })),
      ...suite(-75, 75, 15).filter((lat) => lat !== 0).map((lat) => parallele(lat, { nature: "grille" })),
      parallele(0, { nature: "nommee", nom: "Équateur" }),
      parallele(OBLIQUITE, { nature: "nommee", nom: "Tropique du Cancer" }),
      parallele(-OBLIQUITE, { nature: "nommee", nom: "Tropique du Capricorne" }),
      parallele(90 - OBLIQUITE, { nature: "nommee", nom: "Cercle polaire arctique" }),
      parallele(OBLIQUITE - 90, { nature: "nommee", nom: "Cercle polaire antarctique" }),
    ],
  };
}
