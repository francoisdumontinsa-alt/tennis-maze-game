# Tennis Maze Game — Guide de développement

## Contexte
Jeu React Native/Expo PWA. Deux labyrinthes séparés par un filet, joueur vs IA, scoring tennis complet.

## Récupération sur un nouvel ordinateur

```bash
git clone https://github.com/francoisdumontinsa-alt/tennis-maze-game.git
cd tennis-maze-game
npm install
npx expo start --web        # développement local
```

Pour déployer sur Netlify :
```bash
npx expo export --platform web
npx netlify-cli deploy --prod --dir dist
```

Le site est sur : https://astounding-bombolone-c3b9af.netlify.app

## Architecture

```
src/
  game/
    GameConfig.js     — constantes layout, tailles cellules, dimensions
    MazeGenerator.js  — DFS maze, BFS pathfinding, cellDist
    TennisScore.js    — scoring tennis (points/jeux/sets)
  screens/
    HomeScreen.js     — sélection mode de jeu, lancement
    AdminScreen.js    — panneau admin (sliders vitesse, difficulté)
    GameScreen.js     — écran de jeu principal
    MatchOverScreen.js — fin de match
```

## Règles importantes

### Labyrinthes
- Générés UNE SEULE FOIS au lancement — jamais régénérés entre les points
- `useState(() => generateMaze(...))` — initializer function garantit une seule génération

### Rally continu
- Pas de phase `await_hit` : la balle rebondit automatiquement à chaque arrivée
- `queuedShotRef` stocke le dernier coup choisi (FOND/FILET), appliqué à l'arrivée automatique
- `handleBtn(shotType)` : si service → sert, sinon → met en file

### Visuels style Maze Runner
- `stoneCanvas(brightness)` — pierres 64×64px avec dégradés
- `grassCanvas()` — herbe 32×32px avec patchs et brins
- Grille visuelle (2*ROWS+1)×(2*COLS+1) : `vr%2===0` → mur horizontal, `vc%2===0` → mur vertical
- `WW` = épaisseur mur, `CORRIDOR` = largeur couloir (= CS - WW)

### Score
- `scoreRef` (useRef) dans les callbacks pour éviter les stale closures
- `scorePoint(score, 'p'|'o')` — retourne `{score, gameWon, matchWon}`

## Constantes clés (GameConfig.js)
- `CS` = taille d'une cellule (≈ 41px sur 390px wide)
- `WW` = épaisseur mur (≈ 7px)
- `CORRIDOR` = CS - WW (≈ 34px)
- `MAZE_W` = MAZE_COLS * CS + WW
- `MAZE_H` = MAZE_ROWS * CS + WW
- `OPP_Y` = HUD_H (côté adversaire)
- `PLAYER_Y` = HUD_H + MAZE_H + NET_H (côté joueur)

## Commandes utiles
```bash
npm start          # expo start
npm run web        # expo start --web
npx expo export --platform web && npx netlify-cli deploy --prod --dir dist
```
