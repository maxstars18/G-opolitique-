// Prépare les tuiles du relief ombré de la map : public/relief/{z}/{x}/{y}.webp, zooms 0 à 6, en projection de Mercator
// (celle des tuiles de MapLibre). Source : Natural Earth, « Shaded Relief » au 1:10 millions (SR_HR.tif, 21 600 × 10 800
// pixels, domaine public), dans donnees-brutes/naturalearth/SR_HR/ (hors git). Le zoom 6 (16 384 pixels pour le tour
// de la Terre) est le plus fin que cette source permet sans agrandir l'image.
// Chaque tuile est un calque transparent posé sur les couleurs de la carte : ombres sombres, lumières claires. Le
// raster vaut 206 sur la mer et les terres plates : ces zones restent transparentes.
// Usage : node scripts/preparer-relief.mjs   (deux minutes environ ; résultat versionné, à ne relancer que si la
// préparation change : chaque version des tuiles alourdit l'historique du dépôt)
import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const racine = fileURLToPath(new URL("..", import.meta.url));
const entree = join(racine, "donnees-brutes", "naturalearth", "SR_HR", "SR_HR.tif");
const sortie = join(racine, "public", "relief");
const ZOOM_MAX = 6;
const TUILE = 256;
const PLAT = 206;
const OMBRE = [32, 40, 52];

const { data: source, info } = await sharp(entree, { limitInputPixels: false }).greyscale().raw().toBuffer({ resolveWithObject: true });
const L = info.width;
const H = info.height;

// 1. Le monde entier au zoom maximal, rééchantillonné en Mercator (interpolation bilinéaire).
const N = TUILE * 2 ** ZOOM_MAX;
let niveau = new Uint8Array(N * N);
for (let Y = 0; Y < N; Y++) {
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (Y + 0.5)) / N))) * 180) / Math.PI;
  const sy = Math.min(H - 1, Math.max(0, ((90 - lat) / 180) * H - 0.5));
  const y0 = Math.floor(sy);
  const y1 = Math.min(H - 1, y0 + 1);
  const fy = sy - y0;
  for (let X = 0; X < N; X++) {
    const sx = (((X + 0.5) / N) * L - 0.5 + L) % L;
    const x0 = Math.floor(sx);
    const x1 = (x0 + 1) % L;
    const fx = sx - x0;
    const haut = source[y0 * L + x0] * (1 - fx) + source[y0 * L + x1] * fx;
    const bas = source[y1 * L + x0] * (1 - fx) + source[y1 * L + x1] * fx;
    niveau[Y * N + X] = Math.round(haut * (1 - fy) + bas * fy);
  }
}

// 2. Les zooms inférieurs, par moyenne de quatre pixels, et les tuiles de chaque zoom.
await rm(sortie, { recursive: true, force: true });
let total = 0;
let octets = 0;
for (let z = ZOOM_MAX; z >= 0; z--) {
  const n = TUILE * 2 ** z;
  if (z < ZOOM_MAX) {
    const plus = niveau;
    niveau = new Uint8Array(n * n);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const i = 2 * y * 2 * n + 2 * x;
        niveau[y * n + x] = Math.round((plus[i] + plus[i + 1] + plus[i + 2 * n] + plus[i + 2 * n + 1]) / 4);
      }
    }
  }
  for (let tx = 0; tx < 2 ** z; tx++) {
    await mkdir(join(sortie, String(z), String(tx)), { recursive: true });
    for (let ty = 0; ty < 2 ** z; ty++) {
      const rgba = Buffer.alloc(TUILE * TUILE * 4);
      for (let y = 0; y < TUILE; y++) {
        for (let x = 0; x < TUILE; x++) {
          const v = niveau[(ty * TUILE + y) * n + tx * TUILE + x];
          const o = (y * TUILE + x) * 4;
          if (v < PLAT) {
            rgba[o] = OMBRE[0]; rgba[o + 1] = OMBRE[1]; rgba[o + 2] = OMBRE[2];
            rgba[o + 3] = Math.min(255, Math.round((PLAT - v) * 1.6));
          } else if (v > PLAT) {
            rgba[o] = rgba[o + 1] = rgba[o + 2] = 255;
            rgba[o + 3] = Math.min(255, Math.round((v - PLAT) * 2.2));
          }
        }
      }
      const fichier = join(sortie, String(z), String(tx), `${ty}.webp`);
      const info = await sharp(rgba, { raw: { width: TUILE, height: TUILE, channels: 4 } })
        .webp({ quality: 75, alphaQuality: 80, effort: 4 }).toFile(fichier);
      total += 1;
      octets += info.size;
    }
  }
}
console.log(`relief : ${total} tuiles, ${(octets / 1e6).toFixed(1)} Mo`);
