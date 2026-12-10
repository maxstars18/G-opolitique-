// Provisoire (tâche 6) : la carte seule, pour la vérifier. Le vrai câblage arrive à la tâche 9.
import "../styles/jetons.css";
import "../styles/app.css";
import * as topojson from "topojson-client";
import monde50 from "world-atlas/countries-50m.json";
import { creerCarte } from "../carte/carte.js";
import { campA, nomA } from "../monde/etat.js";
import { lireCouleurs } from "./couleurs.js";

async function demarrer() {
  const [frontieres, contenu] = await Promise.all([
    fetch("/donnees/frontieres.geojson").then((r) => r.json()),
    fetch("/donnees/contenu.json").then((r) => r.json()),
  ]);
  const actuelles = topojson.mesh(monde50, monde50.objects.countries, (a, b) => a !== b);
  const info = document.getElementById("info");
  let annee = 1962;
  const carte = await creerCarte(document.getElementById("carte"), {
    frontieres,
    frontieresActuelles: { type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: actuelles }] },
    couleurs: lireCouleurs(),
    surSurvolPays: (proprietes) => {
      if (!proprietes) { info.textContent = ""; return; }
      const { note } = campA(contenu.camps, proprietes, annee, contenu.noms);
      info.textContent = `${annee} · ${nomA(contenu.noms, proprietes, annee)}${note ? ` · ${note}` : ""}`;
    },
  });
  const afficher = (a) => {
    annee = a;
    carte.afficherAnnee(a, { camps: contenu.camps, noms: contenu.noms, couleursActives: true });
  };
  afficher(annee);
  window.essai = { carte, afficher };
}

demarrer();
