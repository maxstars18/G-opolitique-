// Dessin de la frise avec D3 : une règle des années (un trait par an, un nombre par décennie), les années où la
// carte politique change en petites barres (src/monde/changements.js), et un curseur qu'on glisse. Quand les événements sont affichés, une rangée par
// fil avec ses événements.
import * as d3 from "d3";
import { echelleAnnees, marquesEvenements } from "./disposition.js";

const REGLE = 46; // hauteur de la règle : barres au-dessus, graduations, nombres
const LIGNE = 22; // ordonnée de la ligne de base
const RANGEE = { large: 24, etroite: 32 };
const etroit = (largeur) => largeur < 600;
// Place des noms de fils à gauche ; sur un écran étroit, ils passent au-dessus de leur ligne.
const gaucheDe = (largeur, avecFils) => (avecFils && !etroit(largeur) ? 150 : 24);

export function creerFrise(svgElement, { fils: filsDeDepart, evenements, debut = 1945, fin = new Date().getFullYear(), nouveautes = new Map(), surAnnee, surEvenement, surFil }) {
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
    curseur.attr("transform", `translate(${x} 0)`).select("text").text(annee);
    svg.select(".frise-passe").attr("x2", x);
    // Le nombre d'une décennie s'efface sous le curseur.
    svg.selectAll(".frise-decennie").style("opacity", function () { return Math.abs(Number(this.getAttribute("x")) - x) < 37 ? 0 : 1; });
    svg.selectAll(".frise-barre").style("fill", function () { return Number(this.dataset.annee) === annee ? "var(--nouveau)" : "var(--frise-barre)"; });
  }

  function dessiner() {
    const largeur = Math.max(280, Math.round(svgElement.getBoundingClientRect().width || 800));
    const rangee = etroit(largeur) ? RANGEE.etroite : RANGEE.large;
    const hauteur = REGLE + fils.length * rangee + (fils.length ? 2 : 0);
    svg.attr("viewBox", `0 0 ${largeur} ${hauteur}`).attr("height", hauteur);
    svg.selectAll("*").remove();
    const gauche = gaucheDe(largeur, fils.length > 0);
    const droite = 24;
    echelle = echelleAnnees({ debut, fin, largeur, gauche, droite });
    const parAn = echelle.x(debut + 1) - echelle.x(debut);

    const regle = svg.append("g").style("pointer-events", "none");
    const maximum = Math.max(1, ...nouveautes.values());
    for (const [a, nombre] of nouveautes) {
      if (a > fin) continue;
      const h = 3 + 14 * Math.sqrt(nombre / maximum);
      const l = Math.max(2, Math.min(7, parAn * 0.6));
      regle.append("rect").attr("class", "frise-barre").attr("data-annee", a).attr("x", echelle.x(a) - l / 2).attr("y", LIGNE - h).attr("width", l).attr("height", h).attr("rx", 1);
    }
    regle.append("line").attr("x1", echelle.x(debut)).attr("x2", echelle.x(fin)).attr("y1", LIGNE).attr("y2", LIGNE).style("stroke", "var(--frise-trait)").attr("stroke-width", 1.5);
    regle.append("line").attr("class", "frise-passe").attr("x1", echelle.x(debut)).attr("y1", LIGNE).attr("y2", LIGNE).style("stroke", "var(--accent)").attr("stroke-width", 2.5).attr("stroke-linecap", "round");
    for (let a = debut; a <= fin; a++) {
      const decennie = a % 10 === 0;
      if (!decennie && parAn < 5 && a % 5 !== 0) continue;
      regle.append("line").attr("x1", echelle.x(a)).attr("x2", echelle.x(a)).attr("y1", LIGNE).attr("y2", LIGNE + (decennie ? 6 : 3)).style("stroke", "var(--frise-trait)").attr("stroke-width", 1);
      if (!decennie || (parAn < 3.2 && a % 20 !== 0)) continue;
      regle.append("text").attr("class", "frise-decennie").attr("x", echelle.x(a)).attr("y", LIGNE + 17.5).attr("text-anchor", "middle").style("fill", "var(--texte-doux)").style("font-size", "10.5px").text(a);
    }

    const rangees = svg.append("g");
    fils.forEach((f, i) => {
      const y = REGLE + i * rangee + (etroit(largeur) ? 21 : 11);
      const g = rangees.append("g").attr("data-fil", f.id).style("opacity", filActif && filActif !== f.id ? 0.3 : 1);
      const nom = g.append("text").style("fill", `color-mix(in srgb, ${f.couleur} 72%, black)`).style("font-size", "10.5px").style("font-weight", 600).style("letter-spacing", ".04em").style("cursor", "pointer").text(f.nom)
        .on("click", () => surFil?.(f.id));
      nom.append("title").text(`Suivre le fil « ${f.nom} »`);
      if (etroit(largeur)) nom.attr("x", echelle.x(f.debut)).attr("y", y - 9);
      else nom.attr("x", gauche - 14).attr("y", y + 3.5).attr("text-anchor", "end");
      g.append("line").attr("x1", echelle.x(f.debut)).attr("x2", echelle.x(f.fin ?? fin)).attr("y1", y).attr("y2", y)
        .style("stroke", f.couleur).attr("stroke-opacity", 0.35).attr("stroke-width", 6).attr("stroke-linecap", "round").style("pointer-events", "none");
      for (const m of marques.filter((m) => m.rangee === i)) {
        if (m.anneeFin > m.annee) {
          g.append("line").attr("x1", echelle.x(m.annee)).attr("x2", echelle.x(m.anneeFin)).attr("y1", y).attr("y2", y)
            .style("stroke", f.couleur).attr("stroke-width", 6).attr("stroke-opacity", 0.55).attr("stroke-linecap", "round").style("pointer-events", "none");
        }
        const choisi = m.id === selection;
        g.append("circle").attr("class", "frise-evenement").attr("cx", echelle.x(m.annee)).attr("cy", y).attr("r", choisi ? 6 : 4)
          .style("fill", choisi ? "var(--encre)" : f.couleur).style("stroke", "var(--fond)").attr("stroke-width", 1.5).style("cursor", "pointer")
          .on("click", (ev) => { ev.stopPropagation(); surEvenement?.(m.id); })
          .append("title").text(titreDe[m.id]);
      }
    });

    curseur = svg.append("g").style("pointer-events", "none");
    curseur.append("line").attr("y1", LIGNE - 20).attr("y2", hauteur).style("stroke", "var(--accent)").attr("stroke-width", 1.5).attr("stroke-opacity", 0.45);
    curseur.append("rect").attr("x", -23).attr("y", LIGNE + 1).attr("width", 46).attr("height", 22).attr("rx", 11).style("fill", "var(--accent)").style("stroke", "var(--fond)").attr("stroke-width", 2);
    curseur.append("text").attr("y", LIGNE + 16.2).attr("text-anchor", "middle").style("fill", "#fff").style("font-size", "12px").style("font-weight", 600);

    // Toute la règle sert à glisser l'année : elle est posée par-dessus, les rangées de fils restent cliquables.
    svg.append("rect").attr("x", 0).attr("y", 0).attr("width", largeur).attr("height", REGLE).attr("fill", "transparent").style("cursor", "ew-resize").style("touch-action", "none")
      .call(d3.drag().container(svgElement).on("start drag", (ev) => surAnnee?.(echelle.annee(ev.x))));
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
