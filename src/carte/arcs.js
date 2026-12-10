// Arc de grand cercle entre deux points, aux longitudes « déroulées » : deux points voisins diffèrent toujours de
// moins de 180°, pour qu'un arc qui traverse l'antiméridien ne coupe pas toute la carte en travers.
import { geoInterpolate } from "d3";

export function arcGrandCercle(a, b, n = 64) {
  const interpoler = geoInterpolate(a, b);
  const points = [];
  for (let i = 0; i <= n; i++) {
    const p = i === 0 ? [...a] : i === n ? [...b] : interpoler(i / n);
    if (points.length > 0) {
      const precedente = points[points.length - 1][0];
      while (p[0] - precedente > 180) p[0] -= 360;
      while (p[0] - precedente < -180) p[0] += 360;
    }
    points.push(p);
  }
  return points;
}
