// Lecture d'un classeur Excel (.xlsx) sans dépendance : une archive zip de fichiers XML. On ne lit que les valeurs
// (pas les formats ni les formules) : chaînes partagées, chaînes en ligne et nombres, ces derniers gardés en texte
// tels qu'écrits (« 1948.0 »). La première ligne d'une feuille donne les en-têtes.
import { lireZip } from "./zip.mjs";

const ENTITES = { lt: "<", gt: ">", quot: '"', apos: "'", amp: "&" };
const decoder = (s) => s.replace(/&(lt|gt|quot|apos|amp|#[0-9]+|#x[0-9a-fA-F]+);/g, (_, e) => {
  if (e[0] !== "#") return ENTITES[e];
  return String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
});
// Le texte d'un élément <si> ou <is> : la suite de ses <t>, y compris dans les morceaux de texte enrichi (<r>).
const texte = (xml) => decoder([...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join(""));
const attribut = (balise, nom) => new RegExp(`\\s${nom}="([^"]*)"`).exec(balise)?.[1];
// « AB12 » → 27 (colonnes comptées à partir de 0).
const colonne = (reference) => [...reference.replace(/\d+$/, "")].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

function lignesBrutes(xml, partagees) {
  const lignes = [];
  for (const [, corps] of xml.matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    if (!corps) continue;
    const valeurs = [];
    for (const [, attributs, contenu] of corps.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const reference = attribut(attributs, "r");
      const type = attribut(attributs, "t");
      const v = contenu ? /<v>([\s\S]*?)<\/v>/.exec(contenu)?.[1] : undefined;
      let valeur = "";
      if (type === "s") valeur = partagees[Number(v)] ?? "";
      else if (type === "inlineStr") valeur = contenu ? texte(/<is>([\s\S]*?)<\/is>/.exec(contenu)?.[1] ?? "") : "";
      else valeur = decoder(v ?? "");
      valeurs[reference ? colonne(reference) : valeurs.length] = valeur;
    }
    lignes.push(valeurs);
  }
  return lignes;
}

export function lireClasseur(tampon) {
  const zip = lireZip(tampon);
  const lire = (nom) => {
    const fichier = zip.get(nom);
    if (!fichier) throw new Error(`classeur xlsx : ${nom} manquant`);
    return fichier().toString("utf8");
  };
  const partagees = zip.has("xl/sharedStrings.xml")
    ? [...lire("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => texte(m[1]))
    : [];
  const cibles = new Map([...lire("xl/_rels/workbook.xml.rels").matchAll(/<Relationship\b[^>]*>/g)]
    .map(([balise]) => [attribut(balise, "Id"), attribut(balise, "Target")]));
  const feuilles = [...lire("xl/workbook.xml").matchAll(/<sheet\b[^>]*>/g)]
    .map(([balise]) => ({ nom: decoder(attribut(balise, "name") ?? ""), cible: cibles.get(attribut(balise, "r:id")) }));

  return {
    feuilles: feuilles.map((f) => f.nom),
    // Les lignes d'une feuille (nom comparé sans les espaces des bords), en objets { en-tête: valeur }.
    lignes(nom) {
      const feuille = feuilles.find((f) => f.nom.trim() === nom.trim());
      if (!feuille?.cible) throw new Error(`classeur xlsx : feuille « ${nom} » absente`);
      const chemin = feuille.cible.startsWith("/") ? feuille.cible.slice(1) : `xl/${feuille.cible}`;
      const [entetes = [], ...reste] = lignesBrutes(lire(chemin), partagees);
      return reste.map((valeurs) => Object.fromEntries(
        entetes.map((entete, i) => [entete, valeurs[i] ?? ""]).filter(([entete]) => entete),
      ));
    },
  };
}
