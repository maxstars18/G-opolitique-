// Géométrie de la frise, sans dessin : échelle des années et marques des événements par rangée de fil.

export function echelleAnnees({ debut, fin, largeur, gauche, droite }) {
  const x0 = gauche;
  const x1 = largeur - droite;
  const parAn = (x1 - x0) / (fin - debut);
  return {
    x: (annee) => x0 + (annee - debut) * parAn,
    annee: (x) => Math.min(fin, Math.max(debut, Math.round(debut + (x - x0) / parAn))),
  };
}

// Une marque par couple (événement, fil cité) ; la rangée est la place du fil dans la liste des fils.
export function marquesEvenements(evenements, fils) {
  const rangeeDe = new Map(fils.map((f, i) => [f.id, i]));
  const marques = [];
  for (const e of evenements) {
    for (const fil of e.fils ?? []) {
      if (!rangeeDe.has(fil)) continue;
      marques.push({ id: e.id, fil, annee: e.annee, anneeFin: e.anneeFin ?? e.annee, rangee: rangeeDe.get(fil) });
    }
  }
  return marques;
}
