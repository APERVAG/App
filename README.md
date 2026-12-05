# Entraîneur de verbes russes 🇷🇺 (UI en français)

Application mobile-first, 100 % originale, pour s'entraîner à conjuguer les verbes russes au présent, avec les traductions en français.

## Fonctionnalités

- 50 verbes russes courants (niveaux A1 / A2) avec traduction française et conjugaison complète au présent (я, ты, он/она, мы, вы, они)
- 3 modes d'exercice, 10 questions par session :
  - **Conjugaison — QCM** : choisir la bonne forme parmi 4 propositions
  - **Conjugaison — saisie** : taper la forme soi-même (tolérance à la casse, aux espaces et à ё/е)
  - **Traduction FR → RU** : retrouver l'infinitif russe d'une traduction française
  - **Traduction RU → FR** : traduire le verbe russe affiché en français
- Score, série de bonnes réponses (🔥), barre de progression
- Records enregistrés localement (localStorage) par mode et par niveau
- Écran d'accueil listant tous les verbes avec leur traduction

## Lancer l'application

Ouvrir `index.html` directement dans un navigateur, ou servir le dossier :

```
cd russian-verb-trainer
python3 -m http.server 8000
```

puis ouvrir http://localhost:8000 sur téléphone ou ordinateur.

## Tests

```
node tests/run-tests.js
```

Vérifie l'intégrité des données (50 verbes, 6 formes chacun, conjugaisons de référence exactes) et la logique des exercices (génération de questions, distracteurs uniques, scoring).

## Structure

```
index.html      interface (français)
styles.css      mise en page mobile-first
js/verbs.js     données : pronoms + 50 verbes (infinitif, traduction FR, niveau, présent)
js/core.js      logique pure (compatible navigateur et Node)
js/app.js       câblage de l'interface
tests/run-tests.js  tests unitaires sans dépendance
```

## Installer sur Android (PWA)

L'app est une Progressive Web App (manifeste + service worker : elle fonctionne aussi hors-ligne).

1. Servir le dossier en HTTPS (ex. GitHub Pages après livraison sur GitHub, ou `python3 -m http.server` en local pour tester — localhost est accepté comme contexte sécurisé).
2. Ouvrir l'URL dans Chrome sur le téléphone.
3. Menu ⋮ → **« Ajouter à l'écran d'accueil »** (ou « Installer l'application ») : l'app s'installe avec son icône, comme une vraie appli.

## Publication sur le Play Store

Pour la publier comme application Android native, on emballe la PWA via une Trusted Web Activity ou Capacitor, sans réécrire la logique.
