# Géopolitique depuis 1945

Un globe et une frise reliés pour apprendre la géopolitique mondiale depuis la Seconde Guerre mondiale.

- Conception (source de vérité) : [`docs/superpowers/specs/2026-12-10-globe-frise-geopolitique-design.md`](docs/superpowers/specs/2026-12-10-globe-frise-geopolitique-design.md)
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

Professionnelle, pas ludique : un outil « à la limite entre éducatif et professionnel », de niveau master en science politique, « c'est pas un jeu ». Palette sobre et désaturée, typographie de publication, traits fins, légende et sources visibles, aucun effet de jeu (halos qui pulsent, grosses pastilles, bulles arrondies). Les valeurs vivent dans `src/styles/jetons.css`, validées par l'auteur sur maquette.

## Commandes

- `npm test` : tous les tests (Vitest).
- `npm run contenu` : lit `contenu/`, le vérifie et écrit `public/donnees/contenu.json` ; refuse d'écrire et sort avec le code 1 s'il y a une erreur. Les avertissements (fil brouillon incomplet, fiche trop courte, pays inconnu) s'affichent sans bloquer.
- `npm run frontieres` : regénère `public/donnees/frontieres.geojson` depuis `donnees-brutes/CShapes-2.0.geojson` (téléchargé depuis icr.ethz.ch/data/cshapes, hors git). À ne relancer que si la préparation change.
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

- **La zone des quatre secteurs de Berlin (1945-1990)** n'existe pas encore : aucun tracé prêt à l'emploi, de source et de licence connues, n'a été trouvé (recherche du 2026-12-10). Piste : assembler les secteurs à partir des quartiers (« Ortsteile ») du Geoportal de Berlin (ALKIS, Datenlizenz Deutschland – Zero – 2.0), regroupés selon les arrondissements d'avant 2001 (américain : Kreuzberg, Neukölln, Schöneberg, Steglitz, Tempelhof, Zehlendorf ; britannique : Charlottenburg, Spandau, Tiergarten, Wilmersdorf ; français : Reinickendorf, Wedding ; soviétique : le reste). À vérifier avant : Staaken-Ouest, rattaché à la RDA de 1951 à 1990, et les échanges de territoires entre Berlin-Ouest et la RDA (1971-1988). Télécharger ces données demande l'accord de l'auteur. Une fois la zone faite (`contenu/zones/berlin-secteurs.geojson`), la relier aux fiches `blocus-de-berlin`, `mur-de-berlin` et `chute-du-mur` par le champ `zone`.
