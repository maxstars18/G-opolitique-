// Lecture d'un tableau CSV (séparateur virgule, guillemets doubles, "" pour un guillemet, retours à la ligne permis entre
// guillemets) en objets { en-tête: valeur }. Sans dépendance.
export function lireCsv(texte) {
  const lignes = [];
  let ligne = [];
  let champ = "";
  let entreGuillemets = false;
  const s = texte.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (entreGuillemets) {
      if (c === '"' && s[i + 1] === '"') { champ += '"'; i++; }
      else if (c === '"') entreGuillemets = false;
      else champ += c;
    } else if (c === '"') entreGuillemets = true;
    else if (c === ",") { ligne.push(champ); champ = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      ligne.push(champ);
      lignes.push(ligne);
      ligne = [];
      champ = "";
    } else champ += c;
  }
  if (champ !== "" || ligne.length) { ligne.push(champ); lignes.push(ligne); }
  const pleines = lignes.filter((l) => !(l.length === 1 && l[0] === ""));
  const [entetes = [], ...reste] = pleines;
  return reste.map((l) => Object.fromEntries(entetes.map((e, k) => [e.trim(), l[k] ?? ""])));
}
