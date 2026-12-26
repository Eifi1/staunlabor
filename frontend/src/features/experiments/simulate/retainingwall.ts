/**
 * The wall against the slope, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/retaining_wall.py` — the
 * push of the soil and of the water behind a wall, what holds it, the water at which it gives way and the foot it would need — held
 * to it by `simulate.test.ts`.
 *
 * Why here: every slider changes the drawing at once, and the water rises at 60 frames a second. Closed forms and halving, no time
 * loop. The page's start comes with the defaults. A change to the model is made in Python first.
 */

export const WATER_KN_M3 = 9.81;
export const WALL_DENSITY = 2.4;
export const CREST_M = 0.4;
export const SOAK = 0.2;
export const HOLES_M = 0.1;
export const WIDEST_M = 20;
export const HALVINGS = 60;

export const HEIGHT_M: readonly [number, number] = [1, 4];
export const FOOT_M: readonly [number, number] = [0.4, 3];
export const FRICTION_DEG: readonly [number, number] = [25, 40];
export const DENSITY: readonly [number, number] = [1.5, 2.1];
export const GRIP: readonly [number, number] = [0.3, 0.7];

/** The engine's `Setup`: the wall's height and foot, the soil's angle of friction and drained density, and the friction at the foot. */
export interface Setup {
  height_m: number;
  foot_m: number;
  friction_deg: number;
  density: number;
  grip: number;
}

/** The engine's `Moment`: the water behind the wall, both pushes and the lift, and how surely the wall neither slides nor tips. */
export interface Moment {
  level_m: number;
  soil_kn: number;
  water_kn: number;
  lift_kn: number;
  slide: number;
  tip: number;
}

/** The engine's `WallFigures`. */
export interface WallFigures {
  share: number;
  dry_kn: number;
  full_kn: number;
  ratio: number;
  heavier: number;
  bottom_kpa: number;
  critical_m: number | null;
  foot_holes_m: number | null;
  foot_full_m: number | null;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  const bounds: [number, readonly [number, number], string][] = [
    [setup.height_m, HEIGHT_M, "the wall is 1 to 4 m high"],
    [setup.foot_m, FOOT_M, "the foot is 0.4 to 3 m wide"],
    [setup.friction_deg, FRICTION_DEG, "the angle of friction is 25 to 40 degrees"],
    [setup.density, DENSITY, "the soil has 1.5 to 2.1 t/m³"],
    [setup.grip, GRIP, "the friction at the foot is 0.3 to 0.7"],
  ];
  for (const [value, [low, high], message] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(message);
  }
}

/** How much of its weight the soil pushes sideways with. */
function shareOf(setup: Setup): number {
  const s = Math.sin((setup.friction_deg * Math.PI) / 180);
  return (1 - s) / (1 + s);
}

function balance(setup: Setup, level: number, foot: number): Moment {
  const height = setup.height_m;
  const share = shareOf(setup);
  const water = (WATER_KN_M3 * level ** 2) / 2;
  const dry = (share * setup.density * WATER_KN_M3 * height ** 2) / 2;
  // Under water the soil lost what the water carries of it, 1, and gained what fills its pores.
  const soil = dry - share * (1 - SOAK) * water;
  const lift = (WATER_KN_M3 * level * foot) / 2;
  const slab = WALL_DENSITY * WATER_KN_M3 * CREST_M * height;
  const wedge = (WALL_DENSITY * WATER_KN_M3 * (foot - CREST_M) * height) / 2;
  const upright = slab * (foot - CREST_M / 2) + (wedge * (foot - CREST_M) * 2) / 3;
  const turning = (dry * height) / 3 + ((water + soil - dry) * level) / 3 + (lift * foot * 2) / 3;
  return {
    level_m: level,
    soil_kn: soil,
    water_kn: water,
    lift_kn: lift,
    slide: (setup.grip * (slab + wedge - lift)) / (soil + water),
    tip: upright / turning,
  };
}

/** The wall with the water so high behind it. */
export function moment(setup: Setup, level: number): Moment {
  checkSetup(setup);
  if (!(Number.isFinite(level) && level >= 0 && level <= setup.height_m)) {
    throw new Error("the water stands between the foot and the top of the wall");
  }
  return balance(setup, level, setup.foot_m);
}

const holds = (now: Moment) => now.slide >= 1 && now.tip >= 1;

/** The water at which the wall gives way: naught where it does not hold dry, none where it holds full. Halved out. */
function criticalM(setup: Setup): number | null {
  if (holds(moment(setup, setup.height_m))) return null;
  if (!holds(moment(setup, 0))) return 0;
  let low = 0;
  let high = setup.height_m;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (holds(moment(setup, middle))) low = middle;
    else high = middle;
  }
  return high;
}

/** The narrowest foot that holds against so much water; none where 20 m do not. Halved out. */
function footM(setup: Setup, level: number): number | null {
  if (holds(balance(setup, level, CREST_M))) return CREST_M;
  if (!holds(balance(setup, level, WIDEST_M))) return null;
  let low = CREST_M;
  let high = WIDEST_M;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (low + high) / 2;
    if (holds(balance(setup, level, middle))) high = middle;
    else low = middle;
  }
  return high;
}

/** The page's numbers for one wall and one soil. */
export function figures(setup: Setup): WallFigures {
  const dry = moment(setup, 0);
  const full = moment(setup, setup.height_m);
  const pushed = full.soil_kn + full.water_kn;
  return {
    share: shareOf(setup),
    dry_kn: dry.soil_kn,
    full_kn: pushed,
    ratio: pushed / dry.soil_kn,
    heavier: (setup.density + SOAK) / setup.density,
    bottom_kpa: WATER_KN_M3 * setup.height_m,
    critical_m: criticalM(setup),
    foot_holes_m: footM(setup, HOLES_M),
    foot_full_m: footM(setup, setup.height_m),
  };
}
