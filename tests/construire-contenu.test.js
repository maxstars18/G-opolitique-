import { describe, it, expect } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../scripts/construire-contenu.mjs", import.meta.url));
const fixtures = fileURLToPath(new URL("./fixtures/", import.meta.url));

function lancer(dossierContenu, sortie) {
  return spawnSync(process.execPath, [script, dossierContenu, sortie], { encoding: "utf8" });
}

describe("scripts/construire-contenu.mjs", () => {
  it("un dossier de contenu vide donne un contenu.json aux listes vides, et sort avec 0", () => {
    const tmp = mkdtempSync(join(tmpdir(), "geo-"));
    const sortie = join(tmp, "contenu.json");
    const r = lancer(join(tmp, "contenu"), sortie);
    expect(r.status).toBe(0);
    const json = JSON.parse(readFileSync(sortie, "utf8"));
    expect(json).toMatchObject({ evenements: [], fils: [], camps: {}, noms: {}, zones: {}, detroits: [] });
  });
  it("un contenu incohérent sort avec 1, nomme l'erreur et n'écrit rien", () => {
    const tmp = mkdtempSync(join(tmpdir(), "geo-"));
    const sortie = join(tmp, "contenu.json");
    // Le fil de cette fixture cite une étape « mur-de-berlin » qui n'a pas de fichier.
    const r = lancer(join(fixtures, "contenu-valide"), sortie);
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/mur-de-berlin/);
    expect(existsSync(sortie)).toBe(false);
  });
});
