import { describe, it, expect } from "vitest";
import { ficheAccueil, ficheEvenement, ficheVueEnsemble, ficheBilan, echapper } from "../src/fiche/fiche.js";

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
