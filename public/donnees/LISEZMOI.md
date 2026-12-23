# Données de la carte

`frontieres.geojson` est tiré de **CShapes 2.0** (ETH Zurich) : Schvitz, Rüegger, Girardin, Cederman, Weidmann et Gleditsch (2022), « Mapping the International System, 1886–2019: The CShapes 2.0 Dataset », *Journal of Conflict Resolution*, 66(1), p. 144-161. Source : https://icr.ethz.ch/data/cshapes/

**Licence** : Creative Commons Attribution – Pas d'utilisation commerciale – Partage dans les mêmes conditions 4.0 International (CC BY-NC-SA 4.0). Ce fichier dérivé est diffusé sous la même licence.

Modifications apportées par `scripts/preparer-frontieres.mjs` :
- seuls les tracés encore valides après le 1er janvier 1945 sont gardés ;
- les propriétés sont réduites à `cid` (le `gwcode`), `nom_en` (`cntry_name`), `debut` et `fin` (dates entières, `fin` exclue), `cap_lon` et `cap_lat` (la capitale) ;
- les tracés encore valides au 31 décembre 2019 sont prolongés jusqu'à aujourd'hui ;
- les changements que la communauté internationale ne reconnaît pas ne sont pas appliqués (liste `NON_RECONNUS` de `src/monde/frontieres.js`) : l'annexion de la Crimée par la Russie (2014), les territoires occupés par Israël en 1967 (Israël garde ses lignes de 1949, l'Égypte le Sinaï, la Syrie le Golan), le partage du Sahara occidental entre le Maroc et la Mauritanie (1975-1979) et l'annexion du Timor oriental par l'Indonésie (1976-1999). Le tracé précédent de chaque pays reste valide, et la bande de Gaza, la Cisjordanie, le Sahara occidental et le Timor oriental restent des territoires à part jusqu'à aujourd'hui ;
- les géométries sont simplifiées avec mapshaper (25 % des points, précision de 0,001°).

`frontieres.geojson` porte aussi `teinte` (0 à 5), la couleur de la carte politique, calculée par mapshaper pour que deux tracés voisins n'aient jamais la même.

`geo/` et `../relief/` viennent de **Natural Earth** (naturalearthdata.com, domaine public) : frontières d'aujourd'hui, lacs, fleuves au 1:50m ; montagnes, déserts, plateaux, sommets, mers et villes au 1:10m ; États et provinces au 1:50m (neuf grands pays) ; relief ombré « Shaded Relief » au 1:10m, découpé en tuiles (zooms 0 à 6). Préparés par `scripts/preparer-geographie.mjs` et `scripts/preparer-relief.mjs` (noms français de Natural Earth, champs réduits, simplification).

`geo/oceans.geojson` (la mer, négatif des terres de Natural Earth au 1:10m) et `geo/glaces.geojson` (calottes et glaciers) sont préparés par `scripts/preparer-cotes.mjs`.

`../fonds-marins/` et `../altitudes/` : teintes de profondeur et d'altitude (zooms 0 à 5), préparées par `scripts/preparer-altitudes.mjs` depuis « Terrain Tiles » (Mapzen, registry.opendata.aws/terrain-tiles), qui assemble **ETOPO1** (NOAA) pour les mers et **GMTED2010** (USGS) pour les terres, tous deux du domaine public.

`../vignettes/` : captures de la map elle-même, pour le panneau « Couches ».

`../glyphs/` : police Source Serif 4 (Semibold, Italic, Semibold Italic), licence SIL Open Font License, préparée par `scripts/preparer-polices.mjs` ; polices Noto Sans (Regular, Medium, Italic), licence SIL Open Font License, au format de MapLibre, reprises de github.com/protomaps/basemaps-assets.

`energie/` (thème « Énergie et matières premières », préparé par `npm run energie`, `scripts/preparer-energie.mjs`) :
- `gisements.geojson` : gisements de pétrole et de gaz de **Global Energy Monitor**, « Global Oil and Gas Extraction Tracker », version de mars 2026, licence CC BY 4.0. Un point par gisement localisé (et par projet qui a sa propre production, comme Ghawar) : nom nettoyé, pays (`cid`), nature, statut, années de découverte et de mise en production, `apparition` (première année où le point s'affiche), production de la dernière année connue (`petrole_kbj` en milliers de barils par jour, `gaz_gm3` en milliards de m³ par an, `bep_j` en barils d'équivalent pétrole par jour, 1 000 m³ de gaz ≈ 6,29 barils), `rang` (1 : les 100 plus gros, 2 : les 1 000 suivants, 3 : les autres).
- `production.json` : production de pétrole (brut et condensats, depuis 1973), de gaz sec et de charbon (depuis 1980) par pays de la map et par année, de l'**EIA** (U.S. Energy Information Administration, International Energy Statistics), domaine public ; l'URSS jusqu'en 1991 puis la Russie sur le même `cid`. Seuils fixes des cinq classes de couleur.

`mineraux/` (préparé par `npm run mineraux`, `scripts/preparer-mineraux.mjs`) :
- `mines.geojson` : mines d'or, de cuivre, de fer et de nickel de la **base ouverte des mines** (Jasansky, Lieber, Giljum et Maus, *Scientific Data*, 2023, CC BY 4.0), avec la production moyenne par an de leur métal principal (en tonnes ; pour le fer, le minerai traité quand le métal n'est pas chiffré), les années couvertes (de 2000 à 2020 au plus), les autres produits et `taille` (racine de la production rapportée à la plus grosse mine du même métal).
- `production.json` : production minière de lithium, cobalt, nickel, cuivre, terres rares, graphite, minerai de fer et or par pays et par année (2021 à 2025 selon les minerais), en tonnes, de l'**USGS** (Mineral Commodity Summaries 2023 à 2026, domaine public) ; l'édition la plus récente l'emporte pour une même année.

`contenu.json` est produit par `npm run contenu` à partir du dossier `contenu/` ; il n'est pas versionné. Il contient aussi les détroits stratégiques de `contenu/energie/detroits.yaml` (EIA, « World Oil Transit Chokepoints », mise à jour du 3 mars 2026).
