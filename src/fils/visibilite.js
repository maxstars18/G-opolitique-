// Quels événements montrer sur le globe, et avec quelle opacité.
// Hors d'un fil : un événement est visible de son début à sa fin, puis s'estompe pendant quatre ans.
// Dans un fil : ses étapes, toutes, dans l'ordre du fil.
import { sequenceDuFil } from "./navigation.js";

const ESTOMPE = 4;

export function evenementsVisibles(evenements, etat, contenu) {
  if (etat.filActif) {
    const fil = contenu.fils.find((f) => f.id === etat.filActif);
    const parId = new Map(evenements.map((e) => [e.id, e]));
    return sequenceDuFil(fil, parId).map((evenement) => ({ evenement, opacite: 1 }));
  }
  const visibles = [];
  for (const evenement of evenements) {
    const fin = evenement.anneeFin ?? evenement.annee;
    if (etat.annee >= evenement.annee && etat.annee <= fin + ESTOMPE) {
      const opacite = etat.annee <= fin ? 1 : Math.max(0.25, 1 - (etat.annee - fin) / 5);
      visibles.push({ evenement, opacite });
    } else if (evenement.id === etat.selection && !etat.lecture) {
      visibles.push({ evenement, opacite: 1 });
    }
  }
  return visibles;
}
