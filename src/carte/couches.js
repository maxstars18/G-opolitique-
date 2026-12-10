// Style MapLibre de la carte : projection globe, uniquement nos sources GeoJSON, aucune police ni image à télécharger.
// Les noms de pays et les numéros d'étapes sont dessinés à part, sur un calque (voir etiquettes.js et carte.js).

export const ORDRE_DES_COUCHES = [
  "fond", "pays-remplissage", "pays-colonies", "pays-contour", "frontieres-actuelles", "zones",
  "selection-contour", "arcs", "trace-fil", "evenements",
];

// Aucun tracé n'est affiché tant qu'une année n'a pas été choisie.
const RIEN = ["==", ["get", "cid"], "__aucun__"];

const vide = () => ({ type: "geojson", data: { type: "FeatureCollection", features: [] } });

export function styleDeBase(c) {
  return {
    version: 8,
    projection: { type: "globe" },
    sky: { "atmosphere-blend": 0 },
    sources: {
      frontieres: { ...vide(), attribution: "Frontières de l'époque : CShapes 2.0 (ETH Zurich), CC BY-NC-SA 4.0" },
      actuelles: { ...vide(), attribution: "Frontières actuelles : Natural Earth" },
      zones: vide(),
      selection: vide(),
      arcs: vide(),
      trace: vide(),
      evenements: vide(),
    },
    layers: [
      { id: "fond", type: "background", paint: { "background-color": c.ocean } },
      {
        id: "pays-remplissage", type: "fill", source: "frontieres", filter: RIEN,
        paint: {
          "fill-color": [
            "match", ["coalesce", ["feature-state", "camp"], "aucun"],
            "otan", c.campOtan, "allie", c.campAllie, "communiste", c.campCommuniste, "colonie", c.campColonie,
            c.campAucun,
          ],
        },
      },
      { id: "pays-colonies", type: "fill", source: "frontieres", filter: RIEN, paint: { "fill-pattern": "hachure" } },
      { id: "pays-contour", type: "line", source: "frontieres", filter: RIEN, paint: { "line-color": c.frontiere, "line-width": 0.6 } },
      { id: "frontieres-actuelles", type: "line", source: "actuelles", paint: { "line-color": c.texte, "line-opacity": 0.18, "line-width": 0.5 } },
      { id: "zones", type: "fill", source: "zones", paint: { "fill-color": c.accent, "fill-opacity": 0.2, "fill-outline-color": c.accent } },
      { id: "selection-contour", type: "line", source: "selection", paint: { "line-color": c.texte, "line-width": 1.2 } },
      { id: "arcs", type: "line", source: "arcs", paint: { "line-color": c.accent, "line-width": 1.2, "line-dasharray": [2, 2] } },
      { id: "trace-fil", type: "line", source: "trace", paint: { "line-color": ["get", "couleur"], "line-width": 1.4, "line-dasharray": [1, 2] } },
      {
        id: "evenements", type: "circle", source: "evenements",
        paint: {
          "circle-radius": ["get", "rayon"],
          "circle-color": ["get", "couleur"],
          "circle-opacity": ["get", "opacite"],
          "circle-stroke-color": ["case", ["get", "choisi"], c.texte, c.fond],
          "circle-stroke-width": ["case", ["get", "choisi"], 1.5, 1],
          "circle-stroke-opacity": ["get", "opacite"],
        },
      },
    ],
  };
}
