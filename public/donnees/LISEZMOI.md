# Données de la carte

`frontieres.geojson` est tiré de **CShapes 2.0** (ETH Zurich) : Schvitz, Rüegger, Girardin, Cederman, Weidmann et Gleditsch (2022), « Mapping the International System, 1886–2019: The CShapes 2.0 Dataset », *Journal of Conflict Resolution*, 66(1), p. 144-161. Source : https://icr.ethz.ch/data/cshapes/

**Licence** : Creative Commons Attribution – Pas d'utilisation commerciale – Partage dans les mêmes conditions 4.0 International (CC BY-NC-SA 4.0). Ce fichier dérivé est diffusé sous la même licence.

Modifications apportées par `scripts/preparer-frontieres.mjs` :
- seuls les tracés encore valides après le 1er janvier 1945 sont gardés ;
- les propriétés sont réduites à `cid` (le `gwcode`), `nom_en` (`cntry_name`), `debut` et `fin` (dates entières, `fin` exclue), `cap_lon` et `cap_lat` (la capitale) ;
- les tracés encore valides au 31 décembre 2019 sont prolongés jusqu'à aujourd'hui ;
- les changements que la communauté internationale ne reconnaît pas ne sont pas appliqués (liste `NON_RECONNUS` de `src/monde/frontieres.js`) : l'annexion de la Crimée par la Russie (2014), les territoires occupés par Israël en 1967 (Israël garde ses lignes de 1949, l'Égypte le Sinaï, la Syrie le Golan), le partage du Sahara occidental entre le Maroc et la Mauritanie (1975-1979) et l'annexion du Timor oriental par l'Indonésie (1976-1999). Le tracé précédent de chaque pays reste valide, et la bande de Gaza, la Cisjordanie, le Sahara occidental et le Timor oriental restent des territoires à part jusqu'à aujourd'hui ;
- les géométries sont simplifiées avec mapshaper (25 % des points, précision de 0,001°).

`contenu.json` est produit par `npm run contenu` à partir du dossier `contenu/` ; il n'est pas versionné.
