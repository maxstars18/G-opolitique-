// La map : MapLibre, en globe ou en planisphère, avec les couches de couches.js. Les noms (pays, villes, mers…) sont
// placés par MapLibre lui-même, avec les polices fournies par le site.
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
// MapLibre 6 charge son « worker » par une adresse relative que le pré-assemblage de Vite casse :
// on lui donne l'adresse du worker construit par Vite, en développement comme en production.
import urlTravailleur from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { styleDeLaMap, remplissagePays, opaciteLisere, COUCHES_OPTIONNELLES, filtreGisements } from "./couches.js";
import { creerChargeur } from "./chargement.js";
import { tracerPictogramme, tracerSymboleMinerai, SYMBOLES_MINERAIS, COTE_PICTOGRAMME } from "./pictogrammes.js";
import { arcGrandCercle } from "./arcs.js";
import { frontieresTerrestres, traitDeCote, quadrillage } from "./lignes.js";
import { creerVolume, geometrieDuGlobe } from "./volume.js";
import { donneesEtiquette, etiquettesPays } from "./etiquettes.js";
import { filtreFrontieres, dateCarte, campA } from "../monde/etat.js";

maplibregl.setWorkerUrl(urlTravailleur);

const RIEN = ["==", ["get", "cid"], "__aucun__"];
const VIDE = { type: "FeatureCollection", features: [] };
// Fichier de chaque source chargée à la demande (voir COUCHES_OPTIONNELLES).
const FICHIERS = Object.fromEntries(COUCHES_OPTIONNELLES.flatMap((g) => Object.entries(g.sources ?? {})));
const collection = (features) => ({ type: "FeatureCollection", features });

// Petites images dessinées une fois : rayures des colonies, points des villes et des capitales.
function dessiner(cote, trace) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = cote;
  const ctx = canvas.getContext("2d");
  trace(ctx, cote);
  return ctx.getImageData(0, 0, cote, cote);
}
const IMAGES = {
  hachure: (c) => dessiner(8, (ctx, n) => {
    ctx.strokeStyle = c.campColonieTrait;
    ctx.lineWidth = n / 4;
    ctx.beginPath();
    for (const d of [-n, 0, n]) { ctx.moveTo(d, n); ctx.lineTo(d + n, 0); }
    ctx.stroke();
  }),
  "point-ville": (c) => dessiner(12, (ctx) => {
    ctx.fillStyle = c.etiquetteVille;
    ctx.strokeStyle = c.halo;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(6, 6, 3, 0, 2 * Math.PI); ctx.stroke(); ctx.fill();
  }),
  // Les gisements : goutte (pétrole), flamme (gaz), les deux (pétrole et gaz), voir pictogrammes.js.
  ...Object.fromEntries(["petrole", "gaz", "mixte"].map((nature) => [
    `picto-${nature}`, (c) => dessiner(COTE_PICTOGRAMME, (ctx) => tracerPictogramme(ctx, nature, c)),
  ])),
  // Les mines : le symbole chimique du métal (Au, Cu, Fe, Ni).
  ...Object.fromEntries(Object.keys(SYMBOLES_MINERAIS).map((minerai) => [
    `picto-${minerai}`, (c) => dessiner(COTE_PICTOGRAMME, (ctx) => tracerSymboleMinerai(ctx, minerai, c)),
  ])),
  // Un détroit stratégique : un losange rouge sombre bordé de blanc.
  "losange-detroit": (c) => dessiner(22, (ctx, n) => {
    ctx.fillStyle = c.detroit;
    ctx.strokeStyle = c.halo;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(n / 2, 2); ctx.lineTo(n - 2, n / 2); ctx.lineTo(n / 2, n - 2); ctx.lineTo(2, n / 2); ctx.closePath();
    ctx.stroke(); ctx.fill();
  }),
  "point-capitale": (c) => dessiner(16, (ctx) => {
    ctx.fillStyle = c.halo;
    ctx.strokeStyle = c.etiquetteVille;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(8, 8, 5, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c.etiquetteVille;
    ctx.beginPath(); ctx.arc(8, 8, 2.2, 0, 2 * Math.PI); ctx.fill();
  }),
};

// Sources de noms suivies au bord du globe.
const NOMS_AU_BORD = new Set(["pays-noms", "villes", "mers", "reliefs", "sommets", "subdivisions-noms"]);

// Zoom de départ : le globe entier sur un téléphone, un peu plus près sur un grand écran.
export const zoomDeDepart = (largeur, projection) => {
  if (projection === "plan") return Math.max(0, Math.log2(largeur / 512));
  return largeur < 720 ? 1.2 : 2.15;
};

// Couches qu'on touche pour ouvrir une fiche (thème énergie), du dessus vers le dessous.
const COUCHES_A_TOUCHER = ["detroits", "mines-1", "mines-2", "gisements-1", "gisements-2", "gisements-3"];
const NATURE_DE_LA_COUCHE = (id) => (id === "detroits" ? "detroit" : id.startsWith("mines") ? "mine" : "gisement");
// Marge autour du doigt ou du pointeur, en pixels : un petit point se touche mal sur un téléphone.
const MARGE_DU_TOUCHER = 8;

export async function creerCarte(conteneur, { frontieres, couleurs, base, projection, surSurvolPays, surClicPays, surClicEvenement, surClicObjet }) {
  const largeur = conteneur.getBoundingClientRect().width;
  const carte = new maplibregl.Map({
    container: conteneur,
    style: styleDeLaMap(couleurs, { base, projection, finesse: window.devicePixelRatio }),
    center: [10, 30],
    zoom: zoomDeDepart(largeur, projection),
    minZoom: 0,
    // Les données sont au 1:50 millions : au-delà d'une grande région, elles deviendraient grossières.
    maxZoom: 7,
    maxPitch: 0,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    attributionControl: { compact: true },
  });
  carte.touchZoomRotate.disableRotation();
  carte.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
  const ajouterImage = (id) => {
    if (IMAGES[id] && !carte.hasImage(id)) carte.addImage(id, IMAGES[id](couleurs), { pixelRatio: 2 });
  };
  carte.on("styleimagemissing", (e) => ajouterImage(e.id));
  await new Promise((resolve) => carte.on("load", resolve));
  Object.keys(IMAGES).forEach(ajouterImage);
  // Les sources restent derrière le bouton « i » : dépliées d'office, elles couvriraient le bas d'un écran de téléphone.
  conteneur.querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
  carte.getSource("frontieres").setData(frontieres);
  carte.getSource("frontieres-terrestres").setData(frontieresTerrestres(frontieres));
  carte.getSource("quadrillage").setData(quadrillage());
  carte.getSource("oceans").getData().then((mers) => carte.getSource("cotes").setData(traitDeCote(mers)));

  // ---- Les noms près du bord du globe s'effacent (« bord » : 0 caché, 1 plein) ----
  const RAD = Math.PI / 180;
  const vecteur = ([lon, lat]) => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
  const points = new Map(); // source -> [{ v, etat }], dans l'ordre des identifiants donnés par MapLibre
  let enGlobe = projection !== "plan";
  function suivreBord() {
    const horizon = enGlobe ? geometrieDuGlobe(carte).horizon : -2;
    const centre = carte.getCenter();
    const c = vecteur([centre.lng, centre.lat]);
    for (const [source, liste] of points) {
      const seuil = source === "mers" ? 0.34 : source === "villes" ? 0.24 : 0.17; // les noms des océans, larges, s'effacent plus tôt
      liste.forEach((p, id) => {
        if (!p) return;
        const d = p.v[0] * c[0] + p.v[1] * c[1] + p.v[2] * c[2];
        const bord = Math.round(Math.min(1, Math.max(0, ((d - horizon) / (1 - horizon) - seuil) / 0.18)) * 4) / 4;
        if (bord === p.bord) return;
        p.bord = bord;
        carte.setFeatureState({ source, id }, { bord });
      });
    }
  }
  // Pose les données d'une source de noms et retient ses points.
  function poser(id, donnees) {
    carte.getSource(id)?.setData(donnees);
    if (!NOMS_AU_BORD.has(id)) return;
    carte.removeFeatureState({ source: id });
    points.set(id, donnees.features.map((f) => (f.geometry?.type === "Point" ? { v: vecteur(f.geometry.coordinates), bord: 1 } : null)));
    suivreBord();
  }
  const volume = creerVolume(conteneur, carte, () => enGlobe);
  carte.on("move", suivreBord);
  const chargeur = creerChargeur(
    async (id) => {
      const reponse = await fetch(`${base}${FICHIERS[id]}`);
      if (!reponse.ok) throw new Error(`${FICHIERS[id]} : erreur ${reponse.status}`);
      return reponse.json();
    },
    poser,
  );

  const pays = frontieres.features.map((f) => ({ feature: f, ...donneesEtiquette(f) }));
  const visibles = (a) => {
    const d = dateCarte(a);
    return pays.filter(({ feature: f }) => f.properties.debut <= d && f.properties.fin > d);
  };
  let annee = null;
  let mode = "atlas";

  // ---- Interactions : survol (souris) et clic ou toucher (souris et téléphone) ----
  carte.on("mousemove", "pays-remplissage", (e) => surSurvolPays?.(e.features?.[0]?.properties ?? null, e.point));
  carte.on("mouseleave", "pays-remplissage", () => surSurvolPays?.(null, null));
  carte.on("click", (e) => {
    const evenement = carte.getLayer("evenements") ? carte.queryRenderedFeatures(e.point, { layers: ["evenements"] })[0] : null;
    if (evenement?.properties?.id) return surClicEvenement?.(evenement.properties.id);
    const { x, y } = e.point;
    const couches = COUCHES_A_TOUCHER.filter((id) => carte.getLayer(id));
    const objet = carte.queryRenderedFeatures([[x - MARGE_DU_TOUCHER, y - MARGE_DU_TOUCHER], [x + MARGE_DU_TOUCHER, y + MARGE_DU_TOUCHER]], { layers: couches })[0];
    if (objet && surClicObjet) {
      return surClicObjet({ nature: NATURE_DE_LA_COUCHE(objet.layer.id), proprietes: objet.properties, point: e.point });
    }
    const lePays = carte.queryRenderedFeatures(e.point, { layers: ["pays-remplissage"] })[0];
    surClicPays?.(lePays?.properties ?? null, e.point);
  });
  carte.on("mouseenter", "evenements", () => { carte.getCanvas().style.cursor = "pointer"; });
  carte.on("mouseleave", "evenements", () => { carte.getCanvas().style.cursor = ""; });
  for (const id of COUCHES_A_TOUCHER) {
    carte.on("mouseenter", id, () => { carte.getCanvas().style.cursor = "pointer"; });
    carte.on("mouseleave", id, () => { carte.getCanvas().style.cursor = ""; });
  }

  return {
    instance: carte,

    // Les pays de l'année, leurs noms d'époque et, selon le mode, leurs couleurs (« atlas », « camps », « aucune », ou la
    // production d'une énergie : classes = Map cid → classe de l'année, voir src/energie/production.js).
    afficherAnnee(nouvelleAnnee, { camps, noms, mode: nouveauMode = "atlas", classes = null, changements = null }) {
      annee = nouvelleAnnee;
      if (nouveauMode !== mode) {
        mode = nouveauMode;
        carte.setPaintProperty("pays-remplissage", "fill-color", remplissagePays(couleurs, mode));
        carte.setPaintProperty("pays-debord", "line-color", remplissagePays(couleurs, mode));
        carte.setPaintProperty("pays-lisere", "line-opacity", opaciteLisere(mode));
        carte.setLayoutProperty("altitudes", "visibility", mode === "physique" ? "visible" : "none");
      }
      const filtre = filtreFrontieres(annee);
      for (const id of ["pays-debord", "pays-remplissage", "pays-lisere", "pays-contour"]) carte.setFilter(id, filtre);
      // Ce qui a changé dans l'année (src/monde/changements.js) est cerné de rouge brique.
      const touches = changements ? [...changements.liberes, ...changements.apparus, ...changements.modifies].map((p) => p.cid) : [];
      const nouveau = ["all", filtre, ["in", ["get", "cid"], ["literal", touches]]];
      carte.setFilter("pays-nouveaux", nouveau);
      carte.setFilter("pays-nouveaux-contour", nouveau);
      const presents = visibles(annee);
      const colonies = [];
      for (const { feature: f } of presents) {
        const { camp } = campA(camps, f.properties, annee, noms);
        carte.setFeatureState({ source: "frontieres", id: f.id }, { camp: mode === "camps" ? camp : null, classe: classes?.get(f.properties.cid) ?? null });
        if (mode === "camps" && camp === "colonie") colonies.push(f.id);
      }
      carte.setFilter("pays-colonies", ["all", filtre, ["in", ["id"], ["literal", colonies]]]);
      for (const rang of [1, 2, 3]) carte.setFilter(`gisements-${rang}`, filtreGisements(rang, annee));
      carte.setFilter("gisements-noms", filtreGisements(1, annee));
      poser("pays-noms", etiquettesPays(presents, noms, annee));
    },

    // Met en valeur le pays touché (null : aucun).
    choisirPays(cid) {
      const filtre = cid == null || annee == null ? RIEN : ["all", filtreFrontieres(annee), ["==", ["get", "cid"], cid]];
      carte.setFilter("pays-choisi", filtre);
      carte.setFilter("pays-choisi-contour", filtre);
    },

    // couches : { relief: true, villes: false, … } (clés de COUCHES_OPTIONNELLES). Les données d'une couche allumée
    // pour la première fois sont téléchargées à ce moment-là.
    afficherCouches(couches) {
      const aCharger = [];
      for (const groupe of COUCHES_OPTIONNELLES) {
        const visible = couches[groupe.id] !== false;
        for (const id of groupe.couches) if (carte.getLayer(id)) carte.setLayoutProperty(id, "visibility", visible ? "visible" : "none");
        if (visible) aCharger.push(...Object.keys(groupe.sources ?? {}));
      }
      return chargeur.activer(aCharger);
    },

    // Les détroits stratégiques du contenu (contenu.json) : un point et un nom chacun.
    afficherDetroits(detroits) {
      carte.getSource("detroits").setData(collection(detroits.map((d) => ({
        type: "Feature", properties: { id: d.id, nom: d.nom }, geometry: { type: "Point", coordinates: [d.lon, d.lat] },
      }))));
    },

    changerProjection(nouvelle) {
      enGlobe = nouvelle !== "plan";
      carte.setProjection({ type: enGlobe ? "globe" : "mercator" });
      suivreBord();
      volume.suivre();
    },

    // elements : [{ evenement, opacite, couleur, choisi?, numero? }]
    afficherEvenements(elements) {
      const vus = new Map();
      const features = elements.map(({ evenement: e, opacite, couleur, choisi, numero }) => {
        // Dans un fil, des étapes au même endroit (Berlin) se rangent côte à côte.
        const cle = `${e.lon},${e.lat}`;
        const rang = vus.get(cle) ?? 0;
        vus.set(cle, rang + 1);
        const proprietes = { id: e.id, opacite, couleur, choisi: Boolean(choisi), rayon: numero ? 8 : choisi ? 6 : 4.5 };
        if (numero) proprietes.numero = numero;
        return { type: "Feature", properties: proprietes, geometry: { type: "Point", coordinates: [e.lon + (numero ? rang * 1.6 : 0), e.lat] } };
      });
      carte.getSource("evenements").setData(collection(features));
    },

    afficherSelection(evenement, zone = null) {
      if (!evenement) {
        carte.getSource("selection").setData(VIDE);
        carte.getSource("arcs").setData(VIDE);
        carte.getSource("zones").setData(VIDE);
        return;
      }
      const concernes = new Set(evenement.pays ?? []);
      const contours = annee == null ? [] : visibles(annee).filter(({ feature: f }) => concernes.has(f.properties.cid)).map(({ feature }) => feature);
      carte.getSource("selection").setData(collection(contours));
      carte.getSource("arcs").setData(collection((evenement.arcs ?? []).map(([a, b]) => ({
        type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: arcGrandCercle(a, b) },
      }))));
      carte.getSource("zones").setData(zone ?? VIDE);
    },

    afficherTrace(evenements, couleur) {
      if (!evenements || evenements.length < 2) {
        carte.getSource("trace").setData(VIDE);
        return;
      }
      const coordonnees = [];
      for (let i = 1; i < evenements.length; i++) {
        const troncon = arcGrandCercle([evenements[i - 1].lon, evenements[i - 1].lat], [evenements[i].lon, evenements[i].lat], 32);
        coordonnees.push(...(i === 1 ? troncon : troncon.slice(1)));
      }
      carte.getSource("trace").setData(collection([{ type: "Feature", properties: { couleur }, geometry: { type: "LineString", coordinates: coordonnees } }]));
    },

    // Le point et la surface d'un pays présent à l'année affichée (pour la recherche), ou null.
    lieuDuPays(cid) {
      const present = annee == null ? null : visibles(annee).find(({ feature: f }) => f.properties.cid === cid);
      const dernier = present ?? [...pays].reverse().find(({ feature: f }) => f.properties.cid === cid);
      return dernier ? { point: dernier.point, surface: dernier.surface } : null;
    },

    voler({ lon, lat, zoom, marges = carte.getPadding() }) {
      carte.flyTo({ center: [lon, lat], zoom: zoom ?? carte.getZoom(), padding: marges, duration: 1200, essential: true });
    },

    // Laisse libre la place d'un panneau ouvert ({ top, right, bottom, left } en pixels).
    menager(marges) {
      const actuelles = carte.getPadding();
      if (carte.isMoving() || Object.keys(marges).every((c) => Math.abs((actuelles[c] ?? 0) - marges[c]) < 1)) return;
      carte.easeTo({ padding: marges, duration: 350 });
    },

    redimensionner() {
      carte.resize();
    },
  };
}
