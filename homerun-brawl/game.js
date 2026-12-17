/**
 * MAGIC SLUGGER BRAWL // 魔球全壘打大亂鬥
 * 16-bit Fine Pixel Art + Animal Interference + High-Difficulty Boss Brawl
 */

const W = 900;
const H = 540;
const MAX_PITCHES = 20;

const PITCHERS = [
  { level: 1, name: '火球王',     color: '#ff3b5c', light: '#ff7a90', dark: '#9e1932', trim: '#ffd500', hp: 135, speedMult: 1.00, num: '18' },
  { level: 2, name: '雷電魔投',   color: '#00b8ff', light: '#6ee0ff', dark: '#006299', trim: '#fff36b', hp: 155, speedMult: 1.08, num: '44' },
  { level: 3, name: '幻影忍投',   color: '#a84dff', light: '#d69eff', dark: '#54188a', trim: '#2eff7b', hp: 180, speedMult: 1.16, num: '77' },
  { level: 4, name: '黃金聖投',   color: '#ff8c1a', light: '#ffd166', dark: '#9a4a00', trim: '#ffffff', hp: 205, speedMult: 1.24, num: '88' },
  { level: 5, name: '彩虹大魔王', color: '#2b1b4d', light: '#573b94', dark: '#110824', trim: '#ff3b82', hp: 240, speedMult: 1.34, num: '99' }
];

const MAGIC_PITCHES = [
  { id: 'fastball', name: '🔥 火焰直球',     color: '#ff4d2e', trail: '#ffd500', dur: 0.78 },
  { id: 'zigzag',   name: '⚡ 閃電蛇球',     color: '#00e5ff', trail: '#fff36b', dur: 0.96 },
  { id: 'vanish',   name: '👻 消失魔球',     color: '#c04dff', trail: '#f0abfc', dur: 0.94 },
  { id: 'spiral',   name: '🌀 龍捲螺旋球',   color: '#2eff7b', trail: '#00e5ff', dur: 1.02 },
  { id: 'split',    name: '👯 分身魔球',     color: '#ff3b82', trail: '#ffd500', dur: 0.95 },
  { id: 'rainbow',  name: '🌈 彩虹隕石曲球', color: '#ffd500', trail: '#ff3b82', dur: 1.06 }
];

const RAINBOW = ['#ff3b5c', '#ff8c1a', '#ffd500', '#2eff7b', '#00e5ff', '#4d7cff', '#d946ef'];

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const overlay = document.getElementById('overlay');
const overlayBadge = document.getElementById('overlay-badge');
const overlayTitle = document.getElementById('overlay-title');
const overlayDesc = document.getElementById('overlay-desc');
const overlaySummary = document.getElementById('overlay-summary');
const scoreboardPanel = document.getElementById('scoreboard-panel');
const controlsGrid = document.getElementById('controls-grid');
const btnStart = document.getElementById('btn-start');
const btnRestart = document.getElementById('btn-restart');
const btnHelp = document.getElementById('btn-help');
const btnSound = document.getElementById('btn-sound');

const hudScore = document.getElementById('hud-score');
const hudHr = document.getElementById('hud-hr');
const hudCombo = document.getElementById('hud-combo');
const hudPitches = document.getElementById('hud-pitches');
const hudPitcher = document.getElementById('hud-pitcher');
const hudMode = document.getElementById('hud-mode');
const hudModePill = document.getElementById('hud-mode-pill');
const baseballBar = document.getElementById('baseball-bar');
const brawlBar = document.getElementById('brawl-bar');

const audio = new BrawlAudio();
const keys = {};

const state = {
  screen: 'menu',
  score: 0,
  highScore: Number(localStorage.getItem('slugger_brawl_best') || 0),
  homeRuns: 0,
  hitsCount: 0,
  strikeoutsCount: 0,
  hbpCount: 0,
  blockerWhacks: 0,
  maxHrDist: 0,
  pitchesThrown: 0,
  pitchLog: [],
  combo: 1,
  strikes: 0,
  outs: 0,
  koCount: 0,
  pitcherIdx: 0,
  tauntArmed: false,
  pitcherAngryTimer: 0,

  // Baseball state
  batterX: 358,
  batterKnockVx: 0,
  aimY: 412,
  swingTimer: 0,
  swingDuration: 0.24,
  swingChecked: false,
  windupTimer: 0.85,
  pitchCooldown: 0.7,
  pitch: null,
  hitBall: null,
  blocker: null,
  blockerAfterimages: [],
  blockerSpawnTimer: 3.0,
  animals: [],
  animalSpawnTimer: 2.2,
  bannerText: '',
  bannerColor: '#ffd500',
  bannerTimer: 0,

  // Effects
  transitionTimer: 0,
  shakeTimer: 0,
  shakeIntensity: 0,
  hitstopTimer: 0,
  flashAlpha: 0,
  flashColor: '#ffffff',
  particles: [],
  popups: [],

  // Brawl state
  brawlTimer: 45,
  brawlCombo: 0,
  brawlResultMsg: '',
  brawlWon: false,
  assistAvailable: true,
  assistUnit: null,
  pickupSpawnTimer: 5.5,
  pickups: [],
  afterimages: [],
  player: null,
  boss: null,
  projectiles: [],
  lastTapDir: 0,
  lastTapTime: 0,

  lastTime: 0
};

// ---------- 16-bit Fine Pixel Art Engine ----------

function pxRect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/**
 * Draw a bitmap matrix sprite with crisp pixel scale `p`
 * `rows`: array of strings where '.' is transparent
 */
function drawBitmap(rows, map, ox, oy, p = 2, flipX = false) {
  const cols = rows[0].length;
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < cols; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      const color = map[ch];
      if (!color) continue;
      const drawC = flipX ? (cols - 1 - c) : c;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(ox + drawC * p), Math.round(oy + r * p), p, p);
    }
  }
}

// Fine Pixel Bitmaps for Interfering Animals (16x14 grid @ p=2 -> 32x28)
const ANIMAL_SPRITES = {
  squirrel: {
    frames: [
      [
        '....kkk.........',
        '...kOOOk..kkk...',
        '..kOoooOk.kOOk..',
        '..kOwBok.kObbOk.',
        '...kOOkk.kObbOk.',
        '....kOOkkObbbOk.',
        '...kOoooObbbbOk.',
        '..kOowwObbbbOk..',
        '..kOoooObbbOk...',
        '...kOOkkkkkk....',
        '...kOk..kOk.....',
        '..kkOk.kkOk.....'
      ],
      [
        '...kkk..........',
        '..kOOOk...kkk...',
        '.kOoooOk..kOOk..',
        '.kOwBok..kObbOk.',
        '..kOOkk..kObbOk.',
        '...kOOkkkObbbOk.',
        '..kOoooObbbbOk..',
        '..kOowwObbbOk...',
        '...kOOkkkkkk....',
        '....kOk..kOk....',
        '....kkOk..kkOk..',
        '................'
      ]
    ],
    map: { k: '#140a26', O: '#d97706', o: '#f59e0b', b: '#92400e', w: '#fef3c7', B: '#140a26' }
  },
  pigeon: {
    frames: [
      [
        '.....kkkk.......',
        '....kWWWWk......',
        '...kWGGGGWk.....',
        '..kGGGGGGGGk....',
        '.kGGkBGGGGGkk...',
        'kYYkGGGGGGGGWk..',
        '.kk.kGGGPPGGWk..',
        '....kGGGGGGWk...',
        '.....kGGGGWk....',
        '......kWWkk.....',
        '.....kY..kY.....',
        '................'
      ],
      [
        '......kkk.......',
        '.....kWWGk......',
        '...kkGGGGk......',
        '..kGGkBGGGk.....',
        '.kYYkGGGGGkk....',
        '..kk.kGGGPPGk...',
        '.....kGGGGWWk...',
        '....kGGGWWk.....',
        '...kGWWkk.......',
        '....kk.kY.......',
        '.......kY.......',
        '................'
      ]
    ],
    map: { k: '#140a26', W: '#f1f5f9', G: '#94a3b8', P: '#a855f7', Y: '#fbbf24', B: '#0f172a' }
  },
  cat: {
    frames: [
      [
        '..kk....kk......',
        '.kOOk..kOOk.....',
        '.kOpOkkOpOk.....',
        '.kOOOOOOOOOk....',
        '.kOwBkOOwBkOk...',
        '.kOOOpOOOOOOk...',
        '..kOOOOOOOOOk...',
        '..kOwwOOOOOOk.kk',
        '..kOwwOOOOOOkOk.',
        '...kOOOOOOOOkOk.',
        '...kOk.kOk..kk..',
        '..kkOk.kkOk.....'
      ],
      [
        '..kk....kk......',
        '.kOOk..kOOk.....',
        '.kOpOkkOpOk.....',
        '.kOOOOOOOOOk....',
        '.kOwBkOOwBkOk...',
        '.kOOOpOOOOOOk...',
        '..kOOOOOOOOOk.kk',
        '..kOwwOOOOOOkOk.',
        '...kOOOOOOOOkOk.',
        '....kOk..kOkkk..',
        '...kkOk...kkOk..',
        '................'
      ]
    ],
    map: { k: '#140a26', O: '#fb923c', o: '#fdba74', w: '#fff7ed', p: '#fda4af', B: '#140a26' }
  }
};

/**
 * High-Detail 16-bit Pixel Baseball Character Renderer (fine 2px grid, ~48x78 at u=2)
 */
function drawFineCharacter(opts) {
  const {
    x, y, facing = 1, u = 2,
    jersey, jerseyLight, jerseyDark, trim, helmet, helmetDark,
    pose = 'idle',
    animPhase = 0,
    hasBat = true,
    isAngry = false,
    isEnraged = false,
    swingAngle = -1.9,
    showSwingingBat = false,
    jerseyNum = '07'
  } = opts;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(facing, 1);

  const ol = '#10061e'; // crisp dark pixel outline
  const hurt = pose === 'hurt';
  const skin = hurt ? '#ffffff' : '#ffcca6';
  const skinShade = hurt ? '#ffd500' : '#de9768';
  const pants = hurt ? '#ffffff' : '#f4f6fc';
  const pantsShade = '#aebcd9';

  const isWalking = pose === 'walk';
  const stride = isWalking ? Math.round(Math.sin(animPhase * 16) * 4) * u : 0;
  const bob = (pose === 'idle' || pose === 'windup') ? Math.round(Math.sin(animPhase * 6) * 1) * u : 0;
  const jitter = hurt ? (Math.random() - 0.5) * 6 : 0;
  ctx.translate(jitter, 0);

  // Enraged Aura
  if (isEnraged) {
    const auraCol = Math.floor(animPhase * 15) % 2 === 0 ? 'rgba(255, 59, 92, 0.36)' : 'rgba(255, 213, 0, 0.28)';
    pxRect(-15 * u, -44 * u, 30 * u, 44 * u, auraCol);
  }

  // Pixel Oval Shadow
  pxRect(-12 * u, -2 * u, 24 * u, 3 * u, 'rgba(0,0,0,0.42)');
  pxRect(-9 * u, -3 * u, 18 * u, 1 * u, 'rgba(0,0,0,0.28)');

  // --- LEGS, SOCKS & LACED CLEATS ---
  const lx = -7 * u + stride * 0.5;
  const rx = 2 * u - stride * 0.5;

  // Back Leg
  pxRect(lx - u, -16 * u, 7 * u, 15 * u, ol);
  pxRect(lx, -15 * u, 5 * u, 8 * u, pants);
  pxRect(lx, -15 * u, 2 * u, 8 * u, pantsShade);
  pxRect(lx, -7 * u, 5 * u, 4 * u, jerseyDark); // baseball sock
  pxRect(lx, -6 * u, 5 * u, 1 * u, trim); // sock stripe
  pxRect(lx - u, -3 * u, 7 * u, 2 * u, ol);
  pxRect(lx, -3 * u, 6 * u, 2 * u, '#1f1638'); // cleat
  pxRect(lx + 1 * u, -3 * u, 3 * u, 1 * u, '#ffffff'); // laces

  // Front Leg (High Kick in light3 / airkick)
  if (pose === 'light3' || pose === 'airkick') {
    pxRect(3 * u, -24 * u, 15 * u, 7 * u, ol);
    pxRect(4 * u, -23 * u, 11 * u, 5 * u, pants);
    pxRect(4 * u, -20 * u, 11 * u, 2 * u, pantsShade);
    pxRect(14 * u, -24 * u, 5 * u, 7 * u, '#ffd500');
    pxRect(15 * u, -23 * u, 3 * u, 3 * u, '#ffffff');
  } else {
    pxRect(rx - u, -16 * u, 7 * u, 15 * u, ol);
    pxRect(rx, -15 * u, 5 * u, 8 * u, pants);
    pxRect(rx + 3 * u, -15 * u, 2 * u, 8 * u, pantsShade);
    pxRect(rx, -7 * u, 5 * u, 4 * u, jerseyDark);
    pxRect(rx, -6 * u, 5 * u, 1 * u, trim);
    pxRect(rx - u, -3 * u, 7 * u, 2 * u, ol);
    pxRect(rx, -3 * u, 7 * u, 2 * u, '#1f1638');
    pxRect(rx + 2 * u, -3 * u, 3 * u, 1 * u, '#ffffff');
  }

  // --- TORSO & JERSEY DETAILS ---
  const ty = -31 * u + bob;
  pxRect(-9 * u, ty - u, 18 * u, 17 * u, ol);
  pxRect(-8 * u, ty, 16 * u, 15 * u, hurt ? '#ffffff' : jersey);
  // 3-tone shading
  pxRect(-8 * u, ty, 3 * u, 15 * u, hurt ? '#ffd500' : jerseyDark);
  pxRect(4 * u, ty, 4 * u, 12 * u, hurt ? '#ffffff' : jerseyLight);
  // Collar & center button placket
  pxRect(-3 * u, ty, 6 * u, 2 * u, trim);
  pxRect(0, ty + 2 * u, 1 * u, 10 * u, jerseyDark);
  // Chest horizontal stripe & belt
  pxRect(-8 * u, ty + 6 * u, 16 * u, 2 * u, trim);
  pxRect(-8 * u, ty + 13 * u, 16 * u, 2 * u, '#180e2e'); // belt
  pxRect(-2 * u, ty + 13 * u, 4 * u, 2 * u, '#ffd500'); // buckle
  // Back/chest pixel number badge
  pxRect(-5 * u, ty + 2 * u, 3 * u, 3 * u, '#ffffff');

  // --- BACK ARM ---
  pxRect(-11 * u, ty + u, 4 * u, 9 * u, ol);
  pxRect(-10 * u, ty + 2 * u, 2 * u, 4 * u, jerseyDark);
  pxRect(-10 * u, ty + 6 * u, 2 * u, 3 * u, skinShade);

  // --- HEAD, EXPRESSIVE FACE & HELMET ---
  const hy = -44 * u + bob;
  // Face outline & jaw
  pxRect(-7 * u, hy + 2 * u, 14 * u, 11 * u, ol);
  pxRect(-6 * u, hy + 3 * u, 12 * u, 9 * u, skin);
  pxRect(-6 * u, hy + 3 * u, 3 * u, 9 * u, skinShade); // cheek shade
  pxRect(-7 * u, hy + 5 * u, 2 * u, 4 * u, skinShade); // ear

  // Helmet / Baseball Cap with curved dome, specular gloss & visor
  pxRect(-8 * u, hy - 3 * u, 16 * u, 7 * u, ol);
  pxRect(-7 * u, hy - 2 * u, 14 * u, 5 * u, helmet);
  pxRect(-7 * u, hy - 2 * u, 4 * u, 5 * u, helmetDark);
  pxRect(-2 * u, hy - 1 * u, 7 * u, 1.5 * u, '#ffffff'); // glossy helmet shine
  pxRect(-2 * u, hy + 1 * u, 4 * u, 2 * u, trim); // cap emblem
  // Earflap & protruding visor
  pxRect(-7 * u, hy + 3 * u, 3 * u, 4 * u, helmetDark);
  pxRect(2 * u, hy + 2 * u, 9 * u, 3 * u, ol);
  pxRect(2 * u, hy + 2.5 * u, 8 * u, 2 * u, helmetDark);
  pxRect(3 * u, hy + 2.5 * u, 6 * u, 1 * u, trim);

  // Detailed Eyes & Mouth
  if (hurt || pose === 'stunned') {
    // X_X eyes
    pxRect(0, hy + 6 * u, 2 * u, 1 * u, ol);
    pxRect(4 * u, hy + 6 * u, 2 * u, 1 * u, ol);
    pxRect(1 * u, hy + 9 * u, 3 * u, 1.5 * u, '#9e1932');
  } else {
    // White sclera + dark pupil + determined brow
    pxRect(-1 * u, hy + 5.5 * u, 3 * u, 2.5 * u, '#ffffff');
    pxRect(0.5 * u, hy + 6 * u, 1.5 * u, 2 * u, ol);
    pxRect(3 * u, hy + 5.5 * u, 3 * u, 2.5 * u, '#ffffff');
    pxRect(4.5 * u, hy + 6 * u, 1.5 * u, 2 * u, ol);
    if (isAngry || pose === 'heavy' || pose === 'special' || pose === 'uppercut') {
      pxRect(-1 * u, hy + 4.5 * u, 3 * u, 1 * u, ol);
      pxRect(3 * u, hy + 4.5 * u, 3 * u, 1 * u, ol);
      pxRect(1 * u, hy + 9.5 * u, 4 * u, 1.5 * u, '#ffffff'); // gritted teeth
    } else {
      pxRect(2 * u, hy + 9.5 * u, 3 * u, 1 * u, '#a85a3a');
    }
  }

  // --- FRONT ARM, BATTING GLOVES & DETAILED BAT ---
  if (pose === 'guard') {
    pxRect(6 * u, ty - 7 * u, 5 * u, 22 * u, ol);
    pxRect(7 * u, ty - 6 * u, 3 * u, 20 * u, '#00e5ff');
    pxRect(7 * u, ty - 6 * u, 1.5 * u, 20 * u, '#ffffff');
    pxRect(5 * u, ty + 4 * u, 4 * u, 4 * u, '#ffd500'); // glove
  } else if (pose === 'light1' || pose === 'light2') {
    const ext = pose === 'light2' ? 18 * u : 14 * u;
    pxRect(3 * u, ty + 3 * u, ext, 5 * u, ol);
    pxRect(4 * u, ty + 4 * u, ext - 4 * u, 3 * u, skin);
    pxRect(ext - 3 * u, ty + 2 * u, 6 * u, 7 * u, ol);
    pxRect(ext - 2 * u, ty + 3 * u, 4 * u, 5 * u, pose === 'light2' ? '#ff3b5c' : '#ffd500');
  } else if (pose === 'heavy' || pose === 'airbat') {
    // Detailed shaded bat smash + crescent slash
    pxRect(4 * u, ty + 3 * u, 26 * u, 5 * u, ol);
    pxRect(5 * u, ty + 4 * u, 8 * u, 3 * u, '#92400e');
    pxRect(13 * u, ty + 3.5 * u, 16 * u, 4 * u, '#ffd500');
    pxRect(14 * u, ty + 3.5 * u, 14 * u, 1.5 * u, '#ffffff');
    ctx.strokeStyle = 'rgba(255, 213, 0, 0.8)';
    ctx.lineWidth = u * 2;
    ctx.beginPath();
    ctx.arc(6 * u, ty + 5 * u, 24 * u, -0.85, 0.35);
    ctx.stroke();
  } else if (pose === 'uppercut') {
    pxRect(5 * u, ty - 22 * u, 6 * u, 25 * u, ol);
    pxRect(6 * u, ty - 21 * u, 4 * u, 23 * u, '#ff4d2e');
    pxRect(7 * u, ty - 21 * u, 2 * u, 23 * u, '#ffd500');
  } else if (pose === 'special') {
    pxRect(4 * u, ty + 2 * u, 22 * u, 7 * u, RAINBOW[Math.floor(animPhase * 20) % RAINBOW.length]);
  } else if (pose === 'dash_attack') {
    pxRect(4 * u, ty + 3 * u, 16 * u, 6 * u, '#ff3b5c');
    pxRect(16 * u, ty + 2 * u, 5 * u, 8 * u, '#ffd500');
  } else if (showSwingingBat && hasBat) {
    ctx.save();
    ctx.translate(4 * u, ty + 5 * u);
    ctx.rotate(swingAngle);
    pxRect(-2 * u, -2.5 * u, 29 * u, 5 * u, ol);
    pxRect(0, -1.5 * u, 10 * u, 3 * u, '#78350f'); // grip
    pxRect(10 * u, -2 * u, 16 * u, 4 * u, '#f59e0b'); // wood barrel
    pxRect(11 * u, -2 * u, 14 * u, 1.5 * u, '#fef08a'); // shine
    ctx.restore();
  } else {
    pxRect(3 * u, ty + 3 * u, 7 * u, 5 * u, ol);
    pxRect(4 * u, ty + 4 * u, 5 * u, 3 * u, trim); // glove
    if (hasBat) {
      pxRect(-9 * u, ty - 14 * u, 4 * u, 18 * u, ol);
      pxRect(-8 * u, ty - 13 * u, 2.5 * u, 16 * u, '#f59e0b');
      pxRect(-8 * u, ty - 13 * u, 1 * u, 10 * u, '#fef08a');
    }
  }

  // Orbiting dizzy pixel stars
  if (pose === 'stunned') {
    for (let i = 0; i < 4; i++) {
      const a = animPhase * 8 + (i * Math.PI) / 2;
      const sx = Math.cos(a) * 10 * u;
      const sy = hy - 5 * u + Math.sin(a) * 3 * u;
      pxRect(sx - u, sy - u, 2 * u, 2 * u, i % 2 === 0 ? '#ffd500' : '#00e5ff');
    }
  }

  ctx.restore();
}

// ---------- General Helpers ----------

function getPitcher() {
  return PITCHERS[Math.min(PITCHERS.length - 1, state.pitcherIdx)];
}

function addShake(intensity, duration) {
  state.shakeIntensity = Math.max(state.shakeIntensity, intensity);
  state.shakeTimer = Math.max(state.shakeTimer, duration);
}

function spawnParticles(x, y, color, count = 12, rainbow = false, speedScale = 1) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (60 + Math.random() * 190) * speedScale;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 40,
      size: 3 + Math.floor(Math.random() * 4),
      color: rainbow ? RAINBOW[Math.floor(Math.random() * RAINBOW.length)] : color,
      life: 0.35 + Math.random() * 0.35,
      maxLife: 0.7
    });
  }
}

function spawnFirework(x, y) {
  spawnParticles(x, y, '#ffd500', 28, true, 1.35);
}

function addPopup(x, y, text, color = '#ffd500', size = 20) {
  state.popups.push({ x, y, text, color, size, life: 1.05 });
}

function showBanner(text, color = '#ffd500', duration = 1.35) {
  state.bannerText = text;
  state.bannerColor = color;
  state.bannerTimer = duration;
}

function formatScore(n) {
  return String(Math.floor(n)).padStart(6, '0');
}

function updateHUD() {
  hudScore.textContent = formatScore(state.score);
  hudHr.textContent = String(state.homeRuns);
  hudCombo.textContent = `x${state.combo}`;
  hudPitches.textContent = `${String(state.pitchesThrown).padStart(2, '0')}/${MAX_PITCHES}`;
  const p = getPitcher();
  hudPitcher.textContent = `Lv.${p.level}/5 ${p.name}`;

  const isBrawl = state.screen === 'brawl' || state.screen === 'transition_brawl' || state.screen === 'brawl_result';
  hudMode.textContent = isBrawl ? '🥊 觸身格鬥!' : '⚾ 打擊模式';
  hudModePill.classList.toggle('brawl-active', isBrawl);
  baseballBar.classList.toggle('hidden', isBrawl);
  brawlBar.classList.toggle('hidden', !isBrawl);
}

// ---------- Game Flow ----------

function resetGame() {
  state.score = 0;
  state.homeRuns = 0;
  state.hitsCount = 0;
  state.strikeoutsCount = 0;
  state.hbpCount = 0;
  state.blockerWhacks = 0;
  state.maxHrDist = 0;
  state.pitchesThrown = 0;
  state.pitchLog = [];
  state.combo = 1;
  state.strikes = 0;
  state.outs = 0;
  state.koCount = 0;
  state.pitcherIdx = 0;
  state.tauntArmed = false;
  state.pitcherAngryTimer = 0;

  state.batterX = 358;
  state.batterKnockVx = 0;
  state.aimY = 412;
  state.swingTimer = 0;
  state.pitch = null;
  state.hitBall = null;
  state.blocker = null;
  state.blockerAfterimages = [];
  state.blockerSpawnTimer = 2.6;
  state.animals = [];
  state.animalSpawnTimer = 2.0;
  state.windupTimer = 0.7;
  state.pitchCooldown = 0.6;
  state.particles = [];
  state.popups = [];
  state.projectiles = [];
  state.pickups = [];
  state.afterimages = [];
  state.assistUnit = null;
  state.bannerTimer = 0;

  updateHUD();
}

function startGame() {
  audio.ensureContext();
  resetGame();
  state.screen = 'baseball';
  overlaySummary.classList.add('hidden');
  scoreboardPanel.classList.add('hidden');
  controlsGrid.classList.remove('hidden');
  overlay.classList.remove('visible');
  showBanner('PLAY BALL! 20球全壘打挑戰開始！', '#2eff7b', 1.3);
  updateHUD();
}

function recordPitchOutcome(tag) {
  if (state.pitchesThrown < MAX_PITCHES) {
    state.pitchesThrown += 1;
    state.pitchLog.push(tag);
  }
  updateHUD();
}

function triggerRoundComplete() {
  state.screen = 'gameover';
  if (state.score > state.highScore) {
    state.highScore = Math.floor(state.score);
    localStorage.setItem('slugger_brawl_best', String(state.highScore));
  }
  audio.playHomeRun();

  let rank = 'C';
  if (state.homeRuns >= 6 || state.score >= 10000) rank = 'S';
  else if (state.homeRuns >= 3 || state.score >= 5000) rank = 'A';
  else if (state.homeRuns >= 1 || state.score >= 2000) rank = 'B';

  const chipsHtml = Array.from({ length: MAX_PITCHES }, (_, idx) => {
    const tag = state.pitchLog[idx] || '-';
    const labelMap = { HR: 'HR', HIT: 'H', FOUL: 'F', K: 'K', BALL: 'B', HBP: '🥊', BLK: '🚧' };
    const cls = ['HR', 'HIT', 'HBP', 'BLK', 'K', 'FOUL', 'BALL'].includes(tag) ? tag : '';
    return `<div class="pitch-chip ${cls}" title="第${idx + 1}球">${idx + 1}:${labelMap[tag] || tag}</div>`;
  }).join('');

  overlayBadge.textContent = 'ROUND COMPLETE!';
  overlayTitle.textContent = '20 球回合結算記分板';
  overlayDesc.innerHTML = '東莞協和陶瓷全壘打大賽本回合結束！查看你的打擊與亂鬥戰績：';
  overlaySummary.classList.add('hidden');
  controlsGrid.classList.add('hidden');
  scoreboardPanel.classList.remove('hidden');
  const fp = getPitcher();
  scoreboardPanel.innerHTML = `
    <div class="sb-header">
      <span class="sb-title">東莞協和陶瓷盃 // 最終投手 Lv.${fp.level}/5 ${fp.name}</span>
      <span class="sb-rank">RANK ${rank}</span>
    </div>
    <div class="sb-grid">
      <div class="sb-cell"><span>總分 SCORE</span><strong>${formatScore(state.score)}</strong></div>
      <div class="sb-cell"><span>最高分 BEST</span><strong>${formatScore(state.highScore)}</strong></div>
      <div class="sb-cell"><span>全壘打 HR</span><strong>${state.homeRuns}</strong></div>
      <div class="sb-cell"><span>最遠全壘打</span><strong>${state.maxHrDist}m</strong></div>
      <div class="sb-cell"><span>安打數</span><strong>${state.hitsCount}</strong></div>
      <div class="sb-cell"><span>三振次數</span><strong>${state.strikeoutsCount}</strong></div>
      <div class="sb-cell"><span>觸身 / K.O.</span><strong>${state.hbpCount} / ${state.koCount}</strong></div>
      <div class="sb-cell"><span>揍飛擋路隊友</span><strong>${state.blockerWhacks}</strong></div>
    </div>
    <div class="sb-log-label">本回合 20 球逐球紀錄（HR全壘打 / H安打 / K好球 / B壞球 / 🥊觸身格鬥 / 🚧擋路）</div>
    <div class="pitch-log">${chipsHtml}</div>
  `;
  btnStart.textContent = '再打一回合 (20球) [ENTER]';
  overlay.classList.add('visible');
  updateHUD();
}

// ---------- Baseball & Animal Interference Logic ----------

function spawnAnimal() {
  const types = ['squirrel', 'pigeon', 'cat'];
  const type = types[Math.floor(Math.random() * types.length)];
  const fromLeft = Math.random() < 0.5;
  let y = 305;
  let speed = 135;
  let call = '吱吱!';

  if (type === 'pigeon') {
    y = 330 + Math.random() * 65;
    speed = 165;
    call = '咕咕!';
  } else if (type === 'cat') {
    y = 385 + Math.random() * 45;
    speed = 120;
    call = '喵嗚!';
  } else {
    y = 285 + Math.random() * 65;
    speed = 155;
  }

  state.animals.push({
    type,
    x: fromLeft ? 210 : 690,
    y,
    vx: fromLeft ? speed : -speed,
    facing: fromLeft ? 1 : -1,
    call,
    interfered: false,
    life: 4.5
  });
}

function triggerTaunt() {
  if (state.screen !== 'baseball') return;
  if (!state.tauntArmed) {
    state.tauntArmed = true;
    state.pitcherAngryTimer = 2.2;
    audio.playTaunt();
    addPopup(state.batterX, 320, '🤬 放馬過來！', '#ff3b82', 18);
    showBanner('挑釁成功！投手暴怒內角球預備！', '#ff3b82', 1.2);
  }
}

function triggerSwing() {
  if (state.screen !== 'baseball' || state.swingTimer > 0) return;
  state.swingTimer = state.swingDuration;
  state.swingChecked = false;
  audio.playSwing();
  checkBlockerWhack();
}

function spawnBlocker() {
  const p = getPitcher();
  audio.playDash();
  state.blocker = {
    x: 780,
    y: 462,
    targetX: 432,
    vx: -540,
    vy: 0,
    rot: 0,
    rushing: true,
    shovedBatter: false,
    blocking: false,
    flyingOut: false,
    ghostAcc: 0,
    color: p.color,
    light: p.light,
    dark: p.dark,
    trim: p.trim
  };
  showBanner('💨 敵隊隊友快速衝出來撞你了！快揮棒迎擊！', '#ff3b5c', 1.4);
}

function checkBlockerWhack() {
  const b = state.blocker;
  if (!b || b.flyingOut) return;
  if (Math.abs((state.batterX + 76) - b.x) < 108) {
    const midRush = b.rushing;
    b.flyingOut = true;
    b.rushing = false;
    b.blocking = false;
    b.vx = 560;
    b.vy = -500;
    state.blockerWhacks += 1;
    const pts = midRush ? 300 : 250;
    state.score += pts;
    audio.playHeavyHit();
    addShake(9, 0.24);
    spawnParticles(b.x, b.y - 44, '#ffd500', 24, true, 1.35);
    addPopup(b.x, b.y - 105, midRush ? `💥 迎頭痛擊揍飛！+${pts}` : `💥 揍飛擋路仔！+${pts}`, '#2eff7b', 22);
    showBanner(midRush ? '🏏 漂亮攔截！把暴衝敵隊揍飛啦！' : '🏏 教訓擋路敵隊！好爽！', '#2eff7b', 1.2);
    updateHUD();
  }
}

function launchPitch() {
  const pitcher = getPitcher();
  const maxPool = Math.min(MAGIC_PITCHES.length, 3 + state.pitcherIdx);
  const template = MAGIC_PITCHES[Math.floor(Math.random() * maxPool)];

  const isInsideThreat = state.tauntArmed || Math.random() < 0.24;
  state.tauntArmed = false;

  const targetX = isInsideThreat ? 345 + Math.random() * 52 : 418 + Math.random() * 64;
  const targetY = isInsideThreat ? 375 + Math.random() * 50 : 382 + Math.random() * 60;

  state.pitch = {
    template,
    isInsideThreat,
    t: 0,
    dur: template.dur / pitcher.speedMult,
    startX: 450,
    startY: 194,
    targetX,
    targetY,
    x: 450,
    y: 194,
    deflectX: 0,
    deflectY: 0,
    trail: []
  };

  audio.playPitchRelease(true);
  showBanner(
    isInsideThreat ? `💢 危險內角 ${template.name}!` : `${template.name}!`,
    isInsideThreat ? '#ff3b82' : template.color,
    0.95
  );
}

function computePitchPos(p) {
  const t = p.t;
  const ease = t * (0.45 + 0.55 * t);
  let x = p.startX + (p.targetX - p.startX) * ease + p.deflectX * t;
  let y = p.startY + (p.targetY - p.startY) * ease + p.deflectY * t;

  const id = p.template.id;
  if (id === 'zigzag') {
    x += Math.sin(t * Math.PI * 5) * 44 * (1 - t * 0.35);
  } else if (id === 'spiral') {
    const r = 46 * Math.sin(t * Math.PI);
    x += Math.cos(t * Math.PI * 6) * r;
    y += Math.sin(t * Math.PI * 6) * r * 0.55;
  } else if (id === 'rainbow') {
    y -= Math.sin(t * Math.PI) * 125;
  }
  return { x, y };
}

function evaluateSwingContact() {
  const p = state.pitch;
  if (!p || state.swingChecked) return;
  if (p.t < 0.84 || p.t > 1.04) return;

  const batX = state.batterX + 82;
  const distX = Math.abs(p.x - batX);
  const distY = Math.abs(p.y - state.aimY);

  if (distX < 62 && distY < 54) {
    state.swingChecked = true;
    const timingErr = Math.abs(p.t - 0.94);

    if (timingErr < 0.065 && distX < 40 && distY < 34) {
      state.homeRuns += 1;
      state.strikes = 0;
      const distM = Math.round(118 + Math.random() * 44 + state.pitcherIdx * 8);
      state.maxHrDist = Math.max(state.maxHrDist, distM);
      const animalBonus = state.animals.length > 0 ? 300 : 0;
      const pts = Math.round(1000 * state.combo * (1 + state.pitcherIdx * 0.25)) + animalBonus;
      state.score += pts;
      state.combo = Math.min(10, state.combo + 1);
      recordPitchOutcome('HR');

      audio.playHomeRun();
      addShake(9, 0.28);
      state.flashAlpha = 0.45;
      state.flashColor = '#ffd500';
      spawnParticles(p.x, p.y, '#ffd500', 30, true, 1.4);
      spawnFirework(220 + Math.random() * 460, 85 + Math.random() * 70);
      spawnFirework(220 + Math.random() * 460, 85 + Math.random() * 70);

      // Scare away animals dramatically on Home Run!
      state.animals.forEach((an) => {
        an.vx *= 2.4;
        addPopup(an.x, an.y - 28, '嚇跑了!!', '#00e5ff', 15);
      });

      const angle = -Math.PI / 2 + (p.x - 450) * 0.008;
      state.hitBall = {
        x: p.x, y: p.y,
        vx: Math.sin(angle) * 320 + (Math.random() - 0.5) * 140,
        vy: -420,
        isHR: true,
        life: 1.25,
        trail: []
      };

      showBanner(`🌈 HOME RUN!! ${distM}m (+${pts})`, '#ffd500', 1.7);
      addPopup(p.x, p.y - 30, animalBonus ? `閃過動物全壘打 +${pts}!` : `全壘打 +${pts}!`, '#2eff7b', 22);
      state.pitch = null;
      state.pitchCooldown = 1.25;

      if (state.pitcherIdx < PITCHERS.length - 1) {
        state.pitcherIdx += 1;
        const np = getPitcher();
        addPopup(450, 175, `⬆️ 投手升級! Lv.${np.level}/5 ${np.name}!`, '#00e5ff', 21);
      }
      updateHUD();
    } else if (timingErr < 0.095) {
      state.strikes = 0;
      state.hitsCount += 1;
      const pts = Math.round(350 * state.combo);
      state.score += pts;
      recordPitchOutcome('HIT');
      audio.playHitBall();
      addShake(5, 0.14);
      spawnParticles(p.x, p.y, '#00e5ff', 16);
      state.hitBall = {
        x: p.x, y: p.y,
        vx: (Math.random() - 0.5) * 360,
        vy: -280,
        isHR: false,
        life: 0.75,
        trail: []
      };
      showBanner(`💥 安打 HIT! +${pts}`, '#00e5ff', 1.1);
      state.pitch = null;
      state.pitchCooldown = 0.9;
      updateHUD();
    } else {
      audio.playHitBall();
      spawnParticles(p.x, p.y, '#ffffff', 10);
      state.hitBall = {
        x: p.x, y: p.y,
        vx: (p.x < 450 ? -1 : 1) * 360,
        vy: -190,
        isHR: false,
        life: 0.55,
        trail: []
      };
      showBanner('界外球 FOUL!', '#c8c0f0', 0.9);
      state.pitch = null;
      state.pitchCooldown = 0.85;
      recordPitchOutcome('FOUL');
    }
  }
}

function resolvePitchArrival(p) {
  const hitBatter = Math.abs(p.x - state.batterX) < 38 && p.y > 355 && p.y < 465;
  if (hitBatter) {
    state.pitch = null;
    state.hbpCount += 1;
    recordPitchOutcome('HBP');
    audio.playHbpSiren();
    addShake(14, 0.5);
    spawnParticles(state.batterX, 395, '#ff3b5c', 32, true, 1.3);
    startBrawlTransition();
    return;
  }

  // Blocking opponent teammate interferes if not whacked away!
  if (state.blocker && !state.blocker.flyingOut && state.blocker.blocking) {
    state.pitch = null;
    state.pitchCooldown = 0.85;
    state.strikes += 1;
    state.combo = 1;
    recordPitchOutcome('BLK');
    audio.playStrike();
    addPopup(state.blocker.x, state.blocker.y - 105, '😈 幫投手接殺! 快揍他!', '#ff3b82', 18);
    if (state.strikes >= 3) {
      state.strikes = 0;
      state.strikeoutsCount += 1;
      showBanner('被擋路敵隊搞到三振！', '#ff3b82', 1.2);
    } else {
      showBanner(`敵隊擋路記好球 (${state.strikes}/3)！快揮棒揍他！`, '#ff8c1a', 1.2);
    }
    updateHUD();
    return;
  }

  const inZone = p.x >= 406 && p.x <= 494 && p.y >= 375 && p.y <= 452;
  state.pitch = null;
  state.pitchCooldown = 0.85;

  if (inZone || (state.swingChecked === false && state.swingTimer > 0)) {
    state.strikes += 1;
    state.combo = 1;
    recordPitchOutcome('K');
    audio.playStrike();
    if (state.strikes >= 3) {
      state.strikes = 0;
      state.strikeoutsCount += 1;
      showBanner('STRIKE OUT!! 三振！', '#ff3b82', 1.1);
    } else {
      showBanner(`STRIKE ${state.strikes}!`, '#ff8c1a', 0.9);
    }
  } else {
    recordPitchOutcome('BALL');
    showBanner('BALL 壞球', '#90e0ef', 0.8);
  }
  updateHUD();
}

function updateBaseball(dt) {
  const moveSpeed = 250;
  if (keys['ArrowLeft'] || keys['a']) state.batterX -= moveSpeed * dt;
  if (keys['ArrowRight'] || keys['d']) state.batterX += moveSpeed * dt;

  // Apply knockback slide when shoved by enemy teammate
  if (Math.abs(state.batterKnockVx) > 2) {
    state.batterX += state.batterKnockVx * dt;
    state.batterKnockVx *= Math.pow(0.0008, dt);
  } else {
    state.batterKnockVx = 0;
  }

  const maxBatterX = (state.blocker && !state.blocker.flyingOut && state.blocker.blocking)
    ? Math.min(436, state.blocker.x - 42)
    : 436;
  state.batterX = Math.max(255, Math.min(maxBatterX, state.batterX));

  // Blocker sprint afterimages
  for (let i = state.blockerAfterimages.length - 1; i >= 0; i--) {
    state.blockerAfterimages[i].life -= dt;
    if (state.blockerAfterimages[i].life <= 0) state.blockerAfterimages.splice(i, 1);
  }

  // Rushing & Blocking Opponent Teammate logic
  if (!state.blocker) {
    state.blockerSpawnTimer -= dt;
    if (state.blockerSpawnTimer <= 0) {
      state.blockerSpawnTimer = 7.0 + Math.random() * 4.0;
      spawnBlocker();
    }
  } else {
    const b = state.blocker;
    if (b.flyingOut) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 1200 * dt;
      b.rot += 14 * dt;
      if (b.x > W + 80 || b.y > H + 80) {
        state.blocker = null;
      }
    } else if (b.rushing) {
      b.x += b.vx * dt;
      b.ghostAcc += dt;
      if (b.ghostAcc >= 0.035) {
        b.ghostAcc = 0;
        state.blockerAfterimages.push({
          x: b.x, y: b.y,
          color: b.color, light: b.light, dark: b.dark, trim: b.trim,
          life: 0.18
        });
      }

      // Shove batter away if he reaches batter before being whacked!
      if (!b.shovedBatter && b.x <= state.batterX + 42) {
        b.shovedBatter = true;
        b.rushing = false;
        b.blocking = true;
        b.x = Math.min(432, Math.max(365, state.batterX + 46));
        state.batterKnockVx = -760;
        addShake(10, 0.25);
        audio.playHeavyHit();
        spawnParticles(state.batterX + 12, 422, '#ff3b5c', 20, false, 1.25);
        addPopup(state.batterX, 342, '💢 被撞飛推走了!!', '#ff3b5c', 22);
        showBanner('💥 被敵隊隊友推開了！快走回去揮棒揍飛他！', '#ff3b5c', 1.45);
      } else if (b.x <= b.targetX) {
        b.x = b.targetX;
        b.rushing = false;
        b.blocking = true;
      }
    }
  }

  if (keys['ArrowUp'] || keys['w']) state.aimY -= 210 * dt;
  if (keys['ArrowDown'] || keys['s']) state.aimY += 210 * dt;
  state.aimY = Math.max(372, Math.min(452, state.aimY));

  if (state.pitcherAngryTimer > 0) {
    state.pitcherAngryTimer = Math.max(0, state.pitcherAngryTimer - dt);
  }

  // Animals spawning & interference
  state.animalSpawnTimer -= dt;
  if (state.animalSpawnTimer <= 0 && state.animals.length < 2) {
    state.animalSpawnTimer = 2.8 + Math.random() * 2.2;
    spawnAnimal();
  }
  for (let i = state.animals.length - 1; i >= 0; i--) {
    const an = state.animals[i];
    an.x += an.vx * dt;
    an.life -= dt;

    // Check if animal interferes with incoming pitch!
    if (state.pitch && !an.interfered && Math.abs(state.pitch.x - an.x) < 34 && Math.abs(state.pitch.y - an.y) < 32) {
      an.interfered = true;
      audio.playTaunt();
      if (an.type === 'squirrel') {
        state.pitch.deflectX += (Math.random() < 0.5 ? -44 : 44);
        addPopup(an.x, an.y - 24, '🐿️ 吱! 撥偏啦!', '#f59e0b', 16);
      } else if (an.type === 'pigeon') {
        state.pitch.deflectY += -36;
        spawnParticles(an.x, an.y, '#f1f5f9', 8);
        addPopup(an.x, an.y - 24, '🕊️ 咕! 飛高了!', '#e2e8f0', 16);
      } else {
        // Cat swipes ball toward inside / batter!
        state.pitch.deflectX += -52;
        state.pitch.deflectY += 16;
        addPopup(an.x, an.y - 24, '🐱 喵! 貓拳拍擊!', '#fb923c', 16);
      }
      spawnParticles(an.x, an.y, '#ffd500', 8);
    }

    if (an.x < 170 || an.x > 730 || an.life <= 0) {
      state.animals.splice(i, 1);
    }
  }

  if (state.swingTimer > 0) {
    state.swingTimer = Math.max(0, state.swingTimer - dt);
    checkBlockerWhack();
    evaluateSwingContact();
  }

  if (state.hitBall) {
    const hb = state.hitBall;
    hb.x += hb.vx * dt;
    hb.y += hb.vy * dt;
    hb.vy += (hb.isHR ? 180 : 420) * dt;
    hb.trail.push({ x: hb.x, y: hb.y });
    if (hb.trail.length > 16) hb.trail.shift();
    hb.life -= dt;
    if (hb.life <= 0) state.hitBall = null;
  }

  if (state.pitch) {
    const p = state.pitch;
    p.t += dt / p.dur;
    const pos = computePitchPos(p);
    p.x = pos.x;
    p.y = pos.y;
    p.trail.push({ x: p.x, y: p.y });
    if (p.trail.length > 14) p.trail.shift();

    if (state.swingTimer > 0) evaluateSwingContact();
    if (state.pitch && p.t >= 1.0) resolvePitchArrival(p);
  } else if (state.hitBall === null) {
    if (state.pitchCooldown > 0) {
      state.pitchCooldown -= dt;
    } else if (state.pitchesThrown >= MAX_PITCHES) {
      triggerRoundComplete();
    } else {
      state.windupTimer -= dt;
      if (state.windupTimer <= 0) {
        state.windupTimer = 0.72;
        launchPitch();
      }
    }
  }
}

// ---------- High-Difficulty Brawl (Fighting Mode) Logic ----------

function startBrawlTransition() {
  state.screen = 'transition_brawl';
  state.transitionTimer = 1.25;
  updateHUD();
}

function initBrawlMode() {
  const pInfo = getPitcher();
  state.screen = 'brawl';
  state.brawlTimer = 45;
  state.brawlCombo = 0;
  state.assistAvailable = true;
  state.assistUnit = null;
  state.pickupSpawnTimer = 5.5;
  state.pickups = [];
  state.afterimages = [];
  state.projectiles = [];

  state.player = {
    x: 220, y: 432,
    vx: 0, vy: 0,
    facing: 1,
    hp: 100, maxHp: 100,
    rage: 60,
    state: 'idle',
    stateTimer: 0,
    comboStep: 0,
    comboWindow: 0,
    dashCooldown: 0,
    dashTimer: 0,
    attackHit: false
  };

  state.boss = {
    x: 680, y: 432,
    vx: 0, vy: 0,
    facing: -1,
    hp: pInfo.hp, maxHp: pInfo.hp,
    stun: 0,
    enraged: false,
    state: 'idle',
    stateTimer: 0,
    attackHit: false,
    comboFollowup: false,
    aiCooldown: 0.35,
    telegraphTimer: 0,
    pendingMove: null,
    color: pInfo.color,
    light: pInfo.light,
    dark: pInfo.dark,
    trim: pInfo.trim,
    num: pInfo.num,
    name: pInfo.name
  };

  showBanner('🥊 強敵來襲！清板凳大亂鬥！！', '#ffd500', 1.35);
  updateHUD();
}

function playerDash(dir) {
  if (state.screen !== 'brawl') return;
  const pl = state.player;
  if (pl.dashCooldown > 0 || pl.state === 'hurt') return;
  const d = dir || pl.facing;
  pl.vx = d * 760;
  pl.dashTimer = 0.16;
  pl.dashCooldown = 0.52;
  audio.playDash();
  for (let i = 0; i < 3; i++) {
    state.afterimages.push({ x: pl.x - d * i * 16, y: pl.y, facing: pl.facing, life: 0.22 - i * 0.04 });
  }
}

function callBenchAssist() {
  if (state.screen !== 'brawl' || !state.assistAvailable || state.assistUnit) return;
  state.assistAvailable = false;
  audio.playAssist();
  const dir = state.boss.x >= state.player.x ? 1 : -1;
  state.assistUnit = {
    x: dir === 1 ? -40 : W + 40,
    y: 432,
    vx: dir * 680,
    facing: dir,
    hitDone: false
  };
  showBanner('📣 板凳隊友「暴衝捕手」突襲助陣！！', '#c04dff', 1.3);
}

function playerBrawlAttack(kind) {
  if (state.screen !== 'brawl') return;
  const pl = state.player;
  if (pl.state === 'hurt' || pl.state === 'stunned') return;
  if (pl.stateTimer > 0 && pl.state !== 'guard' && !(kind === 'light' && pl.comboWindow > 0)) return;

  const isAirborne = pl.y < 424;

  if (kind === 'uppercut') {
    if (pl.rage < 25) {
      addPopup(pl.x, pl.y - 105, '昇龍需25%怒氣!', '#c8c0f0', 15);
      return;
    }
    pl.rage -= 25;
    pl.state = 'uppercut';
    pl.stateTimer = 0.36;
    pl.vy = -480;
    pl.vx = pl.facing * 180;
    pl.attackHit = false;
    audio.playUppercut();
    spawnParticles(pl.x + pl.facing * 20, pl.y - 40, '#ff8c1a', 16, false, 1.2);
    return;
  }

  if (kind === 'special') {
    if (pl.rage < 50) {
      addPopup(pl.x, pl.y - 105, '必殺需50%怒氣!', '#c8c0f0', 15);
      return;
    }
    const isUltimate = pl.rage >= 100;
    pl.rage = isUltimate ? 0 : pl.rage - 50;
    pl.state = 'special';
    pl.stateTimer = isUltimate ? 0.52 : 0.4;
    pl.attackHit = false;
    audio.playSpecial();
    addShake(isUltimate ? 14 : 8, 0.3);
    if (isUltimate) {
      state.flashAlpha = 0.55;
      state.flashColor = '#ffd500';
      showBanner('🌟 超必殺：神威全壘打大爆發！！', '#ffd500', 1.4);
      [-28, 0, 28].forEach((yOff, idx) => {
        state.projectiles.push({
          owner: 'player',
          x: pl.x + pl.facing * (45 + idx * 24),
          y: pl.y - 52 + yOff,
          vx: pl.facing * 600,
          vy: 0,
          r: 24, dmg: 18, stun: 24,
          color: '#ffd500', rainbow: true
        });
      });
    } else {
      state.projectiles.push({
        owner: 'player',
        x: pl.x + pl.facing * 45,
        y: pl.y - 48,
        vx: pl.facing * 550,
        vy: 0,
        r: 22, dmg: 30, stun: 26,
        color: '#ffd500', rainbow: true
      });
    }
    return;
  }

  if (kind === 'light') {
    if (isAirborne) {
      pl.state = 'airkick';
      pl.stateTimer = 0.28;
      pl.attackHit = false;
      audio.playSwing();
      return;
    }
    pl.comboStep = pl.comboWindow > 0 ? (pl.comboStep % 3) + 1 : 1;
    pl.state = `light${pl.comboStep}`;
    pl.stateTimer = pl.comboStep === 3 ? 0.28 : 0.18;
    pl.comboWindow = 0.42;
    pl.vx = pl.facing * (pl.comboStep === 3 ? 220 : 120);
    pl.attackHit = false;
    audio.playSwing();
  } else if (kind === 'heavy') {
    pl.state = isAirborne ? 'airbat' : 'heavy';
    pl.stateTimer = 0.34;
    pl.comboStep = 0;
    pl.comboWindow = 0;
    pl.attackHit = false;
    audio.playSwing();
  }
}

function applyFighterHit(attacker, defender, dmg, knockbackX, knockbackY, isHeavy = false, stunGain = 10) {
  const isGuarding = defender.state === 'guard';
  const finalDmg = isGuarding ? Math.max(2, Math.round(dmg * 0.25)) : dmg;
  defender.hp = Math.max(0, defender.hp - finalDmg);

  const dir = attacker.x < defender.x ? 1 : -1;
  defender.vx = dir * (isGuarding ? knockbackX * 0.35 : knockbackX);
  if (!isGuarding && knockbackY < 0) defender.vy = knockbackY;

  if (isGuarding) {
    audio.playBlock();
    spawnParticles(defender.x, defender.y - 50, '#00e5ff', 10);
    addPopup(defender.x, defender.y - 105, `防禦 -${finalDmg}`, '#00e5ff', 16);
    // Boss counter-attacks immediately after blocking!
    if (defender === state.boss && defender.aiCooldown > 0.15) {
      defender.aiCooldown = 0.15;
    }
    return;
  }

  if (defender === state.boss && defender.state !== 'stunned') {
    defender.stun = Math.min(100, defender.stun + stunGain);
    if (defender.stun >= 100) {
      defender.stun = 0;
      defender.state = 'stunned';
      defender.stateTimer = 2.0;
      defender.telegraphTimer = 0;
      audio.playStun();
      addPopup(defender.x, defender.y - 125, '💫 破防暈眩!!', '#ffd500', 22);
    }
  }

  if (defender.state !== 'stunned') {
    defender.state = 'hurt';
    defender.stateTimer = isHeavy ? 0.30 : 0.18;
  }

  if (isHeavy) {
    audio.playHeavyHit();
    state.hitstopTimer = 0.055;
    addShake(10, 0.2);
    spawnParticles(defender.x, defender.y - 50, '#ffd500', 22, true, 1.25);
  } else {
    audio.playLightHit();
    addShake(4, 0.09);
    spawnParticles(defender.x, defender.y - 50, '#ff3b5c', 12);
  }
  addPopup(defender.x, defender.y - 105, `-${finalDmg}!`, isHeavy ? '#ffd500' : '#ff3b82', isHeavy ? 22 : 17);
}

function updateFighterPhysics(f, dt) {
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.y < 432) {
    f.vy += 1450 * dt;
  } else {
    f.y = 432;
    f.vy = 0;
  }
  f.x = Math.max(58, Math.min(W - 58, f.x));
  f.vx *= Math.pow(0.0012, dt);
}

function spawnBrawlPickup() {
  const types = [
    { kind: 'drink', label: '🥤', color: '#2eff7b', desc: '+25 HP' },
    { kind: 'hotdog', label: '🌶️', color: '#ff8c1a', desc: '+35% 怒氣' },
    { kind: 'goldball', label: '⚾', color: '#ffd500', desc: '黃金爆擊!' }
  ];
  const pick = types[Math.floor(Math.random() * types.length)];
  state.pickups.push({
    ...pick,
    x: 160 + Math.random() * 580,
    y: 120,
    vy: 0,
    life: 10
  });
}

function updateBrawl(dt) {
  const pl = state.player;
  const bs = state.boss;

  state.brawlTimer = Math.max(0, state.brawlTimer - dt);
  if (state.brawlTimer <= 0) {
    finishBrawl(false, '時間到！裁判吹哨拉開雙方！');
    return;
  }

  if (pl.dashCooldown > 0) pl.dashCooldown = Math.max(0, pl.dashCooldown - dt);
  if (pl.dashTimer > 0) pl.dashTimer = Math.max(0, pl.dashTimer - dt);
  if (pl.comboWindow > 0) pl.comboWindow = Math.max(0, pl.comboWindow - dt);

  if (pl.stateTimer > 0) {
    pl.stateTimer -= dt;
    if (pl.stateTimer <= 0) pl.state = 'idle';
  }

  const canAct = (pl.state === 'idle' || pl.state === 'guard' || pl.state === 'walk') && pl.dashTimer <= 0;
  if (canAct) {
    let move = 0;
    if (keys['a'] || keys['ArrowLeft']) move -= 1;
    if (keys['d'] || keys['ArrowRight']) move += 1;

    if (keys['s'] || keys['ArrowDown']) {
      pl.state = 'guard';
      pl.vx = move * 95;
    } else {
      pl.state = move !== 0 ? 'walk' : 'idle';
      pl.vx = move * 310;
    }

    if ((keys['w'] || keys['ArrowUp']) && pl.y >= 430) {
      pl.vy = -580;
      audio.playJump();
    }
    pl.facing = bs.x >= pl.x ? 1 : -1;
  }

  // Player Melee Hits
  const isMelee = ['light1', 'light2', 'light3', 'airkick', 'heavy', 'airbat', 'uppercut'].includes(pl.state);
  if (isMelee && !pl.attackHit) {
    const reach = (pl.state === 'heavy' || pl.state === 'airbat') ? 112 : pl.state === 'uppercut' ? 92 : 86;
    const dx = (bs.x - pl.x) * pl.facing;
    const dy = Math.abs(bs.y - pl.y);
    if (dx > -18 && dx < reach && dy < 88) {
      pl.attackHit = true;
      let dmg = 9, kx = 180, ky = 0, heavy = false, stun = 9, rageGain = 11;
      if (pl.state === 'light2') { dmg = 11; kx = 200; rageGain = 13; }
      else if (pl.state === 'light3') { dmg = 16; kx = 340; ky = -150; heavy = true; stun = 16; rageGain = 16; }
      else if (pl.state === 'airkick') { dmg = 14; kx = 260; heavy = true; stun = 14; pl.vy = -260; }
      else if (pl.state === 'heavy' || pl.state === 'airbat') { dmg = 21; kx = 410; ky = -180; heavy = true; stun = 22; rageGain = 18; }
      else if (pl.state === 'uppercut') { dmg = 24; kx = 160; ky = -440; heavy = true; stun = 25; rageGain = 0; }

      applyFighterHit(pl, bs, dmg, kx, ky, heavy, stun);
      pl.rage = Math.min(100, pl.rage + rageGain);
      state.brawlCombo += 1;
      state.score += dmg * 10;
      updateHUD();
    }

    if (pl.state === 'heavy' || pl.state === 'airbat') {
      for (const proj of state.projectiles) {
        if (proj.owner === 'boss' && Math.abs(proj.x - (pl.x + pl.facing * 52)) < 62 && Math.abs(proj.y - (pl.y - 48)) < 65) {
          proj.owner = 'player';
          proj.vx = pl.facing * 580;
          proj.vy = 0;
          proj.dmg = 25;
          proj.stun = 32;
          proj.rainbow = true;
          audio.playHitBall();
          addPopup(proj.x, proj.y - 26, '⚡ 反彈回擊！', '#2eff7b', 19);
        }
      }
    }
  }

  // Bench Assist
  if (state.assistUnit) {
    const au = state.assistUnit;
    au.x += au.vx * dt;
    if (!au.hitDone && Math.abs(au.x - bs.x) < 60 && Math.abs(au.y - bs.y) < 70) {
      au.hitDone = true;
      bs.state = 'idle';
      applyFighterHit(au, bs, 24, 460, -240, true, 32);
      state.brawlCombo += 1;
      state.score += 400;
      updateHUD();
    }
    if (au.x < -80 || au.x > W + 80) state.assistUnit = null;
  }

  // Pickups
  state.pickupSpawnTimer -= dt;
  if (state.pickupSpawnTimer <= 0 && state.pickups.length < 2) {
    state.pickupSpawnTimer = 6.5;
    spawnBrawlPickup();
  }
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const pk = state.pickups[i];
    if (pk.y < 416) {
      pk.vy += 900 * dt;
      pk.y = Math.min(416, pk.y + pk.vy * dt);
    }
    pk.life -= dt;
    if (Math.abs(pk.x - pl.x) < 38 && Math.abs(pk.y - (pl.y - 30)) < 48) {
      audio.playPickup();
      if (pk.kind === 'drink') {
        pl.hp = Math.min(pl.maxHp, pl.hp + 25);
        addPopup(pl.x, pl.y - 105, '🥤 +25 HP!', '#2eff7b', 18);
      } else if (pk.kind === 'hotdog') {
        pl.rage = Math.min(100, pl.rage + 35);
        addPopup(pl.x, pl.y - 105, '🌶️ +35% 怒氣!', '#ff8c1a', 18);
      } else if (pk.kind === 'goldball') {
        state.score += 1500;
        const dir = bs.x >= pl.x ? 1 : -1;
        state.projectiles.push({
          owner: 'player', x: pl.x + dir * 30, y: pl.y - 48,
          vx: dir * 640, vy: 0, r: 18, dmg: 22, stun: 24, color: '#ffd500', rainbow: true
        });
        addPopup(pl.x, pl.y - 105, '⚾ 黃金爆擊 +1500!', '#ffd500', 18);
        updateHUD();
      }
      state.pickups.splice(i, 1);
      continue;
    }
    if (pk.life <= 0) state.pickups.splice(i, 1);
  }

  // --- High-Difficulty Boss AI ---
  if (!bs.enraged && bs.hp <= bs.maxHp * 0.45) {
    bs.enraged = true;
    addShake(8, 0.25);
    addPopup(bs.x, bs.y - 130, '💢 魔王暴走覺醒!!', '#ff3b5c', 22);
    showBanner(`💢 ${bs.name} 進入暴走狀態！攻擊大幅加速！`, '#ff3b5c', 1.4);
  }

  if (bs.stateTimer > 0) {
    bs.stateTimer -= dt;
    if (bs.stateTimer <= 0) {
      // Boss 2-hit close combo followup!
      if (bs.comboFollowup && bs.state === 'light1' && Math.abs(pl.x - bs.x) < 120) {
        bs.comboFollowup = false;
        bs.state = 'heavy';
        bs.stateTimer = 0.34;
        bs.attackHit = false;
        bs.vx = bs.facing * 200;
      } else {
        // Meteor Dive Slam shockwave on landing!
        if (bs.state === 'airbat' && bs.y >= 425) {
          addShake(9, 0.2);
          spawnParticles(bs.x, 430, '#ff3b5c', 18, false, 1.3);
        }
        bs.state = 'idle';
      }
    }
  }
  if (bs.state !== 'stunned') {
    bs.facing = pl.x >= bs.x ? 1 : -1;
  }

  const speedBoost = bs.enraged ? 1.25 : 1.0;

  // Reactive Jump-Dodge against incoming player projectiles
  if (bs.state === 'idle' && bs.y >= 430) {
    const incoming = state.projectiles.find(
      pr => pr.owner === 'player' && Math.abs(pr.x - bs.x) < 140 && ((pr.vx > 0 && pr.x < bs.x) || (pr.vx < 0 && pr.x > bs.x))
    );
    if (incoming && Math.random() < (bs.enraged ? 0.45 : 0.28)) {
      bs.vy = -590;
      bs.vx = bs.facing * 220;
      audio.playJump();
    }
  }

  if (bs.telegraphTimer > 0) {
    bs.telegraphTimer -= dt;
    if (bs.telegraphTimer <= 0 && bs.pendingMove) {
      const mv = bs.pendingMove;
      bs.pendingMove = null;
      if (mv === 'dash_attack') {
        bs.state = 'dash_attack';
        bs.stateTimer = 0.32;
        bs.vx = bs.facing * (740 * speedBoost);
        bs.attackHit = false;
        audio.playDash();
      } else if (mv === 'meteor_slam') {
        bs.state = 'airbat';
        bs.stateTimer = 0.65;
        bs.vy = -610;
        bs.vx = bs.facing * 420;
        bs.attackHit = false;
        audio.playUppercut();
      } else if (mv === 'triple_throw') {
        bs.state = 'throw';
        bs.stateTimer = 0.28;
        audio.playPitchRelease(true);
        [-90, 0, 90].forEach((vyVal) => {
          state.projectiles.push({
            owner: 'boss',
            x: bs.x + bs.facing * 35,
            y: bs.y - 52,
            vx: bs.facing * (410 + state.pitcherIdx * 40) * speedBoost,
            vy: vyVal,
            r: 14, dmg: 14, color: bs.color, rainbow: bs.enraged
          });
        });
      }
    }
  } else if (bs.state === 'idle' || bs.state === 'walk') {
    const dist = Math.abs(pl.x - bs.x);
    bs.aiCooldown -= dt;

    if (dist > 105) {
      bs.vx = bs.facing * (245 + state.pitcherIdx * 24) * speedBoost;
      bs.state = 'walk';
    } else {
      bs.state = 'idle';
    }

    // Reactive Guard if player is attacking right in front of Boss!
    const playerAttacking = ['light1', 'light2', 'light3', 'heavy', 'uppercut'].includes(pl.state);
    if (playerAttacking && dist < 125 && Math.random() < (bs.enraged ? 0.55 : 0.38)) {
      bs.state = 'guard';
      bs.stateTimer = 0.35;
      bs.aiCooldown = 0.22;
    } else if (bs.aiCooldown <= 0) {
      const roll = Math.random();
      const cdBase = bs.enraged ? 0.28 : 0.42;

      if (pl.y < 360 && dist < 140 && bs.y >= 430 && roll < 0.55) {
        // Anti-air jump kick!
        bs.state = 'airkick';
        bs.stateTimer = 0.42;
        bs.vy = -560;
        bs.vx = bs.facing * 200;
        bs.attackHit = false;
        audio.playJump();
        bs.aiCooldown = cdBase;
      } else if (dist < 112) {
        if (roll < 0.62) {
          // Fast 2-hit Boss combo!
          bs.state = 'light1';
          bs.stateTimer = 0.2;
          bs.comboFollowup = true;
          bs.attackHit = false;
          bs.aiCooldown = cdBase + 0.15;
        } else {
          bs.state = 'heavy';
          bs.stateTimer = 0.34;
          bs.attackHit = false;
          bs.aiCooldown = cdBase + 0.15;
        }
      } else if (roll < 0.52) {
        bs.telegraphTimer = bs.enraged ? 0.24 : 0.30;
        if (roll < 0.2) bs.pendingMove = 'dash_attack';
        else if (roll < 0.36) bs.pendingMove = 'meteor_slam';
        else bs.pendingMove = 'triple_throw';
        bs.aiCooldown = cdBase + 0.35;
        addPopup(bs.x, bs.y - 125, '⚠️ 魔王殺招!', '#ff3b5c', 16);
      } else {
        bs.state = 'throw';
        bs.stateTimer = 0.26;
        bs.aiCooldown = cdBase + 0.25;
        audio.playPitchRelease(true);
        state.projectiles.push({
          owner: 'boss',
          x: bs.x + bs.facing * 35,
          y: bs.y - 48,
          vx: bs.facing * (430 + state.pitcherIdx * 45) * speedBoost,
          vy: 0,
          r: 15, dmg: 16, color: bs.color, rainbow: false
        });
      }
    }
  }

  // Boss Melee Hits
  if (['light1', 'heavy', 'dash_attack', 'airkick', 'airbat'].includes(bs.state) && !bs.attackHit) {
    const reach = (bs.state === 'heavy' || bs.state === 'airbat') ? 104 : 88;
    const dx = (pl.x - bs.x) * bs.facing;
    const dy = Math.abs(pl.y - bs.y);
    if (dx > -18 && dx < reach && dy < 84) {
      bs.attackHit = true;
      const isHeavy = bs.state !== 'light1';
      const dmg = isHeavy ? (bs.enraged ? 21 : 18) : 11;
      applyFighterHit(bs, pl, dmg, isHeavy ? 360 : 190, isHeavy ? -150 : 0, isHeavy);
      if (pl.state === 'hurt') state.brawlCombo = 0;
    }
  }

  // Projectiles
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const pr = state.projectiles[i];
    pr.x += pr.vx * dt;
    pr.y += (pr.vy || 0) * dt;
    if (pr.x < -50 || pr.x > W + 50 || pr.y < -50 || pr.y > H + 50) {
      state.projectiles.splice(i, 1);
      continue;
    }
    const target = pr.owner === 'player' ? bs : pl;
    if (Math.abs(pr.x - target.x) < 36 + pr.r && Math.abs(pr.y - (target.y - 48)) < 50 + pr.r) {
      applyFighterHit({ x: pr.x - pr.vx }, target, pr.dmg, 360, -140, true, pr.stun || 14);
      if (pr.owner === 'player') {
        state.score += 280;
        state.brawlCombo += 1;
        updateHUD();
      }
      state.projectiles.splice(i, 1);
    }
  }

  for (let i = state.afterimages.length - 1; i >= 0; i--) {
    state.afterimages[i].life -= dt;
    if (state.afterimages[i].life <= 0) state.afterimages.splice(i, 1);
  }

  updateFighterPhysics(pl, dt);
  updateFighterPhysics(bs, dt);

  if (bs.hp <= 0) {
    finishBrawl(true, `K.O.!! 痛扁 ${bs.name} 大獲全勝！`);
  } else if (pl.hp <= 0) {
    finishBrawl(false, '被狂暴投手擊倒了...');
  }
}

function finishBrawl(won, msg) {
  state.screen = 'brawl_result';
  state.brawlWon = won;
  state.brawlResultMsg = msg;
  state.transitionTimer = 1.9;
  audio.playKO();

  if (won) {
    state.koCount += 1;
    const bonus = 3500 + state.pitcherIdx * 1200;
    state.score += bonus;
    if (state.outs > 0) state.outs -= 1;
    if (state.pitcherIdx < PITCHERS.length - 1) state.pitcherIdx += 1;
    addPopup(450, 230, `K.O. BONUS +${bonus}!`, '#ffd500', 26);
    spawnFirework(240, 140);
    spawnFirework(660, 140);
  } else {
    state.outs += 1;
  }
  updateHUD();
}

// ---------- Main Update ----------

function update(dt) {
  if (state.shakeTimer > 0) {
    state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.shakeTimer === 0) state.shakeIntensity = 0;
  }
  if (state.flashAlpha > 0) state.flashAlpha = Math.max(0, state.flashAlpha - dt * 1.5);
  if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 320 * dt;
    pt.life -= dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const pop = state.popups[i];
    pop.y -= 36 * dt;
    pop.life -= dt;
    if (pop.life <= 0) state.popups.splice(i, 1);
  }

  if (state.hitstopTimer > 0) {
    state.hitstopTimer -= dt;
    return;
  }

  if (state.screen === 'baseball') {
    updateBaseball(dt);
  } else if (state.screen === 'transition_brawl') {
    state.transitionTimer -= dt;
    if (state.transitionTimer <= 0) initBrawlMode();
  } else if (state.screen === 'brawl') {
    updateBrawl(dt);
  } else if (state.screen === 'brawl_result') {
    state.transitionTimer -= dt;
    if (state.transitionTimer <= 0) {
      if (state.pitchesThrown >= MAX_PITCHES) {
        triggerRoundComplete();
      } else {
        state.screen = 'baseball';
        state.pitch = null;
        state.windupTimer = 0.85;
        state.pitchCooldown = 0.6;
        showBanner(`回到打擊區！第 ${state.pitchesThrown + 1}/20 球`, '#00e5ff', 1.4);
        updateHUD();
      }
    }
  }
}

// ---------- Fine Pixel-Art Rendering ----------

function drawPixelBaseball(x, y, radius, mainCol, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const r = Math.max(5, Math.round(radius));
  // Pixelated circle outline + fill + red stitching
  pxRect(x - r, y - r + 2, r * 2, r * 2 - 4, '#10061e');
  pxRect(x - r + 2, y - r, r * 2 - 4, r * 2, '#10061e');
  pxRect(x - r + 2, y - r + 2, r * 2 - 4, r * 2 - 4, mainCol);
  // Highlight & seam pixels
  pxRect(x - r + 3, y - r + 3, Math.max(3, Math.round(r * 0.5)), Math.max(3, Math.round(r * 0.5)), '#ffffff');
  if (r >= 9) {
    pxRect(x - 3, y - r + 4, 2, 3, '#ff3b5c');
    pxRect(x + 2, y - 1, 2, 3, '#ff3b5c');
    pxRect(x - 3, y + r - 7, 2, 3, '#ff3b5c');
  }
  ctx.restore();
}

function drawPixelStadium(now) {
  const skyBands = ['#11072e', '#1e0e4d', '#331770', '#5b228c', '#a8348a', '#f26179'];
  skyBands.forEach((col, i) => pxRect(0, i * 32, W, 33, col));

  // Pixel City Skyline & Outfield Trees Silhouette
  for (let i = 0; i < 24; i++) {
    const bh = 18 + ((i * 23) % 36);
    pxRect(i * 38, 128 - bh, 32, bh, '#1d1042');
    if (i % 2 === 0) pxRect(i * 38 + 8, 128 - bh + 6, 4, 4, '#ffd500');
  }

  for (let i = 0; i < 22; i++) {
    if (Math.floor(now / 320 + i) % 3 !== 0) {
      pxRect((i * 47) % W, 10 + ((i * 31) % 68), 2, 2, '#fff8c4');
    }
  }

  // Pixel Floodlights
  [146, 754].forEach((lx) => {
    pxRect(lx - 6, 40, 12, 92, '#281d52');
    pxRect(lx - 30, 16, 60, 26, '#10061e');
    pxRect(lx - 26, 20, 52, 18, '#ffd500');
    for (let b = 0; b < 5; b++) pxRect(lx - 22 + b * 10, 23, 6, 12, '#ffffff');
  });

  // Pixel Jumbotron Scoreboard + Fluttering Flags
  pxRect(268, 44, 364, 72, '#10061e');
  pxRect(274, 50, 352, 60, '#1b1140');
  pxRect(274, 50, 352, 4, '#00e5ff');
  // Mini pixel flags on top
  [290, 450, 610].forEach((fx, idx) => {
    const wave = Math.floor(now / 180 + idx) % 2 === 0 ? 0 : 2;
    pxRect(fx, 28, 2, 16, '#cbd5e1');
    pxRect(fx + 2, 28 + wave, 14, 8, RAINBOW[idx * 2]);
  });
  ctx.font = 'bold 13px "DotGothic16", "Press Start 2P", monospace';
  ctx.fillStyle = '#ffd500';
  ctx.textAlign = 'center';
  ctx.fillText(`東莞協和陶瓷盃  HR:${state.homeRuns}`, 450, 76);
  ctx.fillStyle = '#2eff7b';
  ctx.fillText(`SCORE ${formatScore(state.score)}`, 450, 99);

  // Bleachers & Detailed Crowd
  pxRect(0, 126, W, 62, '#170f38');
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 64; c++) {
      const jump = Math.sin(now * 0.008 + c * 0.9 + r) > 0.45 ? -4 : 0;
      const fx = 6 + c * 14;
      const fy = 136 + r * 16 + jump;
      const col = RAINBOW[(c + r * 2) % RAINBOW.length];
      pxRect(fx, fy, 10, 10, '#10061e');
      pxRect(fx + 2, fy + 2, 6, 3, '#ffcca3');
      pxRect(fx + 1, fy + 5, 8, 4, col);
    }
  }

  // Outfield Fence
  pxRect(0, 184, W, 32, '#083652');
  pxRect(0, 182, W, 4, '#ffd500');
  pxRect(0, 212, W, 4, '#00e5ff');
  ctx.font = 'bold 12px "Press Start 2P", monospace';
  ctx.fillStyle = '#ffd500';
  ctx.fillText('HOME RUN FENCE // 120M+', W / 2, 204);

  // Grass Stripes & Blades
  for (let i = 0; i < 12; i++) {
    pxRect(0, 216 + i * 28, W, 28, i % 2 === 0 ? '#117542' : '#189153');
  }
  for (let i = 0; i < 36; i++) {
    pxRect((i * 77) % W, 224 + ((i * 39) % 290), 4, 2, '#22b868');
  }

  // Dirt Diamond
  ctx.fillStyle = '#b56a38';
  ctx.beginPath();
  ctx.moveTo(450, 198);
  ctx.lineTo(860, 460);
  ctx.lineTo(450, 540);
  ctx.lineTo(40, 460);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 55; i++) {
    pxRect(200 + ((i * 73) % 500), 265 + ((i * 41) % 220), 3, 3, i % 2 === 0 ? '#965124' : '#cf804a');
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(450, 470); ctx.lineTo(20, 216);
  ctx.moveTo(450, 470); ctx.lineTo(880, 216);
  ctx.stroke();

  pxRect(408, 224, 84, 14, '#d4844a');
  pxRect(440, 228, 20, 4, '#ffffff');
  pxRect(430, 456, 40, 16, '#ffffff');
}

function drawAnimals(now) {
  for (const an of state.animals) {
    const sp = ANIMAL_SPRITES[an.type];
    const frameIdx = Math.floor(now / 140) % sp.frames.length;
    const bounce = an.type === 'pigeon' ? Math.round(Math.sin(now * 0.02) * 4) : 0;
    // Shadow
    pxRect(an.x - 10, an.y + 18, 20, 4, 'rgba(0,0,0,0.35)');
    drawBitmap(sp.frames[frameIdx], sp.map, an.x - 16, an.y - 12 + bounce, 2, an.facing < 0);
  }
}

function drawPitchBall(now) {
  const p = state.pitch;
  if (!p) return;

  const radius = Math.round(6 + p.t * 12);
  let alpha = 1;
  if (p.template.id === 'vanish' && p.t > 0.28 && p.t < 0.74) alpha = 0.08;

  ctx.save();
  for (let i = 0; i < p.trail.length; i++) {
    const tr = p.trail[i];
    const ratio = (i + 1) / p.trail.length;
    ctx.globalAlpha = alpha * ratio * 0.7;
    const sz = Math.max(4, Math.round(radius * ratio * 1.4));
    ctx.fillStyle = p.template.id === 'rainbow' ? RAINBOW[i % RAINBOW.length] : p.template.trail;
    ctx.fillRect(Math.round(tr.x - sz / 2), Math.round(tr.y - sz / 2), sz, sz);
  }
  ctx.restore();

  if (p.template.id === 'split' && p.t < 0.82) {
    const spread = Math.sin(p.t * Math.PI) * 58;
    [-spread, spread].forEach((off, idx) => {
      drawPixelBaseball(p.x + off, p.y - 10, radius * 0.9, idx === 0 ? '#00e5ff' : '#ffd500', 0.65);
    });
  }

  pxRect(p.x - radius, p.y + 28 * p.t, radius * 2, Math.max(4, Math.round(radius * 0.6)), 'rgba(0,0,0,0.35)');
  const col = p.template.id === 'rainbow' ? RAINBOW[Math.floor(now / 60) % RAINBOW.length] : p.template.color;
  drawPixelBaseball(p.x, p.y, radius, col, alpha);
}

function drawHitBall() {
  const hb = state.hitBall;
  if (!hb) return;
  ctx.save();
  for (let i = 0; i < hb.trail.length; i++) {
    const pt = hb.trail[i];
    ctx.globalAlpha = (i + 1) / hb.trail.length;
    const s = 6 + Math.round((i / hb.trail.length) * 10);
    ctx.fillStyle = hb.isHR ? RAINBOW[i % RAINBOW.length] : '#00e5ff';
    ctx.fillRect(Math.round(pt.x - s / 2), Math.round(pt.y - s / 2), s, s);
  }
  drawPixelBaseball(hb.x, hb.y, 9, '#ffffff', 1);
  ctx.restore();
}

function drawBrawlArena(now) {
  const skyBands = ['#140529', '#2b0b42', '#52114a', '#961e4b', '#e04238'];
  skyBands.forEach((c, i) => pxRect(0, i * 44, W, 45, c));

  pxRect(0, 210, W, 110, '#180c36');
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 64; c++) {
      const jump = Math.sin(now * 0.014 + c * 0.7 + r) > 0.15 ? -5 : 0;
      const fx = 6 + c * 14;
      const fy = 224 + r * 20 + jump;
      pxRect(fx, fy, 10, 12, '#10061e');
      pxRect(fx + 2, fy + 2, 6, 4, '#ffcca3');
      pxRect(fx + 1, fy + 6, 8, 5, RAINBOW[(c * 3 + r) % RAINBOW.length]);
    }
  }

  pxRect(0, 320, W, H - 320, '#b56a38');
  pxRect(0, 320, W, 6, '#ffd500');
  pxRect(0, 326, W, 4, '#7a3f1b');
  pxRect(0, 434, W, 4, 'rgba(255,255,255,0.35)');
  for (let i = 0; i < 65; i++) {
    pxRect((i * 89) % W, 340 + ((i * 53) % 184), 4, 3, i % 2 === 0 ? '#965124' : '#cf804a');
  }

  // Afterimages
  for (const af of state.afterimages) {
    ctx.save();
    ctx.globalAlpha = af.life * 2.2;
    drawFineCharacter({
      x: af.x, y: af.y, facing: af.facing, u: 2.2,
      jersey: '#00e5ff', jerseyLight: '#80f2ff', jerseyDark: '#0077b3', trim: '#ffffff',
      helmet: '#00e5ff', helmetDark: '#0077b3', pose: 'walk', animPhase: now * 0.001, hasBat: false
    });
    ctx.restore();
  }

  for (const pk of state.pickups) {
    const bob = Math.round(Math.sin(now * 0.01) * 4);
    pxRect(pk.x - 16, pk.y - 16 + bob, 32, 32, '#10061e');
    pxRect(pk.x - 14, pk.y - 14 + bob, 28, 28, pk.color);
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pk.label, pk.x, pk.y + 6 + bob);
  }

  if (state.assistUnit) {
    const au = state.assistUnit;
    drawFineCharacter({
      x: au.x, y: au.y, facing: au.facing, u: 2.2,
      jersey: '#c04dff', jerseyLight: '#e09eff', jerseyDark: '#6e19ad', trim: '#00e5ff',
      helmet: '#ffd500', helmetDark: '#b38600',
      pose: 'dash_attack', animPhase: now * 0.001, hasBat: true, isAngry: true
    });
  }

  drawFineCharacter({
    x: state.player.x, y: state.player.y, facing: state.player.facing, u: 2.2,
    jersey: '#2eff7b', jerseyLight: '#8cffb5', jerseyDark: '#129c46', trim: '#ffd500',
    helmet: '#00b4ff', helmetDark: '#00669e',
    pose: state.player.state, animPhase: now * 0.001, hasBat: true, isAngry: true
  });

  drawFineCharacter({
    x: state.boss.x, y: state.boss.y, facing: state.boss.facing, u: 2.2,
    jersey: state.boss.color, jerseyLight: state.boss.light, jerseyDark: state.boss.dark, trim: state.boss.trim,
    helmet: state.boss.color, helmetDark: state.boss.dark,
    pose: state.boss.state, animPhase: now * 0.001, hasBat: false, isAngry: true, isEnraged: state.boss.enraged
  });

  for (const pr of state.projectiles) {
    const col = pr.rainbow ? RAINBOW[Math.floor(now / 50) % RAINBOW.length] : pr.color;
    drawPixelBaseball(pr.x, pr.y, pr.r, col, 1);
  }

  drawBrawlHUD();
}

function drawBrawlHUD() {
  const pl = state.player;
  const bs = state.boss;

  pxRect(26, 20, 344, 28, '#0b061c');
  pxRect(30, 24, 336 * (pl.hp / pl.maxHp), 20, pl.hp > 35 ? '#2eff7b' : '#ff3b5c');
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  ctx.strokeRect(26, 20, 344, 28);

  pxRect(26, 52, 240, 14, '#140c2e');
  const rageCol = pl.rage >= 100 ? RAINBOW[Math.floor(Date.now() / 80) % RAINBOW.length] : (pl.rage >= 50 ? '#ffd500' : '#00e5ff');
  pxRect(28, 54, 236 * (pl.rage / 100), 10, rageCol);
  ctx.font = 'bold 12px "DotGothic16", monospace';
  ctx.fillStyle = '#ffd500';
  ctx.textAlign = 'left';
  const rageLabel = pl.rage >= 100 ? '🔥 100% 超必殺就緒![SPACE]' : (pl.rage >= 50 ? `怒氣 ${Math.floor(pl.rage)}% [U昇龍/SPACE必殺]` : `怒氣 ${Math.floor(pl.rage)}%`);
  ctx.fillText(`${rageLabel}  ${state.assistAvailable ? '[Q 隊友助陣]' : ''}`, 26, 82);

  pxRect(410, 14, 80, 44, '#140c2e');
  ctx.strokeStyle = '#ffd500';
  ctx.strokeRect(410, 14, 80, 44);
  ctx.font = 'bold 20px "Press Start 2P", monospace';
  ctx.fillStyle = state.brawlTimer < 10 ? '#ff3b5c' : '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(state.brawlTimer)).padStart(2, '0'), 450, 46);

  pxRect(530, 20, 344, 28, '#0b061c');
  const bw = 336 * (bs.hp / bs.maxHp);
  pxRect(534 + (336 - bw), 24, bw, 20, bs.enraged ? '#ff1f4b' : '#ff3b82');
  ctx.strokeStyle = bs.enraged ? '#ffd500' : '#ffffff';
  ctx.strokeRect(530, 20, 344, 28);

  pxRect(664, 52, 210, 10, '#140c2e');
  const sw = 206 * (bs.stun / 100);
  pxRect(666 + (206 - sw), 54, sw, 6, '#ffd500');

  ctx.font = 'bold 13px "DotGothic16", monospace';
  ctx.fillStyle = bs.enraged ? '#ff3b5c' : '#ff8c1a';
  ctx.textAlign = 'right';
  ctx.fillText(`${bs.enraged ? '💢暴走 ' : ''}BOSS: ${bs.name} (暈眩值)`, 874, 78);

  if (state.brawlCombo >= 2) {
    ctx.font = 'bold 18px "Press Start 2P", monospace';
    ctx.fillStyle = '#00e5ff';
    ctx.textAlign = 'left';
    ctx.fillText(`${state.brawlCombo} HITS!`, 28, 114);
  }
}

function render(now) {
  ctx.save();
  if (state.shakeTimer > 0) {
    const sx = Math.round((Math.random() - 0.5) * state.shakeIntensity * 2);
    const sy = Math.round((Math.random() - 0.5) * state.shakeIntensity * 2);
    ctx.translate(sx, sy);
  }

  if (state.screen === 'brawl' || state.screen === 'brawl_result') {
    drawBrawlArena(now);
  } else {
    drawPixelStadium(now);

    const p = getPitcher();
    const angry = state.pitcherAngryTimer > 0 || state.tauntArmed;
    drawFineCharacter({
      x: 450, y: 230, facing: -1, u: 1.25,
      jersey: angry ? '#ff2a4b' : p.color, jerseyLight: p.light, jerseyDark: p.dark, trim: p.trim,
      helmet: p.color, helmetDark: p.dark,
      pose: 'windup', animPhase: now * 0.001, hasBat: false, isAngry: angry
    });

    drawAnimals(now);

    // Blocker sprint afterimages
    for (const af of state.blockerAfterimages) {
      ctx.save();
      ctx.globalAlpha = af.life * 2.2;
      drawFineCharacter({
        x: af.x, y: af.y, facing: -1, u: 1.9,
        jersey: '#ff3b5c', jerseyLight: '#ff9eb5', jerseyDark: '#9e1932', trim: '#ffd500',
        helmet: af.color, helmetDark: af.dark,
        pose: 'dash_attack', animPhase: now * 0.001, hasBat: false
      });
      ctx.restore();
    }

    // Rushing / Blocking Opponent Teammate at Batter's Box
    if (state.blocker) {
      const b = state.blocker;
      ctx.save();
      if (b.flyingOut) {
        ctx.translate(b.x, b.y - 40);
        ctx.rotate(b.rot);
        ctx.translate(-b.x, -(b.y - 40));
      }
      drawFineCharacter({
        x: b.x, y: b.y, facing: -1, u: 1.9,
        jersey: b.color, jerseyLight: b.light, jerseyDark: b.dark, trim: b.trim,
        helmet: b.color, helmetDark: b.dark,
        pose: b.flyingOut ? 'hurt' : (b.rushing ? 'dash_attack' : (b.blocking ? 'guard' : 'walk')),
        animPhase: now * 0.001, hasBat: false, isAngry: true
      });
      ctx.restore();

      if (!b.flyingOut) {
        const msg = b.rushing ? '💨 閃開! 撞飛你!!' : '🚧 擋路中! 按SPACE揍他!';
        pxRect(b.x - 84, b.y - 122, 168, 26, '#120824');
        ctx.strokeStyle = b.rushing ? '#ff3b5c' : '#ff8c1a';
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x - 84, b.y - 122, 168, 26);
        ctx.font = 'bold 13px "DotGothic16", monospace';
        ctx.fillStyle = b.rushing ? '#ff8ca8' : '#ffd500';
        ctx.textAlign = 'center';
        ctx.fillText(msg, b.x, b.y - 104);
      }
    }

    ctx.save();
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.6)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(408, 376, 84, 74);
    ctx.setLineDash([]);
    ctx.strokeStyle = state.swingTimer > 0 ? '#ffd500' : 'rgba(46, 255, 123, 0.8)';
    ctx.beginPath();
    ctx.arc(state.batterX + 82, state.aimY, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const swingProg = state.swingTimer > 0 ? 1 - state.swingTimer / state.swingDuration : 0;
    const angle = state.swingTimer > 0 ? -1.8 + swingProg * 3.1 : -1.9;
    drawFineCharacter({
      x: state.batterX, y: 462, facing: 1, u: 1.9,
      jersey: '#2eff7b', jerseyLight: '#8cffb5', jerseyDark: '#129c46', trim: '#ffd500',
      helmet: '#00b4ff', helmetDark: '#00669e',
      pose: 'idle', animPhase: now * 0.001,
      hasBat: true, isAngry: false,
      showSwingingBat: true, swingAngle: angle
    });

    drawPitchBall(now);
    drawHitBall();
  }

  for (const pt of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    pxRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size, pt.color);
    ctx.restore();
  }

  for (const pop of state.popups) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, pop.life * 1.4);
    ctx.font = `bold ${pop.size}px "DotGothic16", monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000';
    ctx.fillText(pop.text, pop.x + 2, pop.y + 2);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }

  if (state.flashAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = state.flashAlpha;
    ctx.fillStyle = state.flashColor;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  if (state.screen === 'transition_brawl') {
    const flash = Math.floor(now / 80) % 2 === 0;
    ctx.fillStyle = flash ? 'rgba(255, 59, 92, 0.38)' : 'rgba(255, 213, 0, 0.25)';
    ctx.fillRect(0, 0, W, H);
    pxRect(110, 195, 680, 130, '#120824');
    ctx.strokeStyle = '#ffd500'; ctx.lineWidth = 5;
    ctx.strokeRect(110, 195, 680, 130);
    ctx.font = 'bold 34px "DotGothic16", monospace';
    ctx.fillStyle = '#ffd500';
    ctx.textAlign = 'center';
    ctx.fillText('💥 觸身球！衝上投手丘！！', 450, 255);
    ctx.font = 'bold 18px "DotGothic16", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('準備迎戰高難度街機格鬥魔王！', 450, 298);
  }

  if (state.screen === 'brawl_result') {
    pxRect(140, 210, 620, 100, 'rgba(12, 6, 28, 0.85)');
    ctx.strokeStyle = state.brawlWon ? '#2eff7b' : '#ff3b5c'; ctx.lineWidth = 4;
    ctx.strokeRect(140, 210, 620, 100);
    ctx.font = 'bold 28px "DotGothic16", monospace';
    ctx.fillStyle = state.brawlWon ? '#ffd500' : '#ff3b82';
    ctx.textAlign = 'center';
    ctx.fillText(state.brawlResultMsg, 450, 268);
  }

  if (state.bannerTimer > 0 && state.bannerText && state.screen !== 'transition_brawl') {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.bannerTimer * 1.8);
    ctx.font = 'bold 21px "DotGothic16", monospace';
    ctx.textAlign = 'center';
    pxRect(200, 94, 500, 42, 'rgba(10, 6, 24, 0.85)');
    ctx.strokeStyle = state.bannerColor; ctx.lineWidth = 2;
    ctx.strokeRect(200, 94, 500, 42);
    ctx.fillStyle = state.bannerColor;
    ctx.fillText(state.bannerText, 450, 122);
    ctx.restore();
  }

  ctx.restore();
}

function loop(now) {
  if (!state.lastTime) state.lastTime = now;
  const dt = Math.min(0.05, (now - state.lastTime) / 1000);
  state.lastTime = now;

  update(dt);
  render(now);
  requestAnimationFrame(loop);
}

// ---------- Inputs ----------

document.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  const isRepeat = keys[k];
  keys[e.key] = true;
  keys[k] = true;

  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
    e.preventDefault();
  }

  if (e.key === 'Enter' && (state.screen === 'menu' || state.screen === 'gameover')) {
    startGame();
    return;
  }

  if (state.screen === 'baseball' && !isRepeat) {
    if (e.key === ' ' || k === 'j') triggerSwing();
    else if (k === 'e') triggerTaunt();
  } else if (state.screen === 'brawl' && !isRepeat) {
    if (k === 'a' || e.key === 'ArrowLeft' || k === 'd' || e.key === 'ArrowRight') {
      const dir = (k === 'a' || e.key === 'ArrowLeft') ? -1 : 1;
      const nowMs = performance.now();
      if (state.lastTapDir === dir && nowMs - state.lastTapTime < 230) {
        playerDash(dir);
      }
      state.lastTapDir = dir;
      state.lastTapTime = nowMs;
    }

    if (e.key === 'Shift') playerDash();
    else if (k === 'j' || k === 'z') playerBrawlAttack('light');
    else if (k === 'k' || k === 'x') playerBrawlAttack('heavy');
    else if (k === 'u') playerBrawlAttack('uppercut');
    else if (k === 'l' || k === 'c' || e.key === ' ') playerBrawlAttack('special');
    else if (k === 'q') callBenchAssist();
  }
});

document.addEventListener('keyup', (e) => {
  keys[e.key] = false;
  keys[e.key.toLowerCase()] = false;
});

canvas.addEventListener('mousedown', () => {
  if (state.screen === 'baseball') triggerSwing();
  else if (state.screen === 'brawl') playerBrawlAttack('heavy');
});

btnStart.addEventListener('click', () => {
  if (state.screen === 'menu' || state.screen === 'gameover') startGame();
  else overlay.classList.remove('visible');
});

btnRestart.addEventListener('click', startGame);

btnHelp.addEventListener('click', () => {
  if (overlay.classList.contains('visible') && state.screen !== 'menu' && state.screen !== 'gameover') {
    overlay.classList.remove('visible');
  } else {
    overlayBadge.textContent = 'HOW TO PLAY';
    overlayTitle.textContent = '東莞協和陶瓷全壘打大賽 規則';
    overlaySummary.classList.add('hidden');
    scoreboardPanel.classList.add('hidden');
    controlsGrid.classList.remove('hidden');
    btnStart.textContent = state.screen === 'menu' ? '上場打擊！[ENTER]' : '繼續遊戲';
    overlay.classList.add('visible');
  }
});

btnSound.addEventListener('click', () => {
  const next = !audio.enabled;
  audio.setEnabled(next);
  btnSound.textContent = next ? '音效: 開' : '音效: 關';
});

function bindHoldButton(cmd, keyName) {
  const btn = document.querySelector(`[data-cmd="${cmd}"]`);
  if (!btn) return;
  const down = (e) => { e.preventDefault(); keys[keyName] = true; };
  const up = () => { keys[keyName] = false; };
  btn.addEventListener('mousedown', down);
  btn.addEventListener('touchstart', down, { passive: false });
  btn.addEventListener('mouseup', up);
  btn.addEventListener('mouseleave', up);
  btn.addEventListener('touchend', up);
}

bindHoldButton('move-left', 'a');
bindHoldButton('move-right', 'd');
bindHoldButton('b-left', 'a');
bindHoldButton('b-right', 'd');
bindHoldButton('b-guard', 's');

document.querySelector('[data-cmd="swing"]')?.addEventListener('click', triggerSwing);
document.querySelector('[data-cmd="taunt"]')?.addEventListener('click', triggerTaunt);
document.querySelector('[data-cmd="b-dash"]')?.addEventListener('click', () => playerDash());
document.querySelector('[data-cmd="b-jump"]')?.addEventListener('click', () => {
  if (state.screen === 'brawl' && state.player && state.player.y >= 430) {
    state.player.vy = -580;
    audio.playJump();
  }
});
document.querySelector('[data-cmd="b-light"]')?.addEventListener('click', () => playerBrawlAttack('light'));
document.querySelector('[data-cmd="b-heavy"]')?.addEventListener('click', () => playerBrawlAttack('heavy'));
document.querySelector('[data-cmd="b-upper"]')?.addEventListener('click', () => playerBrawlAttack('uppercut'));
document.querySelector('[data-cmd="b-special"]')?.addEventListener('click', () => playerBrawlAttack('special'));
document.querySelector('[data-cmd="b-assist"]')?.addEventListener('click', callBenchAssist);

resetGame();
requestAnimationFrame(loop);
