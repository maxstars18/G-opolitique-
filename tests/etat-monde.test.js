import { describe, it, expect } from "vitest";
import { dateCarte, filtreFrontieres, campA, nomA } from "../src/monde/etat.js";

const camps = {
  "2": [{ debut: 1949, camp: "otan" }],
  "290": [
    { debut: 1947, fin: 1989, camp: "communiste" },
    { debut: 1999, camp: "otan", note: "Membre de l'OTAN depuis 1999" },
  ],
};
const noms = {
  "220": [{ nom: "France" }],
  "439": [{ fin: 1983, nom: "Haute-Volta" }, { debut: 1984, nom: "Burkina Faso" }],
};
const etatsUnis = { cid: "2", nom_en: "United States of America", statut: "etat", puissance: null };
const pologne = { cid: "290", nom_en: "Poland", statut: "etat", puissance: null };
const algerie1955 = { cid: "615", nom_en: "Algeria", statut: "dependance", puissance: "220" };
const burkina = { cid: "439", nom_en: "Burkina Faso (Upper Volta)", statut: "etat", puissance: null };

describe("dateCarte et filtreFrontieres", () => {
  it("31 décembre", () => expect(dateCarte(1962)).toBe(19621231));
  it("filtre MapLibre", () =>
    expect(filtreFrontieres(1990)).toEqual(["all", ["<=", ["get", "debut"], 19901231], [">", ["get", "fin"], 19901231]]));
});

describe("campA", () => {
  it("Pologne communiste en 1962, sans camp en 1995, OTAN en 1999", () => {
    expect(campA(camps, pologne, 1962).camp).toBe("communiste");
    expect(campA(camps, pologne, 1995).camp).toBe(null);
    expect(campA(camps, pologne, 1999).camp).toBe("otan");
  });
  it("les années de début et de fin sont incluses", () => {
    expect(campA(camps, pologne, 1946).camp).toBe(null);
    expect(campA(camps, pologne, 1947).camp).toBe("communiste");
    expect(campA(camps, pologne, 1989).camp).toBe("communiste");
    expect(campA(camps, pologne, 1990).camp).toBe(null);
  });
  it("garde la note écrite dans la table", () =>
    expect(campA(camps, pologne, 2005)).toEqual({ camp: "otan", note: "Membre de l'OTAN depuis 1999" }));
  it("donne une note par défaut quand la table n'en a pas", () =>
    expect(campA(camps, etatsUnis, 1962)).toEqual({ camp: "otan", note: "Membre de l'OTAN depuis 1949" }));
  it("un pays absent de la table n'a pas de camp", () =>
    expect(campA(camps, burkina, 1980)).toEqual({ camp: null, note: null }));
  it("une dépendance est une colonie, avec le nom français de sa puissance", () =>
    expect(campA(camps, algerie1955, 1955, noms)).toEqual({ camp: "colonie", note: "Colonie : France" }));
  it("une colonie dont la puissance n'a pas de nom connu reste une colonie", () =>
    expect(campA(camps, algerie1955, 1955)).toEqual({ camp: "colonie", note: "Colonie" }));
  it("une période « colonie » de la table nomme sa puissance", () => {
    const tables = { "615": [{ fin: 1961, camp: "colonie", puissance: "220" }] };
    const algerie = { cid: "615", nom_en: "Algeria", statut: null, puissance: null };
    expect(campA(tables, algerie, 1955, noms)).toEqual({ camp: "colonie", note: "Colonie : France" });
    expect(campA(tables, algerie, 1955)).toEqual({ camp: "colonie", note: "Colonie" });
    expect(campA(tables, algerie, 1962, noms)).toEqual({ camp: null, note: null });
  });
  it("une colonie annonce l'année de son indépendance quand la table la donne", () => {
    const tables = { "433": [{ fin: 1959, camp: "colonie", puissance: "220", independance: 1960 }] };
    const senegal = { cid: "433", nom_en: "Senegal", statut: null, puissance: null };
    expect(campA(tables, senegal, 1955, noms)).toEqual({ camp: "colonie", note: "Colonie : France · indépendance en 1960" });
  });
  it("l'indépendance s'ajoute aussi à une note écrite dans la table", () => {
    const tables = { "616": [{ fin: 1955, camp: "colonie", note: "Protectorat français", independance: 1956 }] };
    const tunisie = { cid: "616", nom_en: "Tunisia", statut: null, puissance: null };
    expect(campA(tables, tunisie, 1950)).toEqual({ camp: "colonie", note: "Protectorat français · indépendance en 1956" });
  });
});

describe("nomA", () => {
  it("nom d'époque, puis nom actuel, puis repli sur nom_en", () => {
    expect(nomA(noms, burkina, 1980)).toBe("Haute-Volta");
    expect(nomA(noms, burkina, 1990)).toBe("Burkina Faso");
    expect(nomA({}, burkina, 1990)).toBe(burkina.nom_en);
  });
  it("le changement de nom tombe sur l'année exacte", () => {
    expect(nomA(noms, burkina, 1983)).toBe("Haute-Volta");
    expect(nomA(noms, burkina, 1984)).toBe("Burkina Faso");
  });
  it("un nom sans bornes vaut pour toutes les années", () =>
    expect(nomA(noms, { cid: "220", nom_en: "France" }, 1950)).toBe("France"));
});
