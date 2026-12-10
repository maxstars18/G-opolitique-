import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dateEntiere, jourSuivant, versEntite, frontieresReconnues, FIN_OUVERTE } from "../src/monde/frontieres.js";

// Six enregistrements réels de CShapes 2.0 (propriétés intactes, géométrie réduite à un carré).
const extrait = JSON.parse(readFileSync(fileURLToPath(new URL("./fixtures/cshapes-extrait.geojson", import.meta.url)), "utf8"));
const [urss, rfa, rda, algerieColonie, algerie, france] = extrait.features;
const FIN_JEU = 20191231;

describe("dates", () => {
  it("convertit année, mois et jour", () => expect(dateEntiere(1990, 10, 3)).toBe(19901003));
  it.each([
    [19901002, 19901003],
    [19911231, 19920101],
    [19600228, 19600229],
    [19610228, 19610301],
    [19620704, 19620705],
  ])("le jour qui suit %i est %i", (jour, suivant) => expect(jourSuivant(jour)).toBe(suivant));
});

describe("versEntite", () => {
  it("la RDA s'arrête le 3 octobre 1990 (fin exclusive, au lendemain de son dernier jour)", () => {
    expect(versEntite(rda, { finJeu: FIN_JEU }).properties).toEqual({
      cid: "265", nom_en: "German Democratic Republic", debut: 19491005, fin: 19901003,
      statut: null, puissance: null, cap_lon: rda.properties.caplong, cap_lat: rda.properties.caplat,
    });
  });
  it("l'Algérie coloniale s'arrête le jour où commence l'Algérie indépendante, sans trou ni recouvrement", () => {
    const avant = versEntite(algerieColonie, { finJeu: FIN_JEU }).properties;
    const apres = versEntite(algerie, { finJeu: FIN_JEU }).properties;
    expect(avant.fin).toBe(19620705);
    expect(apres.debut).toBe(19620705);
    expect(avant.cid).toBe(apres.cid);
  });
  it("un tracé valide à la fin du jeu de données est prolongé (point de vigilance 2)", () => {
    expect(versEntite(france, { finJeu: FIN_JEU }).properties.fin).toBe(99991231);
    expect(versEntite(algerie, { finJeu: FIN_JEU }).properties.fin).toBe(99991231);
  });
  it("un tracé qui finit avant la fin du jeu de données garde sa fin", () => {
    expect(versEntite(urss, { finJeu: FIN_JEU }).properties.fin).toBe(19910825);
    expect(versEntite(rfa, { finJeu: FIN_JEU }).properties.fin).toBe(19901003);
  });
  it("garde la géométrie telle quelle", () => {
    expect(versEntite(france, { finJeu: FIN_JEU }).geometry).toEqual(france.geometry);
  });
});

describe("frontieresReconnues", () => {
  const entite = (cid, debut, fin) => ({ type: "Feature", properties: { cid, debut, fin }, geometry: null });
  it("ignore l'annexion de la Crimée (2014) et prolonge les tracés de 1991 de la Russie et de l'Ukraine", () => {
    const avant = [
      entite("365", 19911221, 20140318), entite("365", 20140318, FIN_OUVERTE),
      entite("369", 19911221, 20140318), entite("369", 20140318, FIN_OUVERTE),
      entite("220", 19190628, FIN_OUVERTE),
    ];
    const apres = frontieresReconnues(avant).map((e) => [e.properties.cid, e.properties.debut, e.properties.fin]);
    expect(apres).toEqual([
      ["365", 19911221, FIN_OUVERTE],
      ["369", 19911221, FIN_OUVERTE],
      ["220", 19190628, FIN_OUVERTE],
    ]);
  });
  it("garde Israël dans ses lignes de 1949 et la Cisjordanie, Gaza, le Golan et le Sinaï hors d'Israël après 1967", () => {
    const avant = [
      entite("666", 19480514, 19670610), entite("666", 19670610, 19790526), entite("666", 19790526, FIN_OUVERTE),
      entite("651", 19251206, 19670610), entite("651", 19670610, 19790526), entite("651", 19790526, FIN_OUVERTE),
      entite("652", 19460101, 19670610), entite("652", 19670610, FIN_OUVERTE),
      entite("6511", 19480514, 19670610), entite("6631", 19480514, 19670610),
    ];
    expect(frontieresReconnues(avant).map((e) => [e.properties.cid, e.properties.debut, e.properties.fin])).toEqual([
      ["666", 19480514, FIN_OUVERTE], ["651", 19251206, FIN_OUVERTE], ["652", 19460101, FIN_OUVERTE],
      ["6511", 19480514, FIN_OUVERTE], ["6631", 19480514, FIN_OUVERTE],
    ]);
  });
  it("garde le Sahara occidental et le Timor oriental à part après leur annexion", () => {
    const avant = [
      entite("600", 19580410, 19751114), entite("600", 19751114, 19790805), entite("600", 19790805, FIN_OUVERTE),
      entite("435", 19601128, 19751114), entite("435", 19751114, 19790805), entite("435", 19790805, FIN_OUVERTE),
      entite("609", 19581010, 19751114),
      entite("850", 19690917, 19760717), entite("850", 19760717, 20020520), entite("850", 20020520, FIN_OUVERTE),
      entite("860", 18860101, 19760717), entite("860", 20020520, FIN_OUVERTE),
    ];
    expect(frontieresReconnues(avant).map((e) => [e.properties.cid, e.properties.debut, e.properties.fin])).toEqual([
      ["600", 19580410, FIN_OUVERTE], ["435", 19601128, FIN_OUVERTE], ["609", 19581010, FIN_OUVERTE],
      ["850", 19690917, FIN_OUVERTE], ["860", 18860101, FIN_OUVERTE],
    ]);
  });
  it("ne touche pas aux autres changements", () => {
    const kosovo = [entite("340", 20060606, 20080217), entite("340", 20080217, FIN_OUVERTE), entite("347", 20080220, FIN_OUVERTE)];
    expect(frontieresReconnues(kosovo)).toEqual(kosovo);
  });
});
