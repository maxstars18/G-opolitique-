// Rattache les pays de Global Energy Monitor (noms anglais) et de l'EIA (codes) aux cid de la map, d'après la table
// versionnée scripts/energie/pays.yaml.
import { load as chargerYaml } from "js-yaml";

// { gem: Map<nom, { cid?, nom? }>, eia: Map<code, Array<{ cid, depuis?, jusqua? }>>, ignores: Set<code> }
export function chargerCorrespondances(texteYaml) {
  const brut = chargerYaml(texteYaml) ?? {};
  const gem = new Map(Object.entries(brut.gem ?? {}).map(([nom, v]) => [nom, typeof v === "string" ? { cid: v } : { ...v }]));
  const eia = new Map(Object.entries(brut.eia ?? {}).map(([code, v]) => {
    const periodes = (Array.isArray(v) ? v : [v]).map((p) => (typeof p === "string" ? { cid: p } : { ...p }));
    return [code, periodes];
  }));
  return { gem, eia, ignores: new Set(brut.ignores_eia ?? []) };
}

// Le cid d'un code de l'EIA pour une année (bornes incluses), ou null.
export function cidEia(table, code, annee) {
  const periode = table.eia.get(code)?.find((p) => (p.depuis ?? -Infinity) <= annee && annee <= (p.jusqua ?? Infinity));
  return periode?.cid ?? null;
}

// Le cid d'un pays de GEM, ou null (territoire sans tracé, ou nom inconnu : voir table.gem.has).
export const cidGem = (table, nom) => table.gem.get(nom)?.cid ?? null;

// Le nom français d'un territoire de GEM sans tracé sur la map, ou null.
export const libelleGem = (table, nom) => table.gem.get(nom)?.nom ?? null;
