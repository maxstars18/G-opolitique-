// Pictogrammes des gisements (thème énergie) : un disque clair bordé de la couleur de l'énergie, avec une goutte
// (pétrole), une flamme (gaz) ou les deux côte à côte (gisement de pétrole et de gaz). Dessinés à 64 pixels de côté,
// affichés à 32 pixels pour une taille 1 (pixelRatio 2) ; couches.js règle la taille selon la production.
export const COTE_PICTOGRAMME = 64;

function goutte(ctx) {
  ctx.beginPath();
  ctx.moveTo(32, 12);
  ctx.bezierCurveTo(36, 20, 45, 29, 45, 39);
  ctx.bezierCurveTo(45, 47, 39, 52, 32, 52);
  ctx.bezierCurveTo(25, 52, 19, 47, 19, 39);
  ctx.bezierCurveTo(19, 29, 28, 20, 32, 12);
  ctx.closePath();
  ctx.fill();
}

function flamme(ctx, coeur) {
  ctx.beginPath();
  ctx.moveTo(33, 11);
  ctx.bezierCurveTo(35, 21, 46, 27, 46, 40);
  ctx.bezierCurveTo(46, 48, 40, 53, 32, 53);
  ctx.bezierCurveTo(24, 53, 18, 48, 18, 40);
  ctx.bezierCurveTo(18, 32, 23, 28, 25, 22);
  ctx.bezierCurveTo(27, 27, 28, 31, 31, 33);
  ctx.bezierCurveTo(31, 24, 30, 17, 33, 11);
  ctx.closePath();
  ctx.fill();
  // Le cœur clair de la flamme, pour qu'elle se lise même petite.
  ctx.fillStyle = coeur;
  ctx.beginPath();
  ctx.moveTo(32, 35);
  ctx.bezierCurveTo(35, 39, 38, 42, 38, 46);
  ctx.bezierCurveTo(38, 49, 35, 51, 32, 51);
  ctx.bezierCurveTo(29, 51, 26, 49, 26, 46);
  ctx.bezierCurveTo(26, 42, 30, 40, 32, 35);
  ctx.closePath();
  ctx.fill();
}

// Dans un repère de 64 × 64 : centre (x, y), échelle k.
function place(ctx, x, y, k, dessin) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.translate(-32, -32);
  dessin();
  ctx.restore();
}

// nature : « petrole », « gaz » ou « mixte » ; c : les couleurs de jetons.css (couleurs.js).
export function tracerPictogramme(ctx, nature, c) {
  const bord = { petrole: c.gisementPetrole, gaz: c.gisementGaz }[nature] ?? c.gisementMixte;
  ctx.beginPath();
  ctx.arc(32, 32, 28, 0, 2 * Math.PI);
  ctx.fillStyle = c.panneau;
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = bord;
  ctx.stroke();
  if (nature === "petrole") {
    ctx.fillStyle = c.gisementPetrole;
    goutte(ctx);
  } else if (nature === "gaz") {
    ctx.fillStyle = c.gisementGaz;
    flamme(ctx, c.panneau);
  } else {
    place(ctx, 23.5, 33, 0.62, () => { ctx.fillStyle = c.gisementPetrole; goutte(ctx); });
    place(ctx, 40.5, 31, 0.62, () => { ctx.fillStyle = c.gisementGaz; flamme(ctx, c.panneau); });
  }
}

// Minerais : un disque clair bordé de la couleur du métal, avec son symbole chimique.
export const SYMBOLES_MINERAIS = { or: "Au", cuivre: "Cu", fer: "Fe", nickel: "Ni" };
export function tracerSymboleMinerai(ctx, minerai, c) {
  const couleur = { or: c.mineraiOr, cuivre: c.mineraiCuivre, fer: c.mineraiFer, nickel: c.mineraiNickel }[minerai];
  ctx.beginPath();
  ctx.arc(32, 32, 28, 0, 2 * Math.PI);
  ctx.fillStyle = c.panneau;
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = couleur;
  ctx.stroke();
  ctx.fillStyle = couleur;
  ctx.font = "bold 27px Arial, Helvetica, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(SYMBOLES_MINERAIS[minerai], 32, 34);
}

// Le pictogramme en image (adresse « data: »), pour la légende : nature d'un gisement ou minerai d'une mine.
export function urlSymboleMinerai(minerai, c) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = COTE_PICTOGRAMME;
  tracerSymboleMinerai(canvas.getContext("2d"), minerai, c);
  return canvas.toDataURL("image/png");
}

// Le pictogramme en image (adresse « data: »), pour la légende.
export function urlPictogramme(nature, c) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = COTE_PICTOGRAMME;
  tracerPictogramme(canvas.getContext("2d"), nature, c);
  return canvas.toDataURL("image/png");
}
