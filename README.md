# Open Paris 3D

Paris en 3D dans le navigateur, construit à partir de données ouvertes : rues, immeubles, monuments, parcs, ponts, Seine et relief.

![Aperçu](docs/apercu.png)

![Arc de Triomphe, Notre-Dame, Sacré-Cœur, parc Monceau](docs/monuments.png)

## Lancer

Pas de build ni de dépendances à installer. Il faut un serveur HTTP et une connexion (three.js vient de jsDelivr, la police de Google Fonts).

```sh
python3 -m http.server
```

Puis ouvrir <http://localhost:8000>.

| Commande | Effet |
|---|---|
| Glisser | Regarder autour |
| ZQSD (WASD) ou flèches | Avancer, se déplacer (Maj : vite) |
| Espace / C | Monter / descendre |
| Molette | Changer d'altitude |

Les menus permettent de sauter à un lieu et de choisir l'heure.

## Ce qu'il y a dedans

| Dossier | Contenu |
|---|---|
| `js/main.js` | L'explorateur : chargement et caméra libre |
| `js/world.js`, `js/city.js`, `js/paris.js` | Sol, eau, ciel, immeubles, chargement de la ville au fur et à mesure |
| `js/monuments*.js`, `eglises.js`, `eiffel.js`, `statues.js` | Monuments |
| `js/parcs.js`, `ponts.js`, `rivoli.js`, `troca.js` | Parcs, ponts, arcades de Rivoli, Trocadéro |
| `data/` | La ville préparée (environ 100 Mo) |
| `tools/` | Les scripts qui fabriquent `data/` |

Repères : la carte est en mètres, x vers l'est, `z = -nord`.

## Régénérer les données

Les scripts sont dans `tools/` : voir l'en-tête de `fetch.py`, `paris.sh` et `paris_pack.py`. Ils demandent Python (numpy, scipy, shapely, pyarrow, pandas, networkx, Pillow, OpenCV) et plusieurs sources à télécharger.

Ils ont été repris d'un projet plus large et **n'ont pas été relancés depuis cette extraction**.

## Limites

- Les façades sont générées à partir de la hauteur, de l'époque et de matériaux : elles ne reproduisent pas chaque immeuble.
- Les monuments sont modélisés à la main dans le code, avec un niveau de détail variable.
- Pas de circulation, de piétons ni de collisions : c'est une carte à explorer.

## La suite

L'idée : que chacun puisse compléter sa rue (matériau, type de toit, balcons, porte, commerce) et voir la façade se reconstruire. Ce n'est pas encore fait. Voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Licences et crédits

- **Code** : MIT ([LICENSE](LICENSE)).
- **Données** : ODbL et licences ouvertes, détail dans [data/LICENSE.md](data/LICENSE.md).
- Les noms de commerces viennent de données publiques ; les marques appartiennent à leurs propriétaires.
