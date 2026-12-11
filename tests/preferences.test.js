import { describe, it, expect } from "vitest";
import { lirePreferences, ecrirePreferences, PREFERENCES_PAR_DEFAUT } from "../src/app/preferences.js";

const stockage = (contenu = {}) => ({
  donnees: { ...contenu },
  getItem(k) { return k in this.donnees ? this.donnees[k] : null; },
  setItem(k, v) { this.donnees[k] = String(v); },
});

describe("préférences de la map", () => {
  it("sans rien d'enregistré : les réglages par défaut (globe, carte politique, relief, fleuves…)", () => {
    const p = lirePreferences(stockage());
    expect(p).toEqual(PREFERENCES_PAR_DEFAUT);
    expect(p.projection).toBe("globe");
    expect(p.couleurs).toBe("atlas");
    expect(p.couches.relief).toBe(true);
    expect(p.couches.evenements).toBe(false);
  });
  it("relit ce qui a été enregistré", () => {
    const s = stockage();
    ecrirePreferences(s, { ...PREFERENCES_PAR_DEFAUT, projection: "plan", annee: 1962, couches: { ...PREFERENCES_PAR_DEFAUT.couches, villes: false } });
    const p = lirePreferences(s);
    expect(p.projection).toBe("plan");
    expect(p.annee).toBe(1962);
    expect(p.couches.villes).toBe(false);
    expect(p.couches.relief).toBe(true);
  });
  it("ignore une valeur abîmée ou inconnue et garde le défaut", () => {
    const s = stockage({ "la-map:preferences": JSON.stringify({ projection: "cylindre", couleurs: 3, annee: "x", couches: { relief: "oui", inconnue: true } }) });
    expect(lirePreferences(s)).toEqual(PREFERENCES_PAR_DEFAUT);
    expect(lirePreferences(stockage({ "la-map:preferences": "{pas du json" }))).toEqual(PREFERENCES_PAR_DEFAUT);
  });
  it("accepte la couleur des pays selon la production d'énergie, pas une énergie inconnue", () => {
    const lire = (couleurs) => lirePreferences(stockage({ "la-map:preferences": JSON.stringify({ couleurs }) })).couleurs;
    expect(["petrole", "gaz", "charbon"].map(lire)).toEqual(["petrole", "gaz", "charbon"]);
    expect(lire("uranium")).toBe("atlas");
    expect(["cobalt", "terres-rares", "or"].map(lire)).toEqual(["cobalt", "terres-rares", "or"]);
  });
  it("garde les couches du thème énergie éteintes par défaut, et relit leur réglage", () => {
    expect(PREFERENCES_PAR_DEFAUT.couches).toMatchObject({ gisements: false, detroits: false });
    const s = stockage({ "la-map:preferences": JSON.stringify({ couches: { gisements: true, detroits: "oui" } }) });
    expect(lirePreferences(s).couches).toMatchObject({ gisements: true, detroits: false });
  });
  it("montre par défaut la moyenne des dernières années pour la production, et relit le choix « année par année »", () => {
    expect(PREFERENCES_PAR_DEFAUT.periodeProduction).toBe("moyenne");
    const lire = (periodeProduction) => lirePreferences(stockage({ "la-map:preferences": JSON.stringify({ periodeProduction }) })).periodeProduction;
    expect([lire("annee"), lire("moyenne"), lire("siecle")]).toEqual(["annee", "moyenne", "moyenne"]);
  });
  it("ne plante pas sans stockage (navigation privée)", () => {
    expect(lirePreferences(null)).toEqual(PREFERENCES_PAR_DEFAUT);
    expect(() => ecrirePreferences(null, PREFERENCES_PAR_DEFAUT)).not.toThrow();
  });
});
