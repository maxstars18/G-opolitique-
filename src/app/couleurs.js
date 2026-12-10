// Lit les couleurs et les polices de jetons.css pour les passer à la carte (MapLibre et le calque des noms
// veulent des valeurs, pas des variables CSS).
const VARIABLES = {
  fond: "--fond", panneau: "--panneau", ligne: "--ligne", texte: "--texte", texteDoux: "--texte-doux", accent: "--accent",
  ocean: "--ocean", terre: "--terre", frontiere: "--frontiere",
  campOtan: "--camp-otan", campAllie: "--camp-allie", campCommuniste: "--camp-communiste",
  campColonie: "--camp-colonie", campColonieTrait: "--camp-colonie-trait", campAucun: "--camp-aucun",
  policeTexte: "--police-texte", policeInterface: "--police-interface",
};

export function lireCouleurs(element = document.documentElement) {
  const styles = getComputedStyle(element);
  return Object.fromEntries(Object.entries(VARIABLES).map(([nom, variable]) => [nom, styles.getPropertyValue(variable).trim()]));
}
