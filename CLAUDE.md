# la map

Le globe et le planisphère de l'auteur, avec une frise pour se déplacer dans le temps : un fond de carte réel (pays de l'époque, relief, fleuves, montagnes, mers, États et provinces, villes) sur lequel on pose des thèmes. La géopolitique depuis 1945 (camps, fil « Guerre froide ») est le premier thème ; la géographie et l'histoire suivront. L'auteur l'a nommée « la map » le 2026-12-11.

- Conception de la map (source de vérité pour le fond de carte et l'interface) : [`docs/superpowers/specs/2026-12-11-la-map-design.md`](docs/superpowers/specs/2026-12-11-la-map-design.md)
- Conception d'origine (source de vérité pour le thème géopolitique, les fiches et les fils) : [`docs/superpowers/specs/2026-12-10-globe-frise-geopolitique-design.md`](docs/superpowers/specs/2026-12-10-globe-frise-geopolitique-design.md)
- Thème « Énergie et matières premières » (gisements, production par pays, détroits ; ajouté le 2026-12-11) : [`docs/superpowers/specs/2026-12-11-theme-energie-design.md`](docs/superpowers/specs/2026-12-11-theme-energie-design.md)
- Plan du premier jalon : [`docs/superpowers/plans/2026-12-10-jalon-1-globe-frise.md`](docs/superpowers/plans/2026-12-10-jalon-1-globe-frise.md)
- Maquettes jetables (disposition et interactions, pas l'apparence) : [`docs/maquettes/`](docs/maquettes/)

## Règle d'or

Dans les mots de l'auteur (2026-12-10) : « **DANS CE DÉPÔT GÉOPOLITIQUE ON CRÉE DES NOUVELLES RÈGLES ET SI ON UTILISE LE VAULT OBSIDIAN (CE QUI EST BIEN) IL FAUT CRÉER UN NOUVEAU DOSSIER AVEC DES RÈGLES ENTIÈREMENT DIFFÉRENTES** ».

- Aucune règle du vault Obsidian de l'auteur ne s'applique ici : ni ses règles de cartes, ni sa forme de cours, ni rien d'autre.
- Si l'on utilise un jour le vault, ce sera dans un nouveau dossier à la racine du vault, à côté de `Histoire/`, avec ses propres règles. Ses dossiers pourront être internationaux (par exemple « le rôle de la France en Afrique »).
- La visualisation passe d'abord ; le lien avec Obsidian est secondaire.

## Règles d'écriture du contenu

**Les rôles.** Claude rédige le contenu et le code ; l'auteur relit et valide chaque fil.

**Une fiche d'événement** (`contenu/evenements/<id>.md`) a trois sections écrites, « Qui contre qui » (une ligne), « Ce qui s'est passé » (deux à quatre phrases) et « Pourquoi ça compte » (une ou deux phrases) ; « avant et après » se calcule à partir du fil. Elle fait environ 120 à 200 mots. Elle est écrite pour quelqu'un qui ne sait rien : tout sigle ou nom propre est expliqué à sa première apparition. Le ton est celui d'un support de niveau master en science politique : précis, sourcé, avec le vocabulaire exact, jamais simplifié au point d'être faux ni infantilisant.

**Un fil** (`contenu/fils/<id>.md`) a une vue d'ensemble (environ 100 mots), entre 10 et 20 étapes dans l'ordre du récit (pas strictement celui des dates), une liaison « Et ensuite ? » par étape (propre au fil), et un bilan : cinq idées « À retenir », deux à quatre « Ce qu'il en reste », trois questions « Teste-toi » avec leur réponse.

**L'exactitude passe avant tout.**
- Chaque fichier cite ses sources : au moins une source de référence (encyclopédie, institution, ouvrage), avec Wikipédia en appui si besoin.
- Chaque date et chaque chiffre est vérifié dans une source citée, au moment où il est écrit. Quand les sources divergent, on donne une fourchette ou un ordre de grandeur.
- Un fil reste `statut: brouillon` tant que l'auteur ne l'a pas relu ; il passe à `valide` après son accord.
- Les textes des maquettes sont des brouillons, pas des sources.

## Apparence

Professionnelle, pas ludique : un outil « à la limite entre éducatif et professionnel », de niveau master en science politique, « c'est pas un jeu ». Le 2026-12-11, l'auteur a jugé la version sombre « trop jeu vidéo, trop enfantin, trop schématisé » et demandé « plus professionnel, plus clair » : la map est désormais un atlas clair et sobre, comme une carte de référence imprimée (papier, océan bleu pâle, couleurs politiques douces, relief ombré, typographie de carte). Traits fins, légende et sources visibles, aucun effet de jeu. Les valeurs vivent dans `src/styles/jetons.css` ; l'auteur les juge sur l'appli elle-même. Il aime que le globe s'aplatisse en planisphère quand on zoome : à garder.

## Téléphone d'abord

L'auteur se sert surtout de son téléphone et ne connaît rien à l'informatique. Tout doit marcher au doigt sur un petit écran (panneaux qui remontent du bas, fiche d'un pays au toucher) comme à la souris. La map s'installe sur l'écran d'accueil comme une appli (`public/manifest.webmanifest`, icônes dans `public/icones/`). Expliquer toute manipulation en français simple, pas à pas. Il apprend surtout par les cartes et les schémas : montrer avant d'expliquer.

## Mettre la map en ligne

- La map est en ligne à **https://maxstars18.github.io/G-opolitique-/** depuis le 2026-12-11. Le dépôt github.com/maxstars18/G-opolitique- est public depuis ce jour-là, au choix de l'auteur : GitHub Pages n'est gratuit qu'à cette condition.
- Le travail fini est poussé sur `main`, à la demande de l'auteur. Les envois sont lourds (tuiles du relief) : `git -c http.postBuffer=209715200 push origin main` si l'envoi simple échoue.
- `.github/workflows/mettre-en-ligne.yml` teste, construit et publie la map sur GitHub Pages (Settings → Pages → Source : GitHub Actions) à chaque envoi sur `main`. On peut aussi le relancer à la main : Actions → « Mettre la map en ligne » → Run workflow. La publication est sautée si le dépôt redevient privé.
- **Adresse e-mail.** L'auteur ne veut pas que son adresse personnelle apparaisse dans ce dépôt public. Tout enregistrement porte l'adresse anonyme de GitHub, `84073070+maxstars18@users.noreply.github.com`, réglée par `git config user.email` dans le dépôt : la vérifier avant d'enregistrer depuis une nouvelle copie. Ne jamais écrire l'adresse personnelle dans un fichier.
- Le site n'utilise que des adresses relatives (`base: "./"` dans `vite.config.js`) : il marche à la racine d'un domaine comme dans un sous-dossier, et ne dépend d'aucun service extérieur.

## Commandes

Les fichiers bruts (`donnees-brutes/`, gros et parfois sous licence) restent sur l'ordinateur de l'auteur, hors git : une session dans le cloud ne les a pas. Elle travaille sur les données déjà préparées et versionnées (`public/donnees/`, `public/relief/`) et ne relance une préparation qu'après avoir retéléchargé la source indiquée ci-dessous, avec l'accord de l'auteur (les fichiers de Global Energy Monitor demandent un formulaire qu'il remplit lui-même).


- `npm test` : tous les tests (Vitest).
- `npm run contenu` : lit `contenu/`, le vérifie et écrit `public/donnees/contenu.json` ; refuse d'écrire et sort avec le code 1 s'il y a une erreur. Les avertissements (fil brouillon incomplet, fiche trop courte, pays inconnu) s'affichent sans bloquer.
- `npm run frontieres` : regénère `public/donnees/frontieres.geojson` depuis `donnees-brutes/CShapes-2.0.geojson` (téléchargé depuis icr.ethz.ch/data/cshapes, hors git). À ne relancer que si la préparation change.
- `npm run geographie` : regénère les couches de `public/donnees/geo/` (frontières d'aujourd'hui, lacs, fleuves, montagnes et déserts, sommets, mers, États et provinces, villes, index de recherche `lieux.json`) depuis Natural Earth (domaine public), dans `donnees-brutes/naturalearth/<jeu>/` (hors git).
- `npm run relief` : regénère les tuiles du relief ombré, `public/relief/{z}/{x}/{y}.webp` (zooms 0 à 6, environ 85 Mo), depuis Natural Earth « Shaded Relief » 1:10m (`donnees-brutes/naturalearth/SR_HR/SR_HR.tif`, hors git). Trois minutes environ. À ne relancer que si la préparation change : chaque version des tuiles alourdit l'historique du dépôt.
- `npm run cotes` : regénère `public/donnees/geo/oceans.geojson` et `glaces.geojson` depuis Natural Earth 1:10m. La mer est dessinée **par-dessus** les pays : c'est elle qui donne des côtes nettes aux tracés grossiers de CShapes.
- `npm run altitudes` : regénère les tuiles `public/fonds-marins/` et `public/altitudes/` (zooms 0 à 5, environ 12 Mo) depuis « Terrain Tiles » (ETOPO1 et GMTED2010, domaine public), téléchargées au besoin dans `donnees-brutes/terrarium/`. Même remarque que pour le relief sur le poids de l'historique.
- `npm run polices` : regénère les polices de la carte tirées de Source Serif 4 (`public/glyphs/Source Serif …`).
- `npm run energie` : regénère `public/donnees/energie/` (thème « Énergie et matières premières ») : `gisements.geojson` depuis `donnees-brutes/gem/Global-Oil-and-Gas-Extraction-Tracker-March-2026.xlsx` (Global Energy Monitor, CC BY 4.0 ; l'auteur le télécharge lui-même, le site demande un formulaire) et `production.json` depuis `donnees-brutes/eia/INTL.zip` (EIA, domaine public, api.eia.gov/bulk/INTL.zip). Les pays des deux sources sont rattachés aux `cid` par `scripts/energie/pays.yaml` ; un pays inconnu arrête le script. Les détroits stratégiques sont du contenu : `contenu/energie/detroits.yaml`, lu par `npm run contenu`.
- `npm run mineraux` : regénère `public/donnees/mineraux/` : `mines.geojson` (mines d'or, de cuivre, de fer et de nickel, avec leur production moyenne, depuis la base ouverte de Jasansky et al., 2023, CC BY 4.0, dans `donnees-brutes/mines/`) et `production.json` (production de huit minerais par pays, depuis les tableaux de production mondiale des Mineral Commodity Summaries de l'USGS, éditions 2023 à 2026, domaine public, dans `donnees-brutes/usgs/`). La production par pays sur vingt ans n'existe qu'au service géologique britannique (BGS), dont la licence interdit de republier : ne pas l'utiliser sans son autorisation.
- `npm run dev` : compile le contenu puis lance le serveur de développement Vite.
- `npm run build` : compile le contenu puis construit le site dans `dist/`.
- `node scripts/construire-contenu.mjs tests/fixtures/contenu-demo public/donnees/contenu.json` : remplace le contenu par un petit jeu de démonstration (deux fils, textes non vérifiés) pour essayer l'appli ; `npm run contenu` remet le vrai.

## Identifiants des pays

- Le `cid` d'un pays est le `gwcode` de CShapes 2.0, en chaîne : `"2"` États-Unis, `"200"` Royaume-Uni, `"220"` France, `"255"` Allemagne avant 1945, `"260"` RFA puis Allemagne réunifiée, `"265"` RDA, `"290"` Pologne, `"365"` URSS puis Russie, `"369"` Ukraine, `"439"` Burkina Faso, `"615"` Algérie.
- Un territoire dépendant porte le code de l'État qu'il deviendra : l'Algérie coloniale est `"615"` jusqu'au 4 juillet 1962. Ceux qui ne sont jamais devenus un État tels quels ont un code à eux (`"462"` Togoland britannique, `"515"` Ruanda-Urundi), parfois au-delà de 1000.
- **Le GeoJSON de CShapes ne dit ni qui est une colonie, ni qui la gouverne**, contrairement à son guide de codage (qui annonce `status` et `ruledby`). On l'écrit donc dans `contenu/monde/camps.yaml` : `camp: colonie` et `puissance: "<cid>"`. Codes des puissances : États-Unis 2, Royaume-Uni 200, Pays-Bas 210, Belgique 211, France 220, Espagne 230, Portugal 235, Italie 325, Afrique du Sud 560, Australie 900.
- Les dates se lisent dans `gwsyear`/`gwsmonth`/`gwsday` et `gweyear`/`gwemonth`/`gweday` : les champs texte `gwsdate` et `gwedate` sont décalés d'une heure. Dans `frontieres.geojson`, `debut` est inclus et `fin` exclu (le lendemain du dernier jour) ; `fin = 99991231` quand le tracé vaut encore au 31 décembre 2019, dernier jour du jeu de données.
- La carte suit les frontières reconnues par la communauté internationale : elle n'applique pas, alors que CShapes les inclut, l'annexion de la Crimée (2014), les territoires occupés par Israël en 1967, le partage du Sahara occidental (1975-1979) ni l'annexion du Timor oriental (1976-1999) (voir `NON_RECONNUS` et `PROLONGES` dans `src/monde/frontieres.js`). Ces situations sont dites dans les notes de `camps.yaml`. Le Kosovo (2008) reste tel que CShapes le dessine.
- `camps.yaml` dit ce que veut dire chaque camp dans son en-tête. En bref : « colonie » couvre toute dépendance (colonie, protectorat, mandat, tutelle, territoire d'outre-mer non intégré, territoire non autonome selon l'ONU) ; les départements d'outre-mer prennent le camp de la France ; « independance » ajoute l'année de l'indépendance à la note.

## Pour plus tard

- **Oléoducs, gazoducs et terminaux de gaz liquéfié** (thème énergie, tâche 9 du plan `docs/superpowers/plans/2026-12-11-theme-energie.md`) : il faut les fichiers de Global Energy Monitor « Oil infrastructure » (GOIT) et « Gas infrastructure » (GGIT), que l'auteur télécharge sur globalenergymonitor.org/download-data et dépose dans `donnees-brutes/gem/`.

- **La zone des quatre secteurs de Berlin (1945-1990)** n'existe pas encore : aucun tracé prêt à l'emploi, de source et de licence connues, n'a été trouvé (recherche du 2026-12-10). Piste : assembler les secteurs à partir des quartiers (« Ortsteile ») du Geoportal de Berlin (ALKIS, Datenlizenz Deutschland – Zero – 2.0), regroupés selon les arrondissements d'avant 2001 (américain : Kreuzberg, Neukölln, Schöneberg, Steglitz, Tempelhof, Zehlendorf ; britannique : Charlottenburg, Spandau, Tiergarten, Wilmersdorf ; français : Reinickendorf, Wedding ; soviétique : le reste). À vérifier avant : Staaken-Ouest, rattaché à la RDA de 1951 à 1990, et les échanges de territoires entre Berlin-Ouest et la RDA (1971-1988). Télécharger ces données demande l'accord de l'auteur. Une fois la zone faite (`contenu/zones/berlin-secteurs.geojson`), la relier aux fiches `blocus-de-berlin`, `mur-de-berlin` et `chute-du-mur` par le champ `zone`.
