// Règles de vérification du contenu. Chaque message commence par le fichier en cause.
const STATUTS = new Set(["brouillon", "valide"]);
const CHAMPS_EVENEMENT = ["id", "titre", "date", "debut", "lieu", "lat", "lon", "pays", "fils", "sources"];
const SECTIONS_EVENEMENT = [
  ["qui", "Qui contre qui"],
  ["quoi", "Ce qui s'est passé"],
  ["pourquoi", "Pourquoi ça compte"],
];
const CHAMPS_FIL = ["id", "nom", "couleur", "debut", "fin", "etapes", "statut", "sources"];

function vide(valeur) {
  if (valeur === undefined || valeur === null) return true;
  if (typeof valeur === "string") return valeur.trim() === "";
  if (Array.isArray(valeur)) return valeur.length === 0;
  return false;
}

function nombreDeMots(...morceaux) {
  return morceaux
    .map((html) => (html ?? "").replace(/<[^>]*>/g, " "))
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
}

// Une date partielle couvre une période : « 1962 » va du 1er janvier au 31 décembre.
function borneBasse(iso) {
  const [a, m = "01", j = "01"] = iso.split("-");
  return `${a}-${m}-${j}`;
}
function borneHaute(iso) {
  const [a, m = "12", j = "31"] = iso.split("-");
  return `${a}-${m}-${j}`;
}

function verifierSources(fichier, sources, erreurs) {
  if (!Array.isArray(sources) || sources.length === 0) {
    erreurs.push(`${fichier} : aucune source`);
    return;
  }
  sources.forEach((s, i) => {
    if (vide(s?.titre) || vide(s?.url)) erreurs.push(`${fichier} : source n° ${i + 1} incomplète (titre et url obligatoires)`);
  });
}

function verifierCoordonnee(fichier, nom, valeur, limite, erreurs) {
  if (valeur === undefined || valeur === null) return;
  if (typeof valeur !== "number" || Number.isNaN(valeur)) erreurs.push(`${fichier} : ${nom} n'est pas un nombre`);
  else if (valeur < -limite || valeur > limite) erreurs.push(`${fichier} : ${nom} hors limites (${valeur})`);
}

function verifierEvenement(e, { filsParId, zones, cidsConnus }, erreurs, avertissements) {
  const f = e.fichier ?? `${e.id}.md`;
  for (const champ of CHAMPS_EVENEMENT) if (vide(e[champ])) erreurs.push(`${f} : champ obligatoire manquant : ${champ}`);
  for (const [champ, titre] of SECTIONS_EVENEMENT) if (vide(e[champ])) erreurs.push(`${f} : section vide : « ${titre} »`);
  if (e.id && e.fichier && e.fichier !== `${e.id}.md`) erreurs.push(`${f} : l'id « ${e.id} » ne correspond pas au nom du fichier`);
  if (e.debut && e.fin && borneBasse(e.debut) > borneHaute(e.fin)) erreurs.push(`${f} : la fin (${e.fin}) précède le début (${e.debut})`);
  verifierCoordonnee(f, "lat", e.lat, 90, erreurs);
  verifierCoordonnee(f, "lon", e.lon, 180, erreurs);
  verifierSources(f, e.sources, erreurs);
  for (const id of e.fils ?? []) if (!filsParId.has(id)) erreurs.push(`${f} : cite un fil qui n'existe pas : ${id}`);
  if (e.zone && !(e.zone in zones)) erreurs.push(`${f} : zone introuvable : ${e.zone} (contenu/zones/${e.zone}.geojson)`);
  const mots = nombreDeMots(e.qui, e.quoi, e.pourquoi);
  if (mots < 100 || mots > 230) avertissements.push(`${f} : ${mots} mots (viser 120 à 200)`);
  if (cidsConnus) for (const cid of e.pays ?? []) if (!cidsConnus.has(cid)) avertissements.push(`${f} : pays inconnu : ${cid}`);
}

function verifierFil(fl, { parId }, erreurs, avertissements) {
  const f = fl.fichier ?? `${fl.id}.md`;
  for (const champ of CHAMPS_FIL) if (vide(fl[champ])) erreurs.push(`${f} : champ obligatoire manquant : ${champ}`);
  if (fl.statut && !STATUTS.has(fl.statut)) erreurs.push(`${f} : statut inconnu « ${fl.statut} » (brouillon ou valide)`);
  if (fl.id && fl.fichier && fl.fichier !== `${fl.id}.md`) erreurs.push(`${f} : l'id « ${fl.id} » ne correspond pas au nom du fichier`);
  if (typeof fl.debut === "number" && typeof fl.fin === "number" && fl.debut > fl.fin) {
    erreurs.push(`${f} : la fin (${fl.fin}) précède le début (${fl.debut})`);
  }
  verifierSources(f, fl.sources, erreurs);

  const etapes = fl.etapes ?? [];
  const liaisons = fl.liaisons ?? {};
  if (vide(fl.vueEnsemble)) erreurs.push(`${f} : section vide : « Vue d'ensemble »`);
  if (etapes.length > 1 && Object.keys(liaisons).length === 0) erreurs.push(`${f} : section vide : « Et ensuite ? »`);
  if (vide(fl.aRetenir)) erreurs.push(`${f} : section vide : « À retenir »`);
  if (vide(fl.reste)) erreurs.push(`${f} : section vide : « Ce qu'il en reste »`);
  if (vide(fl.test)) erreurs.push(`${f} : section vide : « Teste-toi »`);

  for (const id of etapes) {
    const e = parId.get(id);
    if (!e) erreurs.push(`${f} : étape inconnue : ${id}`);
    else if (!(e.fils ?? []).includes(fl.id)) erreurs.push(`${e.fichier ?? `${id}.md`} : est une étape de ${fl.id} mais ne cite pas ce fil dans « fils »`);
  }

  // La forme complète d'un fil est exigée quand il est validé ; en brouillon, on prévient seulement.
  const regle = fl.statut === "valide" ? erreurs : avertissements;
  if (etapes.length < 10 || etapes.length > 20) regle.push(`${f} : ${etapes.length} étape(s) ; un fil a de 10 à 20 étapes`);
  for (const id of etapes.slice(0, -1)) {
    if (!(id in liaisons)) regle.push(`${f} : liaison « Et ensuite ? » manquante pour l'étape ${id}`);
  }
  const n = (liste) => (Array.isArray(liste) ? liste.length : 0);
  if (n(fl.aRetenir) !== 5) regle.push(`${f} : ${n(fl.aRetenir)} idée(s) ; il faut exactement 5 « À retenir »`);
  if (n(fl.reste) < 2 || n(fl.reste) > 4) regle.push(`${f} : ${n(fl.reste)} élément(s) ; il faut 2 à 4 « Ce qu'il en reste »`);
  if (n(fl.test) !== 3) regle.push(`${f} : ${n(fl.test)} question(s) ; il faut exactement 3 « Teste-toi »`);
}

export function verifierContenu(contenu, { cidsConnus } = {}) {
  const erreurs = [];
  const avertissements = [];
  const evenements = contenu.evenements ?? [];
  const fils = contenu.fils ?? [];
  const contexte = {
    parId: new Map(evenements.map((e) => [e.id, e])),
    filsParId: new Map(fils.map((fl) => [fl.id, fl])),
    zones: contenu.zones ?? {},
    cidsConnus,
  };
  for (const e of evenements) verifierEvenement(e, contexte, erreurs, avertissements);
  for (const fl of fils) verifierFil(fl, contexte, erreurs, avertissements);
  if (cidsConnus) {
    for (const cid of Object.keys(contenu.camps ?? {})) if (!cidsConnus.has(cid)) avertissements.push(`camps.yaml : pays inconnu : ${cid}`);
    for (const cid of Object.keys(contenu.noms ?? {})) if (!cidsConnus.has(cid)) avertissements.push(`noms.yaml : pays inconnu : ${cid}`);
  }
  return { erreurs, avertissements };
}
