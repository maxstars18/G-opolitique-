// Câblage de l'appli : un état central, et la carte, la frise et la fiche qui le suivent.
import "../styles/jetons.css";
import "../styles/app.css";
import * as topojson from "topojson-client";
import monde50 from "world-atlas/countries-50m.json";
import { creerCarte } from "../carte/carte.js";
import { creerFrise } from "../frise/frise.js";
import { ficheAccueil, ficheEvenement, ficheVueEnsemble, ficheBilan, echapper } from "../fiche/fiche.js";
import { campA, nomA } from "../monde/etat.js";
import { sequenceDuFil, ouvrirFil, quitterFil, pas, selectionner, filsEnCours, zoomDuFil, centreDuFil } from "../fils/navigation.js";
import { evenementsVisibles } from "../fils/visibilite.js";
import { creerEtat } from "./etat.js";
import { actionDeTouche } from "./clavier.js";
import { lireCouleurs } from "./couleurs.js";

const PREMIERE_ANNEE = 1945;
const ANNEE_COURANTE = new Date().getFullYear();
const PAS_DE_LECTURE_MS = 400;
const $ = (id) => document.getElementById(id);

async function demarrer() {
  const [frontieres, contenu] = await Promise.all([
    fetch("/donnees/frontieres.geojson").then((r) => r.json()),
    fetch("/donnees/contenu.json").then((r) => r.json()),
  ]);
  const parId = new Map(contenu.evenements.map((e) => [e.id, e]));
  const filParId = new Map(contenu.fils.map((f) => [f.id, f]));
  const couleurs = lireCouleurs();
  const etat = creerEtat({ annee: 1962, selection: null, filActif: null, vue: "etape", couleurs: "camps", lecture: false });
  const dom = {
    fiche: $("fiche"), annee: $("annee"), filsEnCours: $("fils-en-cours"), barreFil: $("barre-fil"), legende: $("legende"),
    infobulle: $("infobulle"), lecture: $("lecture"), recherche: $("recherche"), liste: $("liste-evenements"),
  };

  // ---- Actions ----
  function choisir(id) {
    arreterLecture();
    etat.modifier(selectionner(etat.lire(), id, contenu));
  }
  function ouvrir(id) {
    const fil = filParId.get(id);
    if (!fil) return;
    arreterLecture();
    etat.modifier(ouvrirFil(etat.lire(), fil));
  }
  const avancer = (direction) => etat.modifier(pas(etat.lire(), direction, contenu));
  const quitter = () => etat.modifier(quitterFil(etat.lire()));

  // ---- Lecture : une année toutes les 400 ms, jusqu'à l'année en cours ----
  let minuterie = null;
  function arreterLecture() {
    if (minuterie) clearInterval(minuterie);
    minuterie = null;
    if (etat.lire().lecture) etat.modifier({ lecture: false });
  }
  function lancerLecture() {
    const s = etat.lire();
    const depart = s.annee >= ANNEE_COURANTE ? PREMIERE_ANNEE : s.annee;
    etat.modifier({ ...quitterFil(s), annee: depart, lecture: true });
    minuterie = setInterval(() => {
      const annee = etat.lire().annee;
      if (annee >= ANNEE_COURANTE) arreterLecture();
      else etat.modifier({ annee: annee + 1 });
    }, PAS_DE_LECTURE_MS);
  }

  // ---- Infobulle d'un pays ----
  function afficherInfobulle(proprietes, point) {
    if (!proprietes || !point) {
      dom.infobulle.hidden = true;
      return;
    }
    const s = etat.lire();
    const nom = nomA(contenu.noms, proprietes, s.annee);
    const note = s.couleurs === "camps" ? campA(contenu.camps, proprietes, s.annee, contenu.noms).note : null;
    dom.infobulle.innerHTML = `<b>${echapper(nom)}</b>${note ? `<br><span>${echapper(note)}</span>` : ""}`;
    dom.infobulle.hidden = false;
    const largeur = dom.infobulle.parentElement.clientWidth;
    const x = point.x + 14 + dom.infobulle.offsetWidth > largeur ? point.x - 14 - dom.infobulle.offsetWidth : point.x + 14;
    dom.infobulle.style.left = `${Math.max(4, x)}px`;
    dom.infobulle.style.top = `${point.y + 14}px`;
  }

  // ---- Carte et frise ----
  const actuelles = topojson.mesh(monde50, monde50.objects.countries, (a, b) => a !== b);
  const carte = await creerCarte($("carte"), {
    frontieres,
    frontieresActuelles: { type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: actuelles }] },
    couleurs,
    surSurvolPays: afficherInfobulle,
    surClicEvenement: choisir,
  });
  const frise = creerFrise($("frise"), {
    fils: contenu.fils, evenements: contenu.evenements, debut: PREMIERE_ANNEE, fin: ANNEE_COURANTE,
    surAnnee: (annee) => { arreterLecture(); etat.modifier({ annee }); },
    surEvenement: choisir,
    surFil: ouvrir,
  });

  // ---- Légende, repliée d'office sur un écran étroit ----
  let legendeRepliee = window.innerWidth < 1100;
  function rendreLegende(s) {
    const ligne = (fond, texte) => `<div class="ligne"><i style="background:${fond}"></i>${texte}</div>`;
    const lignes = s.couleurs === "camps"
      ? ligne(couleurs.campOtan, "OTAN") + ligne(couleurs.campAllie, "Allié des États-Unis par traité")
        + ligne(couleurs.campCommuniste, "Monde communiste")
        + ligne(`repeating-linear-gradient(45deg, ${couleurs.campColonie} 0 2px, ${couleurs.campColonieTrait} 2px 4px)`, "Colonie ou dépendance")
        + ligne(couleurs.campAucun, "Ni bloc, ni colonie")
      : `<div class="ligne">Couleurs des camps coupées.</div>`;
    dom.legende.innerHTML = `<button class="titre" type="button" aria-expanded="${!legendeRepliee}">Légende ${legendeRepliee ? "▸" : "▾"}</button>${lignes}`;
    dom.legende.classList.toggle("repliee", legendeRepliee);
  }

  // ---- Fiche ----
  function contenuFiche(s, fil, sequence) {
    if (fil && s.vue === "ensemble") return ficheVueEnsemble(fil, sequence);
    if (fil && s.vue === "bilan") return ficheBilan(fil);
    const evenement = s.selection ? parId.get(s.selection) : null;
    if (!evenement) return ficheAccueil(contenu.fils);
    if (fil) return ficheEvenement(evenement, { filActif: fil, sequence, index: sequence.findIndex((e) => e.id === evenement.id) });
    const reference = filParId.get(evenement.fils[0]) ?? null;
    const sequenceReference = reference ? sequenceDuFil(reference, parId) : [evenement];
    return ficheEvenement(evenement, {
      filActif: null, sequence: sequenceReference, index: sequenceReference.findIndex((e) => e.id === evenement.id), filReference: reference,
    });
  }

  // ---- Barre du fil ----
  function rendreBarreFil(s, fil, sequence) {
    if (!fil) {
      dom.barreFil.hidden = true;
      return;
    }
    const index = sequence.findIndex((e) => e.id === s.selection);
    const position = s.vue === "ensemble" ? "Vue d'ensemble" : s.vue === "bilan" ? "Bilan" : `étape ${index + 1} / ${sequence.length}`;
    dom.barreFil.innerHTML = `<span class="nom" style="color:${echapper(fil.couleur)}">${echapper(fil.nom)}</span><span class="position">${position}</span>`
      + `<button type="button" data-pas="-1" aria-label="Étape précédente"${s.vue === "ensemble" ? " disabled" : ""}>◀</button>`
      + `<button type="button" data-pas="1" aria-label="Étape suivante"${s.vue === "bilan" ? " disabled" : ""}>▶</button>`
      + `<button type="button" class="quitter" data-quitter>Quitter le fil</button>`;
    dom.barreFil.hidden = false;
  }

  // ---- Rendu de tout l'écran à partir de l'état ----
  const couleurDe = (evenement, fil) => (fil ?? filParId.get(evenement.fils[0]))?.couleur ?? couleurs.accent;
  function rendre(s, ancien) {
    const fil = s.filActif ? filParId.get(s.filActif) : null;
    const sequence = fil ? sequenceDuFil(fil, parId) : [];

    dom.annee.textContent = s.annee;
    dom.filsEnCours.innerHTML = filsEnCours(contenu.fils, s.annee)
      .map((f) => `<button type="button" data-fil="${echapper(f.id)}" style="color:${echapper(f.couleur)}">${echapper(f.nom)}</button>`).join("");

    if (!ancien || s.annee !== ancien.annee || s.couleurs !== ancien.couleurs) {
      carte.afficherAnnee(s.annee, { camps: contenu.camps, noms: contenu.noms, couleursActives: s.couleurs === "camps" });
    }
    const numeros = fil ? new Map(sequence.map((e, i) => [e.id, i + 1])) : null;
    carte.afficherEvenements(evenementsVisibles(contenu.evenements, s, contenu).map(({ evenement, opacite }) => ({
      evenement, opacite, couleur: couleurDe(evenement, fil), choisi: evenement.id === s.selection, numero: numeros?.get(evenement.id),
    })));
    const choisi = s.selection ? parId.get(s.selection) : null;
    carte.afficherSelection(choisi, choisi?.zone ? contenu.zones[choisi.zone] : null);
    carte.afficherTrace(fil ? sequence : null, fil?.couleur);

    const zoomFil = fil && sequence.length ? zoomDuFil(sequence) : undefined;
    if (choisi && choisi.id !== ancien?.selection) {
      carte.voler({ lon: choisi.lon, lat: choisi.lat, zoom: zoomFil });
    } else if (fil && sequence.length && s.vue !== "etape" && (s.vue !== ancien?.vue || s.filActif !== ancien?.filActif)) {
      const [lon, lat] = centreDuFil(sequence);
      carte.voler({ lon, lat, zoom: zoomFil });
    }

    frise.afficherAnnee(s.annee);
    if (s.selection !== ancien?.selection) frise.afficherSelection(s.selection);
    if (s.filActif !== ancien?.filActif) frise.afficherFilActif(s.filActif);

    if (!ancien || s.selection !== ancien.selection || s.vue !== ancien.vue || s.filActif !== ancien.filActif) {
      dom.fiche.innerHTML = contenuFiche(s, fil, sequence);
      dom.fiche.scrollTop = 0;
    }
    rendreBarreFil(s, fil, sequence);
    if (!ancien || s.couleurs !== ancien.couleurs) rendreLegende(s);
    document.querySelectorAll("[data-couleurs]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.couleurs === s.couleurs)));
    dom.lecture.textContent = s.lecture ? "❚❚ Pause" : "▶ Lecture";
    dom.lecture.setAttribute("aria-pressed", String(s.lecture));
  }

  // ---- Événements de l'interface ----
  dom.fiche.addEventListener("click", (ev) => {
    const cible = ev.target.closest("[data-aller], [data-fil], [data-pas], [data-vue], [data-fermer]");
    if (!cible || cible.disabled) return;
    const s = etat.lire();
    if (cible.dataset.aller) choisir(cible.dataset.aller);
    else if (cible.dataset.fil) ouvrir(cible.dataset.fil);
    else if (cible.dataset.pas) avancer(Number(cible.dataset.pas));
    else if (cible.dataset.vue === "ensemble" && s.filActif) etat.modifier(ouvrirFil(s, filParId.get(s.filActif)));
    else if (cible.hasAttribute("data-fermer")) quitter();
  });
  dom.barreFil.addEventListener("click", (ev) => {
    const bouton = ev.target.closest("button");
    if (!bouton || bouton.disabled) return;
    if (bouton.hasAttribute("data-quitter")) quitter();
    else avancer(Number(bouton.dataset.pas));
  });
  dom.filsEnCours.addEventListener("click", (ev) => {
    const bouton = ev.target.closest("[data-fil]");
    if (bouton) ouvrir(bouton.dataset.fil);
  });
  dom.legende.addEventListener("click", (ev) => {
    if (!ev.target.closest(".titre")) return;
    legendeRepliee = !legendeRepliee;
    rendreLegende(etat.lire());
  });
  dom.lecture.addEventListener("click", () => (etat.lire().lecture ? arreterLecture() : lancerLecture()));
  document.querySelectorAll("[data-couleurs]").forEach((b) => b.addEventListener("click", () => etat.modifier({ couleurs: b.dataset.couleurs })));

  dom.liste.innerHTML = contenu.evenements.map((e) => `<option value="${echapper(e.titre)}"></option>`).join("");
  dom.recherche.addEventListener("change", () => {
    const texte = dom.recherche.value.trim().toLowerCase();
    if (!texte) return;
    const trouve = contenu.evenements.find((e) => e.titre.toLowerCase() === texte)
      ?? contenu.evenements.find((e) => e.titre.toLowerCase().includes(texte));
    if (!trouve) return;
    choisir(trouve.id);
    dom.recherche.value = "";
    dom.recherche.blur();
  });

  document.addEventListener("keydown", (ev) => {
    const action = actionDeTouche(ev.key, {
      dansChampTexte: Boolean(ev.target.closest?.("input, textarea, select")),
      filActif: etat.lire().filActif,
    });
    if (!action) return;
    ev.preventDefault();
    if (action === "suivant") avancer(1);
    else if (action === "precedent") avancer(-1);
    else quitter();
  });
  window.addEventListener("resize", () => frise.redessiner());

  etat.abonner(rendre);
  rendre(etat.lire(), null);
  window.geopolitique = { etat, carte };
}

demarrer();
