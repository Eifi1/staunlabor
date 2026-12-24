/**
 * The picture one can look round, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hologram.py` — the stripes a thing's light and the beam draw on
 * the film, the direction in which light leaves them, the place of the film through which the eye sees a
 * point, what the card hides of the ball, the finest a piece still tells apart, and the page's figures —
 * held to it by `simulate.test.ts`.
 *
 * Why here: the reader moves the eye and the drawings follow at once. No time loop; a place is found by
 * halving. A change to the model is made in Python first.
 */

export const FILM_MM = 100.0;
export const CARD_MM = 80.0;
export const CARD_HALF_MM = 7.0;
export const BALL_MM = 160.0;
export const BALL_HALF_MM = 4.0;
export const LASER_NM = 633.0;
export const CARD_LIGHT = 0.3;
export const BALL_LIGHT = 0.2;
export const PUPIL_MM = 4.0;
export const EYE_MM = 150.0;
export const AWAY_FROM_MM = 100.0;
export const AWAY_TO_MM = 300.0;
export const PIECE_FROM_MM = 1.0;
export const BEAM_TO_DEG = 60.0;
export const NM_FROM = 450.0;
export const NM_TO = 650.0;
export const SAMPLES = 40;
export const REACH_MM = 2000.0;
export const HALVINGS = 60;

export type Light = "laser" | "white" | "off";
export const LIGHTS: Light[] = ["laser", "white", "off"];

/** The engine's `Setup`: the eye aside and before the film, the piece and its middle, the beam, the light. */
export interface Setup {
  eye_mm: number;
  away_mm: number;
  piece_mm: number;
  middle_mm: number;
  beam_deg: number;
  light: Light;
  nm: number;
}

/** The engine's `Seen`: a thing as the eye gets it through the piece. */
export interface Seen {
  at_mm: number;
  left_mm: number;
  right_mm: number;
  deep_mm: number;
  share: number;
  hidden: number;
}

/** The engine's `HologramFigures`. */
export interface HologramFigures {
  card: Seen;
  ball: Seen;
  lines_mm: number;
  spacing_um: number | null;
  stripes: number;
  detail_mm: number;
  patch_mm: number;
  turned_deg: number;
  twin_deg: number | null;
  beam_mm: number;
  glare: boolean;
  smear_mm: number;
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(Math.abs(s.eye_mm) <= EYE_MM)) throw new Error(`the eye is at most ${EYE_MM} mm aside`);
  if (!(s.away_mm >= AWAY_FROM_MM && s.away_mm <= AWAY_TO_MM)) {
    throw new Error(`the eye is ${AWAY_FROM_MM} to ${AWAY_TO_MM} mm from the film`);
  }
  if (!(s.piece_mm >= PIECE_FROM_MM && s.piece_mm <= FILM_MM)) {
    throw new Error(`the piece is ${PIECE_FROM_MM} to ${FILM_MM} mm wide`);
  }
  if (!(Math.abs(s.middle_mm) + s.piece_mm / 2 <= FILM_MM / 2 + 1e-9)) {
    throw new Error("the piece is a piece of the film");
  }
  if (!(s.beam_deg >= 0 && s.beam_deg <= BEAM_TO_DEG)) {
    throw new Error(`the beam comes at 0 to ${BEAM_TO_DEG} degrees`);
  }
  if (!LIGHTS.includes(s.light)) throw new Error("no such light");
  if (!(s.nm >= NM_FROM && s.nm <= NM_TO)) throw new Error(`the light has ${NM_FROM} to ${NM_TO} nm`);
}

function arrivingSin(place: number, from: number, behind: number): number {
  if (!(behind > 0)) throw new Error("a thing stands behind the film");
  const aside = place - from;
  return aside / Math.hypot(aside, behind);
}

const beamSin = (beamDeg: number) => Math.sin(radians(beamDeg));

export function stripesPerMm(place: number, from: number, behind: number, beamDeg: number): number {
  return Math.abs(beamSin(beamDeg) - arrivingSin(place, from, behind)) / (LASER_NM * 1e-6);
}

function leavingSin(place: number, from: number, behind: number, beamDeg: number, nm: number): number {
  const share = nm / LASER_NM;
  return share * arrivingSin(place, from, behind) + (1 - share) * beamSin(beamDeg);
}

function twinDeg(place: number, from: number, behind: number, beamDeg: number, nm: number): number | null {
  const share = nm / LASER_NM;
  const s = (1 + share) * beamSin(beamDeg) - share * arrivingSin(place, from, behind);
  return Math.abs(s) <= 1 ? degrees(Math.asin(s)) : null;
}

export function placeMm(eye: number, away: number, from: number, behind: number, beamDeg: number, nm: number): number {
  let low = -REACH_MM;
  let high = REACH_MM;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (low + high) / 2;
    const s = leavingSin(middle, from, behind, beamDeg, nm);
    let beyond: boolean;
    if (s >= 1) beyond = true;
    else if (s <= -1) beyond = false;
    else beyond = middle + (away * s) / Math.sqrt(1 - s * s) > eye;
    if (beyond) high = middle;
    else low = middle;
  }
  return (low + high) / 2;
}

export function deepMm(place: number, from: number, behind: number, beamDeg: number, nm: number): number {
  const came = arrivingSin(place, from, behind);
  const left = leavingSin(place, from, behind, beamDeg, nm);
  if (!(Math.abs(left) < 1)) throw new Error("no light leaves there");
  return ((behind * LASER_NM) / nm) * ((1 - left * left) / (1 - came * came)) ** 1.5;
}

function cardHides(place: number, from: number): boolean {
  const at = from + ((place - from) * (BALL_MM - CARD_MM)) / BALL_MM;
  return Math.abs(at) < CARD_HALF_MM;
}

export function intensity(place: number, beamDeg: number): number {
  const k = (2 * Math.PI) / (LASER_NM * 1e-6);
  const beam = k * place * beamSin(beamDeg);
  const points = [[CARD_LIGHT, CARD_MM]];
  if (!cardHides(place, 0)) points.push([BALL_LIGHT, BALL_MM]);
  let re = 1;
  let im = 0;
  for (const [strong, behind] of points) {
    const phase = k * (Math.hypot(place, behind) - behind) - beam;
    re += strong * Math.cos(phase);
    im += strong * Math.sin(phase);
  }
  return re * re + im * im;
}

function detailMm(setup: Setup): number {
  const low = setup.middle_mm - setup.piece_mm / 2;
  const high = setup.middle_mm + setup.piece_mm / 2;
  return (LASER_NM * 1e-6) / (arrivingSin(high, 0, CARD_MM) - arrivingSin(low, 0, CARD_MM));
}

function seen(setup: Setup, behind: number, half: number, nm: number): Seen {
  const at = (from: number) => placeMm(setup.eye_mm, setup.away_mm, from, behind, setup.beam_deg, nm);
  const low = setup.middle_mm - setup.piece_mm / 2;
  const high = setup.middle_mm + setup.piece_mm / 2;
  let through = 0;
  let hidden = 0;
  for (let i = 0; i < SAMPLES; i += 1) {
    const point = (((i + 0.5) / SAMPLES) * 2 - 1) * half;
    const place = at(point);
    if (behind > CARD_MM && cardHides(place, point)) hidden += 1;
    else if (low <= place && place <= high) through += 1;
  }
  const middle = at(0);
  return {
    at_mm: middle,
    left_mm: at(-half),
    right_mm: at(half),
    deep_mm: deepMm(middle, 0, behind, setup.beam_deg, nm),
    share: through / SAMPLES,
    hidden: hidden / SAMPLES,
  };
}

/** The card's stripes on a piece from `low` to `high`: the beam's gain on its light, counted both sides of
 *  where the two run side by side. */
function stripesOn(low: number, high: number, beamDeg: number): number {
  const beam = beamSin(beamDeg);
  const level = CARD_MM * Math.tan(radians(beamDeg));
  const gain = (x: number) => (x * beam - Math.hypot(x, CARD_MM)) / (LASER_NM * 1e-6);
  const turn = Math.min(Math.max(level, low), high);
  return Math.abs(gain(turn) - gain(low)) + Math.abs(gain(high) - gain(turn));
}

export function figures(setup: Setup): HologramFigures {
  checkSetup(setup);
  const { eye_mm: eye, away_mm: away, beam_deg: beamDeg } = setup;
  const nm = setup.light === "laser" ? setup.nm : LASER_NM;
  const card = seen(setup, CARD_MM, CARD_HALF_MM, nm);
  const low = setup.middle_mm - setup.piece_mm / 2;
  const high = setup.middle_mm + setup.piece_mm / 2;
  const lines = stripesPerMm(card.at_mm, 0, CARD_MM, beamDeg);
  const straight = eye - away * Math.tan(radians(beamDeg));
  const left = leavingSin(card.at_mm, 0, CARD_MM, beamDeg, nm);
  const came = arrivingSin(card.at_mm, 0, CARD_MM);
  const [blue, red] = [NM_FROM, NM_TO].map((colour) => placeMm(eye, away, 0, CARD_MM, beamDeg, colour));
  return {
    card,
    ball: seen(setup, BALL_MM, BALL_HALF_MM, nm),
    lines_mm: lines,
    spacing_um: lines >= 1 ? 1000 / lines : null,
    stripes: stripesOn(low, high, beamDeg),
    detail_mm: detailMm(setup),
    patch_mm: (PUPIL_MM * CARD_MM) / (CARD_MM + away),
    turned_deg: degrees(Math.asin(left) - Math.asin(came)),
    twin_deg: twinDeg(card.at_mm, 0, CARD_MM, beamDeg, nm),
    beam_mm: straight,
    glare: low <= straight && straight <= high,
    smear_mm: Math.abs(red - blue),
  };
}
