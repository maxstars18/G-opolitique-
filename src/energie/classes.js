// Classes de la couleur des pays selon leur production (cinq classes, de 0 à 4, d'après quatre seuils) : partagées par
// la préparation des données (scripts/energie/production.mjs) et par la map.

// 0 (production nulle ou sous le premier seuil) à 4 (au-dessus du dernier) ; null quand il n'y a pas de donnée.
export function classe(valeur, s) {
  if (typeof valeur !== "number" || !Number.isFinite(valeur)) return null;
  return s.filter((seuil) => valeur >= seuil).length;
}
