import { describe, it, expect } from "vitest";
import { actionDeTouche } from "../src/app/clavier.js";

describe("actionDeTouche (point de vigilance 3)", () => {
  it("les flèches avancent et reculent dans un fil, Échap en sort", () => {
    expect(actionDeTouche("ArrowRight", { dansChampTexte: false, filActif: "guerre-froide" })).toBe("suivant");
    expect(actionDeTouche("ArrowLeft", { dansChampTexte: false, filActif: "guerre-froide" })).toBe("precedent");
    expect(actionDeTouche("Escape", { dansChampTexte: false, filActif: "guerre-froide" })).toBe("quitter");
  });
  it("rien quand on écrit dans la recherche", () =>
    expect(actionDeTouche("ArrowRight", { dansChampTexte: true, filActif: "guerre-froide" })).toBe(null));
  it("rien hors d'un fil", () => expect(actionDeTouche("ArrowRight", { dansChampTexte: false, filActif: null })).toBe(null));
  it("rien pour une autre touche", () => expect(actionDeTouche("a", { dansChampTexte: false, filActif: "guerre-froide" })).toBe(null));
});
