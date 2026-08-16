import { Dimensions } from 'react-native';

const { width: SW, height: SH } = Dimensions.get('window');
export { SW, SH };

// Maze grid
export const MAZE_COLS = 9;
export const MAZE_ROWS = 7;

// Screen layout heights — calqués sur Maze Runner
export const HUD_H      = 62;
export const NET_H      = 22;
export const BTN_H      = 54;
export const PAD_H      = 128;
export const CONTROLS_H = BTN_H + PAD_H;   // 182

// Available height for one maze half
const COURT_H = SH - HUD_H - NET_H - CONTROLS_H;  // 844-62-22-182 = 578
export const HALF_H = Math.floor(COURT_H / 2);      // 289

// Cell size — identique à Maze Runner: corridor + wall
// Fit both width constraint (9 cols) and height constraint (7 rows)
const byW = Math.floor(SW / MAZE_COLS);              // floor(390/9) = 43
const byH = Math.floor(HALF_H / MAZE_ROWS);          // floor(289/7) = 41
export const CS       = Math.min(byW, byH);          // 41
export const WW       = Math.max(4, Math.floor(CS / 6)); // wall width ≈ 7
export const CORRIDOR = CS - WW;                     // corridor width

// Maze pixel dimensions (visual grid includes one extra WW on the far edge)
export const MAZE_W  = MAZE_COLS * CS + WW;          // 9*41+7 = 376
export const MAZE_H  = MAZE_ROWS * CS + WW;          // 7*41+7 = 294
export const MAZE_X  = Math.floor((SW - MAZE_W) / 2); // ~7px

// Absolute Y of each half on screen
export const OPP_Y    = HUD_H;                       // 62
export const PLAYER_Y = HUD_H + MAZE_H + NET_H;      // 62+294+22 = 378

// Ball radius
export const BALL_R = Math.max(7, Math.round(CS * 0.22));

// Default configurable parameters
export const DEFAULT_CONFIG = {
  playerSpeed:    160,       // ms per cell move
  ballTravelMs:   1400,      // ms for ball to cross the full court
  cameraAngle:    0,         // rotateX degrees (0 = flat top-down)
  mazeDifficulty: 'medium',  // 'easy' | 'medium' | 'hard'
  oppDifficulty:  'medium',
  numTraps:       0,
  numBonus:       0,
  matchType:      '1set',    // '1game' | '3games' | '1set'
};

export const MATCH_TYPE_LABELS  = { '1game': '1 Jeu', '3games': '3 Jeux', '1set': '1 Set' };
