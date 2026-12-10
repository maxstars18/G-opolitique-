// Dessin de la frise avec D3 : un axe des années et un curseur qu'on glisse ; quand les événements sont affichés, une
// rangée par fil avec ses événements.
import * as d3 from "d3";
import { echelleAnnees, marquesEvenements } from "./disposition.js";

const MARGES = { droite: 18, haut: 26, rangee: 26, bas: 10 };
// Place des noms de fils à gauche : rien sans fil, moins sur un écran étroit.
const gaucheDe = (largeur, avecFils) => (avecFils ? (largeur < 600 ? 100 : 176) : 16);

export function creerFrise(svgElement, { fils: filsDeDepart, evenements, debut = 1945, fin = new Date().getFullYear(), surAnnee, surEvenement, surFil }) {
  let fils = filsDeDepart;
  const svg = d3.select(svgElement).style("font-family", "var(--police-interface)").style("font-variant-numeric", "tabular-nums");
  let marques = marquesEvenements(evenements, filsDeDepart);
  const titreDe = Object.fromEntries(evenements.map((e) => [e.id, `${e.titre} · ${e.date}`]));
  let annee = debut;
  let selection = null;
  let filActif = null;
  let echelle = null;
  let curseur = null;

  function placerCurseur() {
    const x = echelle.x(annee);
    curseur.select(".frise-curseur-ligne").attr("x1", x).attr("x2", x);
    curseur.select(".frise-curseur-boite").attr("x", x - 19);
    curseur.select(".frise-curseur-texte").attr("x", x).text(annee);
  }

  function dessiner() {
    const largeur = Math.max(320, Math.round(svgElement.getBoundingClientRect().width || 800));
    const hauteur = MARGES.haut + fils.length * MARGES.rangee + MARGES.bas;
    svg.attr("viewBox", `0 0 ${largeur} ${hauteur}`).attr("height", hauteur);
    svg.selectAll("*").remove();
    const gauche = gaucheDe(largeur, fils.length > 0);
    echelle = echelleAnnees({ debut, fin, largeur, gauche, droite: MARGES.droite });

    // Toute la largeur utile sert à glisser l'année ; les marques et les noms de fil passent par-dessus.
    svg.append("rect")
      .attr("x", gauche - 8).attr("y", 0)
      .attr("width", Math.max(0, largeur - gauche - MARGES.droite + 16)).attr("height", hauteur)
      .attr("fill", "transparent").style("cursor", "ew-resize")
      .call(d3.drag().on("start drag", (ev) => surAnnee?.(echelle.annee(ev.x))));

    const axe = svg.append("g").style("pointer-events", "none");
    for (let a = Math.ceil(debut / 10) * 10; a <= fin; a += 10) {
      axe.append("line").attr("x1", echelle.x(a)).attr("x2", echelle.x(a)).attr("y1", MARGES.haut - 6).attr("y2", hauteur - 4)
        .style("stroke", "var(--ligne)").attr("stroke-width", 1);
      axe.append("text").attr("x", echelle.x(a)).attr("y", 13).attr("text-anchor", "middle")
        .style("fill", "var(--texte-doux)").style("font-size", "10.5px").text(a);
    }

    fils.forEach((f, i) => {
      const y = MARGES.haut + 8 + i * MARGES.rangee;
      const rangee = svg.append("g").attr("class", "frise-fil").attr("data-fil", f.id)
        .style("opacity", filActif && filActif !== f.id ? 0.3 : 1);
      rangee.append("text").attr("x", gauche - 14).attr("y", y + 3.5).attr("text-anchor", "end")
        .style("fill", f.couleur).style("font-size", "10.5px").style("letter-spacing", ".06em").style("cursor", "pointer")
        .text(f.nom.toUpperCase())
        .on("click", () => surFil?.(f.id))
        .append("title").text(`Suivre le fil « ${f.nom} »`);
      rangee.append("line").attr("x1", echelle.x(f.debut)).attr("x2", echelle.x(f.fin ?? fin)).attr("y1", y).attr("y2", y)
        .style("stroke", f.couleur).attr("stroke-opacity", 0.55).attr("stroke-width", 2).style("pointer-events", "none");
      for (const m of marques.filter((m) => m.rangee === i)) {
        if (m.anneeFin > m.annee) {
          rangee.append("line").attr("x1", echelle.x(m.annee)).attr("x2", echelle.x(m.anneeFin)).attr("y1", y).attr("y2", y)
            .style("stroke", f.couleur).attr("stroke-width", 4).attr("stroke-opacity", 0.8).style("pointer-events", "none");
        }
        const choisi = m.id === selection;
        const cote = choisi ? 7 : 5;
        rangee.append("rect").attr("x", echelle.x(m.annee) - cote / 2).attr("y", y - cote / 2).attr("width", cote).attr("height", cote)
          .style("fill", choisi ? "var(--texte)" : f.couleur).style("stroke", "var(--fond)").attr("stroke-width", 1).style("cursor", "pointer")
          .on("click", (ev) => { ev.stopPropagation(); surEvenement?.(m.id); })
          .append("title").text(titreDe[m.id]);
      }
    });

    curseur = svg.append("g").style("pointer-events", "none");
    curseur.append("line").attr("class", "frise-curseur-ligne").attr("y1", MARGES.haut - 6).attr("y2", hauteur - 2)
      .style("stroke", "var(--accent)").attr("stroke-width", 1);
    curseur.append("rect").attr("class", "frise-curseur-boite").attr("y", 1).attr("width", 38).attr("height", 16).style("fill", "var(--accent)");
    curseur.append("text").attr("class", "frise-curseur-texte").attr("y", 13).attr("text-anchor", "middle")
      .style("fill", "var(--fond)").style("font-size", "10.5px").style("font-weight", 600);
    placerCurseur();
  }

  dessiner();

  return {
    afficherAnnee(a) { annee = a; placerCurseur(); },
    afficherSelection(id) { selection = id; dessiner(); },
    afficherFilActif(id) { filActif = id; dessiner(); },
    definirFils(nouveaux) { fils = nouveaux; marques = marquesEvenements(evenements, fils); dessiner(); },
    redessiner: dessiner,
  };
}
