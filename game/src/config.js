// Pasar Malam Cup — pitch, teams and match constants.
// Everything the world, renderer and shots agree on lives here.

const PM_CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 800,
  topBarHeight: 72,
  crowdStripTop: 76,
  crowdStripHeight: 26,
  crowdStripBottom: 770,
  // The pitch rectangle (goals sit on its left and right edges).
  pitch: { x: 48, y: 104, w: 1184, h: 664 },
  goalMouthHalf: 55,
  goalDepth: 20,
  postRadius: 5,
  matchSeconds: 120,
  playerRadius: 13,
  ballRadius: 9,
  controlRadius: 17,
  walkSpeed: 2.7,
  sprintSpeed: 4.1,
  staminaDrain: 34,
  staminaRegen: 20,
  passSpeed: 8.5,
  shootSpeed: 13.5,
  tackleFrames: 18,
};

// Formation slots as fractions of pitch width (from the team's own goal)
// and height. Index 0 is the goalkeeper.
const PM_FORMATION = [
  { x: 0.045, y: 0.5, number: 1, role: 'GK' },
  { x: 0.22, y: 0.27, number: 2, role: 'DF' },
  { x: 0.22, y: 0.73, number: 3, role: 'DF' },
  { x: 0.45, y: 0.5, number: 4, role: 'MF' },
  { x: 0.68, y: 0.5, number: 5, role: 'FW' },
];

const PM_TEAMS = {
  red: {
    name: 'MERAH',
    short: 'MERAH',
    shirt: '#e63946',
    trim: '#ffffff',
    attacks: 1, // attacks the right-hand goal
  },
  blue: {
    name: 'BIRU',
    short: 'BIRU',
    shirt: '#2a7fff',
    trim: '#ffffff',
    attacks: -1, // attacks the left-hand goal
  },
};

// Tiny deterministic RNG so staged screenshots render the same crowd twice.
function pmMulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
