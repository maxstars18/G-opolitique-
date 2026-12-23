// Lit les couleurs et les polices de jetons.css pour les passer à la carte (MapLibre veut des valeurs, pas des
// variables CSS).
const VARIABLES = {
  fond: "--fond", panneau: "--panneau", ligne: "--ligne", texte: "--texte", texteDoux: "--texte-doux", accent: "--accent", encre: "--encre",
  ocean: "--ocean", haloMer: "--halo-mer", glace: "--glace", quadrillage: "--quadrillage", nouveau: "--nouveau",
  ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((k) => [`lisere${k}`, `--lisere-${k}`])), lac: "--lac", terre: "--terre", cote: "--cote", fleuve: "--fleuve", frontiere: "--frontiere",
  frontiereActuelle: "--frontiere-actuelle", subdivision: "--subdivision", reliefOpacite: "--relief-opacite",
  pays0: "--pays-0", pays1: "--pays-1", pays2: "--pays-2", pays3: "--pays-3", pays4: "--pays-4", pays5: "--pays-5",
  campOtan: "--camp-otan", campAllie: "--camp-allie", campCommuniste: "--camp-communiste",
  campColonie: "--camp-colonie", campColonieTrait: "--camp-colonie-trait", campAucun: "--camp-aucun",
  ...Object.fromEntries(["petrole", "gaz", "charbon", "minerai"].flatMap((e) => [0, 1, 2, 3, 4].map((k) => [`production${e[0].toUpperCase()}${e.slice(1)}${k}`, `--production-${e}-${k}`]))),
  sansDonnee: "--sans-donnee",
  gisementPetrole: "--gisement-petrole", gisementGaz: "--gisement-gaz", gisementMixte: "--gisement-mixte",
  etiquetteGisement: "--etiquette-gisement", detroit: "--detroit",
  mineraiOr: "--minerai-or", mineraiCuivre: "--minerai-cuivre", mineraiFer: "--minerai-fer", mineraiNickel: "--minerai-nickel",
  etiquettePays: "--etiquette-pays", etiquetteVille: "--etiquette-ville", etiquetteSubdivision: "--etiquette-subdivision",
  etiquetteMer: "--etiquette-mer", etiquetteFleuve: "--etiquette-fleuve", etiquetteRelief: "--etiquette-relief", halo: "--halo",
  policeTexte: "--police-texte", policeInterface: "--police-interface",
};

export function lireCouleurs(element = document.documentElement) {
  const styles = getComputedStyle(element);
  return Object.fromEntries(Object.entries(VARIABLES).map(([nom, variable]) => [nom, styles.getPropertyValue(variable).trim()]));
}
