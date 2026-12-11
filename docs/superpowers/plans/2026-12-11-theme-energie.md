# Thème « Énergie et matières premières » — plan de construction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ajouter à la map un thème énergie : gisements de pétrole et de gaz (GEM), détroits stratégiques (EIA), couleur des pays selon la production de pétrole, de gaz ou de charbon de l'année (EIA), puis oléoducs, gazoducs et terminaux quand l'auteur aura fourni leurs fichiers.

**Architecture:** Un script de préparation (`npm run energie`) lit les fichiers bruts (xlsx de GEM, zip de l'EIA) avec un petit lecteur zip/xlsx sans dépendance, rattache les pays aux `cid` par une table versionnée et écrit `public/donnees/energie/`. La carte charge ces fichiers à la demande (première activation d'une couche) ; les détroits sont du contenu (`contenu/energie/detroits.yaml`) passé par `npm run contenu`. La couleur des pays par production est un nouveau « mode » de `remplissagePays`, piloté par un état de chaque pays (`feature-state`), comme les camps.

**Tech Stack:** Node 24 (zlib intégré), Vite 8, MapLibre GL 6, Vitest 5, js-yaml (déjà là).

**Spec:** `docs/superpowers/specs/2026-12-11-theme-energie-design.md` (et `2026-12-11-la-map-design.md` pour l'interface).

## Global Constraints

- Aucun service extérieur, adresses relatives au site (`base`), aucune nouvelle dépendance d'exécution ni de développement.
- Fichiers bruts hors git : `donnees-brutes/gem/Global-Oil-and-Gas-Extraction-Tracker-March-2026.xlsx`, `donnees-brutes/eia/INTL.zip` (contient `INTL.txt`, une série JSON par ligne).
- Séries EIA : pétrole `INTL.57-1-<geo>-TBPD.A` (brut et condensats, milliers de barils par jour, 1973-2025) ; gaz `INTL.26-1-<geo>-BCM.A` (gaz sec, milliards de m³, 1980-2025) ; charbon `INTL.7-1-<geo>-MT.A` (milliers de tonnes, 1980-2025).
- Citations : « Global Oil and Gas Extraction Tracker, Global Energy Monitor, March 2026 release » (CC BY 4.0) ; « U.S. Energy Information Administration, International Energy Statistics » (domaine public). Elles figurent dans chaque fichier préparé et dans les sources du menu.
- Textes de l'interface en français, simples, exacts ; chiffres formatés à la française (virgule décimale, espace fine pour les milliers).
- Aspect d'atlas sobre ; couleurs dans `src/styles/jetons.css`, lues par `src/app/couleurs.js`.
- Une année sans donnée s'affiche « pas de donnée », jamais avec la valeur d'une autre année.
- Préférences : clé `la-map:preferences` ; une valeur inconnue retombe sur le défaut.
- Enregistrements avec l'adresse anonyme `84073070+maxstars18@users.noreply.github.com` ; travail sur la branche `energie`, fusionnée dans `main` puis poussée à la fin.

## Review Focus

1. Couleur « production de pétrole » en 1960 : tous les pays « pas de donnée », légende qui le dit (test dans la tâche 6).
2. URSS en 1985 et Russie en 1995 : la valeur va au bon polygone (`cid` 365 les deux fois, séries `Former U.S.S.R.` puis `Russia`) ; Allemagnes et Tchécoslovaquie de même (test dans la tâche 2).
3. Gisement sans année de découverte ni de production : il apparaît l'année de son statut ; sans coordonnées, il n'est pas dans le fichier (tests dans la tâche 3).
4. Couche allumée, éteinte, rallumée vite : un seul téléchargement ; téléchargement en échec : couche vide, pas de plantage (test dans la tâche 5).
5. Au toucher, un gisement posé sur un pays : la fiche du gisement l'emporte ; toucher la mer ferme la fiche (vérification dans la tâche 8).

---

### Task 1: Lecteurs zip et xlsx

**Files:**
- Create: `scripts/lib/zip.mjs`, `scripts/lib/xlsx.mjs`
- Test: `tests/zip-xlsx.test.js` (fabrique ses archives en mémoire avec `zlib.deflateRawSync`)

**Interfaces:**
- Produces: `lireZip(tampon: Buffer) -> Map<string, () => Buffer>` (entrées « stockées » et « deflate », sinon erreur nommée) ; `lireClasseur(tampon: Buffer) -> { feuilles: string[], lignes(nom: string): Array<Record<string,string>> }` (ligne 1 = en-têtes, cellules vides = `""`, chaînes partagées et en ligne, nombres en texte tels quels, entités XML décodées).

- [ ] **Step 1: Write the failing tests** — `lireZip` relit deux fichiers (un stocké, un compressé) ; refuse une archive sans répertoire central (« archive zip illisible ») ; `lireClasseur` lit un classeur de deux feuilles : noms des feuilles dans l'ordre, en-têtes, une cellule vide au milieu (`""`), une chaîne partagée avec `&amp;` décodée, un nombre `"1948.0"` gardé en texte.
- [ ] **Step 2: Run** `npx vitest run tests/zip-xlsx.test.js` — Expected: FAIL (modules absents).
- [ ] **Step 3: Implement** — zip : fin du répertoire central (signature `0x06054b50`, cherchée depuis la fin), entrées du répertoire central (`0x02014b50`), en-têtes locaux (`0x04034b50`) pour l'offset des données, `inflateRawSync`. xlsx : `xl/workbook.xml` + `xl/_rels/workbook.xml.rels` pour l'ordre et les fichiers des feuilles, `xl/sharedStrings.xml`, colonnes déduites de l'attribut `r` des cellules.
- [ ] **Step 4: Run** `npx vitest run tests/zip-xlsx.test.js` — Expected: PASS ; puis `npm test` vert.
- [ ] **Step 5: Commit** `git add scripts/lib tests/zip-xlsx.test.js && git commit -m "Lecteurs zip et xlsx pour préparer les données"`

### Task 2: Rattacher les pays de GEM et de l'EIA aux cid

**Files:**
- Create: `scripts/energie/pays.yaml` (table versionnée), `scripts/energie/pays.mjs`
- Test: `tests/energie-pays.test.js`

**Interfaces:**
- Consumes: noms anglais des pays de GEM (`Country/Area`), codes et noms de l'EIA (`geography`, fin du `name`).
- Produces: `chargerCorrespondances(texteYaml) -> { gem: Map<string, string>, eia: Map<string, Array<{cid, depuis?, jusqua?}>> }` ; `cidEia(table, code, annee) -> string | null` ; `cidGem(table, nom) -> string | null`. Format du YAML : `gem: { "United States": "2", … }`, `eia: { USA: "2", SUN: { cid: "365", jusqua: 1991 }, RUS: { cid: "365", depuis: 1992 }, … }`, `ignores_eia: [codes des regroupements : WORL, OECD…]`.

- [ ] **Step 1: Write the failing tests** — `cidEia(t, "SUN", 1985) === "365"`, `cidEia(t, "SUN", 1995) === null`, `cidEia(t, "RUS", 1995) === "365"`, `cidEia(t, "DDR", 1988) === "265"`, `cidEia(t, "DEU", 1995) === "260"`, `cidGem(t, "Saudi Arabia") === "670"`, nom inconnu → `null` ; la table réelle (`scripts/energie/pays.yaml`) n'a aucun `cid` absent de `contenu/monde/noms.yaml` et aucun recouvrement de périodes pour un même `cid`.
- [ ] **Step 2: Run** `npx vitest run tests/energie-pays.test.js` — Expected: FAIL.
- [ ] **Step 3: Implement** — fonctions ci-dessus ; écrire la table : pré-remplie par rapprochement des noms anglais avec `cntry_name` de `donnees-brutes/CShapes-2.0.geojson` (script jetable du bloc-notes), puis relue et complétée à la main (États disparus, territoires, regroupements ignorés). Chaque pays de GEM (95) et chaque code EIA a une entrée ou figure dans `ignores_eia`.
- [ ] **Step 4: Run** tests — Expected: PASS ; `npm test` vert.
- [ ] **Step 5: Commit** `git commit -m "Énergie : correspondance des pays de GEM et de l'EIA avec la map"`

### Task 3: Préparer les gisements

**Files:**
- Create: `scripts/energie/gisements.mjs` (fonctions pures), `scripts/preparer-energie.mjs`, `public/donnees/energie/gisements.geojson`
- Modify: `package.json` (script `energie`)
- Test: `tests/energie-gisements.test.js`

**Interfaces:**
- Consumes: `lireClasseur` (tâche 1), `cidGem` (tâche 2).
- Produces: `nomCourt(unitName, nameOther) -> string` ; `anneeApparition({decouverte, debut, statut}) -> number | null` ; `productionRecente(lignes) -> { petrole_kbj?, gaz_gm3?, annee, bep_j } | null` ; `gisementsEnGeoJSON(principales, productions, projets, table) -> FeatureCollection`. Propriétés d'un point : `id, nom, cid, carburant ("petrole"|"gaz"|"mixte"), statut, decouverte, debut, apparition, exploitant, mer (bool), petrole_kbj, gaz_gm3, annee_prod, bep_j, rang (1 = parmi les 100 plus gros, 2 = les 1 000 suivants, 3 = le reste), projet (bool), wiki`.

- [ ] **Step 1: Write the failing tests** — `nomCourt("Samotlorskoye Oil and Gas Field (Khanty-Mansi Autonomous Okrug, Russia)", "Samotlor") === "Samotlor"` ; `nomCourt("Burgan Oil and Gas Field (Kuwait)", "") === "Burgan"` ; `anneeApparition` : découverte 1948 → 1948, sinon début 1951 → 1951, sinon statut 2023 → 2023, sinon `null` ; `productionRecente` garde la dernière année, additionne pétrole et gaz en équivalent (1 000 m³ de gaz = 6,29 barils), convertit « million bbl/y » en milliers de barils par jour ; un gisement sans coordonnées n'est pas dans le résultat ; un projet avec production (Ghawar) donne un point `projet: true` ; un gisement membre d'un tel projet a un `rang` 3.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** les fonctions, puis `preparer-energie.mjs` (lit le xlsx, écrit `gisements.geojson` avec `meta: { source, licence, date }` à la racine, coordonnées à 3 décimales) et `"energie": "node scripts/preparer-energie.mjs"`.
- [ ] **Step 4: Run** tests (PASS), puis `npm run energie` — Expected: « gisements : ~7 000 points » et un fichier de moins de 3 Mo ; Ghawar, Burgan, Samotlor présents.
- [ ] **Step 5: Commit** `git commit -m "Énergie : gisements de pétrole et de gaz (GEM, mars 2026)"`

### Task 4: Production par pays (EIA)

**Files:**
- Create: `scripts/energie/production.mjs`, `public/donnees/energie/production.json`
- Modify: `scripts/preparer-energie.mjs`
- Test: `tests/energie-production.test.js`

**Interfaces:**
- Consumes: `lireZip` (tâche 1), `cidEia` (tâche 2).
- Produces: `productionParCid(series, table) -> { petrole, gaz, charbon }`, chacun `{ unite, debut, fin, valeurs: { [cid]: Array<number|null> } }` (un indice par année depuis `debut`) ; `seuils(valeurs) -> number[4]` (cinq classes, quantiles des valeurs positives de la dernière année, arrondis à deux chiffres significatifs) ; `classe(valeur, seuils) -> 0..4 | null`.

- [ ] **Step 1: Write the failing tests** — deux séries fictives (SUN 1985 = 11 000, RUS 1995 = 6 000) donnent `valeurs["365"]` avec 11 000 en 1985 et 6 000 en 1995, `null` les années sans donnée ; `"--"`, `"NA"` et les vides deviennent `null` ; `classe(null) === null`, `classe(0, s) === 0` ; un code ignoré ne produit rien ; un code inconnu lève une erreur qui le nomme.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** ; le script lit `INTL.txt` ligne par ligne, ne garde que les trois séries, écrit `production.json` (avec `meta` et les seuils).
- [ ] **Step 4: Run** tests (PASS) puis `npm run energie` — Expected: valeurs pour l'Arabie saoudite, les États-Unis, la Russie, la Chine ; fichier de moins de 500 ko.
- [ ] **Step 5: Commit** `git commit -m "Énergie : production de pétrole, de gaz et de charbon par pays (EIA)"`

### Task 5: Chargement des couches à la demande

**Files:**
- Modify: `src/carte/couches.js`, `src/carte/carte.js`
- Create: `src/carte/chargement.js`
- Test: `tests/chargement.test.js`, `tests/couches.test.js`

**Interfaces:**
- Produces: dans `COUCHES_OPTIONNELLES`, chaque groupe a `sources: { [idSource]: cheminRelatif }` pour ses données ; le style déclare ces sources vides. `creerChargeur(charger: (url) => Promise<object>, poser: (id, donnees) => void) -> { activer(ids: string[]): Promise<void> }` : un seul téléchargement par source même si `activer` est appelé plusieurs fois, échec journalisé (`console.warn`) et source laissée vide.

- [ ] **Step 1: Write the failing tests** — `activer(["a"])` deux fois de suite → `charger` appelé une fois ; échec de `charger` → `poser` jamais appelé, pas d'exception, un nouvel `activer` retente ; `styleDeLaMap` : la source `actuelles` (frontières d'aujourd'hui, éteinte par défaut) est vide au démarrage et `COUCHES_OPTIONNELLES` donne son chemin.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** ; `afficherCouches` appelle `activer` pour les groupes visibles. Les couches de fond allumées par défaut gardent le même comportement visible.
- [ ] **Step 4: Run** tests (PASS) ; dans le navigateur : au démarrage, pas de requête pour `frontieres-actuelles.geojson` ; elle part quand on coche la case.
- [ ] **Step 5: Commit** `git commit -m "Couches chargées à la demande"`

### Task 6: Couleur des pays selon la production

**Files:**
- Modify: `src/carte/couches.js` (`remplissagePays`), `src/carte/carte.js` (`afficherAnnee`), `src/app/preferences.js`, `src/styles/jetons.css`, `src/app/couleurs.js`
- Create: `src/energie/production.js`
- Test: `tests/couches.test.js`, `tests/preferences.test.js`, `tests/energie-production-carte.test.js`

**Interfaces:**
- Consumes: `production.json` (tâche 4), chargé à la première sélection d'un mode production.
- Produces: modes de couleur `"petrole" | "gaz" | "charbon"` (préférences comprises) ; `valeurA(production, energie, cid, annee) -> number | null` ; `classesA(production, energie, annee) -> Map<cid, 0..4 | null>` ; `remplissagePays(c, "petrole")` lit `["feature-state", "classe"]` (cinq teintes, `c.sansDonnee` sinon) ; `texteProduction(energie, valeur) -> string` (« 10,4 millions de barils par jour », « 1 012 milliards de m³ », « 4 512 millions de tonnes », « pas de donnée »).

- [ ] **Step 1: Write the failing tests** — `valeurA(p, "petrole", "365", 1960) === null` (avant 1973) ; `classesA` en 1960 : toutes `null` ; `remplissagePays(c, "gaz")` contient les cinq teintes du gaz ; les préférences acceptent `couleurs: "charbon"` et refusent `"uranium"` ; `texteProduction("petrole", 10432)` = « 10,4 millions de barils par jour ».
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** ; teintes sobres dans `jetons.css` (`--production-petrole-0..4`, `--production-gaz-0..4`, `--production-charbon-0..4`, `--sans-donnee`).
- [ ] **Step 4: Run** tests (PASS).
- [ ] **Step 5: Commit** `git commit -m "Couleur des pays selon leur production d'énergie (EIA)"`

### Task 7: Détroits stratégiques (contenu)

**Files:**
- Create: `contenu/energie/detroits.yaml`
- Modify: `src/contenu/lire.js`, `src/contenu/verifier.js`, `scripts/construire-contenu.mjs`
- Test: `tests/contenu-lire.test.js`, `tests/contenu-verifier.test.js`

**Interfaces:**
- Produces: `contenu.json` gagne `detroits: [{ id, nom, lon, lat, flux: { annee: number, mbj: number }[], texte, sources: string[] }]` ; vérification : champs requis, coordonnées valides, au moins une source, années croissantes.

- [ ] **Step 1: Write the failing tests** — un détroit sans source → erreur « detroits.yaml : <id> : aucune source » ; coordonnée hors bornes → erreur ; fichier absent → `detroits: []`.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** ; écrire `detroits.yaml` (Ormuz, Malacca, Suez et SUMED, Bab-el-Mandeb, détroits danois, détroits turcs, canal de Panama, cap de Bonne-Espérance) : chiffres lus dans le tableau de l'EIA (« World Oil Transit Chokepoints », mise à jour du 3 mars 2026), années dites, texte de deux phrases par détroit, sources citées.
- [ ] **Step 4: Run** tests (PASS) puis `npm run contenu` — Expected: « 0 erreur ».
- [ ] **Step 5: Commit** `git commit -m "Énergie : les détroits stratégiques (EIA, mars 2026)"`

### Task 8: Couches, menu, légende et fiches

**Files:**
- Modify: `src/carte/couches.js`, `src/carte/carte.js`, `src/app/main.js`, `src/app/preferences.js`, `src/fiche/fiche.js`, `src/styles/app.css`, `src/styles/jetons.css`, `src/app/couleurs.js`, `index.html` si besoin
- Test: `tests/couches.test.js`, `tests/fiche.test.js`, `tests/preferences.test.js`

**Interfaces:**
- Consumes: tâches 3 à 7.
- Produces: groupes `gisements` et `detroits` dans `COUCHES_OPTIONNELLES` (groupe « Énergie »), éteints par défaut ; couches MapLibre `gisements` (cercles : couleur par `carburant`, rayon par `bep_j`, filtre `apparition <= annee` et `rang` selon le zoom), `gisements-noms`, `detroits`, `detroits-noms` ; `carte.afficherAnnee` filtre aussi les gisements ; `surClicObjet({ nature: "gisement"|"detroit", proprietes, point })` ; `ficheGisement(p, nomDuPays) -> html`, `ficheDetroit(d) -> html` ; légende sur la carte (`#legende`) pour un mode production (classes de l'année et leurs seuils) et les symboles des gisements.

- [ ] **Step 1: Write the failing tests** — ordre des couches : gisements et détroits au-dessus des frontières, sous les noms des pays ; `ficheGisement` d'un gisement sans production dit « production non publiée » et cite GEM ; `ficheDetroit` donne les volumes avec leur année et la source ; préférences : `gisements` et `detroits` booléens, `false` par défaut.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement** ; section « Énergie et matières premières » dans le menu (cases, petite légende, sources GEM et EIA), trois entrées « Production de pétrole / de gaz / de charbon » dans « Couleur des pays », infobulle d'un pays en mode production avec la valeur de l'année.
- [ ] **Step 4: Run** `npm test` (vert), `npm run build` (code 0) ; navigateur, ordinateur et téléphone (375 × 812) : gisements en 1950 puis en 2025, Ghawar au toucher, Ormuz au toucher, pétrole en 1960 (pas de donnée) puis 1990 (URSS colorée) puis 2024, menu lisible, aucune erreur dans la console.
- [ ] **Step 5: Commit** `git commit -m "Énergie : gisements, détroits et production sur la map"`

### Task 9: Oléoducs, gazoducs et terminaux (si les fichiers sont là)

**Files:**
- Create: `scripts/energie/tubes.mjs`, `public/donnees/energie/tubes.geojson`, `public/donnees/energie/terminaux.geojson`
- Modify: `scripts/preparer-energie.mjs`, `src/carte/couches.js`, `src/app/main.js`, `src/fiche/fiche.js`
- Test: `tests/energie-tubes.test.js`

Lancée seulement si `donnees-brutes/gem/` contient les fichiers GOIT et GGIT ; sinon, ligne `Task 9: deferred` au registre et message à l'auteur. Même méthode que la tâche 3 : statut (en service : trait plein ; en construction : tirets ; proposés, annulés : absents), année de mise en service et d'arrêt, simplification des tracés (mapshaper, moins de 5 Mo au total), fiche au toucher.

### Task 10: Documentation, vérification, mise en ligne

**Files:**
- Modify: `CLAUDE.md` (commande `npm run energie`, fichiers bruts), `public/donnees/LISEZMOI.md`, `docs/superpowers/specs/2026-12-11-theme-energie-design.md` (ce qui a été fait)

- [ ] **Step 1:** documentation ; `npm test`, `npm run build`.
- [ ] **Step 2:** fusion de `energie` dans `main`, envoi (`git -c http.postBuffer=209715200 push origin main`), attente de la mise en ligne, vérification sur https://maxstars18.github.io/G-opolitique-/ (gisements, détroits, couleur pétrole).
