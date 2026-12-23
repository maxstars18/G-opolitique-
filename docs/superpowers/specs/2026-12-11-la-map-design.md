# la map : conception du fond de carte et de l'interface

Date : 2026-12-11. Complète la conception d'origine (`2026-12-10-globe-frise-geopolitique-design.md`), qui reste la référence pour le thème géopolitique, les fiches et les fils.

## Ce que l'auteur a demandé (2026-12-11)

Après avoir vu la première version :
- « trop jeu vidéo, trop enfantin, trop schématisé » : vouloir « quelque chose de plus professionnel, de plus clair » ; schématisé, mais moins ;
- deux vues, le globe (vue de base) et un planisphère, avec un onglet pour passer de l'une à l'autre ; garder le globe qui s'aplatit quand on zoome ;
- un outil pour « bosser la géographie », la géopolitique, l'histoire : montagnes, fleuves, États des États-Unis quand on zoome, « des petits détails » ; « pour l'instant, ne te concentre pas sur les faits historiques » ;
- une ergonomie d'outil de tous les jours : « mon propre planisphère, ma propre sphère du monde, sur laquelle je peux mettre plein de choses » ;
- marcher sur ordinateur et surtout sur téléphone, accessible de partout sans passer par Claude ;
- le nom : « la map » ;
- pousser sur `main` maintenant et à la fin du travail.

## Ce qui a été fait, et les choix de Claude

1. **Un atlas clair.** Papier, océan bleu pâle, pays de l'époque en six couleurs politiques douces (deux voisins n'ont jamais la même, calcul « non adjacent » de mapshaper), relief ombré en surimpression, lacs et fleuves bleus, côtes fines, noms en typographie de carte (Noto Sans, italique pour l'eau et le relief, capitales espacées pour les pays et les chaînes). Les couleurs des camps de la guerre froide deviennent un thème qu'on choisit (« Couleur des pays » : carte politique, camps, sans couleur).
2. **Deux vues.** Bouton « Globe / Planisphère » ; le planisphère est en Mercator (seule projection plane de MapLibre). Le choix est gardé d'une visite à l'autre.
3. **Ce qui s'affiche, et à partir de quel zoom** (pour ne jamais surcharger) :
   - relief ombré : toujours (tuiles Natural Earth 1:10m, zooms 0 à 6, transparentes sur la mer et les plaines ; le 2026-12-11, l'auteur a demandé des montagnes « plus précises » et « moins floues » : la source au 1:50m, qui s'arrêtait au zoom 5, a été remplacée) ;
   - fleuves et lacs : toujours ; petits fleuves et noms des fleuves au zoom moyen ;
   - noms des grandes chaînes (Alpes, Himalaya, Andes…) assez tôt, les autres reliefs et déserts ensuite, les sommets (▲ avec l'altitude) seulement de près ;
   - océans, puis mers, puis golfes et détroits ;
   - villes par importance (les plus grandes, puis capitales et grandes villes, puis les autres) ;
   - États et provinces de neuf grands pays (États-Unis, Canada, Brésil, Russie, Chine, Inde, Indonésie, Afrique du Sud, Australie : ce que Natural Earth donne au 1:50m) dès qu'on zoome sur une région ;
   - frontières d'aujourd'hui en pointillé : couche éteinte par défaut ;
   - événements et fils : thème éteint par défaut, qu'on allume dans « Couches » ou en ouvrant un fil.
   Pas de zoom au-delà de 7 : les données au 1:50 millions deviendraient grossières.
4. **Panneau « Couches »** : couleur des pays, fond (relief), repères (fleuves et lacs, montagnes, mers, villes, États, frontières d'aujourd'hui), thèmes (événements et fils, liste des fils), sources. Les réglages sont gardés dans le navigateur.
5. **Recherche** : pays (noms d'époque compris), villes, fleuves, lacs, montagnes, sommets, mers, États et provinces, événements ; la carte vole jusqu'au lieu.
6. **Téléphone** : carte plein écran, en-tête compacte (loupe, Globe/Plan, couches), panneaux qui remontent du bas, fiche d'un pays au toucher, frise en bas, installable sur l'écran d'accueil (manifeste et icônes).
7. **Aucun service extérieur** : données, tuiles du relief et polices sont servies par le site ; adresses relatives, pour un hébergement en sous-dossier.
8. **Mise en ligne** : GitHub Actions publie sur GitHub Pages à chaque envoi sur `main`, mais le dépôt est privé (gratuit seulement en public) : la publication attend une décision de l'auteur.

## Refonte visuelle (2026-12-23)

L'auteur a demandé « une réelle augmentation de tous les aspects visuels », en laissant Claude libre de ses choix. Ce qui a changé :

- **Mer et côtes** : fonds marins ombrés (profondeurs réelles), côtes au 1:10 millions découpées par la mer, posée par-dessus les pays.
- **Pays** : bande de couleur le long des frontières, vers l'intérieur, comme dans les atlas imprimés ; noms en Source Serif.
- **Globe** : ombre et halo qui donnent le volume ; les noms s'effacent au bord ; méridiens, tropiques et équateur.
- **Carte physique** : un nouveau fond, avec altitudes et profondeurs et son échelle.
- **Changements de l'année** (`src/monde/changements.js`) : sous l'année, la fin d'une dépendance, les apparitions, les disparitions et les frontières modifiées ; les pays touchés sont cernés de rouge brique. On compare les géométries et les statuts, car CShapes ouvre aussi un nouveau tracé pour un simple changement de capitale (Brésil, 1960).
- **Frise** : une barre par année où la carte change, sa hauteur suit le nombre de changements.
- **Interface** : fonds de carte choisis sur vignettes, ressources sur pastilles, recherche avec sa propre liste ; la carte se recentre dans la partie que les panneaux laissent libre.

Cette section l'emporte sur ce qui précède en cas de différence.

## Laissé pour plus tard

- Les données plus fines (Natural Earth 1:10m) pour zoomer davantage, au prix d'un site plus lourd sur téléphone.
- Une projection plane plus juste que Mercator (Robinson, Equal Earth) : MapLibre ne la propose pas.
- Le mode hors ligne (service worker).
- D'autres thèmes : climats, langues, religions, empires, organisations internationales…
- La zone des secteurs de Berlin (voir CLAUDE.md).
