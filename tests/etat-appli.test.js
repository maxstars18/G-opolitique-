import { describe, it, expect } from "vitest";
import { creerEtat } from "../src/app/etat.js";

describe("creerEtat", () => {
  it("fusionne les changements et prévient les abonnés avec le nouvel et l'ancien état", () => {
    const etat = creerEtat({ annee: 1962, selection: null });
    const recus = [];
    etat.abonner((nouveau, ancien) => recus.push([nouveau, ancien]));
    etat.modifier({ annee: 1963 });
    expect(etat.lire()).toEqual({ annee: 1963, selection: null });
    expect(recus).toEqual([[{ annee: 1963, selection: null }, { annee: 1962, selection: null }]]);
  });
  it("un abonné qui se désabonne n'est plus prévenu", () => {
    const etat = creerEtat({ annee: 1962 });
    let appels = 0;
    const desabonner = etat.abonner(() => { appels += 1; });
    desabonner();
    etat.modifier({ annee: 1970 });
    expect(appels).toBe(0);
  });
});
