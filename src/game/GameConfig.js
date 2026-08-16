import { Dimensions } from 'react-native';

const { width: SW, height: SH } = Dimensions.get('window');

export { SW, SH };

// Maze grid
export const MAZE_COLS = 9;
export const MAZE_ROWS = 7;

// Screen layout heights
export const HUD_H     = 62;
export const NET_H     = 22;
export const BTN_H     = 56;   // shot buttons row
export const PAD_H     = 132;  // d-pad row
export const CONTROLS_H = BTN_H + PAD_H;

// Available height for the two maze halves
const COURT_H = SH - HUD_H - NET_H - CONTROLS_H;
export const HALF_H = Math.floor(COURT_H / 2);

// Cell size: fit both width and height
const byW = Math.floor(SW / MAZE_COLS);
const byH = Math.floor(HALF_H / MAZE_ROWS);
export const CS  = Math.min(byW, byH);          // cell size
export const WW  = Math.max(2, Math.floor(CS / 7)); // wall width

export const MAZE_W = CS * MAZE_COLS;
export const MAZE_H = CS * MAZE_ROWS;
export const MAZE_X = (SW - MAZE_W) / 2;

// Absolute Y origin of each half on screen
export const OPP_Y    = HUD_H;
export const PLAYER_Y = HUD_H + MAZE_H + NET_H;

// Ball radius
export const BALL_R = Math.max(7, Math.round(CS * 0.22));

// Default configurable parameters
export const DEFAULT_CONFIG = {
  playerSpeed:   180,       // ms per cell move
  ballTravelMs:  1400,      // ms for ball to cross the full court
  cameraAngle:   0,         // rotateX degrees (0 = flat top-down)
  mazeDifficulty: 'medium', // 'easy' | 'medium' | 'hard'
  oppDifficulty:  'medium', // separate difficulty for opponent's maze & AI speed
  numTraps:      0,         // traps per maze (à venir)
  numBonus:      0,         // bonus per maze (à venir)
  matchType:     '1set',    // '1game' | '3games' | '1set'
};

export const DIFFICULTY_LABELS = { easy: 'Facile', medium: 'Moyen', hard: 'Difficile' };
export const MATCH_TYPE_LABELS  = { '1game': '1 Jeu', '3games': '3 Jeux', '1set': '1 Set' };
