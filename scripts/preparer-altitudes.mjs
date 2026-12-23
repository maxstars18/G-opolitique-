// Prépare les altitudes de la map, fonds marins compris, en deux jeux de tuiles (Mercator, zooms 0 à 5) :
//  - public/fonds-marins/{z}/{x}/{y}.webp : teintes de profondeur et relief ombré du fond des mers, transparents sur les
//    terres et tout près des côtes (la couleur de la mer du style prend le relais, la côte reste nette) ;
//  - public/altitudes/{z}/{x}/{y}.webp : teintes d'altitude des terres, pour la « Carte physique ». L'ombrage vient du
//    calque du relief, posé par-dessus ; la mer du style recouvre ce qui dépasse.
// Source : « Terrain Tiles » (format terrarium, zoom 5, jeu ouvert sur AWS, téléchargé dans donnees-brutes/terrarium/,
// hors git), assemblé depuis ETOPO1 (NOAA) pour les mers et GMTED2010 (USGS) pour les terres.
// Usage : node scripts/preparer-altitudes.mjs   (une minute environ ; résultat versionné)
import { mkdir, readFile, rm, writeFile, access } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const racine = fileURLToPath(new URL("..", import.meta.url));
const brut = join(racine, "donnees-brutes", "terrarium");
const ZOOM = 5;
const TUILE = 256;
const COTES = 2 ** ZOOM;
const N = TUILE * COTES;

// Teintes : [mètres, [r, v, b]], interpolées. La première teinte des mers est --ocean dans jetons.css.
const MERS = [[0, [214, 230, 235]], [200, [203, 223, 231]], [1000, [190, 215, 226]], [2500, [176, 205, 219]], [4000, [161, 194, 212]], [5200, [146, 182, 204]], [7000, [118, 157, 185]], [10000, [86, 125, 158]]];
const TERRES = [[-400, [168, 190, 156]], [0, [189, 208, 171]], [120, [203, 217, 180]], [300, [220, 226, 190]], [600, [236, 230, 195]], [1100, [231, 212, 170]], [1800, [217, 187, 143]], [2700, [198, 162, 122]], [3800, [184, 151, 125]], [4800, [206, 190, 178]], [6000, [244, 242, 240]]];
const OMBRE = [52, 92, 128];
const LUMIERE = [240, 248, 250];
function table(teintes, min, max) {
  const t = new Float32Array((max - min + 1) * 3);
  for (let v = min; v <= max; v++) {
    let k = 0;
    while (k < teintes.length - 2 && v > teintes[k + 1][0]) k++;
    const [a, ca] = teintes[k];
    const [b, cb] = teintes[k + 1];
    const f = Math.min(1, Math.max(0, (v - a) / (b - a)));
    for (let i = 0; i < 3; i++) t[(v - min) * 3 + i] = ca[i] + (cb[i] - ca[i]) * f;
  }
  return t;
}
const teinteMer = table(MERS, 0, 11000);
const teinteTerre = table(TERRES, -430, 8900);

// 1. L'altitude du monde entier, en mètres.
let sol = new Float32Array(N * N);
await mkdir(brut, { recursive: true });
await Promise.all(Array.from({ length: COTES }, async (_, tx) => {
  for (let ty = 0; ty < COTES; ty++) {
    const fichier = join(brut, `${ZOOM}-${tx}-${ty}.png`);
    if (!await access(fichier).then(() => true, () => false)) {
      const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${ZOOM}/${tx}/${ty}.png`);
      if (!r.ok) throw new Error(`tuile ${tx}/${ty} : erreur ${r.status}`);
      await writeFile(fichier, Buffer.from(await r.arrayBuffer()));
    }
    const { data, info } = await sharp(await readFile(fichier)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let y = 0; y < TUILE; y++) {
      for (let x = 0; x < TUILE; x++) {
        const i = (y * TUILE + x) * info.channels;
        sol[(ty * TUILE + y) * N + tx * TUILE + x] = data[i] * 256 + data[i + 1] + data[i + 2] / 256 - 32768;
      }
    }
  }
}));

// 2. Le masque des terres (les anneaux de oceans.geojson), pour que les mers restent hors des dépressions (mer Morte).
const mercator = (lat) => (1 - Math.asinh(Math.tan((Math.max(-85.0511, Math.min(85.0511, lat)) * Math.PI) / 180)) / Math.PI) / 2;
const mers = JSON.parse(await readFile(join(racine, "public", "donnees", "geo", "oceans.geojson"), "utf8"));
const MASQUE = 4096;
const chemin = mers.features.flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates))
  .flat().map((a) => `M${a.map(([lon, lat]) => `${(((lon + 180) / 360) * MASQUE).toFixed(1)},${(mercator(lat) * MASQUE).toFixed(1)}`).join("L")}Z`).join("");
const masque = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${MASQUE}" height="${MASQUE}"><path fill="#fff" fill-rule="evenodd" d="${chemin}"/></svg>`), { unlimited: true })
  .flatten({ background: "#000" }).greyscale().blur(1.2).raw().toBuffer();
const mer = (X, Y) => masque[(Y >> 1) * MASQUE + (X >> 1)] / 255;

// 3. Les tuiles, du zoom 5 au zoom 0 ; l'ombrage est recalculé à chaque zoom, pour rester lisible de loin.
const lisse = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const bilan = {};
async function tuiles(jeu, z, n, pixel) {
  for (let tx = 0; tx < 2 ** z; tx++) {
    await mkdir(join(racine, "public", jeu, String(z), String(tx)), { recursive: true });
    await Promise.all(Array.from({ length: 2 ** z }, async (_, ty) => {
      const rgba = Buffer.alloc(TUILE * TUILE * 4);
      for (let y = 0; y < TUILE; y++) for (let x = 0; x < TUILE; x++) pixel(tx * TUILE + x, ty * TUILE + y, rgba, (y * TUILE + x) * 4);
      const info = await sharp(rgba, { raw: { width: TUILE, height: TUILE, channels: 4 } })
        .webp({ quality: 82, alphaQuality: 80, effort: 4 }).toFile(join(racine, "public", jeu, String(z), String(tx), `${ty}.webp`));
      bilan[jeu] = (bilan[jeu] ?? 0) + info.size;
    }));
  }
}
for (const jeu of ["fonds-marins", "altitudes"]) await rm(join(racine, "public", jeu), { recursive: true, force: true });
for (let z = ZOOM; z >= 0; z--) {
  const n = TUILE * 2 ** z;
  if (z < ZOOM) {
    const plus = sol;
    sol = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = 2 * y * 2 * n + 2 * x;
      sol[y * n + x] = (plus[i] + plus[i + 1] + plus[i + 2 * n] + plus[i + 2 * n + 1]) / 4;
    }
  }
  const pas = N / n;
  const lire = (x, y) => sol[Math.min(n - 1, Math.max(0, y)) * n + ((x + n) % n)];
  // Lumière du nord-ouest. L'exagération croît quand on s'éloigne, sinon le relief s'efface.
  const metres = (y) => (40075016 / n) * Math.max(0.5, Math.cos(Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 0.5)) / n)))));
  const ombre = (x, y, force) => {
    const e = force / metres(y);
    const bord = (dx, dy) => Math.min(0, lire(x + dx, y + dy)); // le talus des côtes n'est pas compté deux fois
    const gx = ((bord(1, -1) + 2 * bord(1, 0) + bord(1, 1)) - (bord(-1, -1) + 2 * bord(-1, 0) + bord(-1, 1))) / 8 * e;
    const gy = ((bord(-1, 1) + 2 * bord(0, 1) + bord(1, 1)) - (bord(-1, -1) + 2 * bord(0, -1) + bord(1, -1))) / 8 * e;
    return ((gx + gy) * 0.5 + 0.707) / Math.sqrt(1 + gx * gx + gy * gy) / 0.707 - 1;
  };
  const force = 9 * 1.5 ** (ZOOM - z);
  await tuiles("fonds-marins", z, n, (X, Y, sortie, o) => {
    const profondeur = -sol[Y * n + X];
    const a = lisse(15, 260, profondeur) * mer(X * pas, Y * pas);
    const k = Math.round(Math.min(11000, Math.max(0, profondeur))) * 3;
    const s = ombre(X, Y, force);
    // Les ombres tirent vers le bleu nuit, les lumières vers le blanc : jamais de gris sale.
    const vers = s < 0 ? OMBRE : LUMIERE;
    const f = s < 0 ? Math.min(0.42, -s * 0.6) : Math.min(0.42, s * 0.75);
    for (let i = 0; i < 3; i++) sortie[o + i] = Math.round(teinteMer[k + i] * (1 - f) + vers[i] * f);
    sortie[o + 3] = Math.round(a * 255);
  });
  await tuiles("altitudes", z, n, (X, Y, sortie, o) => {
    const k = (Math.round(Math.min(8900, Math.max(-430, sol[Y * n + X]))) + 430) * 3;
    for (let i = 0; i < 3; i++) sortie[o + i] = Math.round(teinteTerre[k + i]);
    sortie[o + 3] = 255;
  });
}
for (const [jeu, octets] of Object.entries(bilan)) console.log(`${jeu} : ${(octets / 1e6).toFixed(1)} Mo`);
