# Données de la carte

`frontieres.geojson` est tiré de **CShapes 2.0** (ETH Zurich) : Schvitz, Rüegger, Girardin, Cederman, Weidmann et Gleditsch (2022), « Mapping the International System, 1886–2019: The CShapes 2.0 Dataset », *Journal of Conflict Resolution*, 66(1), p. 144-161. Source : https://icr.ethz.ch/data/cshapes/

**Licence** : Creative Commons Attribution – Pas d'utilisation commerciale – Partage dans les mêmes conditions 4.0 International (CC BY-NC-SA 4.0). Ce fichier dérivé est diffusé sous la même licence.

Modifications apportées par `scripts/preparer-frontieres.mjs` :
- seuls les tracés encore valides après le 1er janvier 1945 sont gardés ;
- les propriétés sont réduites à `cid` (le `gwcode`), `nom_en` (`cntry_name`), `debut` et `fin` (dates entières, `fin` exclue), `cap_lon` et `cap_lat` (la capitale) ;
- les tracés encore valides au 31 décembre 2019 sont prolongés jusqu'à aujourd'hui ;
- l'annexion de la Crimée par la Russie (2014), non reconnue par la communauté internationale, n'est pas appliquée : les tracés de 1991 de la Russie et de l'Ukraine restent valides ;
- les géométries sont simplifiées avec mapshaper (25 % des points, précision de 0,001°).

`contenu.json` est produit par `npm run contenu` à partir du dossier `contenu/` ; il n'est pas versionné.
