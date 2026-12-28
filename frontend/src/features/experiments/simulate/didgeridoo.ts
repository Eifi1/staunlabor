/**
 * One pipe, one tone, a hundred colours, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/didgeridoo_tube.py` (what the mouth lets into the tube, what the tube lets out, and the
 * breath that keeps the tone going) held to it by `simulate.test.ts`.
 *
 * Why here: the picture, the sentences and the sound follow the sliders at once. A change to the model is made in Python first.
 */

const AIR_KG_M3 = 1.2;
const SOUND_M_S = 343;
const BLOWING_MM = 40;
const WALL_LOSS = 12;
const MOUTH_Q = 10;
const MOUTH_PA_S_M3 = 4e6;
const GLOTTIS_M2 = 20e-6;
const GLOTTIS_M = 5e-3;
const BLOWING_PA = 1000;
const LIPS_M2 = 50e-6;
const ABOVE = 1.03;
const SECOND = 5 / 3;
const LUNGS_PA_S_M3 = 2e6;
const RAISED_MM = 10;
const END_INERTANCE = 0.5;
const END_RESISTANCE = 500;
/** Partials are reckoned up to here, Hz. */
export const TOP_HZ = 3000;
/** A formant this much above the valleys beside it is called clear, dB. */
const CLEAR_DB = 6;
/** The most air a grown-up draws through the nose, l/s. */
const NOSE_L_S = 137.8 / 60;
const ROUNDING_ML = 1e-6;
/** The air the player breathes with, l. */
export const LUNGS_L = 3;

/** The engine's `Player`: the tube, the mouth and the breath. */
export interface Player {
  length_m: number;
  bell_mm: number;
  passage_mm: number;
  formant_hz: number;
  flow_l_s: number;
  cheeks_ml: number;
  sniff_s: number;
  blow_s: number;
}

/** The sliders' ends, the engine's bounds. */
export const RANGES: Record<keyof Player, [number, number]> = {
  length_m: [1, 2],
  bell_mm: [40, 120],
  passage_mm: [10, 20],
  formant_hz: [1000, 2000],
  flow_l_s: [0.1, 0.3],
  cheeks_ml: [10, 150],
  sniff_s: [0.1, 0.6],
  blow_s: [0.5, 6],
};

/** The engine's `Figures`. */
export interface Figures {
  first_hz: number;
  second_hz: number;
  ratio: number;
  drone_hz: number;
  peak_hz: number;
  partial: number;
  rise_db: number;
  clear: boolean;
  valley_hz: number;
  swing_db: number;
  cheeks_need_ml: number;
  gap_s: number;
  nose_l_s: number;
  longest_s: number;
  short_l: number;
  lasts_s: number | null;
  breath: "steady" | "drains" | "gap";
}

/** The engine's `Moment`. */
export interface Moment {
  phase: "blow" | "sniff" | "gap" | "empty";
  lungs_l: number;
  cheeks_ml: number;
}

/** A complex number: its real and its imaginary part. */
type Complex = readonly [number, number];
const add = (a: Complex, b: Complex): Complex => [a[0] + b[0], a[1] + b[1]];
const mul = (a: Complex, b: Complex): Complex => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const times = (by: number, a: Complex): Complex => [by * a[0], by * a[1]];
const over = (a: Complex, b: Complex): Complex => {
  const size = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / size, (a[1] * b[0] - a[0] * b[1]) / size];
};
const size = (a: Complex): number => Math.hypot(a[0], a[1]);
const ONE: Complex = [1, 0];

function checkPlayer(player: Player): void {
  for (const [name, [low, high]] of Object.entries(RANGES) as [keyof Player, [number, number]][]) {
    if (!(player[name] >= low && player[name] <= high)) throw new Error(`${name} must be ${low} to ${high}`);
  }
}

function resonanceHz(player: Player, n: number): number {
  const bell = player.bell_mm / 1000;
  const length = player.length_m + 0.3 * bell;
  let low = ((n - 0.5) * Math.PI) / length;
  let high = (n * Math.PI) / length;
  for (let i = 0; i < 60; i += 1) {
    const k = (low + high) / 2;
    if (k * length + Math.atan2(((k * BLOWING_MM) / 1000) * length, bell - BLOWING_MM / 1000) < n * Math.PI) low = k;
    else high = k;
  }
  return (((low + high) / 2) * SOUND_M_S) / (2 * Math.PI);
}

/** The tone the lips play, a little above the tube's first resonance. */
export function droneHz(player: Player): number {
  checkPlayer(player);
  return ABOVE * resonanceHz(player, 1);
}

/** The mouth while blowing: two series resonances in parallel, beside the glottis and the lungs. */
function throat(player: Player, hz: number): Complex {
  const omega = 2 * Math.PI * hz;
  const scale = MOUTH_PA_S_M3 * (RAISED_MM / player.passage_mm) ** 2;
  let admittance = over(ONE, [LUNGS_PA_S_M3, (omega * AIR_KG_M3 * GLOTTIS_M) / GLOTTIS_M2]);
  for (const at of [player.formant_hz, SECOND * player.formant_hz])
    admittance = add(admittance, over(ONE, times(scale, [1 / MOUTH_Q, hz / at - at / hz])));
  return over(ONE, admittance);
}

/** The mouth during a sniff: the cheeks' air, shut off from the throat, springs. */
function pocket(player: Player, hz: number): Complex {
  return [0, (-AIR_KG_M3 * SOUND_M_S ** 2) / (2 * Math.PI * hz * player.cheeks_ml * 1e-6)];
}

/** How much the mouth stands in the way of a partial at `hz`, Pa·s/m³. */
export function mouthPaSM3(player: Player, hz: number, sniffing: boolean): number {
  return size(sniffing ? pocket(player, hz) : throat(player, hz));
}

/** The flow through the lips for an opening of their whole area, m³/s. */
function flow(player: Player, hz: number, tube: Complex, sniffing: boolean): number {
  const mouth = sniffing ? pocket(player, hz) : throat(player, hz);
  const against = add([Math.sqrt(2 * BLOWING_PA * AIR_KG_M3), 0], times(LIPS_M2, add(mouth, tube)));
  return (2 * BLOWING_PA * LIPS_M2) / size(against);
}

/** What partial `n` radiates from the open end, up to a common factor, through the cone's two-port. */
function power(player: Player, drone: number, n: number, sniffing: boolean): number {
  const hz = n * drone;
  const omega = 2 * Math.PI * hz;
  const lips = BLOWING_MM / 1000;
  const bell = player.bell_mm / 1000;
  const length = player.length_m;
  const k: Complex = [omega / SOUND_M_S, (-1e-5 * WALL_LOSS * Math.sqrt(omega)) / ((lips + bell) / 2)];
  const u1 = (bell / lips - 1) / length;
  const u2 = (u1 * lips) / bell;
  const [x, y] = times(length, k);
  const sine: Complex = [Math.sin(x) * Math.cosh(y), Math.cos(x) * Math.sinh(y)];
  const cosine: Complex = [Math.cos(x) * Math.cosh(y), -Math.sin(x) * Math.sinh(y)];
  const wave = (AIR_KG_M3 * SOUND_M_S) / ((Math.PI * lips * bell) / 4);
  const a = add(times(bell / lips, cosine), times(-u1, over(sine, k)));
  const b = mul([0, wave], sine);
  const c = mul(
    [0, 1 / wave],
    add(mul(add(ONE, over([u1 * u2, 0], mul(k, k))), sine), times(-u1 * u2 * length, over(cosine, k))),
  );
  const d = add(times(lips / bell, cosine), times(u2, over(sine, k)));
  const inertance: Complex = [0, (omega * END_INERTANCE) / bell];
  const resistance = END_RESISTANCE / bell ** 2;
  const end = over(times(resistance, inertance), add(inertance, [resistance, 0]));
  const below = add(mul(c, end), d);
  const out = flow(player, hz, over(add(mul(a, end), b), below), sniffing) / n ** 2 / size(below);
  return end[0] * out ** 2;
}

/** How strong each partial up to `TOP_HZ` leaves the tube, dB against the first partial while blowing. */
export function partialsDb(player: Player, sniffing: boolean): number[] {
  const drone = droneHz(player);
  const against = power(player, drone, 1, false);
  return Array.from(
    { length: Math.floor(TOP_HZ / drone) },
    (_, i) => 10 * Math.log10(power(player, drone, i + 1, sniffing) / against),
  );
}

/** What the mouth lets through at `hz`, dB against no resistance at all, on a tube without resonances of its own. */
export function maskDb(player: Player, hz: number, sniffing: boolean): number {
  if (!(Number.isFinite(hz) && hz > 0)) throw new Error("hz must be more than naught");
  const tube = (AIR_KG_M3 * SOUND_M_S) / (Math.PI * (BLOWING_MM / 2000) ** 2);
  const free = LIPS_M2 * Math.sqrt((2 * BLOWING_PA) / AIR_KG_M3);
  return 20 * Math.log10(flow(player, hz, [tube, 0], sniffing) / free);
}

/** The mask's peak near the formant, how far it stands out, and where the lower valley is: read off at a hundred places a side. */
function formant(player: Player): { peak: number; rise: number; valley: number } {
  const read = (low: number, high: number) =>
    Array.from({ length: 101 }, (_, i) => {
      const hz = player.formant_hz * (low + ((high - low) * i) / 100);
      return { hz, db: maskDb(player, hz, false) };
    });
  const lowest = (places: { hz: number; db: number }[]) => places.reduce((a, b) => (b.db < a.db ? b : a));
  const below = lowest(read(0.5, 1));
  const above = lowest(read(1, SECOND));
  const top = read(0.8, 1.2).reduce((a, b) => (b.db > a.db ? b : a));
  return { peak: top.hz, rise: top.db - Math.max(below.db, above.db), valley: below.hz };
}

/** The air a round of blowing and sniffing sends into the tube, and by how much the nose falls short of it, l. */
function round(player: Player): { out: number; short: number } {
  const out = player.flow_l_s * player.blow_s + Math.min(player.flow_l_s * player.sniff_s, player.cheeks_ml / 1000);
  return { out, short: Math.max(0, out - NOSE_L_S * player.sniff_s) };
}

/** In which round the lungs run empty, counted from naught, and after how long, s. */
function emptyAfter(player: Player): { rounds: number; at: number } | null {
  const { out, short } = round(player);
  if (short === 0) return null;
  const rounds = Math.floor((LUNGS_L - out) / short) + 1;
  const left = LUNGS_L - rounds * short;
  return { rounds, at: rounds * (player.blow_s + player.sniff_s) + (player.blow_s * left) / out };
}

/** The page's numbers for `player`. */
export function figures(player: Player): Figures {
  checkPlayer(player);
  const first = resonanceHz(player, 1);
  const second = resonanceHz(player, 2);
  const { peak, rise, valley } = formant(player);
  const { out, short } = round(player);
  const need = player.flow_l_s * player.sniff_s * 1000;
  const missing = need - player.cheeks_ml;
  const gap = missing > ROUNDING_ML ? missing / 1000 / player.flow_l_s : 0;
  const empty = emptyAfter(player);
  const holds = empty === null ? "steady" : "drains";
  return {
    first_hz: first,
    second_hz: second,
    ratio: second / first,
    drone_hz: ABOVE * first,
    peak_hz: peak,
    partial: Math.round(peak / (ABOVE * first)),
    rise_db: rise,
    clear: rise >= CLEAR_DB,
    valley_hz: valley,
    swing_db: maskDb(player, valley, true) - maskDb(player, valley, false),
    cheeks_need_ml: need,
    gap_s: gap,
    nose_l_s: out / player.sniff_s,
    longest_s: (NOSE_L_S * player.sniff_s - Math.min(need, player.cheeks_ml) / 1000) / player.flow_l_s,
    short_l: short,
    lasts_s: empty?.at ?? null,
    breath: gap > 0 ? "gap" : holds,
  };
}

/** The breath `t_s` seconds after the first blow began. */
export function moment(player: Player, t_s: number): Moment {
  checkPlayer(player);
  if (!(Number.isFinite(t_s) && t_s >= 0)) throw new Error("t_s must be naught or more");
  const { out, short } = round(player);
  const used = Math.min(player.flow_l_s * player.sniff_s * 1000, player.cheeks_ml);
  const turn = player.blow_s + player.sniff_s;
  const empty = emptyAfter(player);
  if (empty && t_s >= empty.at) {
    const share = (empty.at - empty.rounds * turn) / player.blow_s;
    return { phase: "empty", lungs_l: 0, cheeks_ml: player.cheeks_ml - used * (1 - share) };
  }
  const rounds = Math.floor(t_s / turn);
  const now = t_s - rounds * turn;
  const lungs = LUNGS_L - rounds * short;
  if (now < player.blow_s) {
    const share = now / player.blow_s;
    return { phase: "blow", lungs_l: lungs - out * share, cheeks_ml: player.cheeks_ml - used * (1 - share) };
  }
  const sniffed = Math.min(1, (now - player.blow_s) / player.sniff_s);
  const left = player.cheeks_ml - player.flow_l_s * sniffed * player.sniff_s * 1000;
  return {
    phase: left >= -ROUNDING_ML ? "sniff" : "gap",
    lungs_l: lungs - out + (out - short) * sniffed,
    cheeks_ml: Math.max(0, left),
  };
}
