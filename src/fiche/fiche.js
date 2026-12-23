// HTML des fiches. Les sections viennent du contenu compilé (Markdown déjà converti) et s'insèrent telles quelles ;
// tout texte simple (titres, dates, lieux, noms) passe par echapper.
// Attributs lus par le câblage : data-aller, data-fil, data-pas, data-vue, data-fermer.
import { texteProduction } from "../energie/production.js";

const ENTITES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function echapper(texte) {
  return String(texte ?? "").replace(/[&<>"']/g, (c) => ENTITES[c]);
}

const MOTS_PAR_MINUTE = 200;

function nombreDeMots(...morceaux) {
  return morceaux
    .flat()
    .map((html) => String(html ?? "").replace(/<[^>]*>/g, " "))
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
}

const anneeAffichee = (e) => e.focus ?? e.annee;
const fermer = `<button class="fiche-fermer" data-fermer title="Fermer" aria-label="Fermer">×</button>`;
const brouillon = (fil) => (fil?.statut === "brouillon" ? ` <span class="fiche-brouillon">Brouillon</span>` : "");

function sources(liste) {
  if (!liste?.length) return "";
  const elements = liste
    .map((s) => `<li><a href="${echapper(s.url)}" target="_blank" rel="noopener">${echapper(s.titre)}</a></li>`)
    .join("");
  return `<footer class="fiche-sources"><h4>Sources</h4><ol>${elements}</ol></footer>`;
}

function bouton(attribut, legende, libelle) {
  return libelle
    ? `<button ${attribut}><small>${legende}</small>${libelle}</button>`
    : `<button disabled><small>${legende}</small>aucune</button>`;
}

export function ficheAccueil(fils) {
  const liste = fils
    .map((f) => `<li><button data-fil="${echapper(f.id)}"><span class="fiche-fil-nom" style="color:${echapper(f.couleur)}">${echapper(f.nom)}</span>`
      + `<span class="fiche-fil-periode">${echapper(f.debut)} – ${echapper(f.fin)}</span>${brouillon(f)}</button></li>`)
    .join("");
  return `<article class="fiche fiche-accueil">
<div class="fiche-surtitre">Le monde depuis 1945</div>
<h2>Explorer, ou suivre un fil</h2>
<p class="fiche-intro">Fais glisser la frise ou lance la lecture : chaque pays prend la couleur de son camp, et les événements apparaissent là où ils ont eu lieu. Pour travailler un sujet de bout en bout, choisis un fil.</p>
<h4>Les fils</h4>
<ul class="fiche-liste-fils">${liste}</ul>
</article>`;
}

export function ficheEvenement(evenement, { filActif = null, sequence = [], index = -1, filReference = filActif } = {}) {
  const fil = filActif ?? filReference;
  const precedent = sequence[index - 1];
  const suivant = sequence[index + 1];
  const libelle = (e) => (e ? `${echapper(e.titre)} (${anneeAffichee(e)})` : null);

  let surtitre = "";
  let navigation;
  if (filActif) {
    surtitre = `${echapper(filActif.nom)} · étape ${index + 1} sur ${sequence.length}${brouillon(filActif)}`;
    navigation = (precedent
      ? bouton('data-pas="-1"', "Étape précédente", libelle(precedent))
      : bouton('data-vue="ensemble"', "Étape précédente", "Vue d'ensemble"))
      + (suivant
        ? bouton('data-pas="1"', "Étape suivante", libelle(suivant))
        : bouton('data-pas="1"', "Étape suivante", "Bilan du fil"));
  } else {
    if (fil) surtitre = `<button class="fiche-lien-fil" data-fil="${echapper(fil.id)}">Fil : ${echapper(fil.nom)}</button>${brouillon(fil)}`;
    navigation = bouton(precedent ? `data-aller="${echapper(precedent.id)}"` : "", "Avant, dans ce fil", libelle(precedent))
      + bouton(suivant ? `data-aller="${echapper(suivant.id)}"` : "", "Après, dans ce fil", libelle(suivant));
  }

  const liaison = filActif?.liaisons?.[evenement.id];
  const suite = liaison ? `<section class="fiche-suite"><h4>Et ensuite ?</h4>${liaison}</section>` : "";

  return `<article class="fiche fiche-evenement">
${fermer}
<div class="fiche-surtitre">${surtitre}</div>
<h2>${echapper(evenement.titre)}</h2>
<div class="fiche-meta">${echapper(evenement.date)} · ${echapper(evenement.lieu)}</div>
<h4>Qui contre qui</h4>${evenement.qui}
<h4>Ce qui s'est passé</h4>${evenement.quoi}
<h4>Pourquoi ça compte</h4>${evenement.pourquoi}
${suite}
${sources(evenement.sources)}
<nav class="fiche-navigation">${navigation}</nav>
</article>`;
}

export function ficheVueEnsemble(fil, sequence) {
  const mots = nombreDeMots(
    fil.vueEnsemble,
    sequence.map((e) => [e.qui, e.quoi, e.pourquoi]),
    Object.values(fil.liaisons ?? {}),
    fil.aRetenir ?? [],
    fil.reste ?? [],
    (fil.test ?? []).map((t) => [t.q, t.r]),
  );
  const minutes = Math.max(1, Math.round(mots / MOTS_PAR_MINUTE));
  const etapes = sequence
    .map((e) => `<li><button data-aller="${echapper(e.id)}"><span class="fiche-annee">${anneeAffichee(e)}</span> ${echapper(e.titre)}</button></li>`)
    .join("");
  return `<article class="fiche fiche-ensemble">
${fermer}
<div class="fiche-surtitre">${echapper(fil.nom)} · vue d'ensemble${brouillon(fil)}</div>
<h2>${echapper(fil.nom)}</h2>
<div class="fiche-meta">${echapper(fil.debut)} – ${echapper(fil.fin)} · ${sequence.length} étapes · environ ${minutes} minute${minutes > 1 ? "s" : ""}</div>
${fil.vueEnsemble}
<h4>Les étapes</h4>
<ol class="fiche-etapes">${etapes}</ol>
<nav class="fiche-navigation"><button class="fiche-principal" data-pas="1">Commencer : étape 1</button></nav>
</article>`;
}

export function ficheBilan(fil) {
  const retenir = (fil.aRetenir ?? []).map((x) => `<li>${x}</li>`).join("");
  const reste = (fil.reste ?? []).map((x) => `<li>${x}</li>`).join("");
  const test = (fil.test ?? []).map((t) => `<details class="fiche-test"><summary>${echapper(t.q)}</summary>${t.r}</details>`).join("");
  return `<article class="fiche fiche-bilan">
${fermer}
<div class="fiche-surtitre">${echapper(fil.nom)} · bilan${brouillon(fil)}</div>
<h2>Ce qu'il faut retenir</h2>
<ol class="a-retenir">${retenir}</ol>
<h4>Ce qu'il en reste aujourd'hui</h4>
<ul class="fiche-reste">${reste}</ul>
<h4>Teste-toi</h4>
${test}
<nav class="fiche-navigation">${bouton('data-pas="-1"', "Étape précédente", "Dernière étape")}${bouton('data-vue="ensemble"', "Revoir", "La vue d'ensemble")}</nav>
</article>`;
}

// ---- Thème énergie : fiches courtes, au toucher, d'un gisement (Global Energy Monitor) et d'un détroit (EIA) ----
// Chaque ligne est un <div> en minuscule : app.css met la majuscule (::first-letter).

const NATURES_GISEMENT = { petrole: "gisement de pétrole", gaz: "gisement de gaz", mixte: "gisement de pétrole et de gaz" };
const STATUTS_GISEMENT = {
  operating: "en production", discovered: "découvert, pas encore exploité", "in-development": "en développement",
  mothballed: "à l'arrêt", decommissioning: "en démantèlement", abandoned: "abandonné", cancelled: "projet annulé",
  "shut in": "fermé", exploration: "en exploration", "underground gas storage": "stockage souterrain de gaz",
};
const nombreFr = (n, decimales = 0) => n.toLocaleString("fr-FR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
const ligne = (classe, html) => `<div class="${classe}">${html}</div>`;
const lien = (url, texte) => `<a href="${echapper(url)}" target="_blank" rel="noopener">${echapper(texte)}</a>`;

export function ficheGisement(p, nomDuPays) {
  const nature = p.projet ? "ensemble de gisements" : NATURES_GISEMENT[p.carburant] ?? "gisement";
  const lieu = [nomDuPays, p.mer === true ? "en mer" : p.mer === false ? "à terre" : null].filter(Boolean);
  const dates = [p.decouverte ? `découvert en ${p.decouverte}` : null, p.debut ? `en production depuis ${p.debut}` : null].filter(Boolean);
  const etat = [p.statut ? `statut : ${STATUTS_GISEMENT[p.statut] ?? p.statut}` : null, p.exploitant ? `exploitant : ${p.exploitant}` : null].filter(Boolean);
  const volumes = [];
  if (p.petrole_kbj) volumes.push(`pétrole ${texteProduction("petrole", p.petrole_kbj)}`);
  if (p.gaz_gm3) volumes.push(`gaz ${texteProduction("gaz", p.gaz_gm3)}`);
  if (!volumes.length && p.bep_j) volumes.push(texteProduction("petrole", p.bep_j / 1000).replace("barils par jour", "barils équivalent pétrole par jour"));
  const production = volumes.length
    ? `production (${p.annee_prod ? `en ${p.annee_prod}` : "année non précisée"}) : ${volumes.join(" ; ")}`
    : "production non publiée";
  return ligne("fiche-objet-titre", `<b>${echapper(p.nom)}</b> <span class="infobulle-annee">${nature}</span>`)
    + (p.autre_nom ? ligne("fiche-objet-ligne", `aussi appelé ${echapper(p.autre_nom)}`) : "")
    + (lieu.length ? ligne("fiche-objet-ligne", echapper(lieu.join(" · "))) : "")
    + (dates.length ? ligne("fiche-objet-ligne", dates.join(" · ")) : "")
    + (etat.length ? ligne("fiche-objet-ligne", echapper(etat.join(" · "))) : "")
    + ligne("fiche-objet-ligne", echapper(production))
    + ligne("fiche-objet-source", `source : Global Energy Monitor, Global Oil and Gas Extraction Tracker (mars 2026)${p.wiki ? ` · ${lien(`https://www.gem.wiki/${p.wiki}`, "fiche détaillée")}` : ""}`);
}

export function ficheDetroit(d) {
  const flux = (d.flux ?? []).map((f) => `<span class="flux"><small>${echapper(f.annee)}${f.note ? "*" : ""}</small>${nombreFr(f.mbj, 1)}</span>`).join("");
  const notes = [d.note, ...(d.flux ?? []).filter((f) => f.note).map((f) => `* ${f.annee} : ${f.note}`)].filter(Boolean);
  return ligne("fiche-objet-titre", `<b>${echapper(d.nom)}</b> <span class="infobulle-annee">passage stratégique</span>`)
    + ligne("fiche-objet-ligne", "pétrole qui y passe, en millions de barils par jour :")
    + `<div class="flux-liste">${flux}</div>`
    + (notes.length ? ligne("fiche-objet-note", echapper(notes.join(" · "))) : "")
    + `<div class="fiche-objet-texte">${d.texte ?? ""}</div>`
    + ligne("fiche-objet-source", `source : ${(d.sources ?? []).map((s) => lien(s.url, s.titre)).join(" ; ")}`);
}

// ---- Minerais : fiche courte d'une mine (base ouverte des mines, Jasansky et al., 2023) ----
const METAUX_MINE = { or: "d'or", cuivre: "de cuivre", fer: "de minerai de fer", nickel: "de nickel" };
const EXPLOITATIONS = { "open pit": "à ciel ouvert", underground: "souterraine" };
// Des tonnes en français : « 1,1 million de tonnes », « 38 000 tonnes », « 55 tonnes ».
function tonnes(t) {
  if (t >= 1e6) {
    const m = t / 1e6;
    const d = m >= 100 ? 0 : 1;
    return `${nombreFr(m, d)} ${Number(m.toFixed(d)) >= 2 ? "millions" : "million"} de tonnes`;
  }
  return `${nombreFr(t >= 1000 ? Math.round(t / 100) * 100 : Math.round(t))} tonnes`;
}

export function ficheMine(p, nomDuPays) {
  const metal = METAUX_MINE[p.minerai] ?? "";
  const exploitation = (p.exploitation ?? "").split(/,\s*/).map((e) => EXPLOITATIONS[e.toLowerCase()]).filter(Boolean).join(" et ");
  const lieu = [nomDuPays, exploitation ? `mine ${exploitation}` : null].filter(Boolean);
  const production = p.production_t
    ? `production moyenne (${p.annees}) : ${tonnes(p.production_t)} ${metal} par an`
    : "production non publiée";
  return ligne("fiche-objet-titre", `<b>${echapper(p.nom)}</b> <span class="infobulle-annee">mine ${metal}</span>`)
    + (lieu.length ? ligne("fiche-objet-ligne", echapper(lieu.join(" · "))) : "")
    + ligne("fiche-objet-ligne", echapper(production))
    + (p.autres ? ligne("fiche-objet-ligne", `produit aussi : ${echapper(p.autres)}`) : "")
    + ligne("fiche-objet-source", "source : Jasansky, Lieber, Giljum et Maus, base ouverte des mines (Scientific Data, 2023), d'après les rapports des compagnies · "
      + lien("https://doi.org/10.5281/zenodo.7369478", "données"));
}
