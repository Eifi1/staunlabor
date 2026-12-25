/**
 * The voices across the lake, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/sound_refraction.py` (the speed of sound by warmth and wind, the rays as chains
 * of circles' arcs, the shadow's edge, the search for the rays that meet the ear, the steepest ray that stays in the
 * layer and what staying gains), held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the air and the listener, and every ray is drawn anew at once. Closed forms and a search
 * over 1200 slopes. A change to the model is made in Python first.
 */

export const SOUND_0C_M_S = 331.3;
export const ZERO_K = 273.15;
export const WATER_C = 15.0;
export const LAYER_M = 10.0;
export const MOUTH_M = 1.6;
export const WARMER_K = [-3.0, 3.0] as const;
export const WIND_M_S = [-5.0, 5.0] as const;
export const DISTANCE_M = [100.0, 1500.0] as const;
export const EAR_M = [0.5, 9.0] as const;
export const SLOPES = 1200;
export const HALVINGS = 50;

/** The engine's `Setup`. */
export interface Setup {
  warmer_k: number;
  wind_m_s: number;
  distance_m: number;
  ear_m: number;
}

/** The engine's `Arc`: where a piece of a ray begins, how high, its slope's sine there and how much that falls a metre. */
export interface Arc {
  x: number;
  z: number;
  sine: number;
  fall: number;
}

/** The engine's `NightsoundFigures`. */
export interface NightsoundFigures {
  gradient: number;
  radius_m: number | null;
  shadow_m: number | null;
  climb_m: number | null;
  ways: number;
  limit_deg: number | null;
  gain_db: number | null;
  lead_m: number;
  flat_m: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  const bounds: [string, number, readonly [number, number], string][] = [
    ["the layer's top is", s.warmer_k, WARMER_K, "K warmer"],
    ["the wind is", s.wind_m_s, WIND_M_S, "m/s"],
    ["the listener is", s.distance_m, DISTANCE_M, "m away"],
    ["the ear is", s.ear_m, EAR_M, "m up"],
  ];
  for (const [name, value, [low, high], unit] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) {
      throw new Error(`${name} ${low} to ${high} ${unit}`);
    }
  }
}

export function speed(celsius: number): number {
  return SOUND_0C_M_S * Math.sqrt(1 + celsius / ZERO_K);
}

export function gradient(s: Setup): number {
  return (speed(WATER_C + s.warmer_k) - speed(WATER_C) + s.wind_m_s) / LAYER_M;
}

function sineTo(cosine: number): number | null {
  return cosine <= 1 ? Math.sqrt((1 - cosine) * (1 + cosine)) : null;
}

function wayTo(arc: Arc, z: number, sine: number): number {
  if (arc.fall !== 0) return (arc.sine - sine) / arc.fall;
  return (z - arc.z) / Math.tan(Math.asin(arc.sine));
}

export function arcs(g: number, height: number, angle: number, reach: number): Arc[] {
  const c0 = speed(WATER_C);
  const kept = Math.cos(angle) / (c0 + g * height);
  const atWater = sineTo(kept * c0);
  const atTop = sineTo(kept * (c0 + g * LAYER_M));
  // Over warm water the flattest ray downwards turns above it, and any that touched it is on its way out.
  const out: Arc[] = [{ x: 0, z: height, sine: Math.sin(angle), fall: kept * g }];
  for (;;) {
    const last = out[out.length - 1];
    const leaves = last.sine > 0 || (g < 0 && (atWater === null || last.z === 0));
    if (atTop !== null && leaves) {
      out.push({ x: last.x + wayTo(last, LAYER_M, atTop), z: LAYER_M, sine: atTop, fall: 0 });
      return out;
    }
    if (atWater === null || (g === 0 && last.sine >= 0)) return out;
    const x = last.x + wayTo(last, 0, -atWater);
    if (x >= reach) return out;
    out.push({ x, z: 0, sine: atWater, fall: last.fall });
  }
}

function heightOn(arc: Arc, x: number): number {
  const way = x - arc.x;
  return arc.z + way * Math.tan((Math.asin(arc.sine) + Math.asin(arc.sine - arc.fall * way)) / 2);
}

export function heightAt(chain: Arc[], x: number): number {
  let here = chain[0];
  for (const arc of chain) if (arc.x <= x) here = arc;
  return heightOn(here, x);
}

export function grazeM(radius: number, height: number): number {
  return Math.sqrt(height * (2 * radius - height));
}

export function edgeHeight(g: number, x: number): number {
  const touch = grazeM(speed(WATER_C) / -g, MOUTH_M);
  return heightAt(arcs(g, 0, 0, x - touch), x - touch);
}

export function ways(s: Setup): number[] {
  checkSetup(s);
  const g = gradient(s);
  const over = (angle: number) => heightAt(arcs(g, MOUTH_M, angle, s.distance_m), s.distance_m) - s.ear_m;
  const most = (2 * (LAYER_M + MOUTH_M)) / s.distance_m + 2 * Math.sqrt((2 * Math.abs(g) * LAYER_M) / speed(WATER_C));
  const tried = Array.from({ length: SLOPES }, (_, k) => most * ((2 * (k + 0.5)) / SLOPES - 1));
  // The ray that grazes the water comes lowest: tried too, it parts the two ways that merge at the shadow's edge.
  if (g < 0) tried.push(-Math.acos(1 + (g * MOUTH_M) / speed(WATER_C)));
  tried.sort((a, b) => a - b);
  const heights = tried.map(over);
  const found: number[] = [];
  for (let k = 0; k < tried.length - 1; k++) {
    if (heights[k] > 0 === heights[k + 1] > 0) continue;
    let [low, high] = [tried[k], tried[k + 1]];
    for (let i = 0; i < HALVINGS; i++) {
      const middle = (low + high) / 2;
      if (over(middle) > 0 === heights[k] > 0) low = middle;
      else high = middle;
    }
    found.push((low + high) / 2);
  }
  return found;
}

function limit(g: number): number {
  if (g <= 0) return 0;
  const c0 = speed(WATER_C);
  return Math.acos((c0 + g * MOUTH_M) / (c0 + g * LAYER_M));
}

export function gainDb(g: number, distance: number): number | null {
  const times = (distance * Math.sin(limit(g))) / LAYER_M;
  return times > 1 ? 10 * Math.log10(times) : null;
}

/** The engine's `figures`, with the ways already found: the page draws them too. */
export function figures(s: Setup, found: number[] = ways(s)): NightsoundFigures {
  const g = gradient(s);
  const c0 = speed(WATER_C);
  const radius = g !== 0 ? c0 / Math.abs(g) : null;
  const shadow = radius !== null && g < 0 ? grazeM(radius, MOUTH_M) + grazeM(radius, s.ear_m) : null;
  return {
    gradient: g,
    radius_m: radius,
    shadow_m: shadow,
    climb_m: shadow !== null && s.distance_m > shadow ? edgeHeight(g, s.distance_m) : null,
    ways: found.length,
    limit_deg: g > 0 ? (limit(g) * 180) / Math.PI : null,
    gain_db: gainDb(g, s.distance_m),
    lead_m: (s.distance_m * g * LAYER_M) / c0,
    flat_m: flatRay(s, s.distance_m),
  };
}

export function flatRay(s: Setup, x: number): number {
  return heightAt(arcs(gradient(s), MOUTH_M, 0, x), x);
}
