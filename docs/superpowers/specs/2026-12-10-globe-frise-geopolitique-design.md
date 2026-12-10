# Géopolitique depuis 1945 : un globe et une frise reliés

*Document de conception · 2026-12-10 · statut : validé par l'auteur le 2026-12-10, avec une correction sur l'apparence (§6).*
*Maquettes de référence, jetables : [`docs/maquettes/ecran-principal.html`](../../maquettes/ecran-principal.html) (l'écran et l'exploration libre) et [`docs/maquettes/ecran-fil-v2.html`](../../maquettes/ecran-fil-v2.html) (un fil complet, la guerre froide). Elles s'ouvrent directement dans un navigateur. Elles fixent la disposition de l'écran et les interactions, **pas l'apparence**, que l'auteur a jugée trop enfantine (§6).*

## 1. Intention

L'auteur veut apprendre l'histoire de la géopolitique depuis la Seconde Guerre mondiale, à l'échelle du monde. Il part de presque zéro : il a entendu parler du Printemps arabe, de la chute du mur de Berlin, de la crise des missiles, de la guerre du Vietnam ou du rôle de la France en Afrique, sans savoir ce que c'est. Il veut prendre du recul et se construire une vision globale des conflits et des grands événements des dernières décennies, en regardant surtout ce qui se passe **entre** les pays plutôt qu'à l'intérieur de chacun.

Il a une mémoire visuelle : l'outil doit être extrêmement visuel. Un globe qu'on manipule, une frise qu'on fait glisser, et les deux reliés : on se déplace dans le temps et dans l'espace, on voit les événements là où ils ont eu lieu, on zoome pour voir plus clair.

## 2. Règle d'or du dépôt

Dans les mots de l'auteur : « **DANS CE DÉPÔT GÉOPOLITIQUE ON CRÉE DES NOUVELLES RÈGLES ET SI ON UTILISE LE VAULT OBSIDIAN (CE QUI EST BIEN) IL FAUT CRÉER UN NOUVEAU DOSSIER AVEC DES RÈGLES ENTIÈREMENT DIFFÉRENTES** ».

- Ce projet n'a aucun lien avec le vault Obsidian de l'auteur. Aucune règle du vault ne s'applique ici : ni ses règles de cartes, ni sa forme de cours, ni rien d'autre.
- Si l'on utilise un jour le vault, ce sera dans un **nouveau dossier à la racine du vault**, à côté de `Histoire/`, avec ses propres règles. Ses dossiers pourront être internationaux, par exemple « le rôle de la France en Afrique », qui dure des décennies et touche beaucoup de pays.
- Ce lien avec Obsidian est secondaire : la visualisation passe d'abord.

Cette règle ira en tête du `CLAUDE.md` du dépôt, créé au premier jalon (§7).

## 3. Ce qu'on veut, et ce qu'on ne veut pas

**Objectifs**
- Voir le monde tel qu'il est à une date donnée : qui est dans quel camp, quels pays sont des colonies, quels événements sont en cours.
- Voir une région changer en faisant défiler le temps.
- Travailler un sujet de bout en bout grâce aux fils (§5.3). À la fin d'un fil, l'auteur sait le **raconter en deux minutes**, **situer** chaque étape sur le globe et à quelques années près, **expliquer** chaque événement en deux phrases, et **dire ce qu'il en reste** aujourd'hui.
- Retrouver directement un événement dont il entend parler (« Printemps arabe »).

**Non-objectifs, pas dans cette version**
- Comptes, suivi de progression, synchronisation entre appareils.
- Un moteur de quiz au-delà des trois questions « Teste-toi » de chaque fil.
- L'export vers Anki et le lien avec Obsidian (§10).
- Une interface d'édition dans l'appli : le contenu s'écrit dans des fichiers (§6).
- L'histoire d'avant 1945, et la politique intérieure des pays sauf quand elle explique un événement international.

**Anti-objectifs : ce qui ferait échouer le projet même si tout fonctionne**
- **Des faits faux.** L'auteur part de zéro et croira ce qu'il lit : une date, un chiffre ou un fait inexact est le pire défaut possible.
- **Un beau globe vide**, une coquille technique sans contenu solide.
- **Des fiches qui gonflent** jusqu'à devenir des cours : ici, on reste en largeur.
- **Un nuage de points sans fil conducteur**, où l'on ne sait pas par où commencer.

## 4. Ce que voit l'utilisateur

Un seul écran, celui des maquettes :

```
┌───────────────────────────────────────────────────────────────────┐
│ Géopolitique    [Chercher un événement…]    Couleurs : [Camps|Aucune] │
├──────────────────────────────────────────────┬────────────────────┤
│ 1962                                          │ Fiche              │
│ (fils en cours ce jour-là)                    │ (un événement, la  │
│                     GLOBE                     │ vue d'ensemble d'un │
│                                               │ fil, ou son bilan) │
│ [Légende]                                     │                    │
├──────────────────────────────────────────────┴────────────────────┤
│ ▶ Lecture   1945 ──────────────── curseur ──────────────── 2026   │
│ Guerre froide       ●──●───●─────●●──────●──────●                 │
│ Décolonisation    ●────●──●────●                                  │
│ … une bande par fil                                               │
└───────────────────────────────────────────────────────────────────┘
```

Le même écran sert à trois choses :

1. **Voir le monde à une date.** On arrête la frise sur une année et on fait tourner le globe. Les pays sont colorés selon leur situation, et les événements de la période apparaissent là où ils ont eu lieu. En survolant un pays, on lit son nom à l'époque (« Haute-Volta », « URSS ») et sa situation (« Colonie : France · indépendance en 1960 »).
2. **Voir un endroit changer.** On reste sur une région et on fait défiler le temps, à la main ou avec ▶ Lecture (environ une année toutes les 0,4 seconde). La caméra ne bouge pas.
3. **Travailler un fil.** On choisit un fil, puis on passe par sa vue d'ensemble, ses étapes et son bilan (§5.3). Le globe se déplace et zoome sur chaque étape, la frise montre où l'on en est, et les autres fils s'estompent.

Interactions retenues, toutes présentes dans les maquettes :
- glisser pour faire tourner le globe, molette ou pincement pour zoomer ;
- cliquer sur un point du globe ou de la frise pour ouvrir la fiche de l'événement ;
- cliquer sur le nom d'un fil (dans la frise, dans la fiche d'accueil ou dans les pastilles sous l'année) pour l'ouvrir ;
- dans un fil : ◀ ▶, les flèches du clavier ou les boutons de la fiche pour avancer, Échap pour en sortir ;
- une recherche par titre d'événement ;
- un bouton pour couper les couleurs des camps et ne voir que les événements.

## 5. Le contenu

**Les rôles** : Claude rédige le contenu et le code ; l'auteur relit et valide chaque fil.

### 5.1 L'événement

Un événement a une date ou une période, un lieu (un point sur le globe), les pays concernés, et il appartient à un ou plusieurs fils. Sa fiche a quatre parties :
- **Qui contre qui** : une ligne.
- **Ce qui s'est passé** : deux à quatre phrases.
- **Pourquoi ça compte** : une ou deux phrases.
- **Avant et après** : les étapes voisines dans le fil, calculées, pas écrites.

La fiche fait environ 120 à 200 mots. Elle est écrite pour quelqu'un qui ne sait rien : tout sigle ou nom propre est expliqué à sa première apparition (« le FLN, Front de libération nationale »). Le ton est celui d'un support de niveau master en science politique : précis, sourcé, avec le vocabulaire exact, jamais simplifié au point d'être faux ni infantilisant.

Sur le globe, un événement peut porter en plus :
- des **arcs**, pour une trajectoire (les missiles de Moscou à Cuba, le pont aérien vers Berlin) ;
- une **zone détaillée**, visible quand on zoome (Berlin en quatre secteurs, la Corée coupée au 38e parallèle) ;
- une **année de mise au point**, quand la période est longue : la guerre du Vietnam (1955-1975) s'affiche en 1965 dans le fil, quand l'armée américaine y entre.

En exploration libre, un événement est visible de son début à sa fin, puis s'estompe pendant quatre ans.

### 5.2 Les pays et l'état du monde à une date

- **Les frontières de l'époque** viennent de CShapes 2.0 (ETH Zurich). Ce jeu de données donne les frontières des États **et** des territoires dépendants (colonies, protectorats) de 1886 à 2019, avec leurs dates. Après 2019, on prolonge les derniers tracés jusqu'à aujourd'hui. Sa licence, confirmée sur la page officielle (icr.ethz.ch/data/cshapes), est CC BY-NC-SA 4.0 : usage non commercial, source citée dans l'appli, et le fichier de frontières qu'on en tire reste sous la même licence. Le jeu de données se télécharge en GeoJSON, avec un guide de codage (codebook) qui décrit ses champs.
- **La carte montre l'état du monde au 31 décembre de l'année affichée.** En 1960, les dix-sept indépendances africaines de l'année sont donc faites ; en 1991, l'URSS a disparu.
- **Les frontières d'aujourd'hui** sont tracées en trait fin par-dessus, pour se repérer (Natural Earth).
- **La carte suit les frontières reconnues par la communauté internationale.** Elle n'applique pas, alors que CShapes les inclut, l'annexion de la Crimée par la Russie (2014), les territoires occupés par Israël en 1967 (Cisjordanie, bande de Gaza, Golan, Sinaï jusqu'en 1982), le partage du Sahara occidental entre le Maroc et la Mauritanie (1975-1979) ni l'annexion du Timor oriental par l'Indonésie (1976-1999). Les notes de la table des camps disent ces occupations, et les fiches d'événements les racontent. Le Kosovo, indépendant depuis 2008 et reconnu par une large partie des États, reste tel que CShapes le dessine.
- **Les camps** viennent d'une table à nous, par pays et par période ; l'en-tête de `contenu/monde/camps.yaml` donne la règle de chacun :
  - OTAN, avec les dates d'adhésion ;
  - allié des États-Unis par traité (traité de Rio, Philippines, Japon, Corée du Sud, Taïwan, ANZUS, pacte de Manille) ; le pacte de Bagdad, puis le CENTO, y figure aussi, avec une note qui dit que les États-Unis le soutiennent sans en être membres ;
  - monde communiste (URSS, démocraties populaires, Chine…), de la prise du pouvoir du parti communiste à la perte de son monopole ou du pouvoir ;
  - colonie ou dépendance, avec la puissance qui gouverne : colonie, protectorat, territoire sous mandat ou sous tutelle, territoire d'outre-mer non intégré, territoire non autonome selon l'ONU. CShapes dessine bien ces territoires à part, mais son GeoJSON ne dit ni leur statut ni qui les gouverne : c'est notre table qui le dit, avec l'année de l'indépendance (« Colonie : France · indépendance en 1960 ») ;
  - aucun des quatre.

  Les pays coupés en deux (RFA et RDA, Nord et Sud-Vietnam) n'ont plus besoin d'une catégorie à part : CShapes les dessine séparément. Les tables de la maquette (`OTAN`, `ALLIES`, `COMMUNISTES`, `COLONIES`) servent de point de départ, à vérifier une par une.
- **Les noms en français** : CShapes nomme les pays en anglais. On tient une table des noms français, y compris les noms d'époque.

### 5.3 Le fil

Un fil suit un grand sujet à travers les décennies et les pays. Il a trois parties :

1. **Une vue d'ensemble** : de quoi il s'agit (environ 100 mots), la période, le nombre d'étapes et la durée de lecture. Ses étapes sont numérotées sur le globe et listées dans la fiche.
2. **Ses étapes**, entre 10 et 20, chacune étant un événement. **L'ordre suit le récit**, pas strictement les dates de début. Chaque étape se termine par **« Et ensuite ? »** : une ou deux phrases qui disent pourquoi on passe à l'étape suivante. Cette liaison appartient au fil, car un même événement peut figurer dans deux fils avec deux suites différentes.
3. **Un bilan** : cinq idées à retenir, deux à quatre « Ce qu'il en reste aujourd'hui », trois questions « Teste-toi » avec leur réponse cachée.

Il faut environ 15 minutes pour lire un fil de douze étapes. Le fil « Guerre froide » de la maquette `ecran-fil-v2.html` sert de référence pour la forme.

**Les fils proposés, dans l'ordre d'écriture** (l'auteur peut changer la liste et l'ordre) : Guerre froide ; Décolonisation ; Proche-Orient ; La France en Afrique ; Construction européenne ; L'après-guerre froide (Balkans, terrorisme, retour de la puissance russe). Plus tard, selon les envies : la Chine, de Mao à la puissance d'aujourd'hui ; l'Amérique latine ; l'énergie et le pétrole ; la mondialisation.

### 5.4 L'exactitude

C'est la règle la plus importante du contenu (voir les anti-objectifs).
- Chaque fichier d'événement ou de fil cite ses sources : au moins une source de référence (encyclopédie, institution, ouvrage), avec Wikipédia en appui si besoin.
- Chaque date et chaque chiffre est vérifié dans une source citée, au moment où il est écrit. Quand les sources divergent (un nombre de morts), on donne une fourchette ou un ordre de grandeur.
- Un fil n'est marqué « validé » qu'après relecture par l'auteur. Avant, l'appli l'affiche avec la mention « brouillon ».
- Les textes des maquettes ont été écrits pour la démonstration, sans vérification systématique. Ce sont des brouillons, pas du contenu validé.

## 6. Comment c'est construit

**Approche retenue : une page web statique, avec MapLibre GL JS pour le globe et D3 pour la frise. Le contenu est rangé dans des fichiers texte du dépôt.**

- **Pas de serveur.** Le site se construit en fichiers statiques et tourne en local. Il pourra être mis en ligne gratuitement avec GitHub Pages si l'auteur rend le dépôt public (§10).
- **Le globe : MapLibre GL JS, version 5 ou plus**, en projection globe, qui devient une carte plate quand on zoome. Pas de fond de carte moderne, avec ses noms et ses frontières actuelles : un océan uni et les terres dessinées par nos propres couches, éventuellement sur un relief discret.
  - Les couches, de bas en haut : l'océan ; les pays de l'époque (CShapes), colorés selon leur camp au 31 décembre de l'année du curseur ; les frontières d'aujourd'hui en trait fin ; les zones détaillées des événements ; les noms des pays de l'époque, placés par MapLibre sans chevauchement ; les arcs ; les points des événements et les numéros d'étapes.
  - Changer d'année ne recharge rien : on filtre les couches sur la date (les dates de début et de fin de chaque tracé, et le camp de chaque pays).
- **La frise : un SVG dessiné avec D3**, comme dans les maquettes. Elle a un axe de 1945 à aujourd'hui, une bande par fil, les événements en points (ou en barres pour les périodes), un curseur qu'on fait glisser et le bouton ▶ Lecture.
- **Le contenu, « la base de données »** : des fichiers Markdown avec un en-tête YAML, rangés dans le dépôt. Par exemple :
  - `contenu/evenements/crise-de-cuba.md` : l'en-tête (`id`, `titre`, la date affichée, `debut`, `fin`, `focus`, `lieu`, `lat` et `lon`, `pays`, `fils`, `arcs`, `zone`, `sources`) et un corps en trois sections, « Qui contre qui », « Ce qui s'est passé », « Pourquoi ça compte » ;
  - `contenu/fils/guerre-froide.md` : l'en-tête (`id`, `nom`, `couleur`, `debut`, `fin`, `etapes` dans l'ordre, `statut` brouillon ou validé, `sources`) et un corps avec « Vue d'ensemble », une liaison « Et ensuite ? » par étape, « À retenir », « Ce qu'il en reste », « Teste-toi » ;
  - `contenu/monde/camps.yaml` pour les camps par pays et par période, et `contenu/monde/noms.yaml` pour les noms français, actuels et d'époque ;
  - `contenu/zones/*.geojson` pour les zones détaillées.
- **Un script de construction (Node.js)** lit ces fichiers, les vérifie et produit un fichier de données unique que la page charge. Il refuse de construire si quelque chose cloche : un champ obligatoire manque, une étape de fil désigne un événement qui n'existe pas, une date de fin précède la date de début, ou un fichier n'a pas de source.
- **La préparation des frontières** : un script séparé, lancé une fois, transforme CShapes 2.0 (États et dépendances) en un fichier allégé, avec des tracés simplifiés, que MapLibre affiche vite. Le fichier produit est gardé dans le dépôt, pour ne pas relancer la préparation à chaque construction.
- **L'apparence : professionnelle, pas ludique.** L'auteur a jugé les maquettes « trop dessin, trop enfant ». Il veut un outil « à la limite entre éducatif et professionnel », de niveau master en science politique : « c'est pas un jeu », c'est fait pour travailler en profondeur. La disposition des maquettes reste (globe au centre, fiche à droite, frise en bas), mais leur style change. Le thème sombre lui convient a priori ; les détails esthétiques se régleront plus tard. Ce que « professionnel » veut dire ici, en proposition à valider sur maquette (§7) :
  - une palette sobre et désaturée, peu de couleurs d'accent, des aplats discrets sur la carte plutôt que de grandes taches saturées ;
  - aucun effet de jeu : pas de halos qui pulsent, pas de grosses pastilles colorées, pas de bulles arrondies partout ;
  - une typographie de publication : un sérif pour les titres et le texte des fiches, un sans-sérif net pour l'interface et les chiffres, des chiffres alignés pour les dates ;
  - des traits fins, une hiérarchie claire, une légende et des sources visibles, comme dans une note d'analyse ou une carte de presse de qualité (cartographie du *Monde diplomatique*, de *The Economist* ou du *Financial Times*, cartes d'instituts comme l'IISS ou le SIPRI) ;
  - des animations brèves et utiles seulement, comme le déplacement du globe vers une étape.

  **Validé par l'auteur le 2026-12-10 : la variante A, « Atlas »**, de [`docs/maquettes/direction-visuelle.html`](../../maquettes/direction-visuelle.html) (bleu ardoise, Source Serif 4 et Inter, accent laiton). Ses valeurs vivent dans `src/styles/jetons.css`.
- **La langue et l'écran** : en français, pensé d'abord pour l'ordinateur et utilisable au téléphone.

### Les approches envisagées

| | Ce que c'est | Pour | Contre |
|---|---|---|---|
| **A, retenue** | Page statique, MapLibre pour le globe, D3 pour la frise, contenu en fichiers | Zoom net jusqu'aux régions ; noms de pays placés automatiquement ; pas de serveur ; contenu versionné et facile à relire | Un peu plus de travail au départ : adopter MapLibre et préparer CShapes |
| B | Garder le code de la maquette, en D3 seul | Le plus rapide | Zoom grossier, noms à placer à la main : contredit l'envie de « zoomer et voir des zones plus claires » |
| C | Serveur, base de données et interface d'édition | Formulaires, progression synchronisée | Beaucoup plus à construire et à héberger pour un gain faible : quelques centaines d'événements tiennent très bien dans des fichiers |

L'auteur a choisi A.

## 7. Premier jalon

Le premier jalon traverse toute la chaîne avec un seul fil, avant d'écrire les autres :
- une direction visuelle professionnelle (§6), montrée à l'auteur sur une ou deux maquettes et validée par lui avant de finir l'interface ;
- l'appli : le globe MapLibre, la frise, les fiches, les trois usages du §4 et la recherche ;
- les frontières de l'époque (CShapes) et les camps colorés de 1945 à aujourd'hui ;
- le fil **Guerre froide** complet : ses douze étapes, sa vue d'ensemble, ses liaisons et son bilan, avec toutes ses sources vérifiées ;
- au moins une zone détaillée pour montrer le principe (Berlin en quatre secteurs), si l'on trouve un tracé fiable ;
- le `CLAUDE.md` du dépôt, avec la règle d'or (§2) et les règles d'écriture (§5) ;
- le script de vérification du contenu.

Les autres événements des maquettes ne reviennent qu'avec leur fil, une fois vérifiés. Ensuite, on écrit les fils un par un, dans l'ordre du §5.3.

## 8. Ce qui est laissé au constructeur

- L'outillage (Vite ou autre), la structure exacte des dossiers et les noms des champs.
- Le format des frontières pour MapLibre (GeoJSON simplifié ou tuiles vectorielles) et le niveau de simplification, tant que l'affichage reste fluide.
- La façon de relier les pays de CShapes à la table des camps et à celle des noms (codes Gleditsch-Ward, noms, ou autre). Les champs exacts de CShapes 2.0 sont à vérifier à l'import, tout comme la manière de le télécharger (dépôt de l'ETH Zurich ou paquet R `cshapes`).
- Le choix d'un relief discret en fond, ou non.
- Les détails d'animation : durées, zoom automatique sur un fil régional.
- Les tests, en plus du script de vérification du contenu.

## 9. Décisions prises par Claude, à vérifier par l'auteur

L'auteur ne les a pas tranchées explicitement :
- le ton des fiches, de niveau master en science politique (§5.1), déduit de sa remarque sur l'apparence ;
- les frontières d'aujourd'hui en trait fin par-dessus celles de l'époque ;
- la carte montre l'état du monde au 31 décembre de l'année affichée ;
- la carte suit les frontières reconnues : la Crimée reste ukrainienne après 2014, Israël garde ses lignes de 1949, le Sahara occidental et le Timor oriental restent à part, le Kosovo est indépendant depuis 2008 ;
- la fiche en quatre parties, de 120 à 200 mots ;
- les catégories de camps (OTAN, allié des États-Unis par traité, monde communiste, colonie ou dépendance, aucun) et leurs règles, écrites en tête de `camps.yaml` : le pacte de Bagdad compté parmi les alliances des États-Unis, comme le demandait le plan ; les départements d'outre-mer dans le camp de la France, l'Algérie parmi les colonies ; Porto Rico, la Nouvelle-Calédonie et la Polynésie française parmi les dépendances ; le Nicaragua sandiniste resté allié « par traité » (traité de Rio), avec une note ; les dates de début des régimes communistes prises dans la liste des États communistes de Wikipédia, sauf la Pologne (1947), la Bulgarie (1946) et le Bénin (1975), et le Congo compté à partir de la république populaire (1969) ;
- les noms français actuels de la liste du ministère des Affaires étrangères (Kirghizstan, Biélorussie, Guinée-Bissao, Kénya…) ;
- un événement reste visible quatre ans après sa fin ;
- les règles d'exactitude du §5.4, dont la mention « brouillon » tant qu'un fil n'est pas relu ;
- la liste et l'ordre des fils du §5.3 ;
- un premier jalon limité au fil Guerre froide.

## 10. Plus tard

- La mise en ligne : GitHub Pages suppose un dépôt public sur un compte gratuit. À décider par l'auteur.
- Le lien avec Obsidian, dans un nouveau dossier du vault avec ses propres règles (§2). Les fichiers Markdown du contenu s'y prêtent.
- Des photos d'archives dans les fiches (Wikimedia Commons, avec leurs licences).
- L'export des « À retenir » et des « Teste-toi » vers Anki.
- D'autres couches de l'état du monde : les non-alignés, les régimes politiques, les membres de l'Union européenne, les conflits en cours dessinés en zones.
