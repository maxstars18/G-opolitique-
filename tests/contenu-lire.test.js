import { describe, it, expect } from "vitest";
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { lireDate, lireEvenement, lireFil, lireContenu } from "../src/contenu/lire.js";

const dossier = fileURLToPath(new URL("./fixtures/contenu-valide/", import.meta.url));
const texteCuba = readFileSync(join(dossier, "evenements", "crise-de-cuba.md"), "utf8");
const texteFil = readFileSync(join(dossier, "fils", "guerre-froide.md"), "utf8");

describe("lireDate", () => {
  it("année seule", () => expect(lireDate(1960)).toEqual({ iso: "1960", annee: 1960 }));
  it("année et mois", () => expect(lireDate("1962-10")).toEqual({ iso: "1962-10", annee: 1962 }));
  it("Date venue de YAML, sans décalage", () =>
    expect(lireDate(new Date(Date.UTC(1962, 9, 16)))).toEqual({ iso: "1962-10-16", annee: 1962 }));
  it("format inconnu", () => expect(() => lireDate("16/10/1962")).toThrow(/date illisible/));
});

describe("lireEvenement", () => {
  it("lit l'en-tête et les trois sections", () => {
    const e = lireEvenement(texteCuba, "crise-de-cuba.md");
    expect(e).toMatchObject({ id: "crise-de-cuba", annee: 1962, anneeFin: 1962, lat: 22, lon: -79.5 });
    expect(e.qui).toContain("<p>");
    expect(e.quoi).toContain("<p>");
    expect(e.pourquoi).toContain("<p>");
    expect(e.arcs).toEqual([[[37.62, 55.76], [-79.5, 22]]]);
  });
  it("une date complète écrite sans guillemets garde son jour (point de vigilance 1)", () => {
    const e = lireEvenement(texteCuba, "crise-de-cuba.md");
    expect(e.debut).toBe("1962-10-16");
    expect(e.fin).toBe("1962-10-28");
  });
});

describe("lireFil", () => {
  it("lit les étapes, les liaisons, le bilan et le test", () => {
    const f = lireFil(texteFil, "guerre-froide.md");
    expect(f.etapes).toEqual(["mur-de-berlin", "crise-de-cuba"]);
    expect(Object.keys(f.liaisons)).toEqual(["mur-de-berlin"]);
    expect(f.aRetenir).toHaveLength(5);
    expect(f.test[0]).toEqual({ q: expect.any(String), r: expect.stringContaining("<p>") });
  });
});

describe("lireContenu", () => {
  it("rassemble événements, fils, camps, noms et zones", async () => {
    const c = await lireContenu(dossier);
    expect(c.evenements.map((e) => e.id)).toEqual(["crise-de-cuba"]);
    expect(c.fils.map((f) => f.id)).toEqual(["guerre-froide"]);
    expect(c.camps["365"]).toEqual([{ debut: 1945, fin: 1991, camp: "communiste" }]);
    expect(c.noms["365"][1]).toEqual({ debut: 1992, nom: "Russie" });
    expect(c.zones).toEqual({});
    expect(c.detroits).toEqual([]);
  });

  it("lit les détroits de contenu/energie/detroits.yaml, textes en HTML", async () => {
    const tmp = mkdtempSync(join(tmpdir(), "geo-"));
    mkdirSync(join(tmp, "energie"));
    writeFileSync(join(tmp, "energie", "detroits.yaml"), "- id: ormuz\n  nom: Détroit d'Ormuz\n  lon: 56.4\n  lat: 26.6\n  flux: [{ annee: 2024, mbj: 20.7 }]\n  texte: Entre l'**Iran** et Oman.\n  sources: [{ titre: EIA, url: 'https://www.eia.gov/' }]\n");
    const c = await lireContenu(tmp);
    expect(c.detroits).toHaveLength(1);
    expect(c.detroits[0]).toMatchObject({ id: "ormuz", lon: 56.4, flux: [{ annee: 2024, mbj: 20.7 }] });
    expect(c.detroits[0].texte).toContain("<strong>Iran</strong>");
  });
});
