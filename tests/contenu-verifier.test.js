import { describe, it, expect } from "vitest";
import { verifierContenu } from "../src/contenu/verifier.js";

const SOURCE = { titre: "Source", url: "https://example.org" };
const mots = (n) => `<p>${Array.from({ length: n }, (_, i) => `mot${i}`).join(" ")}</p>`;

// Un événement complet, de 150 mots, cité dans le fil « guerre-froide ».
function evenement(id, extra = {}) {
  return {
    fichier: `${id}.md`, id, titre: "Titre", date: "1962", debut: "1962", fin: null, annee: 1962, anneeFin: 1962,
    focus: null, lieu: "Lieu", lat: 10, lon: 20, pays: ["365"], fils: ["guerre-froide"], arcs: [], zone: null,
    sources: [SOURCE], qui: mots(10), quoi: mots(100), pourquoi: mots(40), ...extra,
  };
}

// Un fil complet à deux étapes, a puis b.
function fil(extra = {}) {
  return {
    fichier: "guerre-froide.md", id: "guerre-froide", nom: "Guerre froide", couleur: "#888888", debut: 1947, fin: 1991,
    etapes: ["a", "b"], statut: "brouillon", sources: [SOURCE], vueEnsemble: "<p>v</p>", liaisons: { a: "<p>l</p>" },
    aRetenir: ["1", "2", "3", "4", "5"], reste: ["r1", "r2"],
    test: [{ q: "q1", r: "<p>r</p>" }, { q: "q2", r: "<p>r</p>" }, { q: "q3", r: "<p>r</p>" }], ...extra,
  };
}

function contenu({ evenements = [evenement("a"), evenement("b")], fils = [fil()], camps = {}, noms = {}, zones = {} } = {}) {
  return { evenements, fils, camps, noms, zones };
}

// Un fil « valide » de douze étapes, cohérent de bout en bout.
function contenuFilValide(extraFil = {}) {
  const ids = Array.from({ length: 12 }, (_, i) => `e${i}`);
  const liaisons = Object.fromEntries(ids.slice(0, -1).map((id) => [id, "<p>l</p>"]));
  return contenu({ evenements: ids.map((id) => evenement(id)), fils: [fil({ etapes: ids, liaisons, statut: "valide", ...extraFil })] });
}

describe("verifierContenu : contenu cohérent", () => {
  it("un fil brouillon cohérent ne donne aucune erreur", () => {
    expect(verifierContenu(contenu()).erreurs).toEqual([]);
  });
  it("un fil valide complet ne donne ni erreur ni avertissement", () => {
    expect(verifierContenu(contenuFilValide())).toEqual({ erreurs: [], avertissements: [] });
  });
});

describe("verifierContenu : un événement", () => {
  it.each(["id", "titre", "date", "debut", "lieu", "lat", "lon", "pays", "fils", "sources"])("champ obligatoire %s", (champ) => {
    const { erreurs } = verifierContenu(contenu({ evenements: [evenement("a", { [champ]: undefined }), evenement("b")] }));
    expect(erreurs).toContainEqual(expect.stringMatching(new RegExp(`a\\.md.*${champ}`)));
  });
  it.each([["qui", "Qui contre qui"], ["quoi", "Ce qui s'est passé"], ["pourquoi", "Pourquoi ça compte"]])("section %s vide", (champ, titre) => {
    const { erreurs } = verifierContenu(contenu({ evenements: [evenement("a", { [champ]: "" }), evenement("b")] }));
    expect(erreurs).toContainEqual(expect.stringMatching(new RegExp(`a\\.md.*${titre}`)));
  });
  it("id différent du nom du fichier", () => {
    const { erreurs } = verifierContenu(contenu({ evenements: [evenement("a", { fichier: "autre.md" }), evenement("b")] }));
    expect(erreurs).toContainEqual(expect.stringMatching(/autre\.md.*id/));
  });
  it("fin avant le début", () => {
    const e = evenement("a", { debut: "1962-10-28", fin: "1962-10-16" });
    expect(verifierContenu(contenu({ evenements: [e, evenement("b")] })).erreurs).toContainEqual(expect.stringMatching(/a\.md.*fin/));
  });
  it("une fin à l'année près ne précède pas un début au jour près de la même année", () => {
    const e = evenement("a", { debut: "1962-10-16", fin: "1962" });
    expect(verifierContenu(contenu({ evenements: [e, evenement("b")] })).erreurs).toEqual([]);
  });
  it.each([["lat", 91], ["lat", -91], ["lon", 181], ["lon", -181]])("%s hors limites (%d)", (champ, valeur) => {
    const { erreurs } = verifierContenu(contenu({ evenements: [evenement("a", { [champ]: valeur }), evenement("b")] }));
    expect(erreurs).toContainEqual(expect.stringMatching(new RegExp(`a\\.md.*${champ}`)));
  });
  it("aucune source", () => {
    const { erreurs } = verifierContenu(contenu({ evenements: [evenement("a", { sources: [] }), evenement("b")] }));
    expect(erreurs).toContainEqual(expect.stringMatching(/a\.md.*source/));
  });
  it("une source sans adresse", () => {
    const { erreurs } = verifierContenu(contenu({ evenements: [evenement("a", { sources: [{ titre: "S" }] }), evenement("b")] }));
    expect(erreurs).toContainEqual(expect.stringMatching(/a\.md.*source/));
  });
  it("cite un fil qui n'existe pas", () => {
    const e = evenement("a", { fils: ["guerre-froide", "fil-fantome"] });
    expect(verifierContenu(contenu({ evenements: [e, evenement("b")] })).erreurs).toContainEqual(expect.stringMatching(/a\.md.*fil-fantome/));
  });
  it("désigne une zone qui n'existe pas", () => {
    const e = evenement("a", { zone: "berlin-secteurs" });
    expect(verifierContenu(contenu({ evenements: [e, evenement("b")] })).erreurs).toContainEqual(expect.stringMatching(/a\.md.*berlin-secteurs/));
  });
  it("une zone existante est acceptée", () => {
    const e = evenement("a", { zone: "berlin-secteurs" });
    const c = contenu({ evenements: [e, evenement("b")], zones: { "berlin-secteurs": { type: "FeatureCollection", features: [] } } });
    expect(verifierContenu(c).erreurs).toEqual([]);
  });
  it("avertit d'une fiche trop courte ou trop longue", () => {
    const court = evenement("a", { qui: mots(5), quoi: mots(30), pourquoi: mots(10) });
    const long = evenement("b", { quoi: mots(250) });
    const { avertissements } = verifierContenu(contenu({ evenements: [court, long] }));
    expect(avertissements).toContainEqual(expect.stringMatching(/a\.md.*mots/));
    expect(avertissements).toContainEqual(expect.stringMatching(/b\.md.*mots/));
  });
});

describe("verifierContenu : un fil", () => {
  it.each(["id", "nom", "couleur", "debut", "fin", "etapes", "statut", "sources"])("champ obligatoire %s", (champ) => {
    const { erreurs } = verifierContenu(contenu({ fils: [fil({ [champ]: undefined })] }));
    expect(erreurs).toContainEqual(expect.stringMatching(new RegExp(`guerre-froide\\.md.*${champ}`)));
  });
  it("statut inconnu", () => {
    const { erreurs } = verifierContenu(contenu({ fils: [fil({ statut: "fini" })] }));
    expect(erreurs).toContainEqual(expect.stringMatching(/guerre-froide\.md.*statut/));
  });
  it.each([
    ["vueEnsemble", "", "Vue d'ensemble"],
    ["aRetenir", [], "À retenir"],
    ["reste", [], "Ce qu'il en reste"],
    ["test", [], "Teste-toi"],
    ["liaisons", {}, "Et ensuite"],
  ])("section %s absente", (champ, vide, titre) => {
    const { erreurs } = verifierContenu(contenu({ fils: [fil({ [champ]: vide })] }));
    expect(erreurs).toContainEqual(expect.stringMatching(new RegExp(`guerre-froide\\.md.*${titre}`)));
  });
  it("refuse une étape qui n'existe pas", () => {
    const { erreurs } = verifierContenu(contenu({ fils: [fil({ etapes: ["a", "inconnu"] })] }));
    expect(erreurs).toContainEqual(expect.stringMatching(/guerre-froide\.md.*inconnu/));
  });
  it("refuse une étape dont l'événement ne cite pas le fil", () => {
    const b = evenement("b", { fils: [] });
    const { erreurs } = verifierContenu(contenu({ evenements: [evenement("a"), b] }));
    expect(erreurs).toContainEqual(expect.stringMatching(/b\.md.*guerre-froide/));
  });
  it("fin avant le début", () => {
    const { erreurs } = verifierContenu(contenu({ fils: [fil({ debut: 1991, fin: 1947 })] }));
    expect(erreurs).toContainEqual(expect.stringMatching(/guerre-froide\.md.*fin/));
  });
  it("fil brouillon à 2 étapes : avertissement, pas erreur", () => {
    const r = verifierContenu(contenu());
    expect(r.erreurs).toEqual([]);
    expect(r.avertissements).toContainEqual(expect.stringMatching(/10 à 20 étapes/));
  });
  it("fil valide à 2 étapes : erreur", () => {
    const { erreurs } = verifierContenu(contenu({ fils: [fil({ statut: "valide" })] }));
    expect(erreurs).toContainEqual(expect.stringMatching(/guerre-froide\.md.*10 à 20 étapes/));
  });
  it("fil valide : une liaison manque", () => {
    const c = contenuFilValide();
    delete c.fils[0].liaisons.e3;
    expect(verifierContenu(c).erreurs).toContainEqual(expect.stringMatching(/guerre-froide\.md.*e3/));
  });
  it.each([
    ["aRetenir", ["1", "2", "3", "4"], /5 « À retenir »/],
    ["reste", ["r1"], /2 à 4 « Ce qu'il en reste »/],
    ["reste", ["r1", "r2", "r3", "r4", "r5"], /2 à 4 « Ce qu'il en reste »/],
    ["test", [{ q: "q1", r: "<p>r</p>" }, { q: "q2", r: "<p>r</p>" }], /3 « Teste-toi »/],
  ])("fil valide : %s de la mauvaise taille", (champ, valeur, message) => {
    const { erreurs } = verifierContenu(contenuFilValide({ [champ]: valeur }));
    expect(erreurs).toContainEqual(expect.stringMatching(message));
  });
  it("fil brouillon : un bilan incomplet n'est qu'un avertissement", () => {
    const r = verifierContenu(contenu({ fils: [fil({ aRetenir: ["1", "2"] })] }));
    expect(r.erreurs).toEqual([]);
    expect(r.avertissements).toContainEqual(expect.stringMatching(/5 « À retenir »/));
  });
});

describe("verifierContenu : pays connus (point de vigilance 4)", () => {
  it("signale un pays inconnu dans un événement", () => {
    const c = contenu({ evenements: [evenement("a", { pays: ["9999"] }), evenement("b")] });
    const { avertissements } = verifierContenu(c, { cidsConnus: new Set(["365"]) });
    expect(avertissements).toContainEqual(expect.stringMatching(/a\.md.*9999/));
  });
  it("signale un pays inconnu dans camps.yaml et noms.yaml", () => {
    const c = contenu({ camps: { "8888": [{ debut: 1949, camp: "otan" }] }, noms: { "7777": [{ nom: "Nulle part" }] } });
    const { avertissements } = verifierContenu(c, { cidsConnus: new Set(["365"]) });
    expect(avertissements).toContainEqual(expect.stringMatching(/camps\.yaml.*8888/));
    expect(avertissements).toContainEqual(expect.stringMatching(/noms\.yaml.*7777/));
  });
  it("sans liste de pays connus, ne signale rien", () => {
    const c = contenu({ evenements: [evenement("a", { pays: ["9999"] }), evenement("b")] });
    expect(verifierContenu(c).avertissements.filter((m) => m.includes("9999"))).toEqual([]);
  });
});

describe("verifierContenu : tables camps.yaml et noms.yaml", () => {
  it("refuse un camp inconnu et une clé inconnue", () => {
    const c = contenu({ camps: { "220": [{ debut: 1949, fin: 1949, camp: "otann" }, { debut: 1950, camp: "otan", independence: 1960 }] } });
    const { erreurs } = verifierContenu(c);
    expect(erreurs).toContainEqual(expect.stringMatching(/camps\.yaml.*220.*otann/));
    expect(erreurs).toContainEqual(expect.stringMatching(/camps\.yaml.*220.*independence/));
  });
  it("refuse une période dont le début suit la fin", () => {
    const c = contenu({ camps: { "220": [{ debut: 1960, fin: 1950, camp: "otan" }] } });
    expect(verifierContenu(c).erreurs).toContainEqual(expect.stringMatching(/camps\.yaml.*220.*1960/));
  });
  it("refuse deux périodes qui se chevauchent pour un même pays", () => {
    const c = contenu({
      camps: { "290": [{ debut: 1947, fin: 1989, camp: "communiste" }, { debut: 1989, camp: "otan" }] },
      noms: { "365": [{ fin: 1991, nom: "URSS" }, { debut: 1991, nom: "Russie" }] },
    });
    const { erreurs } = verifierContenu(c);
    expect(erreurs).toContainEqual(expect.stringMatching(/camps\.yaml.*290.*chevauchent/));
    expect(erreurs).toContainEqual(expect.stringMatching(/noms\.yaml.*365.*chevauchent/));
  });
  it("refuse une période de noms.yaml sans nom", () => {
    const c = contenu({ noms: { "220": [{ debut: 1950 }] } });
    expect(verifierContenu(c).erreurs).toContainEqual(expect.stringMatching(/noms\.yaml.*220.*nom/));
  });
  it("avertit quand la puissance d'une colonie n'a pas de nom français", () => {
    const c = contenu({ camps: { "615": [{ fin: 1961, camp: "colonie", puissance: "220" }] } });
    expect(verifierContenu(c).avertissements).toContainEqual(expect.stringMatching(/camps\.yaml.*615.*220/));
  });
  it("accepte des tables bien formées", () => {
    const c = contenu({
      camps: { "615": [{ fin: 1961, camp: "colonie", puissance: "220", independance: 1962 }], "220": [{ debut: 1949, camp: "otan", note: "x" }] },
      noms: { "220": [{ nom: "France" }], "365": [{ fin: 1990, nom: "URSS" }, { debut: 1991, nom: "Russie" }] },
    });
    const { erreurs, avertissements } = verifierContenu(c);
    expect(erreurs.filter((m) => m.includes(".yaml"))).toEqual([]);
    expect(avertissements.filter((m) => m.includes(".yaml"))).toEqual([]);
  });
});

describe("verifierContenu : détroits (contenu/energie/detroits.yaml)", () => {
  const detroit = (extra = {}) => ({
    id: "ormuz", nom: "Détroit d'Ormuz", lon: 56.4, lat: 26.6,
    flux: [{ annee: 2023, mbj: 21.8 }, { annee: 2024, mbj: 20.7 }],
    texte: "<p>Entre l'Iran et Oman.</p>",
    sources: [{ titre: "EIA, World Oil Transit Chokepoints", url: "https://www.eia.gov/" }],
    ...extra,
  });
  const erreursDe = (detroits) => verifierContenu({ ...contenu(), detroits }).erreurs.filter((e) => e.startsWith("detroits.yaml"));

  it("un détroit complet ne donne aucune erreur", () => expect(erreursDe([detroit()])).toEqual([]));
  it("refuse un détroit sans source", () => {
    expect(erreursDe([detroit({ sources: [] })])).toContainEqual("detroits.yaml : ormuz : aucune source");
  });
  it("refuse des coordonnées impossibles et un champ manquant", () => {
    expect(erreursDe([detroit({ lat: 126.6 })])).toContainEqual(expect.stringMatching(/ormuz.*lat/));
    expect(erreursDe([detroit({ texte: "" })])).toContainEqual(expect.stringMatching(/ormuz.*texte/));
  });
  it("refuse des flux mal formés ou des années qui ne croissent pas", () => {
    expect(erreursDe([detroit({ flux: [{ annee: 2024, mbj: 20.7 }, { annee: 2023, mbj: 21.8 }] })])).toContainEqual(expect.stringMatching(/ormuz.*croiss/));
    expect(erreursDe([detroit({ flux: [{ annee: "2024", mbj: "beaucoup" }] })])).toContainEqual(expect.stringMatching(/ormuz.*flux/));
  });
  it("refuse deux détroits de même identifiant, et un fichier qui n'est pas une liste", () => {
    expect(erreursDe([detroit(), detroit()])).toContainEqual(expect.stringMatching(/ormuz.*double/));
    expect(erreursDe({ ormuz: detroit() })).toContainEqual(expect.stringMatching(/liste/));
  });
});
