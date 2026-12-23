// Style MapLibre de la map : un atlas sobre. Les pays de l'époque (CShapes) en couleurs politiques douces, le relief ombré,
// puis la mer et ses fonds, posés par-dessus : c'est elle qui découpe les côtes, nettes et les mêmes pour tous les tracés.
// Ensuite lacs et fleuves, frontières à liseré, noms (mers, reliefs, fleuves, États, villes, pays) et, par-dessus, les
// événements. Tout vient du site lui-même : données, tuiles du relief et polices des noms (aucun service extérieur).

const vide = () => ({ type: "geojson", data: { type: "FeatureCollection", features: [] } });
const RIEN = ["==", ["get", "cid"], "__aucun__"]; // aucun tracé tant qu'une année n'est pas choisie
const NATURAL_EARTH = "Natural Earth (domaine public)";
const POLICE = { normale: ["Noto Sans Regular"], moyenne: ["Noto Sans Medium"], italique: ["Source Serif Italic"], pays: ["Source Serif Semibold"], oceans: ["Source Serif Semibold Italic"] };
const selonZoom = (...paires) => ["interpolate", ["linear"], ["zoom"], ...paires];

// Les couches qu'on allume ou éteint dans le panneau « Couches » ; la clé est celle des préférences. « sources » : les
// fichiers de données de la couche (chemins relatifs au site), téléchargés seulement quand on l'allume (chargement.js).
const fichierGeo = (nom) => `donnees/geo/${nom}.geojson`;
export const COUCHES_OPTIONNELLES = [
  { id: "relief", libelle: "Relief ombré", groupe: "Fond", couches: ["relief"] },
  { id: "fondsMarins", libelle: "Fonds marins", groupe: "Fond", couches: ["fonds-marins"] },
  { id: "quadrillage", libelle: "Méridiens, tropiques, équateur", groupe: "Fond", couches: ["quadrillage", "lignes-nommees", "lignes-noms"] },
  {
    id: "hydrographie", libelle: "Fleuves et lacs", groupe: "Repères", couches: ["lacs", "fleuves", "fleuves-petits", "lacs-noms", "fleuves-noms"],
    sources: { lacs: fichierGeo("lacs"), fleuves: fichierGeo("fleuves") },
  },
  {
    id: "reliefsNoms", libelle: "Montagnes, déserts, sommets", groupe: "Repères", couches: ["reliefs-3", "reliefs-2", "reliefs-1", "sommets"],
    sources: { reliefs: fichierGeo("reliefs"), sommets: fichierGeo("sommets") },
  },
  { id: "mers", libelle: "Mers et océans", groupe: "Repères", couches: ["mers-3", "mers-2", "mers-1"], sources: { mers: fichierGeo("mers") } },
  { id: "villes", libelle: "Villes", groupe: "Repères", couches: ["villes-3", "villes-2", "villes-1"], sources: { villes: fichierGeo("villes") } },
  {
    id: "subdivisions", libelle: "États et provinces", groupe: "Repères", couches: ["subdivisions", "subdivisions-noms"],
    sources: { subdivisions: fichierGeo("subdivisions-lignes"), "subdivisions-noms": fichierGeo("subdivisions-noms") },
  },
  {
    id: "frontieresActuelles", libelle: "Frontières d'aujourd'hui", groupe: "Repères", couches: ["frontieres-actuelles"],
    sources: { actuelles: fichierGeo("frontieres-actuelles") },
  },
  {
    id: "gisements", libelle: "Gisements de pétrole et de gaz", groupe: "Énergie",
    couches: ["gisements-3", "gisements-2", "gisements-1", "gisements-noms"], sources: { gisements: "donnees/energie/gisements.geojson" },
  },
  { id: "detroits", libelle: "Détroits stratégiques", groupe: "Énergie", couches: ["detroits", "detroits-noms"] },
  {
    id: "mines", libelle: "Mines d'or, de cuivre, de fer, de nickel", groupe: "Énergie",
    couches: ["mines-2", "mines-1", "mines-noms"], sources: { mines: "donnees/mineraux/mines.geojson" },
  },
  { id: "evenements", libelle: "Événements et fils", groupe: "Thèmes", couches: ["evenements-lueur", "evenements", "numeros"] },
];

// Couleur des pays : « atlas » (carte politique, voisins de couleurs différentes), « camps » (guerre froide), « aucune »,
// « physique » (altitudes : les pays deviennent transparents), ou la production de l'année : « petrole », « gaz », « charbon » (thème énergie).
export function remplissagePays(c, mode) {
  if (mode === "camps") {
    return [
      "match", ["coalesce", ["feature-state", "camp"], "aucun"],
      "otan", c.campOtan, "allie", c.campAllie, "communiste", c.campCommuniste, "colonie", c.campColonie,
      c.campAucun,
    ];
  }
  if (mode === "aucune") return c.terre;
  if (mode === "physique") return "rgba(0, 0, 0, 0)";
  // Les minerais partagent une même gamme (vert-de-gris) ; la classe vient du rang du pays.
  const energie = { petrole: "Petrole", gaz: "Gaz", charbon: "Charbon" }[mode]
    ?? (["lithium", "cobalt", "nickel", "cuivre", "terres-rares", "graphite", "fer", "or"].includes(mode) ? "Minerai" : null);
  if (energie) {
    // Production d'énergie (thème énergie) : la classe de l'année, posée sur chaque pays par carte.afficherAnnee.
    return ["match", ["coalesce", ["feature-state", "classe"], -1], ...[0, 1, 2, 3, 4].flatMap((k) => [k, c[`production${energie}${k}`]]), c.sansDonnee];
  }
  return ["match", ["get", "teinte"], 0, c.pays0, 1, c.pays1, 2, c.pays2, 3, c.pays3, 4, c.pays4, 5, c.pays5, c.terre];
}

// Le liseré de couleur le long des frontières : seulement sur la carte politique, où il reprend la teinte du pays.
export const opaciteLisere = (mode) => (mode === "atlas" ? 0.6 : 0);

// Les gisements d'un rang (1 : les 100 plus gros, 2 : les 1 000 suivants, 3 : les autres) déjà découverts à l'année
// donnée (aucun tant que l'année n'est pas choisie).
export const filtreGisements = (rang, annee) => ["all", ["==", ["get", "rang"], rang], ["<=", ["get", "apparition"], annee ?? -1]];
const ZOOM_DES_GISEMENTS = { 1: 0, 2: 2.6, 3: 4.2 };

export function styleDeLaMap(c, { base, projection = "globe", finesse = 1 }) {
  // Sur un écran fin (téléphone), les tuiles s'affichent deux fois plus petites : le relief garde toute sa netteté.
  const tileSize = finesse > 1.4 ? 128 : 256;
  const tuiles = (jeu, maxzoom, attribution) => ({ type: "raster", tiles: [`${base}${jeu}/{z}/{x}/{y}.webp`], tileSize, maxzoom, attribution });
  const ALTITUDES = "Altitudes et fonds marins : ETOPO1 (NOAA), GMTED2010 (USGS), domaine public";
  const geo = (fichier) => ({ type: "geojson", data: `${base}${fichierGeo(fichier)}`, attribution: NATURAL_EARTH });
  // Les sources des couches optionnelles naissent vides : la carte les remplit quand on allume la couche.
  const aLaDemande = () => ({ ...vide(), generateId: true, attribution: NATURAL_EARTH });
  const halo = { "text-halo-color": c.halo, "text-halo-width": 1.4, "text-halo-blur": 0.8 };
  // Près du bord du globe, un nom s'efface au lieu de déborder dans le vide (carte.js pose « bord » : 0 à 1).
  const auBord = ["coalesce", ["feature-state", "bord"], 1];

  // Une couche de noms : texte, police, taille, couleur, et ce qui varie d'une couche à l'autre.
  const noms = (id, source, { minzoom = 0, filtre, police, taille, couleur, majuscules = false, espacement = 0, layout = {}, paint = {} }) => ({
    id, type: "symbol", source, minzoom,
    ...(filtre ? { filter: filtre } : {}),
    layout: {
      "text-field": ["get", "nom"],
      "text-font": police,
      "text-size": taille,
      "text-transform": majuscules ? "uppercase" : "none",
      "text-letter-spacing": espacement,
      "text-max-width": 8,
      "text-padding": 3,
      ...layout,
    },
    paint: { "text-color": couleur, "text-opacity": auBord, "icon-opacity": auBord, ...halo, ...paint },
  });
  const classe = (k) => ["==", ["get", "classe"], k];
  // Taille du pictogramme d'un gisement (1 = 32 pixels) et écart de son nom, selon la racine de la production.
  const racineProduction = ["sqrt", ["coalesce", ["get", "bep_j"], 0]];
  const tailleGisement = ["interpolate", ["linear"], racineProduction, 0, 0.32, 300, 0.5, 1800, 1.3];
  const tailleMine = ["interpolate", ["linear"], ["get", "taille"], 0, 0.34, 1, 1.25];
  const ecartNomGisement = ["interpolate", ["linear"], racineProduction, 0, 0.7, 300, 1, 1800, 2.3];

  const villes = (k, minzoom, taille) => noms(`villes-${k}`, "villes", {
    minzoom, filtre: classe(k), police: k === 1 ? POLICE.moyenne : POLICE.normale, taille, couleur: c.etiquetteVille,
    layout: {
      "icon-image": ["case", ["get", "capitale"], "point-capitale", "point-ville"],
      "text-anchor": "left", "text-justify": "left", "text-offset": [0.6, 0], "symbol-sort-key": ["get", "rang"],
    },
  });
  const pays = (k, minzoom, taille) => noms(`pays-noms-${k}`, "pays-noms", {
    minzoom, filtre: classe(k), police: POLICE.pays, taille, couleur: c.etiquettePays, majuscules: true, espacement: 0.13,
    layout: { "symbol-sort-key": ["get", "ordre"], "text-max-width": 7 },
  });
  const mers = (k, minzoom, taille, majuscules, espacement) => noms(`mers-${k}`, "mers", {
    minzoom, filtre: classe(k), police: k === 1 ? POLICE.oceans : POLICE.italique, taille, couleur: c.etiquetteMer, majuscules, espacement,
    layout: { "symbol-sort-key": ["get", "zmin"] }, paint: { "text-halo-color": c.haloMer, "text-halo-width": 1.2, "text-halo-blur": 1 },
  });
  const reliefs = (k, minzoom, taille) => noms(`reliefs-${k}`, "reliefs", {
    minzoom, filtre: classe(k), police: POLICE.italique, taille, couleur: c.etiquetteRelief, majuscules: true, espacement: 0.2,
    layout: { "symbol-sort-key": ["get", "zmin"] },
  });

  return {
    version: 8,
    projection: { type: projection === "plan" ? "mercator" : "globe" },
    sky: { "atmosphere-blend": 0 },
    glyphs: `${base}glyphs/{fontstack}/{range}.pbf`,
    sources: {
      oceans: geo("oceans"),
      cotes: vide(),
      "frontieres-terrestres": vide(),
      quadrillage: vide(),
      glaces: geo("glaces"),
      "fonds-marins": tuiles("fonds-marins", 5, ALTITUDES),
      altitudes: tuiles("altitudes", 5, ALTITUDES),
      frontieres: { ...vide(), attribution: "Frontières de l'époque : CShapes 2.0 (ETH Zurich), CC BY-NC-SA 4.0" },
      actuelles: aLaDemande(),
      relief: tuiles("relief", 6, NATURAL_EARTH),
      lacs: aLaDemande(),
      fleuves: aLaDemande(),
      subdivisions: aLaDemande(),
      "subdivisions-noms": aLaDemande(),
      reliefs: aLaDemande(),
      sommets: aLaDemande(),
      mers: aLaDemande(),
      villes: aLaDemande(),
      "pays-noms": { ...vide(), generateId: true },
      zones: vide(),
      selection: vide(),
      arcs: vide(),
      trace: vide(),
      evenements: vide(),
      gisements: { ...vide(), attribution: "Gisements : Global Energy Monitor (GOGET, mars 2026), CC BY 4.0" },
      detroits: { ...vide(), attribution: "Détroits et production d'énergie : EIA (domaine public)" },
      mines: { ...vide(), attribution: "Mines : Jasansky et al., base ouverte des mines (2023), CC BY 4.0" },
    },
    layers: [
      { id: "fond", type: "background", paint: { "background-color": c.terre } },
      { id: "altitudes", type: "raster", source: "altitudes", layout: { visibility: "none" }, paint: { "raster-fade-duration": 0 } },
      // Un pays un peu gonflé sous les autres : il comble les vides entre son tracé et la vraie côte. La mer recouvre
      // ce qui dépasse, et les remplissages ce qui mord sur un voisin.
      { id: "pays-debord", type: "line", source: "frontieres", filter: RIEN, layout: { "line-join": "round" }, paint: { "line-color": remplissagePays(c, "atlas"), "line-width": selonZoom(1, 3, 4, 9, 7, 44) } },
      { id: "pays-remplissage", type: "fill", source: "frontieres", filter: RIEN, paint: { "fill-color": remplissagePays(c, "atlas") } },
      { id: "pays-colonies", type: "fill", source: "frontieres", filter: RIEN, paint: { "fill-pattern": "hachure", "fill-opacity": 0.55 } },
      { id: "glaces", type: "fill", source: "glaces", paint: { "fill-color": c.glace, "fill-opacity": 0.92 } },
      { id: "relief", type: "raster", source: "relief", paint: { "raster-opacity": Number(c.reliefOpacite), "raster-fade-duration": 0 } },
      {
        id: "pays-lisere", type: "line", source: "frontieres-terrestres", filter: RIEN, layout: { "line-join": "round" },
        paint: {
          "line-color": ["match", ["get", "teinte"], ...[0, 1, 2, 3, 4, 5].flatMap((k) => [k, c[`lisere${k}`]]), c.frontiere],
          "line-width": selonZoom(1, 1.4, 4, 3.4, 7, 7), "line-offset": selonZoom(1, 0.7, 4, 1.7, 7, 3.5), "line-opacity": opaciteLisere("atlas"),
        },
      },
      // Sous la mer, pour que leurs contours s'arrêtent à la côte : les tracés apparus dans l'année, les pays d'un
      // événement, le pays touché.
      { id: "pays-nouveaux", type: "fill", source: "frontieres", filter: RIEN, paint: { "fill-color": c.nouveau, "fill-opacity": 0.1 } },
      { id: "pays-nouveaux-contour", type: "line", source: "frontieres", filter: RIEN, layout: { "line-join": "round" }, paint: { "line-color": c.nouveau, "line-width": selonZoom(1, 2.6, 6, 6) } },
      { id: "zones", type: "fill", source: "zones", paint: { "fill-color": c.accent, "fill-opacity": 0.15, "fill-outline-color": c.accent } },
      { id: "selection-contour", type: "line", source: "selection", layout: { "line-join": "round" }, paint: { "line-color": c.encre, "line-width": selonZoom(1, 2, 6, 3.6) } },
      { id: "pays-choisi", type: "fill", source: "frontieres", filter: RIEN, paint: { "fill-color": c.accent, "fill-opacity": 0.14 } },
      { id: "pays-choisi-contour", type: "line", source: "frontieres", filter: RIEN, layout: { "line-join": "round" }, paint: { "line-color": c.accent, "line-width": selonZoom(1, 2.4, 6, 4.5) } },

      { id: "mer", type: "fill", source: "oceans", paint: { "fill-color": c.ocean } },
      { id: "fonds-marins", type: "raster", source: "fonds-marins", paint: { "raster-fade-duration": 0 } },
      { id: "quadrillage", type: "line", source: "quadrillage", filter: ["==", ["get", "nature"], "grille"], paint: { "line-color": c.quadrillage, "line-width": 0.6, "line-opacity": 0.28 } },
      { id: "lignes-nommees", type: "line", source: "quadrillage", filter: ["==", ["get", "nature"], "nommee"], paint: { "line-color": c.quadrillage, "line-width": 0.9, "line-opacity": 0.55, "line-dasharray": [5, 3] } },
      { id: "lacs", type: "fill", source: "lacs", paint: { "fill-color": c.lac, "fill-outline-color": c.fleuve } },
      {
        id: "fleuves", type: "line", source: "fleuves", filter: ["<=", ["get", "rang"], 4],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": c.fleuve, "line-width": selonZoom(1, ["case", ["<=", ["get", "rang"], 2], 0.8, 0.5], 6, ["case", ["<=", ["get", "rang"], 2], 1.8, 1.2]) },
      },
      {
        id: "fleuves-petits", type: "line", source: "fleuves", minzoom: 3.5, filter: [">", ["get", "rang"], 4],
        layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": c.fleuve, "line-width": selonZoom(3.5, 0.4, 7, 0.9) },
      },
      { id: "cote-lueur", type: "line", source: "cotes", minzoom: 2, paint: { "line-color": c.halo, "line-width": selonZoom(2, 1.5, 7, 7), "line-blur": selonZoom(2, 1.5, 7, 6), "line-opacity": 0.45 } },
      { id: "cote", type: "line", source: "cotes", layout: { "line-join": "round" }, paint: { "line-color": c.cote, "line-width": selonZoom(1, 0.45, 6, 1) } },
      { id: "subdivisions", type: "line", source: "subdivisions", minzoom: 2.4, paint: { "line-color": c.subdivision, "line-width": selonZoom(2.4, 0.4, 7, 0.9), "line-dasharray": [4, 2] } },
      { id: "pays-contour", type: "line", source: "frontieres-terrestres", filter: RIEN, layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": c.frontiere, "line-width": selonZoom(1, 0.55, 6, 1.4) } },
      { id: "frontieres-actuelles", type: "line", source: "actuelles", paint: { "line-color": c.frontiereActuelle, "line-width": 0.7, "line-dasharray": [2, 2] } },
      { id: "arcs-lueur", type: "line", source: "arcs", layout: { "line-cap": "round" }, paint: { "line-color": c.halo, "line-width": 4.5, "line-opacity": 0.7, "line-blur": 1 } },
      { id: "arcs", type: "line", source: "arcs", layout: { "line-cap": "round" }, paint: { "line-color": c.encre, "line-width": 1.8, "line-opacity": 0.9 } },
      { id: "trace-fil", type: "line", source: "trace", paint: { "line-color": ["get", "couleur"], "line-width": 1.8, "line-opacity": 0.85, "line-dasharray": [1, 1.6] } },

      // Thème énergie : les gisements, du rang 3 (dessous, de près seulement) au rang 1 (dessus, toujours). Chacun est un
      // pictogramme (goutte : pétrole, flamme : gaz, les deux : gisement mixte, dessinés dans carte.js) dont la taille
      // suit la racine de la production (équivalent pétrole) ; un petit pictogramme quand elle n'est pas publiée.
      ...[3, 2, 1].map((rang) => ({
        id: `gisements-${rang}`, type: "symbol", source: "gisements", minzoom: ZOOM_DES_GISEMENTS[rang], filter: filtreGisements(rang, null),
        layout: {
          "icon-image": ["match", ["get", "carburant"], "petrole", "picto-petrole", "gaz", "picto-gaz", "picto-mixte"],
          "icon-size": selonZoom(1, ["*", 0.8, tailleGisement], 7, ["*", 1.4, tailleGisement]),
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
          // Les petits par-dessus les gros : quand deux pictogrammes se chevauchent, on peut toucher les deux.
          "symbol-sort-key": ["-", 0, ["coalesce", ["get", "bep_j"], 0]],
        },
      })),
      // Minerais : les mines, un logo par métal (symbole chimique, dessiné dans carte.js) dont la taille suit la
      // production, rapportée à la plus grosse mine du même métal ; les 40 plus grosses de chaque métal toujours, les
      // autres de plus près.
      ...[2, 1].map((rang) => ({
        id: `mines-${rang}`, type: "symbol", source: "mines", minzoom: rang === 1 ? 0 : 3, filter: ["==", ["get", "rang"], rang],
        layout: {
          "icon-image": ["match", ["get", "minerai"], "or", "picto-or", "cuivre", "picto-cuivre", "fer", "picto-fer", "picto-nickel"],
          "icon-size": selonZoom(1, ["*", 0.8, tailleMine], 7, ["*", 1.4, tailleMine]),
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
          "symbol-sort-key": ["-", 0, ["get", "taille"]],
        },
      })),
      {
        id: "detroits", type: "symbol", source: "detroits",
        layout: { "icon-image": "losange-detroit", "icon-size": selonZoom(1, 0.85, 6, 1.15), "icon-allow-overlap": true, "icon-ignore-placement": true },
      },

      noms("lignes-noms", "quadrillage", {
        minzoom: 1.6, filtre: ["==", ["get", "nature"], "nommee"], police: POLICE.italique, taille: selonZoom(1.6, 10, 6, 12), couleur: c.quadrillage, espacement: 0.06,
        layout: { "symbol-placement": "line", "symbol-spacing": 420, "text-offset": [0, -0.7] }, paint: { "text-halo-color": c.haloMer, "text-halo-width": 0.8 },
      }),
      mers(3, 4, 12, false, 0.04),
      mers(2, 2.2, selonZoom(2, 12, 6, 15), false, 0.07),
      mers(1, 0, selonZoom(0, 11, 4, 17), true, 0.32),
      reliefs(3, 4.5, 10.5),
      reliefs(2, 3, selonZoom(3, 10.5, 6, 12.5)),
      reliefs(1, 1.4, selonZoom(1.4, 10.5, 5, 13.5)),
      noms("sommets", "sommets", {
        minzoom: 5.5, police: POLICE.normale, taille: 10, couleur: c.etiquetteRelief,
        layout: {
          "text-field": ["format", ["concat", "▲ ", ["get", "nom"]], {}, "\n", {}, ["concat", ["to-string", ["get", "alt"]], " m"], { "font-scale": 0.85 }],
          "symbol-sort-key": ["-", 0, ["get", "alt"]],
        },
      }),
      noms("gisements-noms", "gisements", {
        minzoom: 3.2, filtre: filtreGisements(1, null), police: POLICE.italique, taille: 10, couleur: c.etiquetteGisement,
        layout: { "text-variable-anchor": ["left", "right"], "text-radial-offset": ecartNomGisement, "symbol-sort-key": ["-", 0, ["coalesce", ["get", "bep_j"], 0]] },
      }),
      noms("mines-noms", "mines", {
        minzoom: 3.4, filtre: ["==", ["get", "rang"], 1], police: POLICE.italique, taille: 10, couleur: c.etiquetteGisement,
        layout: {
          "text-variable-anchor": ["left", "right"],
          "text-radial-offset": ["interpolate", ["linear"], ["get", "taille"], 0, 0.7, 1, 2.2],
          "symbol-sort-key": ["-", 0, ["get", "taille"]],
        },
      }),
      noms("lacs-noms", "lacs", { minzoom: 4.5, filtre: ["has", "nom"], police: POLICE.italique, taille: 11, couleur: c.etiquetteFleuve }),
      noms("subdivisions-noms", "subdivisions-noms", {
        minzoom: 3.4, police: POLICE.normale, taille: selonZoom(3.4, 9, 7, 11.5), couleur: c.etiquetteSubdivision, majuscules: true, espacement: 0.08,
      }),
      villes(3, 5, 10),
      villes(2, 3.4, selonZoom(3.4, 10, 7, 12)),
      // Les noms des fleuves passent avant ceux des États et des petites villes : les fleuves sont sinueux, il leur faut
      // la place libre (angle de 60° toléré entre deux lettres).
      noms("fleuves-noms", "fleuves", {
        minzoom: 3.5, filtre: ["has", "nom"], police: POLICE.italique, taille: 12, couleur: c.etiquetteFleuve, espacement: 0.05,
        layout: { "symbol-placement": "line", "symbol-spacing": 300, "text-max-angle": 60 },
      }),
      noms("detroits-noms", "detroits", {
        minzoom: 1.4, police: POLICE.moyenne, taille: selonZoom(1.4, 9.5, 6, 11.5), couleur: c.detroit,
        layout: { "text-anchor": "top", "text-offset": [0, 0.9], "text-max-width": 9 },
      }),
      villes(1, 1.8, selonZoom(1.8, 10.5, 7, 13)),
      pays(4, 4.2, selonZoom(4.2, 9.5, 7, 13)),
      pays(3, 2.8, selonZoom(2.8, 9.5, 7, 14)),
      pays(2, 1, selonZoom(1, 9.5, 7, 17)),
      pays(1, 0, selonZoom(0, 10, 3, 13, 7, 21)),

      { id: "evenements-lueur", type: "circle", source: "evenements", paint: { "circle-radius": ["+", ["get", "rayon"], ["case", ["get", "choisi"], 9, 4]], "circle-color": ["get", "couleur"], "circle-opacity": ["*", ["get", "opacite"], 0.22] } },
      {
        id: "evenements", type: "circle", source: "evenements",
        paint: {
          "circle-radius": ["get", "rayon"],
          "circle-color": ["get", "couleur"],
          "circle-opacity": ["get", "opacite"],
          "circle-stroke-color": ["case", ["get", "choisi"], c.encre, c.fond],
          "circle-stroke-width": ["case", ["get", "choisi"], 2, 1.2],
          "circle-stroke-opacity": ["get", "opacite"],
        },
      },
      {
        id: "numeros", type: "symbol", source: "evenements", filter: ["has", "numero"],
        layout: {
          "text-field": ["to-string", ["get", "numero"]], "text-font": POLICE.moyenne, "text-size": 10,
          "text-allow-overlap": true, "text-ignore-placement": true,
        },
        paint: { "text-color": c.fond },
      },
    ],
  };
}

export const ORDRE_DES_COUCHES = styleDeLaMap(new Proxy({}, { get: () => "#000000" }), { base: "/" }).layers.map((l) => l.id);
