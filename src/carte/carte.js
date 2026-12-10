// La carte : un globe MapLibre avec nos couches, et un calque où l'on dessine les noms de pays et les numéros d'étapes.
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
// MapLibre 6 charge son « worker » par une adresse relative que le pré-assemblage de Vite casse :
// on lui donne l'adresse du worker construit par Vite, en développement comme en production.
import urlTravailleur from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

maplibregl.setWorkerUrl(urlTravailleur);
import { styleDeBase } from "./couches.js";
import { arcGrandCercle } from "./arcs.js";
import { donneesEtiquette, visibleSurGlobe, placerEtiquettes } from "./etiquettes.js";
import { filtreFrontieres, dateCarte, campA, nomA } from "../monde/etat.js";

const VIDE = { type: "FeatureCollection", features: [] };
const collection = (features) => ({ type: "FeatureCollection", features });

// Motif des colonies : rayures fines dans les deux tons de --camp-colonie.
function imageHachure(c, cote = 8) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = cote;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = c.campColonieTrait;
  ctx.fillRect(0, 0, cote, cote);
  ctx.strokeStyle = c.campColonie;
  ctx.lineWidth = cote / 3;
  ctx.beginPath();
  for (const d of [-cote, 0, cote]) {
    ctx.moveTo(d, cote);
    ctx.lineTo(d + cote, 0);
  }
  ctx.stroke();
  return ctx.getImageData(0, 0, cote, cote);
}

// Un nom de pays n'apparaît que si le pays est assez grand pour le zoom courant.
const surfaceMinimale = (zoom) => 0.01 / 4 ** (zoom - 1.5);

export async function creerCarte(conteneur, { frontieres, frontieresActuelles, couleurs, surSurvolPays, surClicEvenement }) {
  const carte = new maplibregl.Map({
    container: conteneur,
    style: styleDeBase(couleurs),
    center: [10, 30],
    zoom: 1.9,
    // Pas de fond de carte détaillé : au-delà d'une région, il n'y aurait plus rien à voir.
    minZoom: 0.8,
    maxZoom: 7,
    maxPitch: 0,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    // Les sources sont citées dans le pied de page de l'appli.
    attributionControl: false,
  });
  carte.on("styleimagemissing", (e) => {
    if (e.id === "hachure" && !carte.hasImage("hachure")) carte.addImage("hachure", imageHachure(couleurs), { pixelRatio: 2 });
  });
  await new Promise((resolve) => carte.on("load", resolve));
  if (!carte.hasImage("hachure")) carte.addImage("hachure", imageHachure(couleurs), { pixelRatio: 2 });
  carte.getSource("frontieres").setData(frontieres);
  carte.getSource("actuelles").setData(frontieresActuelles);

  const pays = frontieres.features.map((f) => ({ feature: f, ...donneesEtiquette(f) }));
  let annee = null;
  let etiquettes = [];
  let numeros = [];

  // ---- Calque des noms et des numéros ----
  const calque = document.createElement("canvas");
  calque.className = "carte-calque";
  conteneur.appendChild(calque);
  const largeurs = new Map();
  function dessinerCalque() {
    const { width, height } = conteneur.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    if (calque.width !== Math.round(width * ratio) || calque.height !== Math.round(height * ratio)) {
      calque.width = Math.round(width * ratio);
      calque.height = Math.round(height * ratio);
      calque.style.width = `${width}px`;
      calque.style.height = `${height}px`;
    }
    const ctx = calque.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const centre = carte.getCenter();
    const vue = [centre.lng, centre.lat];
    const dans = (p) => p.x >= 0 && p.y >= 0 && p.x <= width && p.y <= height;

    ctx.font = `500 10px ${couleurs.policeInterface}`;
    ctx.letterSpacing = "0.08em";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const seuil = surfaceMinimale(carte.getZoom());
    const candidats = [];
    for (const e of etiquettes) {
      if (e.surface < seuil || !visibleSurGlobe(e.point, vue)) continue;
      const p = carte.project(e.point);
      if (dans(p)) candidats.push({ texte: e.texte, x: p.x, y: p.y, priorite: e.surface });
    }
    const mesurer = (texte) => {
      if (!largeurs.has(texte)) largeurs.set(texte, ctx.measureText(texte).width);
      return largeurs.get(texte);
    };
    ctx.lineWidth = 3;
    ctx.strokeStyle = couleurs.fond;
    ctx.fillStyle = couleurs.texteDoux;
    for (const e of placerEtiquettes(candidats, mesurer, 12)) {
      ctx.strokeText(e.texte, e.x, e.y);
      ctx.fillText(e.texte, e.x, e.y);
    }

    ctx.font = `600 9.5px ${couleurs.policeInterface}`;
    ctx.letterSpacing = "0px";
    ctx.fillStyle = couleurs.fond;
    for (const n of numeros) {
      if (!visibleSurGlobe(n.point, vue)) continue;
      const p = carte.project(n.point);
      if (dans(p)) ctx.fillText(String(n.numero), p.x, p.y + 0.5);
    }
  }
  carte.on("render", dessinerCalque);

  // ---- Interactions ----
  carte.on("mousemove", "pays-remplissage", (e) => surSurvolPays?.(e.features?.[0]?.properties ?? null, e.point));
  carte.on("mouseleave", "pays-remplissage", () => surSurvolPays?.(null, null));
  carte.on("click", "evenements", (e) => {
    const id = e.features?.[0]?.properties?.id;
    if (id) surClicEvenement?.(id);
  });
  carte.on("mouseenter", "evenements", () => { carte.getCanvas().style.cursor = "pointer"; });
  carte.on("mouseleave", "evenements", () => { carte.getCanvas().style.cursor = ""; });

  const visibles = (a) => {
    const d = dateCarte(a);
    return pays.filter(({ feature: f }) => f.properties.debut <= d && f.properties.fin > d);
  };

  return {
    instance: carte,

    afficherAnnee(nouvelleAnnee, { camps, noms, couleursActives = true }) {
      annee = nouvelleAnnee;
      const filtre = filtreFrontieres(annee);
      carte.setFilter("pays-remplissage", filtre);
      carte.setFilter("pays-contour", filtre);
      const colonies = [];
      const presents = visibles(annee);
      for (const { feature: f } of presents) {
        const { camp } = campA(camps, f.properties, annee, noms);
        carte.setFeatureState({ source: "frontieres", id: f.id }, { camp: couleursActives ? camp : null });
        if (couleursActives && camp === "colonie") colonies.push(f.id);
      }
      carte.setFilter("pays-colonies", ["all", filtre, ["in", ["id"], ["literal", colonies]]]);
      etiquettes = presents.map(({ feature: f, point, surface }) => ({
        texte: nomA(noms, f.properties, annee).toUpperCase(), point, surface,
      }));
      carte.triggerRepaint();
    },

    // elements : [{ evenement, opacite, couleur, choisi?, numero? }]
    afficherEvenements(elements) {
      const vus = new Map();
      const features = elements.map(({ evenement: e, opacite, couleur, choisi, numero }) => {
        // Dans un fil, des étapes au même endroit (Berlin) se rangent côte à côte.
        const cle = `${e.lon},${e.lat}`;
        const rang = vus.get(cle) ?? 0;
        vus.set(cle, rang + 1);
        const point = [e.lon + (numero ? rang * 1.6 : 0), e.lat];
        return {
          type: "Feature",
          properties: { id: e.id, opacite, couleur, choisi: Boolean(choisi), rayon: numero ? 8 : choisi ? 6 : 4.5, numero: numero ?? null },
          geometry: { type: "Point", coordinates: point },
        };
      });
      numeros = features.filter((f) => f.properties.numero).map((f) => ({ numero: f.properties.numero, point: f.geometry.coordinates }));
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

    voler({ lon, lat, zoom }) {
      carte.flyTo({ center: [lon, lat], zoom: zoom ?? carte.getZoom(), duration: 1200, essential: true });
    },

    redimensionner() {
      carte.resize();
    },
  };
}
