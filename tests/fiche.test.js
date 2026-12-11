import { describe, it, expect } from "vitest";
import { ficheAccueil, ficheEvenement, ficheVueEnsemble, ficheBilan, echapper, ficheGisement, ficheDetroit, ficheMine } from "../src/fiche/fiche.js";

const evenement = (id, titre, annee, extra = {}) => ({
  id, titre, date: String(annee), lieu: "Lieu", annee, anneeFin: annee, focus: null, fils: ["guerre-froide"],
  qui: "<p>Q</p>", quoi: "<p>W</p>", pourquoi: "<p>P</p>",
  sources: [{ titre: "Britannica", url: "https://www.britannica.com/event/Cuban-missile-crisis" }], ...extra,
});
const mur = evenement("mur-de-berlin", "Construction du mur de Berlin", 1961);
const cuba = evenement("crise-de-cuba", "Crise des missiles de Cuba", 1962);
const vietnam = evenement("guerre-du-vietnam", "Guerre du Vietnam", 1955, { anneeFin: 1975, focus: 1965 });
const sequence = [mur, cuba, vietnam];
const fil = {
  id: "guerre-froide", nom: "Guerre froide", couleur: "#b39758", debut: 1947, fin: 1991,
  etapes: sequence.map((e) => e.id), statut: "brouillon", vueEnsemble: "<p>V</p>",
  liaisons: { "mur-de-berlin": "<p>vers Cuba</p>", "crise-de-cuba": "<p>vers le Vietnam</p>" },
  aRetenir: ["a", "b", "c", "d", "e"], reste: ["r1", "r2"],
  test: [{ q: "Q1", r: "<p>R1</p>" }, { q: "Q2", r: "<p>R2</p>" }, { q: "Q3", r: "<p>R3</p>" }],
};

describe("ficheEvenement", () => {
  it("contient le titre, les trois sections dans l'ordre, puis les sources en pied", () => {
    const h = ficheEvenement(cuba, { filActif: null, sequence, index: 1, filReference: fil });
    expect(h).toContain("Crise des missiles de Cuba");
    const positions = ["Qui contre qui", "Ce qui s'est passé", "Pourquoi ça compte", "Britannica"].map((t) => h.indexOf(t));
    expect(positions.every((p) => p > -1)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(h).toContain('href="https://www.britannica.com/event/Cuban-missile-crisis"');
  });
  it("« Et ensuite ? » n'apparaît que dans un fil, et seulement si la liaison existe", () => {
    expect(ficheEvenement(cuba, { filActif: null, sequence, index: 1, filReference: fil })).not.toContain("Et ensuite");
    expect(ficheEvenement(cuba, { filActif: fil, sequence, index: 1 })).toContain("vers le Vietnam");
    expect(ficheEvenement(vietnam, { filActif: fil, sequence, index: 2 })).not.toContain("Et ensuite");
  });
  it("affiche « Brouillon » pour un fil en brouillon, pas pour un fil validé", () => {
    expect(ficheEvenement(cuba, { filActif: fil, sequence, index: 1 })).toContain("Brouillon");
    expect(ficheEvenement(cuba, { filActif: { ...fil, statut: "valide" }, sequence, index: 1 })).not.toContain("Brouillon");
  });
  it("dans un fil, la première étape renvoie à la vue d'ensemble et la dernière au bilan", () => {
    expect(ficheEvenement(mur, { filActif: fil, sequence, index: 0 })).toContain('data-vue="ensemble"');
    expect(ficheEvenement(vietnam, { filActif: fil, sequence, index: 2 })).toMatch(/data-pas="1"[^>]*>[\s\S]*?Bilan/);
  });
  it("dans un fil, une étape du milieu avance et recule d'un pas", () => {
    const h = ficheEvenement(cuba, { filActif: fil, sequence, index: 1 });
    expect(h).toContain('data-pas="-1"');
    expect(h).toContain('data-pas="1"');
    expect(h).toContain("étape 2 sur 3");
  });
  it("hors d'un fil, avant et après mènent aux événements voisins", () => {
    const h = ficheEvenement(cuba, { filActif: null, sequence, index: 1, filReference: fil });
    expect(h).toContain('data-aller="mur-de-berlin"');
    expect(h).toContain('data-aller="guerre-du-vietnam"');
    expect(h).toContain('data-fil="guerre-froide"');
  });
  it("a un bouton pour fermer la fiche", () => {
    expect(ficheEvenement(cuba, { filActif: fil, sequence, index: 1 })).toContain("data-fermer");
  });
});

describe("ficheVueEnsemble", () => {
  it("liste les étapes dans l'ordre du fil, avec l'année de mise au point", () => {
    const v = ficheVueEnsemble(fil, sequence);
    const positions = ["Construction du mur de Berlin", "Crise des missiles de Cuba", "Guerre du Vietnam"].map((t) => v.indexOf(t));
    expect(positions.every((p) => p > -1)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(v).toContain("1965");
    expect(v).not.toContain("1955");
    expect(v).toContain('data-pas="1"');
  });
  it("donne la durée de lecture d'après le nombre de mots du fil", () => {
    // 28 mots en tout → 1 minute ; avec une vue d'ensemble de 400 mots → 427 mots → 2 minutes.
    expect(ficheVueEnsemble(fil, sequence)).toContain("environ 1 minute");
    const long = { ...fil, vueEnsemble: `<p>${Array.from({ length: 400 }, () => "mot").join(" ")}</p>` };
    expect(ficheVueEnsemble(long, sequence)).toContain("environ 2 minutes");
  });
});

describe("ficheBilan", () => {
  it("a cinq idées à retenir et trois questions repliées", () => {
    const b = ficheBilan(fil);
    const liste = b.match(/<ol class="a-retenir">([\s\S]*?)<\/ol>/)[1];
    expect(liste.match(/<li>/g)).toHaveLength(5);
    expect(b.match(/<details/g)).toHaveLength(3);
    expect(b).toContain("r2");
  });
});

describe("ficheAccueil", () => {
  it("propose chaque fil par un bouton", () => {
    const a = ficheAccueil([fil, { ...fil, id: "decolonisation", nom: "Décolonisation" }]);
    expect(a).toContain('data-fil="guerre-froide"');
    expect(a).toContain('data-fil="decolonisation"');
    expect(a).toContain("Décolonisation");
  });
});

describe("echapper", () => {
  it("échappe ce qui casserait un attribut ou du HTML", () => {
    expect(echapper('Le "mur"')).toBe("Le &quot;mur&quot;");
    expect(echapper("<b>")).toBe("&lt;b&gt;");
    expect(echapper("l'Ouest & l'Est")).toBe("l&#39;Ouest &amp; l&#39;Est");
  });
});

describe("ficheGisement", () => {
  it("dit l'essentiel d'un gisement : nature, pays, dates, statut, production lisible et source", () => {
    const html = ficheGisement({
      id: "P-1", nom: "Ghawar", carburant: "mixte", projet: true, statut: "operating", decouverte: 1948, debut: 1951, mer: false,
      petrole_kbj: 3040, bep_j: 3040000, exploitant: "Saudi Arabian Oil", wiki: "Ghawar_Oil_and_Gas_Project_(Saudi_Arabia)",
    }, "Arabie saoudite");
    for (const morceau of ["Ghawar", "Arabie saoudite", "à terre", "1948", "1951", "en production", "3,0 millions de barils par jour", "Saudi Arabian Oil", "Global Energy Monitor"]) {
      expect(html).toContain(morceau);
    }
    expect(html).toContain("année non précisée");
    expect(html).toContain('href="https://www.gem.wiki/Ghawar_Oil_and_Gas_Project_(Saudi_Arabia)"');
  });

  it("dit « production non publiée » quand GEM ne donne pas de chiffre, et traduit le statut", () => {
    const html = ficheGisement({ id: "X", nom: "Lacq", carburant: "gaz", statut: "decommissioning", decouverte: 1951, mer: false }, "France");
    expect(html).toContain("production non publiée");
    expect(html).toContain("en démantèlement");
    expect(html).toContain("gisement de gaz");
    expect(html).toContain("Global Energy Monitor");
  });

  it("donne le gaz en milliards de m³ avec l'année, l'équivalent pétrole à défaut, et l'autre nom", () => {
    const gaz = ficheGisement({ nom: "Troll", carburant: "mixte", mer: true, gaz_gm3: 43.75, petrole_kbj: 57, annee_prod: 2024 }, "Norvège");
    expect(gaz).toContain("43,8 milliards de m³ par an");
    expect(gaz).toContain("57 000 barils par jour".replace(" ", " "));
    expect(gaz).toContain("2024");
    expect(gaz).toContain("en mer");
    const equivalent = ficheGisement({ nom: "Burgan", autre_nom: "Greater Burgan", carburant: "mixte", bep_j: 1700000, annee_prod: 2023 }, "Koweït");
    expect(equivalent).toContain("1,7 million de barils équivalent pétrole par jour");
    expect(equivalent).toContain("Greater Burgan");
  });

  it("échappe les textes venus des données", () => {
    const html = ficheGisement({ nom: "<img src=x>", carburant: "gaz", exploitant: "A & B" }, "<script>");
    expect(html).not.toMatch(/<img|<script/);
    expect(html).toContain("&lt;img src=x&gt;");
    expect(html).toContain("A &amp; B");
  });
});

describe("ficheDetroit", () => {
  const ormuz = {
    id: "ormuz", nom: "Détroit d'Ormuz",
    flux: [{ annee: 2023, mbj: 21.8 }, { annee: 2024, mbj: 20.7 }, { annee: 2025, mbj: 20.9, note: "premier semestre" }],
    texte: "<p>Entre l'Iran et Oman.</p>",
    sources: [{ titre: "EIA, « World Oil Transit Chokepoints »", url: "https://www.eia.gov/chokepoints" }],
  };

  it("donne les volumes par année, la note du dernier chiffre, le texte et la source", () => {
    const html = ficheDetroit(ormuz);
    expect(html).toContain("Détroit d&#39;Ormuz");
    expect(html).toContain("millions de barils par jour");
    for (const morceau of ["2023", "21,8", "2024", "20,7", "20,9", "premier semestre"]) expect(html).toContain(morceau);
    expect(html).toContain("<p>Entre l'Iran et Oman.</p>");
    expect(html).toContain('href="https://www.eia.gov/chokepoints"');
  });

  it("dit la note qui vaut pour toutes les années (canal de Panama)", () => {
    expect(ficheDetroit({ ...ormuz, note: "exercices budgétaires du canal" })).toContain("exercices budgétaires du canal");
  });
});

describe("ficheMine", () => {
  const nombre = (n) => n.toLocaleString("fr-FR");
  it("dit le métal, le pays, l'exploitation, la production moyenne et ses années, les autres produits et la source", () => {
    const html = ficheMine({ nom: "Escondida", minerai: "cuivre", production_t: 1075989, annees: "2001-2018", autres: "or, argent", exploitation: "Open pit" }, "Chili");
    for (const morceau of ["Escondida", "mine de cuivre", "Chili", "à ciel ouvert", "2001-2018", "1,1 million de tonnes de cuivre par an", "or, argent", "Jasansky"]) expect(html).toContain(morceau);
  });
  it("écrit l'or en tonnes, le fer en tonnes de minerai, et « production non publiée » sans chiffre", () => {
    expect(ficheMine({ nom: "Goldstrike", minerai: "or", production_t: 55.2, annees: "2000-2016" }, "États-Unis")).toContain("55 tonnes d&#39;or par an");
    expect(ficheMine({ nom: "Hamersley", minerai: "fer", production_t: 121400000, annees: "2005-2019" }, "Australie")).toContain("121 millions de tonnes de minerai de fer par an");
    expect(ficheMine({ nom: "Petite", minerai: "nickel", production_t: 38000.4, annees: "2015" }, "Canada")).toContain(`${nombre(38000)} tonnes de nickel par an`);
    expect(ficheMine({ nom: "X", minerai: "nickel", exploitation: "Underground" }, "Canada")).toMatch(/production non publiée[\s\S]*souterraine|souterraine[\s\S]*production non publiée/);
  });
});
