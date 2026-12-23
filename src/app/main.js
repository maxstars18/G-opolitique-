// Câblage de la map : un état central, et la carte, la frise, les panneaux et la recherche qui le suivent.
import "../styles/jetons.css";
import "../styles/app.css";
import { creerCarte } from "../carte/carte.js";
import { urlPictogramme, urlSymboleMinerai, SYMBOLES_MINERAIS } from "../carte/pictogrammes.js";
import { COUCHES_OPTIONNELLES } from "../carte/couches.js";
import { zoomPourSurface } from "../carte/etiquettes.js";
import { creerFrise } from "../frise/frise.js";
import { changementsParAnnee, nombreDeChangements } from "../monde/changements.js";
import { ficheEvenement, ficheVueEnsemble, ficheBilan, echapper, ficheGisement, ficheDetroit, ficheMine } from "../fiche/fiche.js";
import { campA, nomA } from "../monde/etat.js";
import { sequenceDuFil, ouvrirFil, quitterFil, pas, selectionner, filsEnCours, zoomDuFil, centreDuFil } from "../fils/navigation.js";
import { evenementsVisibles } from "../fils/visibilite.js";
import { creerEtat } from "./etat.js";
import { actionDeTouche } from "./clavier.js";
import { lireCouleurs } from "./couleurs.js";
import { lirePreferences, ecrirePreferences } from "./preferences.js";
import { classesA, valeurA, texteProduction, libellesClasses, ENERGIES_DE_LA_MAP, MINERAIS_DE_LA_MAP, RESSOURCES, moyennesRecentes, classesMoyenne, classesRangAnnee } from "../energie/production.js";

const PREMIERE_ANNEE = 1945;
const ANNEE_COURANTE = new Date().getFullYear();
const PAS_DE_LECTURE_MS = 400;
// Adresse du site (en local ou en ligne, à la racine ou dans un sous-dossier) : les données sont lues à côté.
const BASE = new URL(".", document.baseURI).href;
const $ = (id) => document.getElementById(id);
const stockage = (() => {
  try { return window.localStorage; } catch { return null; }
})();
const surTelephone = () => window.matchMedia("(max-width: 720px)").matches;
const CHEVRON = {
  gauche: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6"/></svg>`,
  droite: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4l6 6-6 6"/></svg>`,
};
const CAMPS_GEOPOLITIQUES = ["otan", "allie", "communiste"];

async function demarrer() {
  const [frontieres, contenu] = await Promise.all([
    fetch(`${BASE}donnees/frontieres.geojson`).then((r) => r.json()),
    fetch(`${BASE}donnees/contenu.json`).then((r) => r.json()),
  ]);
  const parId = new Map(contenu.evenements.map((e) => [e.id, e]));
  const filParId = new Map(contenu.fils.map((f) => [f.id, f]));
  const changements = changementsParAnnee(frontieres, contenu, PREMIERE_ANNEE, ANNEE_COURANTE);
  const couleurs = lireCouleurs();
  const preferences = lirePreferences(stockage);
  const etat = creerEtat({
    annee: preferences.annee ?? ANNEE_COURANTE, selection: null, filActif: null, vue: "etape", lecture: false,
    couleurs: preferences.couleurs, projection: preferences.projection, couches: preferences.couches,
    periodeProduction: preferences.periodeProduction,
    panneau: null, pays: null, objet: null,
  });
  const dom = {
    entete: document.querySelector(".entete"), annee: $("annee"), filsEnCours: $("fils-en-cours"), barreFil: $("barre-fil"),
    legende: $("legende"), infobulle: $("infobulle"), couches: $("panneau-couches"), fiche: $("panneau-fiche"),
    boutonCouches: $("bouton-couches"), lecture: $("lecture"), aujourdhui: $("aujourdhui"), recherche: $("recherche"), resultats: $("resultats"), nouveaux: $("nouveaux"),
  };
  const modifierCouches = (partiel) => ({ couches: { ...etat.lire().couches, ...partiel } });

  // ---- Production d'énergie par pays (thème énergie) : production.json, téléchargé au premier choix d'une énergie ----
  // Deux fichiers : l'énergie (EIA) et les minerais (USGS), chacun téléchargé au premier choix d'une de ses ressources.
  const FICHIERS_DE_PRODUCTION = { energie: "donnees/energie/production.json", mineraux: "donnees/mineraux/production.json" };
  const donneesDeProduction = {};
  const chargements = {};
  const chargerProduction = (famille) => {
    chargements[famille] ??= fetch(`${BASE}${FICHIERS_DE_PRODUCTION[famille]}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${FICHIERS_DE_PRODUCTION[famille]} : erreur ${r.status}`))))
      .then((donnees) => { donneesDeProduction[famille] = donnees; })
      .catch((erreur) => { chargements[famille] = null; console.warn("la map : production indisponible", erreur); });
    return chargements[famille];
  };
  // La ressource choisie dans « Couleur des pays » (une énergie ou un minerai), ou null.
  const energieDe = (s) => (RESSOURCES[s.couleurs] ? s.couleurs : null);
  const estMinerai = (r) => Boolean(MINERAIS_DE_LA_MAP[r]);
  const productionDe = (r) => (r ? donneesDeProduction[RESSOURCES[r].famille] ?? null : null);
  // Vue fixe : moyenne annuelle des 20 dernières années, calculée une fois par énergie.
  const cacheMoyennes = {};
  const moyennes = (r) => (productionDe(r) ? (cacheMoyennes[r] ??= moyennesRecentes(productionDe(r), r)) : null);
  const ordinal = (rang) => (rang === 1 ? "1er" : `${rang}e`);

  // ---- Actions ----
  function choisir(id) {
    arreterLecture();
    etat.modifier({ ...selectionner(etat.lire(), id, contenu), ...modifierCouches({ evenements: true }), panneau: null, pays: null });
  }
  function ouvrir(id) {
    const fil = filParId.get(id);
    if (!fil) return;
    arreterLecture();
    etat.modifier({ ...ouvrirFil(etat.lire(), fil), ...modifierCouches({ evenements: true }), panneau: null, pays: null });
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

  // ---- Infobulle d'un pays : au survol (souris), ou épinglée par un clic ou un toucher ----
  function texteDuPays(proprietes, s) {
    const nom = nomA(contenu.noms, proprietes, s.annee);
    const { camp, note } = campA(contenu.camps, proprietes, s.annee, contenu.noms);
    // Hors du thème « camps », on ne garde que les notes de statut (colonie, occupation…), pas celles des blocs.
    const montrer = note && (s.couleurs === "camps" || !CAMPS_GEOPOLITIQUES.includes(camp));
    // Couleur « production » : la valeur du pays pour l'année.
    const energie = energieDe(s);
    const production = productionDe(energie);
    let ligneProduction = "";
    if (energie && production && s.periodeProduction === "moyenne") {
      const m = moyennes(energie);
      const rang = m.classement.find((c) => c.cid === proprietes.cid)?.rang;
      const texte = `${RESSOURCES[energie].titre}, moyenne par an ${m.debut}-${m.fin} : ${texteProduction(energie, m.valeurs.get(proprietes.cid) ?? null)}`;
      ligneProduction = `<br><span>${echapper(texte + (rang ? ` · ${ordinal(rang)} producteur` : ""))}</span>`;
    } else if (energie && production) {
      ligneProduction = `<br><span>${echapper(RESSOURCES[energie].titre)} : ${echapper(texteProduction(energie, valeurA(production, energie, proprietes.cid, s.annee)))}</span>`;
    }
    return `<b>${echapper(nom)}</b><span class="infobulle-annee">${s.annee}</span>${montrer ? `<br><span>${echapper(note)}</span>` : ""}${ligneProduction}`;
  }
  // La fiche courte d'un gisement ou d'un détroit touché (thème énergie).
  function texteObjet(objet, s) {
    const p = objet.proprietes;
    if (objet.nature === "detroit") {
      const detroit = (contenu.detroits ?? []).find((d) => d.id === p.id);
      return detroit ? ficheDetroit(detroit) : null;
    }
    const nomDuPays = p.cid ? nomA(contenu.noms, { cid: String(p.cid), nom_en: p.pays_nom }, s.annee) : p.pays_nom;
    return objet.nature === "mine" ? ficheMine(p, nomDuPays) : ficheGisement(p, nomDuPays);
  }
  // L'infobulle : le nom d'un pays (survol ou toucher), ou la fiche d'un objet, avec sa croix pour la fermer.
  function montrerInfobulle(html, point, objet = false) {
    if (!html || !point) {
      dom.infobulle.hidden = true;
      dom.infobulle.classList.remove("fiche-objet");
      return;
    }
    dom.infobulle.innerHTML = objet ? `<button type="button" class="fiche-objet-fermer" data-fermer-objet aria-label="Fermer">×</button>${html}` : html;
    dom.infobulle.classList.toggle("fiche-objet", objet);
    dom.infobulle.hidden = false;
    dom.infobulle.scrollTop = 0;
    const { clientWidth: largeur, clientHeight: hauteur } = dom.infobulle.parentElement;
    const x = point.x + 14 + dom.infobulle.offsetWidth > largeur ? point.x - 14 - dom.infobulle.offsetWidth : point.x + 14;
    const y = point.y + 14 + dom.infobulle.offsetHeight > hauteur ? point.y - 14 - dom.infobulle.offsetHeight : point.y + 14;
    dom.infobulle.style.left = `${Math.max(4, x)}px`;
    dom.infobulle.style.top = `${Math.max(4, y)}px`;
  }
  const placerInfobulle = (proprietes, point) => montrerInfobulle(proprietes && point ? texteDuPays(proprietes, etat.lire()) : null, point);
  const survolerPays = (proprietes, point) => {
    if (surTelephone() || etat.lire().pays || etat.lire().objet) return;
    placerInfobulle(proprietes, point);
  };
  const toucherPays = (proprietes, point) => etat.modifier({ pays: proprietes ? { proprietes, point } : null, objet: null });
  const toucherObjet = (objet) => etat.modifier({ objet, pays: null });

  // ---- Carte et frise ----
  const carte = await creerCarte($("carte"), {
    frontieres, couleurs, base: BASE, projection: etat.lire().projection,
    surSurvolPays: survolerPays, surClicPays: toucherPays, surClicEvenement: choisir, surClicObjet: toucherObjet,
  });
  const frise = creerFrise($("frise"), {
    fils: etat.lire().couches.evenements ? contenu.fils : [], evenements: contenu.evenements, debut: PREMIERE_ANNEE, fin: ANNEE_COURANTE, nouveautes: new Map([...changements].map(([a, c]) => [a, nombreDeChangements(c)])),
    surAnnee: (annee) => { arreterLecture(); etat.modifier({ annee }); },
    surEvenement: choisir,
    surFil: ouvrir,
  });

  // ---- Couleur des pays selon la production d'énergie (production.json chargé plus haut, au premier choix) ----
  function afficherAnneeSurCarte(s) {
    const energie = energieDe(s);
    const production = productionDe(energie);
    if (energie && !production) {
      chargerProduction(RESSOURCES[energie].famille).then(() => {
        const t = etat.lire();
        if (!productionDe(energie) || energieDe(t) !== energie) return;
        afficherAnneeSurCarte(t);
        rendreLegende(t);
        if (t.panneau === "couches") dom.couches.innerHTML = panneauCouches(t);
      });
    }
    // Énergie année par année : seuils fixes ; minerais année par année et moyennes : rang du pays.
    let classes = null;
    if (energie && production) {
      if (s.periodeProduction === "moyenne") classes = classesMoyenne(production, energie);
      else if (estMinerai(energie)) classes = classesRangAnnee(production, energie, s.annee);
      else classes = classesA(production, energie, s.annee);
    }
    carte.afficherAnnee(s.annee, { camps: contenu.camps, noms: contenu.noms, mode: s.couleurs, classes, changements: changements.get(s.annee) });
  }
  carte.afficherDetroits(contenu.detroits ?? []);

  // ---- Panneau des couches et légende ----
  const ligneLegende = (fond, texte, forme = "") => `<div class="ligne-legende"><i class="${forme}" style="background:${fond}"></i>${texte}</div>`;
  // Légende d'une production : titre (avec l'année sur la carte), unité, cinq classes et « pas de donnée ».
  function legendeProduction(energie, annee = null, periode = "annee") {
    const e = RESSOURCES[energie];
    const minerai = estMinerai(energie);
    const nom = minerai ? "Minerai" : energie[0].toUpperCase() + energie.slice(1);
    const source = minerai ? "USGS" : "EIA";
    const production = productionDe(energie);
    if (periode === "moyenne" || minerai) {
      // La couleur suit le rang du pays (moyenne des dernières années, ou année de la frise pour un minerai), et la liste
      // nomme les dix premiers.
      const teinte = (k) => couleurs[`production${nom}${k}`];
      let titre = e.titre;
      let classement = [];
      if (periode === "moyenne") {
        const m = moyennes(energie);
        titre += ` : moyenne par an${m ? `, ${m.debut}-${m.fin}` : ""}`;
        classement = m?.classement ?? [];
      } else {
        titre += annee ? ` en ${annee}` : ", année par année";
        if (production && annee) {
          classement = Object.keys(production[energie].valeurs)
            .map((cid) => ({ cid, moyenne: valeurA(production, energie, cid, annee) }))
            .filter((c) => c.moyenne > 0).sort((a, b) => b.moyenne - a.moyenne);
        }
      }
      const premiers = classement.slice(0, 10).map(({ cid, moyenne }) => `<li>${echapper(nomA(contenu.noms, { cid }, annee ?? ANNEE_COURANTE))} : ${echapper(texteProduction(energie, moyenne))}</li>`).join("");
      return `<div class="legende-titre">${titre}</div><div class="legende-unite">${e.detail}${periode === "moyenne" ? ", pays d'aujourd'hui" : ""} · ${source}</div>`
        + ligneLegende(teinte(4), "les 5 premiers producteurs") + ligneLegende(teinte(3), "du 6e au 10e") + ligneLegende(teinte(2), "du 11e au 20e")
        + ligneLegende(teinte(1), "les autres producteurs") + ligneLegende(teinte(0), "production nulle") + ligneLegende(couleurs.sansDonnee, "pas de donnée")
        + (premiers ? `<div class="legende-titre">Les 10 premiers</div><ol class="legende-classement">${premiers}</ol>` : "");
    }
    const classes = production ? libellesClasses(energie, production[energie].seuils) : [];
    return `<div class="legende-titre">${e.titre}${annee ? ` en ${annee}` : ""}</div><div class="legende-unite">${e.unite} (${e.detail}) · EIA</div>`
      + classes.map((libelle, k) => ligneLegende(couleurs[`production${nom}${k}`], libelle)).join("")
      + ligneLegende(couleurs.sansDonnee, "pas de donnée");
  }
  // Les pictogrammes des gisements, en images, dessinés une fois pour la légende.
  const pictos = Object.fromEntries(["petrole", "gaz", "mixte"].map((n) => [n, urlPictogramme(n, couleurs)]));
  const lignePicto = (nature, texte) => `<div class="ligne-legende"><img class="picto" src="${pictos[nature]}" alt="">${texte}</div>`;
  const legendeGisements = () => `<div class="legende-titre">Gisements</div>`
    + lignePicto("petrole", "pétrole") + lignePicto("gaz", "gaz") + lignePicto("mixte", "pétrole et gaz")
    + `<div class="legende-unite">plus le symbole est grand, plus le gisement produit · GEM</div>`;
  const symboles = Object.fromEntries(Object.keys(SYMBOLES_MINERAIS).map((m) => [m, urlSymboleMinerai(m, couleurs)]));
  const legendeMines = () => `<div class="legende-titre">Mines</div>`
    + [["or", "or"], ["cuivre", "cuivre"], ["fer", "fer"], ["nickel", "nickel"]]
      .map(([m, texte]) => `<div class="ligne-legende"><img class="picto" src="${symboles[m]}" alt="">${texte}</div>`).join("")
    + `<div class="legende-unite">taille selon la production moyenne, métal par métal · base ouverte des mines</div>`;
  const legendeDetroits = () => ligneLegende(couleurs.detroit, "détroit stratégique (EIA)", "losange");
  const legendeCamps = () => ligneLegende(couleurs.campOtan, "OTAN") + ligneLegende(couleurs.campAllie, "Allié des États-Unis par traité")
    + ligneLegende(couleurs.campCommuniste, "Monde communiste")
    + ligneLegende(`repeating-linear-gradient(45deg, ${couleurs.campColonie} 0 2px, ${couleurs.campColonieTrait} 2px 3px)`, "Colonie ou dépendance")
    + ligneLegende(couleurs.campAucun, "Ni bloc, ni colonie");
  // Les mêmes teintes que les tuiles (scripts/preparer-altitudes.mjs).
  const legendeAltitudes = () => `<div class="legende-titre">Altitude et profondeur, en mètres</div>
    <div class="echelle-altitudes" aria-hidden="true"></div>
    <div class="echelle-reperes"><span>-7 000</span><span>-4 000</span><span>-200</span><span>0</span><span>600</span><span>1 800</span><span>4 800</span></div>`;
  function panneauCouches(s) {
    const caseCouche = (g) => `<label class="choix interrupteur"><input type="checkbox" data-couche="${g.id}"${s.couches[g.id] ? " checked" : ""}>${echapper(g.libelle)}</label>`;
    const groupe = (nom) => COUCHES_OPTIONNELLES.filter((g) => g.groupe === nom).map(caseCouche).join("");
    const bouton = (valeur) => `<input type="radio" name="couleurs" value="${valeur}"${s.couleurs === valeur ? " checked" : ""}>`;
    // Les fonds de carte se choisissent sur une vignette ; les ressources, sur une pastille aux teintes de leur gamme.
    const vignette = (valeur, libelle) => `<label class="vignette">${bouton(valeur)}<img src="${BASE}vignettes/${valeur}.webp" alt="" width="160" height="100"><span>${libelle}</span></label>`;
    const gamme = (r) => { const nom = estMinerai(r) ? "Minerai" : r[0].toUpperCase() + r.slice(1); return `<i class="gamme">${[1, 2, 3, 4].map((k) => `<b style="background:${couleurs[`production${nom}${k}`]}"></b>`).join("")}</i>`; };
    const pastille = (r, titre) => `<label class="pastille">${bouton(r)}${gamme(r)}<span>${titre.replace(/^Production (de |d'|du )/, "")}</span></label>`;
    const periode = (valeur, libelle) => `<label class="choix choix-periode"><input type="radio" name="periode" value="${valeur}"${s.periodeProduction === valeur ? " checked" : ""}>${libelle}</label>`;
    const choixPeriode = (r) => periode("moyenne", estMinerai(r) ? "Moyenne des dernières années connues" : "Moyenne des 20 dernières années") + periode("annee", "Année par année (suit la frise)");
    const choixRessources = (liste) => `<div class="pastilles">${Object.keys(liste).map((e) => pastille(e, liste[e].titre)).join("")}</div>`
      + (liste[s.couleurs] ? `<div class="legende-camps">${choixPeriode(s.couleurs)}${legendeProduction(s.couleurs, null, s.periodeProduction)}</div>` : "");
    const fils = s.couches.evenements && contenu.fils.length
      ? `<ul class="liste-fils">${contenu.fils.map((f) => `<li><button type="button" data-fil="${echapper(f.id)}"><span class="nom-fil" style="color:${echapper(f.couleur)}">${echapper(f.nom)}</span>${f.statut === "brouillon" ? `<span class="brouillon">brouillon</span>` : ""}<span class="periode">${f.debut} – ${f.fin}</span></button></li>`).join("")}</ul>`
      : "";
    return `<div class="panneau-entete"><h2>Couches</h2><button type="button" class="fermer" data-fermer-panneau aria-label="Fermer">×</button></div>
      <section><h3>Fond de carte</h3><div class="vignettes">${vignette("atlas", "Politique")}${vignette("physique", "Physique")}${vignette("camps", "Guerre froide")}${vignette("aucune", "Sans couleur")}</div>
        ${s.couleurs === "camps" ? `<div class="legende-camps">${legendeCamps()}</div>` : ""}
        ${s.couleurs === "physique" ? `<div class="legende-camps">${legendeAltitudes()}</div>` : ""}</section>
      <section><h3>Production par pays</h3>
        <div class="sous-titre">Énergie (EIA)</div>${choixRessources(ENERGIES_DE_LA_MAP)}
        <div class="sous-titre">Minerais (USGS)</div>${choixRessources(MINERAIS_DE_LA_MAP)}</section>
      <section><h3>Habillage</h3>${groupe("Fond")}</section>
      <section><h3>Repères</h3>${groupe("Repères")}</section>
      <section><h3>Thèmes</h3>${groupe("Thèmes")}${fils}</section>
      <section><h3>Énergie et matières premières</h3>${groupe("Énergie")}
        ${s.couches.gisements ? `<div class="legende-camps">${legendeGisements()}</div>` : ""}
        ${s.couches.mines ? `<div class="legende-camps">${legendeMines()}</div>` : ""}</section>
      <section class="sources"><details><summary>Sources et licences</summary><p>Frontières de l'époque : CShapes 2.0 (ETH Zurich), licence CC BY-NC-SA 4.0.
        Relief, fleuves, lacs, montagnes, mers, États et provinces, villes et frontières d'aujourd'hui : Natural Earth, domaine public.
        Altitudes et fonds marins : ETOPO1 (NOAA) et GMTED2010 (USGS), domaine public, assemblés dans « Terrain Tiles » (Mapzen, AWS).
        Noms français des pays : ministère de l'Europe et des Affaires étrangères. Polices des noms : Noto Sans et Source Serif 4 (licence SIL OFL).
        Gisements de pétrole et de gaz : Global Energy Monitor, Global Oil and Gas Extraction Tracker (mars 2026), licence CC BY 4.0.
        Production d'énergie par pays et détroits stratégiques : EIA (agence d'information sur l'énergie des États-Unis), domaine public.
        Mines : Jasansky, Lieber, Giljum et Maus, « An open database on global coal and metal mine production » (Scientific Data, 2023), licence CC BY 4.0.
        Production de minerais par pays : USGS (service géologique des États-Unis), Mineral Commodity Summaries 2023 à 2026, domaine public.</p></details></section>`;
  }

  // Légende sur la carte : la couleur des pays (camps ou production de l'année) et les symboles des couches d'énergie
  // allumées. Dépliée sur un grand écran, repliée sur un téléphone ; elle garde son état quand l'année change.
  function rendreLegende(s) {
    const blocs = [];
    const energie = energieDe(s);
    if (s.couleurs === "camps") blocs.push(`<div class="legende-titre">Camps en ${s.annee}</div>${legendeCamps()}`);
    else if (s.couleurs === "physique") blocs.push(legendeAltitudes());
    else if (energie) blocs.push(legendeProduction(energie, s.annee, s.periodeProduction));
    if (s.couches.gisements) blocs.push(legendeGisements());
    if (s.couches.mines) blocs.push(legendeMines());
    if (s.couches.detroits) blocs.push(legendeDetroits());
    const ouverte = dom.legende.querySelector("details")?.open ?? !surTelephone();
    dom.legende.innerHTML = blocs.length ? `<details${ouverte ? " open" : ""}><summary>Légende</summary>${blocs.join("")}</details>` : "";
    dom.legende.hidden = blocs.length === 0;
  }

  // ---- Fiche d'un événement ou d'un fil ----
  function contenuFiche(s, fil, sequence) {
    if (fil && s.vue === "ensemble") return ficheVueEnsemble(fil, sequence);
    if (fil && s.vue === "bilan") return ficheBilan(fil);
    const evenement = s.selection ? parId.get(s.selection) : null;
    if (!evenement) return "";
    if (fil) return ficheEvenement(evenement, { filActif: fil, sequence, index: sequence.findIndex((e) => e.id === evenement.id) });
    const reference = filParId.get(evenement.fils[0]) ?? null;
    const sequenceReference = reference ? sequenceDuFil(reference, parId) : [evenement];
    return ficheEvenement(evenement, {
      filActif: null, sequence: sequenceReference, index: sequenceReference.findIndex((e) => e.id === evenement.id), filReference: reference,
    });
  }
  function rendreBarreFil(s, fil, sequence) {
    if (!fil) {
      dom.barreFil.hidden = true;
      return;
    }
    const index = sequence.findIndex((e) => e.id === s.selection);
    const position = s.vue === "ensemble" ? "Vue d'ensemble" : s.vue === "bilan" ? "Bilan" : `étape ${index + 1} / ${sequence.length}`;
    dom.barreFil.innerHTML = `<span class="nom" style="color:${echapper(fil.couleur)}">${echapper(fil.nom)}</span><span class="position">${position}</span>`
      + `<button type="button" data-pas="-1" aria-label="Étape précédente"${s.vue === "ensemble" ? " disabled" : ""}>${CHEVRON.gauche}</button>`
      + `<button type="button" data-pas="1" aria-label="Étape suivante"${s.vue === "bilan" ? " disabled" : ""}>${CHEVRON.droite}</button>`
      + `<button type="button" class="quitter" data-quitter>Quitter</button>`;
    dom.barreFil.hidden = false;
  }

  // Ce qui change sur la carte cette année-là, en toutes lettres : les plus grands territoires de chaque sorte.
  function texteChangements(c, annee) {
    const ligne = (titre, liste, a = annee) => {
      const noms = [...new Set(liste.map((p) => nomA(contenu.noms, p, a)))];
      const montres = noms.length === 4 ? 4 : 3; // « et 1 autre » serait plus long que le nom
      const reste = noms.length - montres;
      return noms.length ? `<div><b>${titre}</b> ${echapper(noms.slice(0, montres).join(", "))}${reste > 0 ? ` et ${reste} autre${reste > 1 ? "s" : ""}` : ""}</div>` : "";
    };
    return ligne("Fin de la dépendance :", c.liberes) + ligne("Apparition :", c.apparus) + ligne("Frontières modifiées :", c.modifies) + ligne("Disparition :", c.disparus, annee - 1);
  }

  // ---- Rendu de tout l'écran à partir de l'état ----
  const couleurDe = (evenement, fil) => (fil ?? filParId.get(evenement.fils[0]))?.couleur ?? couleurs.accent;
  function rendre(s, ancien) {
    const fil = s.filActif ? filParId.get(s.filActif) : null;
    const sequence = fil ? sequenceDuFil(fil, parId) : [];
    const change = (cle) => !ancien || s[cle] !== ancien[cle];

    dom.annee.textContent = s.annee;
    if (change("annee")) {
      const c = changements.get(s.annee);
      dom.nouveaux.innerHTML = c ? texteChangements(c, s.annee) : "";
      dom.nouveaux.hidden = !c;
    }
    if (change("pays") || change("annee")) carte.choisirPays(s.pays?.proprietes.cid ?? null);
    dom.filsEnCours.innerHTML = s.couches.evenements
      ? filsEnCours(contenu.fils, s.annee).map((f) => `<button type="button" data-fil="${echapper(f.id)}" style="color:${echapper(f.couleur)}">${echapper(f.nom)}</button>`).join("")
      : "";

    if (change("projection")) {
      if (ancien) carte.changerProjection(s.projection);
      document.querySelectorAll("[data-projection]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.projection === s.projection)));
    }
    if (change("annee") || change("couleurs") || change("periodeProduction")) afficherAnneeSurCarte(s);
    if (change("couches")) {
      carte.afficherCouches(s.couches);
      if (ancien && s.couches.evenements !== ancien.couches.evenements) frise.definirFils(s.couches.evenements ? contenu.fils : []);
    }

    const numeros = fil ? new Map(sequence.map((e, i) => [e.id, i + 1])) : null;
    carte.afficherEvenements(s.couches.evenements
      ? evenementsVisibles(contenu.evenements, s, contenu).map(({ evenement, opacite }) => ({
        evenement, opacite, couleur: couleurDe(evenement, fil), choisi: evenement.id === s.selection, numero: numeros?.get(evenement.id),
      }))
      : []);
    const choisi = s.selection ? parId.get(s.selection) : null;
    carte.afficherSelection(choisi, choisi?.zone ? contenu.zones[choisi.zone] : null);
    carte.afficherTrace(fil ? sequence : null, fil?.couleur);

    frise.afficherAnnee(s.annee);
    if (s.selection !== ancien?.selection) frise.afficherSelection(s.selection);
    if (s.filActif !== ancien?.filActif) frise.afficherFilActif(s.filActif);

    // Panneaux : celui des couches passe devant la fiche.
    const ficheOuverte = Boolean(s.selection || s.filActif);
    if (!ancien || s.selection !== ancien.selection || s.vue !== ancien.vue || s.filActif !== ancien.filActif) {
      dom.fiche.innerHTML = ficheOuverte ? contenuFiche(s, fil, sequence) : "";
      dom.fiche.scrollTop = 0;
    }
    dom.fiche.hidden = !ficheOuverte || s.panneau === "couches";
    if (s.panneau === "couches" && (change("panneau") || change("couches") || change("couleurs") || change("periodeProduction"))) dom.couches.innerHTML = panneauCouches(s);
    dom.couches.hidden = s.panneau !== "couches";
    dom.boutonCouches.setAttribute("aria-expanded", String(s.panneau === "couches"));
    // La carte se centre dans la partie que les panneaux laissent libre : un lieu dont on parle n'est jamais caché.
    const panneau = [dom.fiche, dom.couches].find((p) => !p.hidden);
    document.body.classList.toggle("panneau-ouvert", Boolean(panneau));
    const marges = { top: 0, left: 0, right: panneau && !surTelephone() ? panneau.offsetWidth : 0, bottom: panneau && surTelephone() ? panneau.offsetHeight : 0 };
    const zoomFil = fil && sequence.length ? zoomDuFil(sequence) : undefined;
    if (choisi && choisi.id !== ancien?.selection) {
      carte.voler({ lon: choisi.lon, lat: choisi.lat, zoom: zoomFil, marges });
    } else if (fil && sequence.length && s.vue !== "etape" && (s.vue !== ancien?.vue || s.filActif !== ancien?.filActif)) {
      const [lon, lat] = centreDuFil(sequence);
      carte.voler({ lon, lat, zoom: zoomFil, marges });
    } else carte.menager(marges);
    rendreBarreFil(s, fil, sequence);

    if (change("couleurs") || change("annee") || change("couches") || change("periodeProduction")) rendreLegende(s);
    if (s.objet) {
      if (s.objet !== ancien?.objet || s.annee !== ancien?.annee) montrerInfobulle(texteObjet(s.objet, s), s.objet.point, true);
    } else if (s.pays) placerInfobulle(s.pays.proprietes, s.pays.point);
    else if (ancien?.pays || ancien?.objet) montrerInfobulle(null, null);

    dom.aujourdhui.hidden = s.annee === ANNEE_COURANTE;
    dom.lecture.setAttribute("aria-pressed", String(s.lecture));
    dom.lecture.setAttribute("aria-label", s.lecture ? "Mettre en pause" : "Lancer la lecture");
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
  dom.couches.addEventListener("change", (ev) => {
    const cible = ev.target;
    if (cible.dataset.couche) etat.modifier(modifierCouches({ [cible.dataset.couche]: cible.checked }));
    else if (cible.name === "couleurs" || cible.name === "periode") {
      const changement = cible.name === "couleurs" ? { couleurs: cible.value } : { periodeProduction: cible.value };
      const s = { ...etat.lire(), ...changement };
      // La moyenne porte sur les pays d'aujourd'hui : la carte revient à l'année en cours.
      if (energieDe(s) && s.periodeProduction === "moyenne") { arreterLecture(); changement.annee = ANNEE_COURANTE; }
      etat.modifier(changement);
    }
  });
  dom.couches.addEventListener("click", (ev) => {
    if (ev.target.closest("[data-fermer-panneau]")) etat.modifier({ panneau: null });
    const fil = ev.target.closest("[data-fil]");
    if (fil) ouvrir(fil.dataset.fil);
  });
  dom.infobulle.addEventListener("click", (ev) => {
    if (ev.target.closest("[data-fermer-objet]")) etat.modifier({ objet: null });
  });
  dom.boutonCouches.addEventListener("click", () => etat.modifier({ panneau: etat.lire().panneau === "couches" ? null : "couches", pays: null }));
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
  document.querySelectorAll("[data-projection]").forEach((b) => b.addEventListener("click", () => etat.modifier({ projection: b.dataset.projection })));
  dom.lecture.addEventListener("click", () => (etat.lire().lecture ? arreterLecture() : lancerLecture()));
  // Revenir à l'année en cours, d'un seul toucher.
  dom.aujourdhui.addEventListener("click", () => { arreterLecture(); etat.modifier({ annee: ANNEE_COURANTE }); });

  // ---- Recherche : pays (noms d'époque compris), lieux de Natural Earth, événements ----
  let lieux = null;
  async function chargerLieux() {
    if (lieux) return lieux;
    const geo = await fetch(`${BASE}donnees/geo/lieux.json`).then((r) => r.json());
    const vus = new Set();
    const pays = [];
    for (const [cid, periodes] of Object.entries(contenu.noms)) {
      for (const p of periodes) if (!vus.has(p.nom)) { vus.add(p.nom); pays.push({ n: p.nom, t: "pays", cid }); }
    }
    lieux = [...pays, ...geo, ...contenu.evenements.map((e) => ({ n: e.titre, t: "événement", id: e.id }))];
    for (const l of lieux) l.cle = simplifier(l.n);
    return lieux;
  }
  const simplifier = (texte) => texte.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
  function aller(lieu) {
    if (lieu.t === "événement") return choisir(lieu.id);
    if (lieu.t === "pays") {
      const ou = carte.lieuDuPays(lieu.cid);
      if (ou) carte.voler({ lon: ou.point[0], lat: ou.point[1], zoom: zoomPourSurface(ou.surface) });
      return undefined;
    }
    return carte.voler({ lon: lieu.c[0], lat: lieu.c[1], zoom: lieu.z });
  }
  // Les résultats : d'abord les noms qui commencent par le texte (pays et événements en tête), puis ceux qui le contiennent.
  const FAMILLE = (t) => (t === "pays" || t === "événement" ? t : /ville|capitale/.test(t) ? "ville"
    : /mer|océan|golfe|baie|détroit|fleuve|lac|lagune|estuaire|fjord|récif/.test(t) ? "eau" : /sommet|montagne|désert|plateau|relief/.test(t) ? "relief" : "autre");
  const PRIORITE = { pays: 0, "événement": 1, ville: 2, eau: 3, relief: 4, autre: 5 };
  let trouves = [];
  let actif = 0;
  function rendreResultats() {
    dom.resultats.innerHTML = trouves.map((l, i) => `<li role="option" id="resultat-${i}" data-resultat="${i}" aria-selected="${i === actif}"><i class="famille-${FAMILLE(l.t).normalize("NFD").replace(/\p{Diacritic}/gu, "")}"></i><span>${echapper(l.n)}</span><small>${echapper(l.t)}</small></li>`).join("");
    dom.resultats.hidden = trouves.length === 0;
    dom.recherche.setAttribute("aria-expanded", String(trouves.length > 0));
    if (trouves.length) dom.recherche.setAttribute("aria-activedescendant", `resultat-${actif}`);
    else dom.recherche.removeAttribute("aria-activedescendant");
  }
  async function chercher() {
    const liste = await chargerLieux();
    const texte = simplifier(dom.recherche.value);
    const note = (l) => (l.cle === texte ? 0 : l.cle.startsWith(texte) ? 10 : l.cle.includes(` ${texte}`) ? 20 : 30) + PRIORITE[FAMILLE(l.t)];
    trouves = texte ? liste.filter((l) => l.cle.includes(texte)).map((l) => [note(l), l]).sort((a, b) => a[0] - b[0] || a[1].n.length - b[1].n.length).slice(0, 8).map(([, l]) => l) : [];
    actif = 0;
    rendreResultats();
  }
  function fermerRecherche() {
    dom.recherche.value = "";
    trouves = [];
    rendreResultats();
    dom.recherche.blur();
    dom.entete.classList.remove("recherche-ouverte");
  }
  function retenir(lieu) {
    if (!lieu) return;
    fermerRecherche();
    aller(lieu);
  }
  dom.recherche.addEventListener("focus", () => { chargerLieux(); });
  dom.recherche.addEventListener("input", chercher);
  dom.recherche.addEventListener("keydown", async (ev) => {
    if (ev.key === "Enter") { if (!trouves.length) await chercher(); retenir(trouves[actif]); }
    else if (ev.key === "Escape") fermerRecherche();
    else if ((ev.key === "ArrowDown" || ev.key === "ArrowUp") && trouves.length) {
      ev.preventDefault();
      actif = (actif + (ev.key === "ArrowDown" ? 1 : -1) + trouves.length) % trouves.length;
      rendreResultats();
    }
  });
  dom.resultats.addEventListener("click", (ev) => retenir(trouves[ev.target.closest("[data-resultat]")?.dataset.resultat]));
  document.addEventListener("click", (ev) => {
    if (trouves.length && !ev.target.closest(".recherche-boite")) { trouves = []; rendreResultats(); }
  });
  $("recherche-ouvrir").addEventListener("click", () => {
    dom.entete.classList.add("recherche-ouverte");
    dom.recherche.focus();
  });
  $("recherche-fermer").addEventListener("click", fermerRecherche);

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
  etat.abonner((s) => ecrirePreferences(stockage, { projection: s.projection, couleurs: s.couleurs, couches: s.couches, annee: s.annee, periodeProduction: s.periodeProduction }));
  rendre(etat.lire(), null);
  window.laMap = { etat, carte };
}

demarrer();
