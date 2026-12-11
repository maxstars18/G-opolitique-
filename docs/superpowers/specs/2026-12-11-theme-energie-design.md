# la map : conception du thème « Énergie et matières premières »

Date : 2026-12-11. S'appuie sur la conception de la map (`2026-12-11-la-map-design.md`), qui reste la référence pour le fond de carte et l'interface.

## Ce que l'auteur a demandé (2026-12-11)

- « une carte avec les matières premières […] ou les ressources », « genre les puits de pétrole, des trucs comme ça », « ça pourrait être classe » ;
- des couches qu'on allume et qu'on éteint : « un truc pour faire apparaître toutes les ressources », d'autres plus tard (bases militaires…) ;
- savoir si vingt couches font ramer la map. Réponse donnée : non, seules les couches affichées comptent, à condition que les données d'une couche ne se chargent que la première fois qu'on l'allume ;
- parmi les idées proposées, l'auteur a choisi ce thème en premier, avec les données de Global Energy Monitor (il a rempli lui-même le formulaire de téléchargement).

## Intention

Voir où sont le pétrole, le gaz et le charbon, qui les produit et par où ils passent, au niveau d'exactitude du reste de la map, et suivre tout cela dans le temps avec la frise. C'est un thème de plus, posé sur le fond de carte, comme la géopolitique.

- **Objectifs** : un thème complet et sourcé ; des couches qu'on combine librement ; une fiche au toucher pour chaque objet ; la frise qui fait apparaître les infrastructures à leur date et colore les pays selon leur production de l'année.
- **Non-objectifs (pour cette étape)** : les minerais (deuxième étape, voir plus bas) ; les centrales électriques, les raffineries, l'uranium, les matières premières agricoles ; les puits un par un (aucune liste mondiale n'existe).
- **Anti-objectifs** : un chiffre ou une date sans source ; un tracé dessiné de mémoire ; un symbole qui ment (Ghawar dessiné en petit parce que sa production n'est connue qu'au niveau du projet) ; une map plus lente au démarrage ; un rendu de jeu vidéo.

## Contraintes

- Règles du dépôt (`CLAUDE.md`) : exactitude, sources visibles, aspect d'atlas sobre, téléphone d'abord, aucun service extérieur, données préparées par des scripts à partir de fichiers bruts gardés hors git.
- Licences : Global Energy Monitor, CC BY 4.0, avec la citation demandée (« Global Oil and Gas Extraction Tracker, Global Energy Monitor, March 2026 release », et de même pour les autres jeux) ; EIA (agence américaine d'information sur l'énergie), domaine public.
- Poids : chaque couche est un fichier à part, chargé seulement quand on l'allume.

## Approches considérées

1. **Global Energy Monitor (GEM), retenue.** Gisements (GOGET), oléoducs (GOIT), gazoducs et terminaux de gaz liquéfié (GGIT) : couverture mondiale homogène, statut, dates, production, tracés réels, licence libre. Coût : un formulaire à remplir par l'auteur, une fois par lot de données.
2. OpenStreetMap ou la base OGIM : sans formulaire, mais une couverture très inégale selon les pays et des fichiers énormes à traiter.
3. Une sélection faite à la main (une trentaine de grands gisements, sans tubes) : exacte mais pauvre, et pas de tracés fiables pour les tubes.

Pour la production par pays : **EIA**, séries annuelles depuis les années 1980, domaine public, téléchargement direct (`INTL.zip`, 25 Mo).

## Ce que contient le fichier des gisements (vérifié le 2026-12-11)

GOGET, version de mars 2026 : 7 673 gisements (« unités ») dans 95 pays, dont 7 055 localisés (6 035 à l'emplacement exact) et 1 110 avec leur contour ; année de découverte connue pour 5 214 (de 1887 à 2025), début de production pour 2 372 ; production chiffrée surtout pour 2022 à 2024. S'y ajoutent 359 « projets » qui regroupent plusieurs gisements, avec parfois leur propre production : Ghawar (Arabie saoudite), découvert en 1948, en production depuis 1951, 1 109,6 millions de barils par an selon GEM, n'a de production qu'au niveau du projet. En Amérique du Nord, GEM découpe les grands bassins de schiste par compagnie (Spraberry, au Texas, apparaît plusieurs fois).

## Conception

### Dans le menu Couches

Une section « Énergie et matières premières » sous les thèmes, avec une case par couche, sa légende en petit et sa source. Les choix de « Couleur des pays » gagnent trois entrées : production de pétrole, de gaz, de charbon (un seul choix de couleur à la fois, comme aujourd'hui).

Sur la carte, une petite légende en bas à gauche rappelle les classes de la couleur des pays et les symboles des couches allumées ; sur téléphone, elle se replie en une ligne qu'on touche pour l'ouvrir.

### Les couches de la première étape

1. **Gisements de pétrole et de gaz** (GOGET). Un point par gisement, couleur selon ce qu'il produit (pétrole, gaz, les deux), taille selon la production quand elle est connue, petit point neutre sinon. Les projets qui ont une production (Ghawar) sont un seul grand symbole ; leurs gisements détaillés n'apparaissent qu'en zoomant. De loin, seuls les plus grands sont dessinés ; les autres apparaissent en zoomant. Les noms des plus grands s'affichent à partir d'un zoom régional. Les contours connus se dessinent quand on zoome de près.
2. **Oléoducs et gazoducs** (GOIT, GGIT). Traits fins, couleur selon le produit ; en service en trait plein, en construction en tirets ; les projets seulement proposés ne sont pas dessinés.
3. **Terminaux de gaz naturel liquéfié** (GGIT). Un petit symbole pour l'exportation, un autre pour l'importation.
4. **Détroits stratégiques** (EIA). Ormuz, Malacca, Suez et SUMED, Bab-el-Mandeb, détroits danois, détroits turcs, canal de Panama, cap de Bonne-Espérance : un symbole, le nom, et une fiche avec les volumes de pétrole qui y passent selon l'EIA, chiffres vérifiés et datés. Ces fiches sont du contenu (`contenu/energie/detroits.yaml`) et suivent les règles d'écriture du dépôt.
5. **Couleur des pays selon la production** de pétrole, de gaz ou de charbon (EIA), en cinq classes, pour l'année de la frise. Les années sans donnée sont dites (« pas de donnée pour cette année »), jamais remplies avec une autre année.

### Dans le temps

- Un gisement apparaît l'année de sa découverte, à défaut l'année du début de sa production, à défaut l'année où GEM a relevé son statut (on sait au moins qu'il existait alors). Son statut actuel (en service, à l'arrêt, abandonné) est dit dans sa fiche.
- Un tube ou un terminal apparaît l'année de sa mise en service, et disparaît l'année de son arrêt quand GEM la donne.
- La couleur des pays suit l'année de la frise, avec les pays de l'époque (l'URSS jusqu'en 1991, puis ses successeurs), grâce à une table de correspondance entre les codes de l'EIA et ceux de CShapes.

### Au toucher et à la souris

Toucher ou cliquer un objet ouvre sa fiche, comme pour un pays : nom (nettoyé, par exemple « Samotlor » plutôt que « Samotlorskoye Oil and Gas Field (…) »), pays (nom français de la map), date de découverte et de mise en production, statut, exploitant, production (année, unités lisibles : barils par jour, milliards de mètres cubes par an), et le lien vers la page de GEM.

### Chargement à la demande

Les données d'une couche optionnelle ne sont demandées au site que la première fois qu'on l'allume ; ensuite elles restent en mémoire. Ce changement vaut aussi pour les couches existantes : la map ne télécharge plus au démarrage les données des couches éteintes.

### Préparation des données

- Fichiers bruts, hors git : `donnees-brutes/gem/` (fichiers de GEM tels que téléchargés), `donnees-brutes/eia/INTL.zip`.
- Un script `scripts/preparer-energie.mjs` (commande `npm run energie`) les lit et écrit `public/donnees/energie/` (un fichier par couche, coordonnées arrondies, champs réduits, citation de la source dans le fichier).
- Lecture des classeurs `.xlsx` et des archives `.zip` sans nouvelle dépendance : un petit lecteur dans `scripts/lib/`, testé.
- Les pays de GEM (noms anglais) et de l'EIA (codes) sont rattachés aux `cid` de la map par une table de correspondance versionnée, avec ses périodes (URSS, Yougoslavie, Tchécoslovaquie, les deux Allemagnes). Un pays non rattaché arrête le script, comme une erreur de contenu.
- Les gisements sans coordonnées (618 sur 7 673) ne sont pas dessinés ; la fiche de la couche le dit.
- Les fiches des détroits passent par `npm run contenu`, qui les vérifie comme les autres fichiers de `contenu/`.

### Deuxième étape : les minerais

Production de plus de 90 minerais par pays en 2025 (USGS, Mineral Commodity Summaries 2026, domaine public) et principales mines de minerais critiques (USGS, inventaire de 2017, domaine public). Conçue à part, après la première étape.

## Ce qui a été fait (2026-12-11)

Plan : `docs/superpowers/plans/2026-12-11-theme-energie.md` ; registre des décisions : `.superpowers/sdd/2026-12-11-theme-energie/progress.md` (hors git).

- Gisements (7 250 points), production par pays (pétrole depuis 1973, gaz et charbon depuis 1980), huit détroits stratégiques, couleur des pays selon la production, fiches au toucher, légende sur la carte, chargement des couches à la demande (aussi pour les couches existantes).
- Choix de Claude en construisant : seuils de couleur fixes et ronds (pétrole 10 000 / 100 000 / 1 million / 5 millions de barils par jour ; gaz 1 / 10 / 50 / 200 milliards de m³ ; charbon 1 / 10 / 100 / 500 millions de tonnes) plutôt que des quantiles, pour faire ressortir les géants et comparer les années ; un pays qui ne produit rien est en « production nulle », pas en « pas de donnée » ; teintes brunes (pétrole), violettes (gaz, pour ne pas confondre avec la mer) et grises (charbon) ; petits gisements dessinés par-dessus les gros ; contours des gisements pas encore dessinés.
- Ajout demandé par l'auteur le 2026-12-11 (« je m'en fous de voir à travers le temps, je veux juste une vue qui me montre les pays les plus producteurs […] ne supprime rien, juste rajoute une vue fixe ») : pour chaque énergie, deux vues au choix dans le menu, « Moyenne des 20 dernières années » (par défaut : moyenne annuelle 2006-2025 des années connues, couleur selon le rang : 5 premiers, 6e-10e, 11e-20e, autres producteurs, production nulle ; la légende nomme les 10 premiers ; choisir cette vue ramène la carte à l'année en cours, car la moyenne porte sur les pays d'aujourd'hui) et « Année par année » (la vue d'avant, qui suit la frise). Un bouton « Aujourd'hui », à côté de la lecture, ramène à l'année en cours.
- Ajout demandé par l'auteur le 2026-12-11 : les gisements sont des pictogrammes (goutte : pétrole, flamme : gaz, les deux : mixte, sur un disque clair bordé de la couleur de l'énergie), d'autant plus grands que la production est forte, au lieu de points (`src/carte/pictogrammes.js`).
- Deuxième étape, les minerais (demandée par l'auteur le 2026-12-11 : « fais-le complètement pareil avec des logos aussi ») : huit minerais dans « Couleur des pays » (USGS, 2021 à 2025 : la production par pays sur vingt ans n'existe qu'au BGS, dont la licence interdit de republier), avec les deux mêmes vues ; année par année, la couleur suit le rang du pays dans l'année (pas de seuils fixes qui vaillent pour tous les minerais) ; une couche « Mines » de 615 mines d'or, de cuivre, de fer et de nickel (base ouverte de Jasansky et al., 2023), en logos au symbole chimique (Au, Cu, Fe, Ni) dont la taille suit la production moyenne, métal par métal. Pas de mines de lithium, de terres rares ni de graphite : la base n'en a presque pas.
- Pas encore fait : oléoducs, gazoducs et terminaux (fichiers de GEM à fournir par l'auteur), minerais (deuxième étape).

## Laissé au constructeur

Couleurs exactes (dans `src/styles/jetons.css`, sobres, lisibles sur le relief), seuils des classes, zooms d'apparition, règle de nettoyage des noms, format des fichiers préparés, découpage du code.

## Choix de Claude, à vérifier par l'auteur

- Les minerais viennent dans une deuxième étape.
- Les projets seulement proposés (tubes, terminaux) ne sont pas dessinés.
- Les données de 2017 de l'USGS sur les mines seront présentées comme un inventaire géologique, avec leur date.
- La production par pays se lit dans la couleur des pays, pas dans des symboles en plus.
