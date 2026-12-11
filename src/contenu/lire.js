// Lecture des fichiers de contenu : événements et fils en Markdown avec un en-tête YAML,
// tables du monde en YAML, zones en GeoJSON.
import { readFile, readdir } from "node:fs/promises";
import { join, basename } from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import { load as chargerYaml } from "js-yaml";

const MOTIF_DATE = /^(\d{4})(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?)?$/;

// Une date de contenu : une année, une année et un mois, ou une date complète.
// YAML lit une date complète écrite sans guillemets comme une Date à minuit UTC : on la relit en UTC.
export function lireDate(valeur) {
  if (valeur instanceof Date && !Number.isNaN(valeur.getTime())) {
    const annee = valeur.getUTCFullYear();
    const mois = String(valeur.getUTCMonth() + 1).padStart(2, "0");
    const jour = String(valeur.getUTCDate()).padStart(2, "0");
    return { iso: `${annee}-${mois}-${jour}`, annee };
  }
  const texte = typeof valeur === "number" ? String(valeur) : typeof valeur === "string" ? valeur.trim() : "";
  const m = MOTIF_DATE.exec(texte);
  if (!m) throw new Error(`date illisible : ${String(valeur)}`);
  return { iso: texte, annee: Number(m[1]) };
}

// Les titres se comparent apostrophes typographiques comprises.
function normaliser(titre) {
  return titre.trim().replace(/[’‘`]/g, "'");
}

// Découpe un texte Markdown aux titres d'un niveau donné (2 pour « ## », 3 pour « ### »).
function sections(texte, niveau) {
  const marque = "#".repeat(niveau) + " ";
  const resultat = [];
  let courante = null;
  for (const ligne of (texte ?? "").split(/\r?\n/)) {
    if (ligne.startsWith(marque)) {
      courante = { titre: normaliser(ligne.slice(marque.length)), lignes: [] };
      resultat.push(courante);
    } else if (courante) {
      courante.lignes.push(ligne);
    }
  }
  return resultat.map((s) => ({ titre: s.titre, texte: s.lignes.join("\n").trim() }));
}

function parTitre(texte, niveau) {
  return Object.fromEntries(sections(texte, niveau).map((s) => [s.titre, s.texte]));
}

function html(markdown) {
  return markdown ? marked.parse(markdown) : "";
}

// Les éléments d'une liste à puces, chacun en HTML en ligne.
function elements(markdown) {
  if (!markdown) return [];
  return marked
    .lexer(markdown)
    .filter((jeton) => jeton.type === "list")
    .flatMap((liste) => liste.items.map((item) => marked.parseInline(item.text.trim())));
}

function annee(valeur) {
  return valeur == null ? undefined : lireDate(valeur).annee;
}

export function lireEvenement(texte, nomFichier) {
  try {
    const { data, content } = matter(texte);
    const s = parTitre(content, 2);
    const debut = data.debut != null ? lireDate(data.debut) : null;
    const fin = data.fin != null ? lireDate(data.fin) : null;
    return {
      fichier: nomFichier,
      id: data.id,
      titre: data.titre,
      date: data.date != null ? String(data.date) : undefined,
      debut: debut?.iso,
      fin: fin ? fin.iso : null,
      annee: debut?.annee,
      anneeFin: fin ? fin.annee : debut?.annee,
      focus: data.focus ?? null,
      lieu: data.lieu,
      lat: data.lat,
      lon: data.lon,
      pays: (data.pays ?? []).map(String),
      fils: data.fils ?? [],
      arcs: data.arcs ?? [],
      zone: data.zone ?? null,
      sources: data.sources ?? [],
      qui: html(s["Qui contre qui"]),
      quoi: html(s["Ce qui s'est passé"]),
      pourquoi: html(s["Pourquoi ça compte"]),
    };
  } catch (erreur) {
    throw new Error(`${nomFichier} : ${erreur.message}`);
  }
}

export function lireFil(texte, nomFichier) {
  try {
    const { data, content } = matter(texte);
    const s = parTitre(content, 2);
    return {
      fichier: nomFichier,
      id: data.id,
      nom: data.nom,
      couleur: data.couleur,
      debut: annee(data.debut),
      fin: annee(data.fin),
      etapes: data.etapes ?? [],
      statut: data.statut,
      sources: data.sources ?? [],
      vueEnsemble: html(s["Vue d'ensemble"]),
      liaisons: Object.fromEntries(sections(s["Et ensuite ?"], 3).map((x) => [x.titre, html(x.texte)])),
      aRetenir: elements(s["À retenir"]),
      reste: elements(s["Ce qu'il en reste"]),
      test: sections(s["Teste-toi"], 3).map((x) => ({ q: x.titre, r: html(x.texte) })),
    };
  } catch (erreur) {
    throw new Error(`${nomFichier} : ${erreur.message}`);
  }
}

async function fichiers(dossier, extension) {
  try {
    return (await readdir(dossier)).filter((nom) => nom.endsWith(extension)).sort();
  } catch (erreur) {
    if (erreur.code === "ENOENT") return [];
    throw erreur;
  }
}

async function lireYaml(chemin) {
  let texte;
  try {
    texte = await readFile(chemin, "utf8");
  } catch (erreur) {
    if (erreur.code === "ENOENT") return {};
    throw erreur;
  }
  try {
    return chargerYaml(texte) ?? {};
  } catch (erreur) {
    throw new Error(`${basename(chemin)} : ${erreur.message}`);
  }
}

export async function lireContenu(dossier) {
  const evenements = [];
  for (const nom of await fichiers(join(dossier, "evenements"), ".md")) {
    evenements.push(lireEvenement(await readFile(join(dossier, "evenements", nom), "utf8"), nom));
  }
  const fils = [];
  for (const nom of await fichiers(join(dossier, "fils"), ".md")) {
    fils.push(lireFil(await readFile(join(dossier, "fils", nom), "utf8"), nom));
  }
  const zones = {};
  for (const nom of await fichiers(join(dossier, "zones"), ".geojson")) {
    zones[basename(nom, ".geojson")] = JSON.parse(await readFile(join(dossier, "zones", nom), "utf8"));
  }
  // Détroits stratégiques du thème énergie : une liste (fichier absent → aucune) ; le texte est en Markdown.
  const detroits = await lireYaml(join(dossier, "energie", "detroits.yaml"));
  return {
    evenements,
    fils,
    camps: await lireYaml(join(dossier, "monde", "camps.yaml")),
    noms: await lireYaml(join(dossier, "monde", "noms.yaml")),
    zones,
    detroits: Array.isArray(detroits)
      ? detroits.map((d) => ({ ...d, texte: typeof d?.texte === "string" ? marked.parse(d.texte).trim() : d?.texte }))
      : Object.keys(detroits).length ? detroits : [],
  };
}
