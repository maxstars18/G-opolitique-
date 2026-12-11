import { describe, it, expect, vi } from "vitest";
import { creerChargeur } from "../src/carte/chargement.js";

describe("creerChargeur", () => {
  it("ne télécharge une source qu'une fois, même demandée plusieurs fois, y compris pendant le téléchargement", async () => {
    const charger = vi.fn(async (id) => ({ id }));
    const poser = vi.fn();
    const chargeur = creerChargeur(charger, poser);
    await Promise.all([chargeur.activer(["a"]), chargeur.activer(["a", "b"])]);
    await chargeur.activer(["a"]);
    expect(charger.mock.calls.map(([id]) => id).sort()).toEqual(["a", "b"]);
    expect(poser).toHaveBeenCalledWith("a", { id: "a" });
    expect(poser).toHaveBeenCalledTimes(2);
  });

  it("laisse la source vide quand le téléchargement échoue, sans planter, et retente à la demande suivante", async () => {
    const avertir = vi.spyOn(console, "warn").mockImplementation(() => {});
    const charger = vi.fn().mockRejectedValueOnce(new Error("réseau coupé")).mockResolvedValueOnce({ ok: true });
    const poser = vi.fn();
    const chargeur = creerChargeur(charger, poser);
    await expect(chargeur.activer(["gisements"])).resolves.toBeUndefined();
    expect(poser).not.toHaveBeenCalled();
    expect(avertir).toHaveBeenCalled();
    await chargeur.activer(["gisements"]);
    expect(poser).toHaveBeenCalledWith("gisements", { ok: true });
    avertir.mockRestore();
  });
});
