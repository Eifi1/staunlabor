/**
 * The bird that stands still, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/hover_flight.py` — the
 * air a hovering bird pushes down, its wingbeats, the work of one beat and a hummingbird's day — held to it by `simulate.test.ts`.
 *
 * Why here: every slider changes the drawing at once, and the wings beat at 60 frames a second. Closed forms, no time loop. The
 * page's start comes with the defaults. A change to the model is made in Python first.
 */

export const G = 9.80665;
export const RHO = 1.225;
export const STROKE_RAD = (142 * Math.PI) / 180;
export const WAKE = 1.2;
export const MUSCLE = 0.2;
export const LIMIT_J_KG = (240e3 * 0.2) / 1060;
export const DOVE_J_KG = 206 / 9.8;
export const SUGAR_KJ_G = 16.48;
export const NECTAR = 0.25;
export const HUMMINGBIRD_G = 24;
export const MASS_G: readonly [number, number] = [2, 25_000];
export const SPAN_CM: readonly [number, number] = [8, 300];
export const WIDTH_CM: readonly [number, number] = [0.6, 45];

/** The engine's `Bird`: its mass, g, its span and the mean width of its wings, cm. */
export interface Bird {
  mass_g: number;
  span_cm: number;
  width_cm: number;
}

export type BirdKey = "hummingbird" | "giant" | "starling" | "mallard" | "goose" | "swan";
export const BIRDS: Record<BirdKey, Bird> = {
  hummingbird: { mass_g: 5.03, span_cm: 11.6, width_cm: 1.62 },
  giant: { mass_g: 20.4, span_cm: 26, width_cm: 4.3 },
  starling: { mass_g: 85, span_cm: 38.4, width_cm: 6.54 },
  mallard: { mass_g: 1140, span_cm: 89, width_cm: 12 },
  goose: { mass_g: 3650, span_cm: 160, width_cm: 20.8 },
  swan: { mass_g: 8940, span_cm: 230, width_cm: 29.7 },
};

/** The engine's `HoverFigures`. */
export interface HoverFigures {
  air_m_s: number;
  power_w: number;
  power_w_kg: number;
  beats_hz: number;
  work_j_kg: number;
  verdict: "easy" | "edge" | "never";
  room: number;
  day_kj: number | null;
  nectar_g: number | null;
  nectar_share: number | null;
}

/** The engine's `Bird.__post_init__`: the same bounds, the same refusals. */
function checkBird(bird: Bird): void {
  const bounds: [number, readonly [number, number], string][] = [
    [bird.mass_g, MASS_G, "the mass is 2 g to 25 kg"],
    [bird.span_cm, SPAN_CM, "the span is 8 to 300 cm"],
    [bird.width_cm, WIDTH_CM, "the wings are 0.6 to 45 cm wide"],
  ];
  for (const [value, [low, high], message] of bounds) {
    if (!(Number.isFinite(value) && low <= value && value <= high)) throw new Error(message);
  }
}

/** The page's numbers for one bird. */
export function figures(bird: Bird): HoverFigures {
  checkBird(bird);
  const mass = bird.mass_g / 1000;
  const span = bird.span_cm / 100;
  const area = (span * bird.width_cm) / 100;
  const swept = STROKE_RAD * (span / 2) ** 2;
  const air = Math.sqrt((mass * G) / (2 * RHO * swept));
  const power = WAKE * mass * G * air;
  const beats = mass ** (3 / 8) * Math.sqrt(G) * span ** (-23 / 24) * area ** (-1 / 3) * RHO ** (-3 / 8);
  const work = power / (MUSCLE * mass * beats);
  const drinks = bird.mass_g <= HUMMINGBIRD_G;
  const day = Math.exp(2.04 + 0.96 * Math.log(bird.mass_g));
  const nectar = day / (SUGAR_KJ_G * NECTAR);
  return {
    air_m_s: air,
    power_w: power,
    power_w_kg: power / mass,
    beats_hz: beats,
    work_j_kg: work,
    verdict: work <= DOVE_J_KG ? "easy" : work <= LIMIT_J_KG ? "edge" : "never",
    // Twice as long, eight times as heavy: twice the work in a beat.
    room: LIMIT_J_KG / work,
    day_kj: drinks ? day : null,
    nectar_g: drinks ? nectar : null,
    nectar_share: drinks ? nectar / bird.mass_g : null,
  };
}
