// Lit contenu/, le vérifie et écrit public/donnees/contenu.json.
// Sort avec le code 1, sans rien écrire, s'il y a une erreur.
// Usage : node scripts/construire-contenu.mjs [dossier-contenu] [fichier-sortie] [fichier-frontieres]
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lireContenu } from "../src/contenu/lire.js";
import { verifierContenu } from "../src/contenu/verifier.js";

const racine = fileURLToPath(new URL("..", import.meta.url));
const [dossierContenu = join(racine, "contenu"), sortie = join(racine, "public", "donnees", "contenu.json"),
  fichierFrontieres = join(racine, "public", "donnees", "frontieres.geojson")] = process.argv.slice(2);

async function cidsConnus() {
  try {
    const frontieres = JSON.parse(await readFile(fichierFrontieres, "utf8"));
    return new Set(frontieres.features.map((f) => f.properties.cid));
  } catch (erreur) {
    if (erreur.code === "ENOENT") return undefined;
    throw erreur;
  }
}

const sansFichier = ({ fichier, ...reste }) => reste;

async function principal() {
  let contenu;
  try {
    contenu = await lireContenu(dossierContenu);
  } catch (erreur) {
    console.error(`Erreur : ${erreur.message}`);
    return 1;
  }
  const { erreurs, avertissements } = verifierContenu(contenu, { cidsConnus: await cidsConnus() });
  for (const message of avertissements) console.error(`Avertissement : ${message}`);
  for (const message of erreurs) console.error(`Erreur : ${message}`);
  if (erreurs.length > 0) {
    console.error(`${erreurs.length} erreur(s) : contenu.json n'est pas écrit.`);
    return 1;
  }
  const donnees = {
    evenements: contenu.evenements.map(sansFichier),
    fils: contenu.fils.map(sansFichier),
    camps: contenu.camps,
    noms: contenu.noms,
    zones: contenu.zones,
    detroits: contenu.detroits ?? [],
  };
  await mkdir(dirname(sortie), { recursive: true });
  await writeFile(sortie, JSON.stringify(donnees), "utf8");
  console.log(`contenu.json : ${donnees.evenements.length} événement(s), ${donnees.fils.length} fil(s), ${donnees.detroits.length} détroit(s), ${avertissements.length} avertissement(s).`);
  return 0;
}

process.exitCode = await principal();
