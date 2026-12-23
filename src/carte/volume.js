// Le volume du globe : un halo d'atmosphère derrière la carte et, devant, une ombre douce vers le bord et une lumière
// venue du nord-ouest, comme sur le globe d'un atlas. Deux éléments HTML, sans calcul par pixel : léger sur téléphone.

// Le globe tel que MapLibre le dessine, vu sans inclinaison : rayon du disque à l'écran (en pixels) et cosinus de
// l'angle qui sépare le centre de l'horizon.
export function geometrieDuGlobe(carte) {
  const ouverture = (carte.getVerticalFieldOfView() * Math.PI) / 180;
  const distance = carte.getContainer().clientHeight / 2 / Math.tan(ouverture / 2);
  const rayon = (512 * 2 ** carte.getZoom()) / (2 * Math.PI) / Math.cos((carte.getCenter().lat * Math.PI) / 180);
  const sinus = rayon / (distance + rayon);
  return { rayon: distance * Math.tan(Math.asin(sinus)), horizon: sinus };
}

export function creerVolume(conteneur, carte, enGlobe) {
  const element = (classe) => {
    const e = document.createElement("div");
    e.className = classe;
    e.setAttribute("aria-hidden", "true");
    return e;
  };
  const halo = element("globe-halo");
  const ombre = element("globe-ombre");
  conteneur.prepend(halo);
  carte.getCanvasContainer().append(ombre);
  function suivre() {
    const { rayon } = geometrieDuGlobe(carte);
    // Le globe déborde largement de l'écran : plus de bord à ombrer.
    const demi = Math.hypot(conteneur.clientWidth, conteneur.clientHeight) / 2;
    const visible = enGlobe() && rayon * 0.72 < demi;
    halo.hidden = ombre.hidden = !visible;
    if (!visible) return;
    // Un panneau ouvert décale le centre de la carte.
    const { top = 0, right = 0, bottom = 0, left = 0 } = carte.getPadding();
    for (const e of [halo, ombre]) e.style.translate = `${(left - right) / 2}px ${(top - bottom) / 2}px`;
    halo.style.width = halo.style.height = `${rayon * 2.36}px`;
    ombre.style.width = ombre.style.height = `${rayon * 2}px`;
  }
  carte.on("move", suivre);
  carte.on("resize", suivre);
  suivre();
  return { suivre };
}
