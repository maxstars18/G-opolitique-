# Jalon 1 : globe, frise et fil « Guerre froide », plan de construction

> **Pour les agents :** sous-compétence REQUISE : utiliser superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans pour exécuter ce plan tâche par tâche. Les étapes utilisent des cases à cocher (`- [ ]`).

**But :** livrer l'appli complète (globe, frise, fiches, exploration libre et fils) avec un premier fil entièrement vérifié, la guerre froide.

**Architecture :** un site statique construit avec Vite. Un script Node lit le contenu (Markdown et YAML), le vérifie et le compile en `public/donnees/contenu.json`. Un autre script prépare une fois les frontières de CShapes 2.0 en `public/donnees/frontieres.geojson`. Dans le navigateur, la logique (état du monde, visibilité, navigation dans un fil, fiches) vit dans des modules purs testés avec Vitest. L'affichage passe par trois modules (carte, frise, fiche) reliés par un petit état central.

**Technologies :** Node 24, Vite 8, Vitest 5, maplibre-gl 6 (projection globe), d3 7, gray-matter, marked, js-yaml, mapshaper, world-atlas 2 et topojson-client, polices auto-hébergées @fontsource.

**Spec :** [`docs/superpowers/specs/2026-12-10-globe-frise-geopolitique-design.md`](../specs/2026-12-10-globe-frise-geopolitique-design.md)

## Contraintes globales

- Règle d'or : ce dépôt a ses propres règles ; aucune règle du vault Obsidian ne s'applique ici.
- Français partout ; pensé d'abord pour l'ordinateur, utilisable au téléphone.
- Pas de serveur : un site statique.
- MapLibre GL JS « version 5 ou plus », en projection globe ; D3 pour la frise.
- « La carte montre l'état du monde au 31 décembre de l'année affichée. »
- Frontières de l'époque : CShapes 2.0, CC BY-NC-SA 4.0, source citée dans l'appli ; frontières d'aujourd'hui « en trait fin par-dessus » (Natural Earth).
- « Pas de fond de carte moderne, avec ses noms et ses frontières actuelles. »
- Un événement est « visible de son début à sa fin, puis s'estompe pendant quatre ans ».
- Fiche : quatre parties (qui contre qui, ce qui s'est passé, pourquoi ça compte, avant et après), « environ 120 à 200 mots », ton « de niveau master en science politique », tout sigle expliqué à sa première apparition.
- Fil : vue d'ensemble (« environ 100 mots »), « entre 10 et 20 » étapes dans l'ordre du récit, une liaison « Et ensuite ? » par étape propre au fil, bilan de « cinq idées à retenir, deux à quatre "Ce qu'il en reste aujourd'hui", trois questions "Teste-toi" ».
- Exactitude : chaque fichier cite ses sources ; chaque date et chaque chiffre est vérifié dans une source citée ; un fil reste « brouillon » tant que l'auteur ne l'a pas relu.
- Apparence « professionnelle, pas ludique », validée par l'auteur sur maquette avant de finir l'interface.
- Lecture : « environ une année toutes les 0,4 seconde ».
- Catégories de camps : `otan`, `allie` (allié des États-Unis par traité), `communiste`, `colonie` (tirée de CShapes), aucune.

## Points de vigilance

Ce que la spec implique sans qu'une tâche le teste d'elle-même ; chaque ligne a son test dans la tâche indiquée.
1. **Dates partielles ou interprétées par YAML.** `debut: 1960`, `debut: 1962-10` et `debut: 1962-10-16` doivent tous marcher. YAML transforme ce dernier en objet `Date`, qu'il faut relire sans décalage de fuseau horaire (tâche 1).
2. **Après 2019, la carte ne doit pas se vider.** CShapes s'arrête en 2019 : les tracés encore valides à la fin du jeu de données sont prolongés jusqu'à aujourd'hui (tâche 4).
3. **Les flèches du clavier**, quand on écrit dans la recherche, ne font pas avancer le fil ; et elles ne font jamais défiler la page, un défaut vu sur la maquette (tâche 9).
4. **Un pays inconnu** cité dans `pays`, `camps.yaml` ou `noms.yaml` est signalé à la construction, pas ignoré en silence (tâche 2).
5. **Un arc qui traverse l'antiméridien** (de Tokyo à San Francisco) reste continu, sans trait parasite à travers toute la carte quand elle s'aplatit (tâche 6).

---

## Structure des fichiers

```
package.json                 scripts npm, dépendances ("type": "module")
vite.config.js               configuration Vite (racine du dépôt, publicDir = public)
index.html                   coquille de l'appli
CLAUDE.md                    règle d'or, règles d'écriture, commandes, identifiants des pays
contenu/
  evenements/<id>.md         un fichier par événement
  fils/<id>.md               un fichier par fil
  monde/camps.yaml           camps par pays et par période
  monde/noms.yaml            noms français, actuels et d'époque
  zones/<id>.geojson         zones détaillées
scripts/
  construire-contenu.mjs     contenu/ → public/donnees/contenu.json (sortie 1 si erreur)
  preparer-frontieres.mjs    CShapes brut → public/donnees/frontieres.geojson (lancé une fois)
src/
  contenu/lire.js            lecture des fichiers de contenu (Node et tests)
  contenu/verifier.js        règles de vérification
  monde/frontieres.js        transformation d'un enregistrement CShapes
  monde/etat.js              camp, nom et filtre de date pour une année
  carte/arcs.js              arcs en grand cercle
  carte/couches.js           style MapLibre et définition des couches
  carte/carte.js             création et mise à jour de la carte
  frise/disposition.js       échelle et rangées de la frise (pur)
  frise/frise.js             dessin D3 de la frise
  fiche/fiche.js             HTML des fiches (pur)
  fils/navigation.js         ouvrir un fil, avancer, reculer (pur)
  fils/visibilite.js         quels événements montrer, avec quelle opacité (pur)
  app/etat.js                état central et abonnements
  app/clavier.js             touche → action (pur)
  app/main.js                câblage
  styles/jetons.css          variables de la direction visuelle validée
  styles/app.css             mise en page
public/donnees/              frontieres.geojson (versionné), contenu.json (généré, ignoré par git)
donnees-brutes/              téléchargements CShapes (ignoré par git)
tests/                       tests Vitest et fixtures
```

## Formats de données communs

**Identifiant de pays (`cid`)** : une chaîne, fixée à la tâche 4 à partir des champs réels de CShapes (le code Gleditsch-Ward pour un État indépendant, par exemple `"365"` pour l'URSS puis la Russie, et l'identifiant que donne le guide de codage pour un territoire dépendant). La règle est écrite dans `CLAUDE.md`.

**`public/donnees/frontieres.geojson`** : une FeatureCollection. Chaque entité a un `id` numérique (pour `setFeatureState`) et ces propriétés :

| propriété | type | sens |
|---|---|---|
| `cid` | string | identifiant de pays |
| `nom_en` | string | nom donné par CShapes |
| `debut`, `fin` | number | dates de validité au format AAAAMMJJ ; `fin = 99991231` si le tracé vaut encore à la fin du jeu de données |
| `statut` | `"etat"` ou `"dependance"` | |
| `puissance` | string ou null | `cid` de la puissance coloniale d'une dépendance |
| `cap_lon`, `cap_lat` | number ou null | capitale, sert à placer le nom |

**`contenu/monde/camps.yaml`** : par `cid`, une liste de périodes en années incluses, `fin` absente pour « jusqu'à aujourd'hui ».
```yaml
"365":                       # URSS, puis Russie
  - { debut: 1945, fin: 1991, camp: communiste }
"290":                       # Pologne
  - { debut: 1947, fin: 1989, camp: communiste }
  - { debut: 1999, camp: otan, note: "Membre de l'OTAN depuis 1999" }
```

**`contenu/monde/noms.yaml`** : par `cid`, une liste de `{ debut?, fin?, nom }` en années incluses.

**`public/donnees/contenu.json`** :
```js
{
  evenements: [{ id, titre, date, debut, fin, annee, anneeFin, focus, lieu, lat, lon,
                 pays: [cid], fils: [id], arcs: [[[lon, lat], [lon, lat]]], zone, sources: [{ titre, url }],
                 qui, quoi, pourquoi }],            // qui, quoi, pourquoi : HTML
  fils: [{ id, nom, couleur, debut, fin, etapes: [id], statut: "brouillon" | "valide", sources,
           vueEnsemble, liaisons: { [idEtape]: html }, aRetenir: [html], reste: [html],
           test: [{ q, r }] }],
  camps: { [cid]: [{ debut, fin, camp, note }] },
  noms:  { [cid]: [{ debut, fin, nom }] },
  zones: { [id]: FeatureCollection }
}
```

---

### Task 1: Socle du dépôt et lecture du contenu

**Fichiers :**
- Créer : `package.json`, `vite.config.js`, `CLAUDE.md`, `src/contenu/lire.js`
- Modifier : `.gitignore` (ajouter `node_modules/`, `dist/`, `donnees-brutes/`, `public/donnees/contenu.json`)
- Tests : `tests/contenu-lire.test.js`, `tests/fixtures/contenu-valide/` (un événement `crise-de-cuba.md`, un fil `guerre-froide.md` à deux étapes, un `camps.yaml`, un `noms.yaml`)

**Interfaces :**
- Produit : `lireDate(valeur: string | number | Date) -> { iso: string, annee: number }` ; `lireEvenement(texte: string, nomFichier: string) -> Evenement` ; `lireFil(texte: string, nomFichier: string) -> Fil` ; `lireContenu(dossier: string) -> Promise<{ evenements, fils, camps, noms, zones }>`, aux formats ci-dessus.

- [ ] **Étape 1 : créer la branche** — `git switch -c jalon-1`
- [ ] **Étape 2 : initialiser le projet** — `npm init -y`, puis `"type": "module"` et le script `"test": "vitest run"` ; `npm install maplibre-gl d3 topojson-client` et `npm install -D vite vitest gray-matter marked js-yaml mapshaper world-atlas`.
- [ ] **Étape 3 : écrire `CLAUDE.md`** avec la règle d'or mot pour mot (spec §2), les règles d'écriture (spec §5 : fiche, fil, exactitude, ton), les commandes npm, et un lien vers la spec et ce plan.
- [ ] **Étape 4 : écrire les tests qui échouent**

```js
describe("lireDate", () => {
  it("année seule", () => expect(lireDate(1960)).toEqual({ iso: "1960", annee: 1960 }));
  it("année et mois", () => expect(lireDate("1962-10")).toEqual({ iso: "1962-10", annee: 1962 }));
  it("Date venue de YAML, sans décalage", () =>
    expect(lireDate(new Date(Date.UTC(1962, 9, 16)))).toEqual({ iso: "1962-10-16", annee: 1962 }));
  it("format inconnu", () => expect(() => lireDate("16/10/1962")).toThrow(/date illisible/));
});
describe("lireEvenement", () => {
  // fixture crise-de-cuba.md
  it("lit l'en-tête et les trois sections", () => {
    const e = lireEvenement(texteCuba, "crise-de-cuba.md");
    expect(e).toMatchObject({ id: "crise-de-cuba", annee: 1962, anneeFin: 1962, lat: 22, lon: -79.5 });
    expect(e.qui).toContain("<p>"); expect(e.quoi).toContain("<p>"); expect(e.pourquoi).toContain("<p>");
    expect(e.arcs).toEqual([[[37.62, 55.76], [-79.5, 22]]]);
  });
});
describe("lireFil", () => {
  it("lit les étapes, les liaisons, le bilan et le test", () => {
    const f = lireFil(texteFil, "guerre-froide.md");
    expect(f.etapes).toEqual(["mur-de-berlin", "crise-de-cuba"]);
    expect(Object.keys(f.liaisons)).toEqual(["mur-de-berlin"]);
    expect(f.aRetenir).toHaveLength(5);
    expect(f.test[0]).toEqual({ q: expect.any(String), r: expect.stringContaining("<p>") });
  });
});
```

- [ ] **Étape 5 : lancer les tests** — `npx vitest run tests/contenu-lire.test.js` ; attendu : ÉCHEC, `lireDate` n'existe pas.
- [ ] **Étape 6 : écrire `src/contenu/lire.js`.** L'en-tête est lu avec gray-matter, les sections du corps sont découpées aux titres `## `, le HTML est produit par `marked.parse`. Titres exacts d'un événement : « Qui contre qui », « Ce qui s'est passé », « Pourquoi ça compte ». Titres exacts d'un fil : « Vue d'ensemble », « Et ensuite ? » (une sous-section `### <id de l'étape>` par liaison), « À retenir » et « Ce qu'il en reste » (listes à puces), « Teste-toi » (une sous-section `### <question>` par question, la réponse en dessous). `anneeFin` vaut l'année de `fin`, ou `annee` si `fin` manque. Une `Date` se relit avec les méthodes UTC.
- [ ] **Étape 7 : relancer les tests** — attendu : RÉUSSITE.
- [ ] **Étape 8 : commit** — `git add -A && git commit -m "Socle du dépôt et lecture du contenu"`

### Task 2: Vérification et compilation du contenu

**Fichiers :**
- Créer : `src/contenu/verifier.js`, `scripts/construire-contenu.mjs`
- Modifier : `package.json` (scripts `"contenu": "node scripts/construire-contenu.mjs"`, `"dev": "npm run contenu && vite"`, `"build": "npm run contenu && vite build"`)
- Tests : `tests/contenu-verifier.test.js`

**Interfaces :**
- Consomme : `lireContenu` (tâche 1).
- Produit : `verifierContenu(contenu, { cidsConnus?: Set<string> }) -> { erreurs: string[], avertissements: string[] }`. Chaque message nomme le fichier en cause. Le script écrit `public/donnees/contenu.json`, affiche erreurs et avertissements, et sort avec le code 1 s'il y a une erreur. Il lit `public/donnees/frontieres.geojson` s'il existe pour connaître les `cid`.

Règles (une erreur, sauf mention) :
- champs obligatoires d'un événement : `id`, `titre`, `date`, `debut`, `lieu`, `lat`, `lon`, `pays`, `fils`, `sources`, et les trois sections ; d'un fil : `id`, `nom`, `couleur`, `debut`, `fin`, `etapes`, `statut`, `sources`, et ses cinq sections ;
- `id` égal au nom du fichier ; `debut` ≤ `fin` ; `lat` dans [-90, 90] et `lon` dans [-180, 180] ;
- au moins une source par fichier, chacune avec `titre` et `url` ;
- chaque étape d'un fil désigne un événement existant, qui cite ce fil dans ses `fils` ; chaque fil cité par un événement existe ;
- `zone` désigne un fichier de `contenu/zones/` ;
- pour un fil `valide` : 10 à 20 étapes, une liaison pour chaque étape sauf la dernière, exactement 5 « À retenir », 2 à 4 « Ce qu'il en reste », exactement 3 « Teste-toi ». Pour un fil `brouillon`, ces règles donnent des **avertissements** ;
- avertissement : une fiche de moins de 100 ou de plus de 230 mots (les trois sections réunies) ;
- avertissement : un `cid` absent de `cidsConnus`, dans `pays`, `camps.yaml` ou `noms.yaml` (point de vigilance 4).

- [ ] **Étape 1 : écrire les tests qui échouent**, un par règle, sur de petits objets de contenu construits dans le test. Par exemple :

```js
it("refuse une étape qui n'existe pas", () => {
  const { erreurs } = verifierContenu(contenuAvecEtape("inconnu"));
  expect(erreurs).toContainEqual(expect.stringMatching(/guerre-froide\.md.*inconnu/));
});
it("signale un pays inconnu", () => {
  const { avertissements } = verifierContenu(contenuAvecPays("9999"), { cidsConnus: new Set(["365"]) });
  expect(avertissements).toContainEqual(expect.stringMatching(/9999/));
});
it("fil brouillon à 2 étapes : avertissement, pas erreur", () => {
  const r = verifierContenu(contenuFilBrouillonCourt());
  expect(r.erreurs).toEqual([]);
  expect(r.avertissements).toContainEqual(expect.stringMatching(/10 à 20 étapes/));
});
```

- [ ] **Étape 2 : lancer les tests** — attendu : ÉCHEC.
- [ ] **Étape 3 : écrire `verifierContenu` et le script.**
- [ ] **Étape 4 : relancer les tests** — attendu : RÉUSSITE. Puis `npm run contenu` sur un dossier `contenu/` vide : sortie 0 et un `contenu.json` aux listes vides.
- [ ] **Étape 5 : commit** — `git commit -am "Vérification et compilation du contenu"` (ajouter les nouveaux fichiers).

### Task 3: Direction visuelle professionnelle (point d'arrêt : l'auteur choisit)

**Fichiers :**
- Créer : `docs/maquettes/direction-visuelle.html`, `src/styles/jetons.css`

**Interfaces :**
- Produit : les variables CSS que tout le reste utilise : `--fond`, `--panneau`, `--ligne`, `--texte`, `--texte-doux`, `--accent`, `--camp-otan`, `--camp-allie`, `--camp-communiste`, `--camp-colonie`, `--camp-aucun`, `--ocean`, `--police-texte`, `--police-interface`, `--taille-texte`.

- [ ] **Étape 1 : construire la page** avec deux variantes côte à côte, toutes deux sombres, sobres et désaturées (spec §6). Chacune montre, sur le même contenu : l'en-tête, la fiche de la crise de Cuba (avec ses sources en pied), un extrait de frise à trois bandes et un globe fixe avec sa légende. Le globe reprend le code D3 de `docs/maquettes/ecran-principal.html`, sans interaction. Interdits : halos qui pulsent, grosses pastilles, bulles très arrondies, couleurs saturées. Proposition de départ : variante 1, « Atlas » (bleu ardoise, Source Serif 4 et Inter, accent laiton) ; variante 2, « Note d'analyse » (graphite, Newsreader et IBM Plex Sans, accent rouge sourd).
- [ ] **Étape 2 : montrer la page à l'auteur** dans le panneau navigateur et **attendre son choix** (une variante, ou un mélange précis).
- [ ] **Étape 3 : écrire `jetons.css`** avec les valeurs retenues ; installer les polices choisies (`npm install @fontsource/<police>`), importées dans `jetons.css`, sans appel à un service externe.
- [ ] **Étape 4 : commit** — « Direction visuelle validée ».

### Task 4: Frontières de l'époque (CShapes 2.0)

**Fichiers :**
- Créer : `src/monde/frontieres.js`, `scripts/preparer-frontieres.mjs`, `public/donnees/frontieres.geojson` (généré, versionné), `public/donnees/LISEZMOI.md` (attribution et licence)
- Modifier : `CLAUDE.md` (section « Identifiants des pays »), `package.json` (script `"frontieres"`)
- Tests : `tests/frontieres.test.js`, `tests/fixtures/cshapes-extrait.geojson`

**Interfaces :**
- Produit : `dateEntiere(valeur: string) -> number` (« 1990-10-03 » → 19901003) ; `versEntite(enregistrement: Feature, { finJeu: number }) -> Feature` aux propriétés de `frontieres.geojson` ; le fichier `public/donnees/frontieres.geojson`.

- [ ] **Étape 1 : demander l'accord de l'auteur, puis télécharger** dans `donnees-brutes/` `CShapes-2.0.geojson` et `CShapes-2.0_Codebook.pdf`, depuis https://icr.ethz.ch/data/cshapes/. Donner la taille avant (`curl -sI`).
- [ ] **Étape 2 : lire le guide de codage** et noter dans `CLAUDE.md` les vrais noms des champs, la règle du `cid`, la façon dont une dépendance et sa puissance coloniale sont désignées, et la date de fin du jeu de données.
- [ ] **Étape 3 : extraire une fixture** de six enregistrements réels : l'URSS, la RFA, la RDA, l'Algérie comme dépendance, l'Algérie indépendante, un enregistrement encore valide à la fin du jeu de données.
- [ ] **Étape 4 : écrire les tests qui échouent**

```js
it("convertit une date", () => expect(dateEntiere("1990-10-03")).toBe(19901003));
it("une dépendance garde sa puissance", () => {
  const e = versEntite(algerieDependance, { finJeu: 20191231 });
  expect(e.properties).toMatchObject({ statut: "dependance", puissance: cidFrance });
});
it("un tracé valide en 2019 est prolongé (point de vigilance 2)", () =>
  expect(versEntite(encoreValide, { finJeu: 20191231 }).properties.fin).toBe(99991231));
it("la RDA s'arrête le 3 octobre 1990", () =>
  expect(versEntite(rda, { finJeu: 20191231 }).properties.fin).toBe(19901003));
```

- [ ] **Étape 5 : lancer les tests** — attendu : ÉCHEC.
- [ ] **Étape 6 : écrire `versEntite` et le script.** Le script garde les enregistrements encore valides après le 1er janvier 1945, applique `versEntite`, numérote les `id`, simplifie avec mapshaper (`-simplify` avec `keep-shapes`) et écrit le fichier. Viser moins de 8 Mo.
- [ ] **Étape 7 : relancer les tests** — attendu : RÉUSSITE.
- [ ] **Étape 8 : vérifier le fichier produit** — `npm run frontieres`, puis une requête Node qui compte les entités valides au 31 décembre 1950, 1962 et 1992 : il y a plus de dépendances en Afrique en 1950 qu'en 1962, l'URSS est absente en 1992, et un pays est présent en 2026.
- [ ] **Étape 9 : écrire `LISEZMOI.md`** (CShapes 2.0, Schvitz et al. 2022, CC BY-NC-SA 4.0, ce qui a été modifié), puis commit.

### Task 5: L'état du monde à une date

**Fichiers :**
- Créer : `src/monde/etat.js`, `contenu/monde/camps.yaml` et `contenu/monde/noms.yaml` (une amorce de quelques pays, complétée à la tâche 10)
- Tests : `tests/etat-monde.test.js`

**Interfaces :**
- Consomme : les propriétés de `frontieres.geojson` (tâche 4).
- Produit : `dateCarte(annee) -> number` ; `filtreFrontieres(annee) -> Array` (expression MapLibre) ; `campA(camps, proprietes, annee) -> { camp: "otan" | "allie" | "communiste" | "colonie" | null, note: string | null }` ; `nomA(noms, proprietes, annee) -> string`.

- [ ] **Étape 1 : écrire les tests qui échouent**

```js
it("31 décembre", () => expect(dateCarte(1962)).toBe(19621231));
it("filtre MapLibre", () => expect(filtreFrontieres(1990)).toEqual(
  ["all", ["<=", ["get", "debut"], 19901231], [">", ["get", "fin"], 19901231]]));
it("Pologne communiste en 1962, sans camp en 1995, OTAN en 1999", () => {
  expect(campA(camps, pologne, 1962).camp).toBe("communiste");
  expect(campA(camps, pologne, 1995).camp).toBe(null);
  expect(campA(camps, pologne, 1999).camp).toBe("otan");
});
it("une dépendance est une colonie, avec sa puissance", () =>
  expect(campA(camps, algerie1955, 1955)).toEqual({ camp: "colonie", note: expect.stringContaining("France") }));
it("nom d'époque, puis nom actuel, puis repli sur nom_en", () => {
  expect(nomA(noms, burkina, 1980)).toBe("Haute-Volta");
  expect(nomA(noms, burkina, 1990)).toBe("Burkina Faso");
  expect(nomA({}, burkina, 1990)).toBe(burkina.nom_en);
});
```

- [ ] **Étape 2 : lancer les tests** — attendu : ÉCHEC.
- [ ] **Étape 3 : écrire `etat.js`.** Les périodes sont en années incluses. La note d'une colonie est « Colonie : <nom français de la puissance> » ; le nom de la puissance se lit avec `nomA`.
- [ ] **Étape 4 : relancer les tests** — attendu : RÉUSSITE. Commit.

### Task 6: La carte (MapLibre)

**Fichiers :**
- Créer : `src/carte/arcs.js`, `src/carte/couches.js`, `src/carte/carte.js`, `index.html`, `src/app/main.js` (provisoire : afficher la carte seule), `src/styles/app.css`
- Tests : `tests/arcs.test.js`, `tests/couches.test.js`

**Interfaces :**
- Consomme : `jetons.css` (tâche 3), `filtreFrontieres`, `campA` et `nomA` (tâche 5).
- Produit :
  - `arcGrandCercle(a: [lon, lat], b: [lon, lat], n = 64) -> [lon, lat][]` : n + 1 points, longitudes « déroulées » (deux points voisins diffèrent de moins de 180°).
  - `styleDeBase(couleurs) -> StyleSpecification` : `projection: { type: "globe" }`, uniquement des sources `geojson`, couches dans cet ordre : `fond`, `pays-remplissage`, `pays-contour`, `frontieres-actuelles`, `zones`, `selection-contour`, `noms`, `arcs`, `trace-fil`, `evenements`, `evenements-numeros`.
  - `creerCarte(conteneur, { frontieres, frontieresActuelles, couleurs, surSurvolPays(proprietes, point), surClicEvenement(id) }) -> Promise<Carte>`, où `Carte` = `{ afficherAnnee(annee, { camps, noms, couleursActives }), afficherEvenements([{ evenement, opacite, numero? }]), afficherSelection(evenement | null), afficherTrace(evenements | null), voler({ lon, lat, zoom }) }`.

- [ ] **Étape 1 : écrire les tests qui échouent**

```js
it("arc : extrémités et nombre de points", () => {
  const p = arcGrandCercle([37.62, 55.76], [-79.5, 22], 64);
  expect(p).toHaveLength(65); expect(p[0]).toEqual([37.62, 55.76]); expect(p[64]).toEqual([-79.5, 22]);
});
it("arc Tokyo → San Francisco continu (point de vigilance 5)", () => {
  const p = arcGrandCercle([139.7, 35.7], [-122.4, 37.8]);
  p.slice(1).forEach((q, i) => expect(Math.abs(q[0] - p[i][0])).toBeLessThan(180));
});
it("style : globe, sans tuiles externes, couches dans l'ordre", () => {
  const s = styleDeBase(couleursTest);
  expect(s.projection).toEqual({ type: "globe" });
  Object.values(s.sources).forEach(src => expect(src.type).toBe("geojson"));
  expect(s.layers.map(l => l.id)).toEqual(ORDRE_DES_COUCHES);
});
```

- [ ] **Étape 2 : lancer les tests** — attendu : ÉCHEC.
- [ ] **Étape 3 : écrire `arcs.js` et `couches.js`.** L'arc s'interpole avec `d3.geoInterpolate`, puis chaque longitude est décalée de ±360° pour rester proche de la précédente.
- [ ] **Étape 4 : écrire `carte.js`.** La couleur de chaque pays passe par `setFeatureState({ source, id }, { camp })`, recalculée à chaque `afficherAnnee`. Le filtre de date passe par `setFilter`. Les noms sont une source de points (la capitale, sinon un point intérieur au polygone) remplacée par `setData` à chaque année. Les frontières d'aujourd'hui sont le maillage `topojson.mesh` de `world-atlas/countries-50m.json`, en trait fin. Vérifier l'API globe dans la documentation de maplibre-gl 6 au moment de l'écrire.
- [ ] **Étape 5 : relancer les tests** — attendu : RÉUSSITE.
- [ ] **Étape 6 : vérifier dans le navigateur** (`npm run dev`, panneau navigateur). Le globe tourne et zoome, et devient plat de près. En 1950, l'Afrique est surtout coloniale ; en 1962, surtout indépendante ; en 1992, l'URSS a disparu. Le survol d'un pays donne son nom français d'époque.
- [ ] **Étape 7 : commit.**

### Task 7: La frise (D3)

**Fichiers :**
- Créer : `src/frise/disposition.js`, `src/frise/frise.js`
- Tests : `tests/disposition.test.js`

**Interfaces :**
- Produit : `echelleAnnees({ debut, fin, largeur, gauche, droite }) -> { x(annee): number, annee(x): number }` (`annee` arrondit et borne) ; `marquesEvenements(evenements, fils) -> [{ id, fil, annee, anneeFin, rangee }]` ; `creerFrise(svg, { fils, evenements, debut: 1945, fin: anneeCourante, surAnnee(annee), surEvenement(id), surFil(id) }) -> { afficherAnnee(annee), afficherSelection(id | null), afficherFilActif(id | null), redessiner() }`.

- [ ] **Étape 1 : écrire les tests qui échouent**

```js
const e = echelleAnnees({ debut: 1945, fin: 2026, largeur: 1000, gauche: 170, droite: 20 });
it("bornes", () => { expect(e.x(1945)).toBe(170); expect(e.x(2026)).toBe(980); });
it("aller-retour et bornage", () => {
  expect(e.annee(e.x(1962))).toBe(1962); expect(e.annee(0)).toBe(1945); expect(e.annee(5000)).toBe(2026);
});
it("un événement dans deux fils donne deux marques, une par rangée", () => {
  const m = marquesEvenements([finURSS], [guerreFroide, apresGuerreFroide]);
  expect(m.map(x => x.rangee)).toEqual([0, 1]);
});
```

- [ ] **Étape 2 : lancer les tests** — attendu : ÉCHEC.
- [ ] **Étape 3 : écrire `disposition.js` puis `frise.js`**, sur le modèle de la maquette (une bande par fil, des points, ou des barres pour les périodes, un curseur qu'on glisse, le nom du fil cliquable), avec les jetons de la tâche 3.
- [ ] **Étape 4 : relancer les tests** — attendu : RÉUSSITE. Vérifier dans le navigateur que le glisser change l'année. Commit.

### Task 8: Les fiches

**Fichiers :**
- Créer : `src/fiche/fiche.js`
- Tests : `tests/fiche.test.js`

**Interfaces :**
- Produit : `ficheAccueil(fils) -> string` ; `ficheEvenement(evenement, { filActif: Fil | null, sequence: Evenement[], index: number }) -> string` ; `ficheVueEnsemble(fil, sequence) -> string` ; `ficheBilan(fil) -> string` ; `echapper(texte) -> string`. Attributs repris par le câblage : `data-aller="<id>"`, `data-fil="<id>"`, `data-pas="-1"` ou `"1"`, `data-vue="ensemble"`, `data-fermer`.

- [ ] **Étape 1 : écrire les tests qui échouent**
  - la fiche d'un événement contient son titre, les trois titres de section dans l'ordre, puis ses sources en pied (titre et lien) ;
  - « Et ensuite ? » n'apparaît que dans un fil et quand la liaison existe ;
  - une mention « Brouillon » apparaît quand `filActif.statut === "brouillon"` ;
  - dans un fil, le bouton précédent de la première étape mène à la vue d'ensemble (`data-vue="ensemble"`) et le suivant de la dernière au bilan (`data-pas="1"`) ;
  - la vue d'ensemble liste les étapes dans l'ordre du fil, avec l'année `focus` quand elle existe ;
  - le bilan a cinq éléments dans « À retenir » et trois `<details>` dans « Teste-toi » ;
  - `echapper('Le "mur"')` donne `Le &quot;mur&quot;`.
- [ ] **Étape 2 : lancer les tests** — attendu : ÉCHEC.
- [ ] **Étape 3 : écrire `fiche.js`.** Le HTML des sections vient du contenu compilé et s'insère tel quel ; tout ce qui va dans un attribut passe par `echapper`.
- [ ] **Étape 4 : relancer les tests** — attendu : RÉUSSITE. Commit.

### Task 9: L'appli : état, navigation, câblage

**Fichiers :**
- Créer : `src/app/etat.js`, `src/fils/navigation.js`, `src/fils/visibilite.js`, `src/app/clavier.js`
- Modifier : `src/app/main.js` (le vrai câblage), `index.html`, `src/styles/app.css`
- Tests : `tests/navigation.test.js`, `tests/visibilite.test.js`, `tests/clavier.test.js`

**Interfaces :**
- Consomme : `Carte` (tâche 6), `Frise` (tâche 7), les fiches (tâche 8), `campA` et `nomA` (tâche 5).
- Produit :
  - l'état : `{ annee: number, selection: string | null, filActif: string | null, vue: "etape" | "ensemble" | "bilan", couleurs: "camps" | "aucune", lecture: boolean }`, et `creerEtat(initial) -> { lire(), modifier(partiel), abonner(fn) }` ;
  - `sequenceDuFil(fil, parId) -> Evenement[]` ; `anneeAffichee(evenement) -> number` (`focus`, sinon `annee`) ; `ouvrirFil(etat, fil) -> Etat` (vue d'ensemble, année = `fil.debut`) ; `pas(etat, direction: -1 | 1, contenu) -> Etat` ;
  - `evenementsVisibles(evenements, etat, contenu) -> [{ evenement, opacite }]` ;
  - `actionDeTouche(touche, { dansChampTexte, filActif }) -> "suivant" | "precedent" | "quitter" | null`.

- [ ] **Étape 1 : écrire les tests qui échouent**

```js
it("vue d'ensemble → première étape → … → bilan, et retour", () => {
  let s = ouvrirFil(etat0, guerreFroide);
  expect(s).toMatchObject({ vue: "ensemble", annee: 1947, selection: null });
  s = pas(s, 1, contenu); expect(s).toMatchObject({ vue: "etape", selection: "yalta", annee: 1945 });
  s = pas(s, -1, contenu); expect(s.vue).toBe("ensemble");
  s = etatSurDerniereEtape(); s = pas(s, 1, contenu); expect(s.vue).toBe("bilan");
  s = pas(s, -1, contenu); expect(s.selection).toBe("fin-de-l-urss");
});
it("année de mise au point", () => expect(anneeAffichee(vietnam)).toBe(1965));
it("visible de 1962 à 1966, estompé ensuite", () => {
  const op = a => evenementsVisibles([cuba], { ...etat0, annee: a }, contenu)[0]?.opacite;
  expect(op(1962)).toBe(1); expect(op(1964)).toBeLessThan(1); expect(op(1967)).toBeUndefined();
});
it("une période longue reste visible quatre ans après sa fin", () => {
  const vis = a => evenementsVisibles([vietnam], { ...etat0, annee: a }, contenu).length;
  expect(vis(1979)).toBe(1); expect(vis(1980)).toBe(0);
});
it("dans un fil, seulement ses étapes, quelle que soit l'année", () =>
  expect(evenementsVisibles(tous, { ...etat0, filActif: "guerre-froide", annee: 2010 }, contenu)
    .map(v => v.evenement.id)).toEqual(guerreFroide.etapes));
it("clavier (point de vigilance 3)", () => {
  expect(actionDeTouche("ArrowRight", { dansChampTexte: false, filActif: "guerre-froide" })).toBe("suivant");
  expect(actionDeTouche("ArrowRight", { dansChampTexte: true, filActif: "guerre-froide" })).toBe(null);
  expect(actionDeTouche("ArrowRight", { dansChampTexte: false, filActif: null })).toBe(null);
  expect(actionDeTouche("Escape", { dansChampTexte: false, filActif: "guerre-froide" })).toBe("quitter");
});
```

- [ ] **Étape 2 : lancer les tests** — attendu : ÉCHEC.
- [ ] **Étape 3 : écrire `etat.js`, `navigation.js`, `visibilite.js` et `clavier.js`.** Opacité : 1 jusqu'à `anneeFin`, puis `1 - (annee - anneeFin) / 5`, jamais sous 0,25 ; l'événement sélectionné reste visible, sauf pendant la lecture.
- [ ] **Étape 4 : relancer les tests** — attendu : RÉUSSITE.
- [ ] **Étape 5 : câbler `main.js`.** Il charge `contenu.json`, `frontieres.geojson` et `world-atlas/countries-50m.json`, puis crée la carte, la frise et la fiche. Chaque changement d'état met à jour les trois. La lecture avance d'une année toutes les 400 ms jusqu'à l'année en cours, et s'arrête si l'on choisit un événement. La recherche propose les titres (`datalist`). Les touches passent par `actionDeTouche`, avec `preventDefault` quand une action est rendue. Le survol d'un pays affiche `nomA` et la note de `campA`. Dans un fil, une barre donne le nom du fil, la position (« Vue d'ensemble », « étape 3 / 12 » ou « Bilan »), ◀ ▶ et « Quitter le fil ». Sous l'année, des pastilles montrent les fils en cours, et chacune ouvre son fil. Un bouton coupe les couleurs des camps (`couleurs: "aucune"`). La légende se replie, et elle est repliée d'office sous 1 100 px de large. Le pied de page cite « Frontières : CShapes 2.0 (ETH Zurich), CC BY-NC-SA 4.0 · Natural Earth ».
- [ ] **Étape 6 : vérifier dans le navigateur, à 1 280 px puis à 800 px de large.** Voir le monde à une date (1950, 1962, 1991), voir l'Afrique changer de 1945 à 1980 avec ▶ Lecture, parcourir un fil d'amorce de bout en bout. La barre du fil, la légende et l'année ne se chevauchent pas (défaut vu sur la maquette). Les flèches ne font pas défiler la page.
- [ ] **Étape 7 : commit.**

### Task 10: Les camps et les noms, de 1945 à aujourd'hui

**Fichiers :**
- Modifier : `contenu/monde/camps.yaml`, `contenu/monde/noms.yaml`

- [ ] **Étape 1 : écrire les camps**, chaque bloc avec sa source en commentaire. Ce sont les adhésions à l'OTAN (dates du site de l'OTAN), les régimes communistes et leurs dates, et les alliés des États-Unis par traité (traité de Rio et ses retraits, Japon, Corée du Sud, ANZUS, OTASE, pacte de Bagdad et CENTO). Les tables de `docs/maquettes/ecran-principal.html` sont un brouillon à vérifier, pas une source.
- [ ] **Étape 2 : écrire les noms français** de chaque `cid` présent après 1945, avec les noms d'époque (Haute-Volta, Dahomey, Zaïre, Ceylan, Rhodésie, etc.).
- [ ] **Étape 3 : vérifier** — `npm run contenu` : zéro erreur et aucun avertissement de `cid` inconnu. Puis, dans l'appli, contrôler 1950, 1962, 1975, 1989, 1992, 2004 et 2024 à l'œil, avec les sources sous la main.
- [ ] **Étape 4 : commit.**

### Task 11: Les douze événements de la guerre froide

**Fichiers :**
- Créer, dans `contenu/evenements/` : `yalta.md`, `hiroshima-nagasaki.md`, `blocus-de-berlin.md`, `republique-populaire-de-chine.md`, `guerre-de-coree.md`, `mur-de-berlin.md`, `crise-de-cuba.md`, `guerre-du-vietnam.md`, `printemps-de-prague.md`, `invasion-de-l-afghanistan.md`, `chute-du-mur.md`, `fin-de-l-urss.md`

- [ ] **Étape 1 : écrire les six premiers** (de Yalta à la guerre de Corée). Partir du brouillon de `docs/maquettes/ecran-fil-v2.html`, puis vérifier chaque date et chaque chiffre dans au moins une source de référence (encyclopédie, institution, ouvrage), avec Wikipédia en appui. Citer les sources dans `sources`. Remplir `pays` avec des `cid`. Ajouter les arcs du blocus de Berlin. Viser 120 à 200 mots, au ton de la spec §5.1.
- [ ] **Étape 2 : vérifier** — `npm run contenu` : zéro erreur, aucun avertissement de longueur. Commit.
- [ ] **Étape 3 : écrire les six suivants** (du mur de Berlin à la fin de l'URSS) de la même façon. Ajouter les arcs de Cuba et de l'Afghanistan, et `focus: 1965` pour le Vietnam.
- [ ] **Étape 4 : vérifier** comme à l'étape 2. Commit.

### Task 12: Le fil « Guerre froide » et une zone détaillée

**Fichiers :**
- Créer : `contenu/fils/guerre-froide.md`, et `contenu/zones/berlin-secteurs.geojson` si l'on trouve un tracé fiable
- Modifier : `contenu/evenements/blocus-de-berlin.md`, `mur-de-berlin.md` et `chute-du-mur.md` (champ `zone`), si la zone existe

- [ ] **Étape 1 : écrire le fil**, avec `statut: brouillon`. Il contient la vue d'ensemble (environ 100 mots), les douze étapes dans l'ordre du récit (celui de la maquette v2), onze liaisons « Et ensuite ? », cinq « À retenir », deux à quatre « Ce qu'il en reste » et trois « Teste-toi ». Partir du brouillon de la maquette v2 et vérifier chaque fait dans une source citée.
- [ ] **Étape 2 : chercher un tracé des quatre secteurs de Berlin** (1945-1990), de source et de licence connues. Si on en trouve un, créer la zone et la relier aux trois événements. Sinon, le noter dans `CLAUDE.md` pour plus tard.
- [ ] **Étape 3 : vérifier** — `npm run contenu` : zéro erreur. Puis parcourir le fil dans l'appli, de la vue d'ensemble au bilan. Commit.

### Task 13: Vérification finale et relecture par l'auteur (point d'arrêt)

- [ ] **Étape 1 :** `npm test`, attendu : tous les tests passent. `npm run build`, attendu : un `dist/` sans erreur.
- [ ] **Étape 2 : servir le site construit** (`npx vite preview`) et refaire, à 1 280 px puis à 800 px, les trois usages de la spec §4, et les cinq points de vigilance en conditions réelles.
- [ ] **Étape 3 : demander à l'auteur de relire le fil « Guerre froide »** et attendre son retour. Corriger ce qu'il signale.
- [ ] **Étape 4 : après son accord, passer le fil en `statut: valide`**, `npm run contenu` (zéro erreur, zéro avertissement), puis commit : « Fil Guerre froide validé par l'auteur ».
