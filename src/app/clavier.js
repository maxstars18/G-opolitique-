// Les touches ne font quelque chose que dans un fil, et jamais quand on écrit dans un champ.
const ACTIONS = { ArrowRight: "suivant", ArrowLeft: "precedent", Escape: "quitter" };

export function actionDeTouche(touche, { dansChampTexte, filActif }) {
  if (dansChampTexte || !filActif) return null;
  return ACTIONS[touche] ?? null;
}
