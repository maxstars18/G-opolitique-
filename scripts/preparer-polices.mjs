// Prépare les polices à empattements des noms de la carte (Source Serif 4, licence SIL OFL) au format de MapLibre :
// public/glyphs/<police>/<plage>.pbf. Chaque lettre est dessinée par Chromium puis convertie en champ de distance.
// Demande Playwright (absent de package.json : npm install --no-save playwright). Résultat versionné.
// Usage : node scripts/preparer-polices.mjs
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const racine = fileURLToPath(new URL("..", import.meta.url));
const POLICES = { "Source Serif Semibold": ["600", "normal"], "Source Serif Italic": ["400", "italic"], "Source Serif Semibold Italic": ["600", "italic"] };
const PLAGES = [0, 256, 512, 7680, 8192];
const base64 = async (chemin) => (await readFile(join(racine, "node_modules", chemin))).toString("base64");

// Le strict nécessaire du format protobuf : entiers, entiers signés, octets.
const varint = (n) => { const o = []; let v = n >>> 0; while (v > 127) { o.push((v & 127) | 128); v >>>= 7; } o.push(v); return Buffer.from(o); };
const entier = (champ, n) => Buffer.concat([varint(champ << 3), varint(n)]);
const signe = (champ, n) => entier(champ, n < 0 ? -2 * n - 1 : 2 * n);
const octets = (champ, b) => Buffer.concat([varint((champ << 3) | 2), varint(b.length), b]);

const navigateur = await chromium.launch();
const page = await navigateur.newPage();
const sdf = (await readFile(join(racine, "node_modules/@mapbox/tiny-sdf/index.js"), "utf8")).replace("export default class", "window.TinySDF = class");
await page.addScriptTag({ content: sdf });
for (const [nom, [graisse, style]] of Object.entries(POLICES)) {
  const fichiers = [];
  for (const jeu of ["latin", "latin-ext"]) fichiers.push(await base64(`@fontsource/source-serif-4/files/source-serif-4-${jeu}-${graisse}-${style}.woff2`));
  await mkdir(join(racine, "public", "glyphs", nom), { recursive: true });
  for (const debut of PLAGES) {
    const lettres = await page.evaluate(async ({ fichiers, graisse, style, debut }) => {
      // Le jeu étendu ne contient pas les lettres de base : deux familles, la seconde en renfort.
      const familles = [];
      for (const [i, f] of fichiers.entries()) {
        const famille = `F${i}${graisse}${style}`;
        if (![...document.fonts].some((x) => x.family === famille)) {
          const police = new FontFace(famille, `url(data:font/woff2;base64,${f})`, { weight: graisse, style });
          document.fonts.add(await police.load());
        }
        familles.push(famille);
      }
      const options = { fontSize: 24, buffer: 3, radius: 8, cutoff: 0.25, fontWeight: graisse, fontStyle: style };
      const trace = new window.TinySDF({ ...options, fontFamily: `${familles.join(",")}, monospace` });
      const ctx = document.createElement("canvas").getContext("2d");
      const largeur = (c, repli) => { ctx.font = `${style} ${graisse} 24px ${familles.join(",")}, ${repli}`; return ctx.measureText(c).width; };
      const sortie = [];
      for (let code = debut; code < debut + 256; code++) {
        if (code < 32 || (code > 126 && code < 160)) continue;
        const c = String.fromCharCode(code);
        // Une largeur qui dépend de la police de repli : la lettre manque à Source Serif.
        if (code > 32 && largeur(c, "monospace") !== largeur(c, "sans-serif")) continue;
        const g = trace.draw(c);
        sortie.push({ code, donnees: g.glyphWidth && g.glyphHeight ? [...g.data] : null, l: g.glyphWidth, h: g.glyphHeight, gauche: g.glyphLeft, haut: g.glyphTop, avance: g.glyphAdvance });
      }
      return sortie;
    }, { fichiers, graisse, style, debut });
    const glyphes = lettres.map((g) => octets(3, Buffer.concat([
      entier(1, g.code), ...(g.donnees ? [octets(2, Buffer.from(g.donnees))] : []),
      entier(3, g.l), entier(4, g.h), signe(5, Math.round(g.gauche ?? 0)), signe(6, Math.round(g.haut) - 26), entier(7, Math.round(g.avance)),
    ])));
    const plage = `${debut}-${debut + 255}`;
    const pile = Buffer.concat([octets(1, Buffer.from(nom)), octets(2, Buffer.from(plage)), ...glyphes]);
    await writeFile(join(racine, "public", "glyphs", nom, `${plage}.pbf`), octets(1, pile));
    console.log(`${nom} ${plage} : ${glyphes.length} lettres`);
  }
}
await navigateur.close();
