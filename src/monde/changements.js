// Ce qui change sur la carte politique d'une année à la suivante (au 31 décembre). CShapes ouvre un nouveau tracé pour
// bien d'autres raisons, comme un changement de capitale (Brésil, 1960) : on compare donc les géométries et les statuts,
// au lieu de compter les tracés.
import { campA, dateCarte } from "./etat.js";

const presentsEn = (frontieres, annee) => {
  const d = dateCarte(annee);
  return new Map(frontieres.features.filter((f) => f.properties.debut <= d && f.properties.fin > d).map((f) => [f.properties.cid, f]));
};

// Pour chaque année où quelque chose change : { liberes, apparus, modifies, disparus }, des listes de propriétés de
// tracés, les plus grands d'abord. « liberes » : les territoires qui cessent d'être une colonie ou une dépendance.
export function changementsParAnnee(frontieres, { camps, noms }, premiere, derniere) {
  const resultat = new Map();
  const colonie = (f, annee) => campA(camps, f.properties, annee, noms).camp === "colonie";
  let avant = presentsEn(frontieres, premiere);
  for (let annee = premiere + 1; annee <= derniere; annee++) {
    const apres = presentsEn(frontieres, annee);
    const c = { liberes: [], apparus: [], modifies: [], disparus: [] };
    for (const [cid, f] of apres) {
      const ancien = avant.get(cid);
      if (!ancien) c.apparus.push(f);
      else if (colonie(ancien, annee - 1) && !colonie(f, annee)) c.liberes.push(f);
      else if (ancien !== f && JSON.stringify(ancien.geometry) !== JSON.stringify(f.geometry)) c.modifies.push(f);
    }
    for (const [cid, f] of avant) if (!apres.has(cid)) c.disparus.push(f);
    if (Object.values(c).some((liste) => liste.length)) {
      const ranger = (liste) => liste.sort((a, b) => (b.properties.surface ?? 0) - (a.properties.surface ?? 0)).map((f) => f.properties);
      resultat.set(annee, Object.fromEntries(Object.entries(c).map(([cle, liste]) => [cle, ranger(liste)])));
    }
    avant = apres;
  }
  return resultat;
}

export const nombreDeChangements = (c) => c.liberes.length + c.apparus.length + c.modifies.length + c.disparus.length;
