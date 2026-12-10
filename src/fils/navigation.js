// Navigation dans un fil, sans DOM : chaque fonction prend l'état de l'appli et en rend un nouveau.
// État : { annee, selection, filActif, vue: "etape" | "ensemble" | "bilan", couleurs, lecture }.
import { geoDistance } from "d3";

export const anneeAffichee = (evenement) => evenement.focus ?? evenement.annee;

export function sequenceDuFil(fil, parId) {
  return (fil?.etapes ?? []).map((id) => parId.get(id)).filter(Boolean);
}

const filDe = (contenu, id) => contenu.fils.find((f) => f.id === id);
const parIdDe = (contenu) => new Map(contenu.evenements.map((e) => [e.id, e]));

export function ouvrirFil(etat, fil) {
  return { ...etat, filActif: fil.id, vue: "ensemble", selection: null, annee: fil.debut, lecture: false };
}

export function quitterFil(etat) {
  return { ...etat, filActif: null, vue: "etape", selection: null };
}

// Vue d'ensemble → étapes dans l'ordre du fil → bilan, et retour.
export function pas(etat, direction, contenu) {
  const fil = etat.filActif ? filDe(contenu, etat.filActif) : null;
  if (!fil) return etat;
  const sequence = sequenceDuFil(fil, parIdDe(contenu));
  if (sequence.length === 0) return etat;
  const etape = (e) => ({ ...etat, vue: "etape", selection: e.id, annee: anneeAffichee(e) });
  if (etat.vue === "ensemble") return direction > 0 ? etape(sequence[0]) : etat;
  if (etat.vue === "bilan") return direction < 0 ? etape(sequence[sequence.length - 1]) : etat;
  const suivant = sequence.findIndex((e) => e.id === etat.selection) + direction;
  if (suivant < 0) return ouvrirFil(etat, fil);
  if (suivant >= sequence.length) return { ...etat, vue: "bilan", selection: null, annee: fil.fin };
  return etape(sequence[suivant]);
}

// Choisir un événement : on reste dans le fil s'il en est une étape, sinon on en sort.
export function selectionner(etat, id, contenu) {
  const evenement = parIdDe(contenu).get(id);
  if (!evenement) return etat;
  const fil = etat.filActif ? filDe(contenu, etat.filActif) : null;
  const filActif = fil && fil.etapes.includes(id) ? fil.id : null;
  return { ...etat, filActif, vue: "etape", selection: id, annee: anneeAffichee(evenement), lecture: false };
}

export function filsEnCours(fils, annee) {
  return fils.filter((f) => f.debut <= annee && annee <= f.fin);
}

// Un fil qui fait le tour du monde se voit en entier ; un fil régional rapproche la vue.
export function zoomDuFil(sequence) {
  let ecart = 0;
  for (let i = 0; i < sequence.length; i++) {
    for (let j = i + 1; j < sequence.length; j++) {
      ecart = Math.max(ecart, geoDistance([sequence[i].lon, sequence[i].lat], [sequence[j].lon, sequence[j].lat]));
    }
  }
  if (ecart === 0) return 4.5;
  return Math.min(4.5, Math.max(1.6, 1.6 + Math.log2(1.6 / ecart)));
}

// Le centre de la vue d'ensemble d'un fil : la moyenne des longitudes prise sur le cercle, et la latitude moyenne
// bornée. Le barycentre sphérique d'un fil mondial tomberait près d'un pôle.
export function centreDuFil(sequence) {
  const radian = Math.PI / 180;
  let sinus = 0;
  let cosinus = 0;
  let latitude = 0;
  for (const e of sequence) {
    sinus += Math.sin(e.lon * radian);
    cosinus += Math.cos(e.lon * radian);
    latitude += e.lat;
  }
  return [Math.atan2(sinus, cosinus) / radian, Math.min(50, Math.max(-40, latitude / sequence.length))];
}
