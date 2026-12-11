import { describe, it, expect } from "vitest";
import { lireCsv } from "../scripts/lib/csv.mjs";

describe("lireCsv", () => {
  it("lit un tableau sous ses en-têtes, guillemets, virgules et retours à la ligne compris", () => {
    const texte = 'id,nom,commentaire\r\n1,Escondida,"cuivre, or"\n2,"Super ""Pit""","sur\ndeux lignes"\n3,,\n';
    expect(lireCsv(texte)).toEqual([
      { id: "1", nom: "Escondida", commentaire: "cuivre, or" },
      { id: "2", nom: 'Super "Pit"', commentaire: "sur\ndeux lignes" },
      { id: "3", nom: "", commentaire: "" },
    ]);
  });

  it("ignore la marque d'ordre des octets et les lignes vides", () => {
    expect(lireCsv("﻿a,b\n\n1,2\n\n")).toEqual([{ a: "1", b: "2" }]);
  });
});
