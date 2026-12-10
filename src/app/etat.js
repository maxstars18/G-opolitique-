// L'état central de l'appli : on le lit, on le modifie par morceaux, et les abonnés sont prévenus
// avec le nouvel état et l'ancien.
export function creerEtat(initial) {
  let etat = { ...initial };
  const abonnes = new Set();
  return {
    lire: () => etat,
    modifier(partiel) {
      const ancien = etat;
      etat = { ...etat, ...partiel };
      for (const abonne of abonnes) abonne(etat, ancien);
    },
    abonner(abonne) {
      abonnes.add(abonne);
      return () => abonnes.delete(abonne);
    },
  };
}
