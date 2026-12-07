// Harbor Lights Derby — configuration: pitch, teams, match rules.
// All art, names and sounds in this game are original.
export const VIEW_W = 1280;
export const VIEW_H = 720;

// Playable pitch area inside the canvas (stands and HUD sit outside it).
export const PITCH = {
  x: 70, y: 96, w: 1140, h: 528,
  goalDepth: 34, goalWidth: 168,
  lineColor: 'rgba(255,255,255,0.85)',
};

export const MATCH_SECONDS = 120; // a 2-minute match; the clock can end it
export const GOAL_CELEBRATION_MS = 2600;

export const TEAMS = {
  home: {
    id: 'home',
    name: 'Ember Foxes',
    short: 'FOX',
    color: '#ff7a1a',      // ember orange
    dark: '#c24e00',
    trim: '#ffd23e',
    attackDir: 1,          // attacks the right-hand goal
  },
  away: {
    id: 'away',
    name: 'Harbor Seals',
    short: 'SEA',
    color: '#19b8a6',      // harbor teal
    dark: '#0a6e63',
    trim: '#bff3ec',
    attackDir: -1,         // attacks the left-hand goal
  },
};

export const FORMATION = {
  // Home-team base spots as fractions of the pitch (x across, y down),
  // for [goalkeeper, defender, midfielder, winger, striker].
  home: [
    [0.05, 0.50],
    [0.28, 0.22],
    [0.30, 0.78],
    [0.52, 0.50],
    [0.62, 0.50],
  ],
  // Away team mirrors the home spots.
  away: [
    [0.95, 0.50],
    [0.72, 0.78],
    [0.70, 0.22],
    [0.48, 0.50],
    [0.38, 0.50],
  ],
};

export const PLAYER_RADIUS = 15;
export const BALL_RADIUS = 8;
export const PLAYER_SPEED = 235;
export const BALL_FRICTION = 0.985; // per physics step at 60 Hz
export const SHOOT_POWER = 640;
export const PASS_POWER = 430;

export const SHOT_SCENES = ['start', 'play', 'goal', 'end'];
